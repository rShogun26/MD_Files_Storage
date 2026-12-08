window.DvmAudio = (() => {
  const TARGET_RATE = 48000;
  const OPUS_BITRATE = 96000;

  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let j = 0; j < 8; j++) {
      r = (r & 0x80000000) ? ((r << 1) ^ 0x04c11db7) : (r << 1);
    }
    CRC_TABLE[i] = r >>> 0;
  }

  function oggCrc32(bytes) {
    let crc = 0;
    for (let i = 0; i < bytes.length; i++) {
      crc = ((crc << 8) ^ CRC_TABLE[((crc >>> 24) ^ bytes[i]) & 0xff]) >>> 0;
    }
    return crc >>> 0;
  }

  function buildOggPage(packets, { serial, seq, granulePos, bos = false, eos = false }) {
    const segments = [];
    let bodyLen = 0;

    for (const pkt of packets) {
      let rem = pkt.length;
      while (rem >= 255) {
        segments.push(255);
        rem -= 255;
      }
      segments.push(rem);
      bodyLen += pkt.length;
    }

    const headerLen = 27 + segments.length;
    const page = new Uint8Array(headerLen + bodyLen);
    const view = new DataView(page.buffer);

    page[0] = 0x4f;
    page[1] = 0x67;
    page[2] = 0x67;
    page[3] = 0x53;
    page[4] = 0;
    page[5] = (bos ? 0x02 : 0x00) | (eos ? 0x04 : 0x00);

    const low = granulePos >>> 0;
    const high = Math.floor(granulePos / 4294967296) >>> 0;
    view.setUint32(6, low, true);
    view.setUint32(10, high, true);

    view.setUint32(14, serial >>> 0, true);
    view.setUint32(18, seq >>> 0, true);
    view.setUint32(22, 0, true);
    page[26] = segments.length;

    for (let i = 0; i < segments.length; i++) {
      page[27 + i] = segments[i];
    }

    let offset = headerLen;
    for (const pkt of packets) {
      page.set(pkt, offset);
      offset += pkt.length;
    }

    view.setUint32(22, oggCrc32(page), true);
    return page;
  }

  function buildOpusHead(channels = 1, sampleRate = TARGET_RATE) {
    const buf = new Uint8Array(19);
    const view = new DataView(buf.buffer);
    const magic = "OpusHead";
    for (let i = 0; i < 8; i++) buf[i] = magic.charCodeAt(i);
    buf[8] = 1;
    buf[9] = channels;
    view.setUint16(10, 0, true);
    view.setUint32(12, sampleRate, true);
    view.setInt16(16, 0, true);
    buf[18] = 0;
    return buf;
  }

  function buildOpusTags(vendor = "DiscordVoiceMsg") {
    const vBytes = new TextEncoder().encode(vendor);
    const buf = new Uint8Array(8 + 4 + vBytes.length + 4);
    const view = new DataView(buf.buffer);
    const magic = "OpusTags";
    for (let i = 0; i < 8; i++) buf[i] = magic.charCodeAt(i);
    view.setUint32(8, vBytes.length, true);
    buf.set(vBytes, 12);
    view.setUint32(12 + vBytes.length, 0, true);
    return buf;
  }

  function encodeWaveformBins(bins) {
    let binStr = "";
    for (let i = 0; i < bins.length; i++) binStr += String.fromCharCode(bins[i]);
    return {
      waveformBase64: btoa(binStr),
      previewBars: Array.from(bins)
    };
  }

  function computeWaveform(floatSamples, durationSecs) {
    const binCount = Math.min(256, Math.max(24, Math.round(durationSecs * 12)));
    const step = Math.max(1, Math.floor(floatSamples.length / binCount));
    const bins = new Uint8Array(binCount);

    for (let i = 0; i < binCount; i++) {
      const start = i * step;
      const end = Math.min(floatSamples.length, start + step);
      let sumSq = 0;
      for (let j = start; j < end; j++) {
        const s = floatSamples[j];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - start));
      bins[i] = Math.min(255, Math.round(rms * 255 * 1.8));
    }
    return encodeWaveformBins(bins);
  }

  function computeRmsWindows(floatSamples, sampleRate = TARGET_RATE) {
    const winTarget = Math.max(1, Math.round(sampleRate * 0.08));
    const windows = [];
    let sumSq = 0;
    let count = 0;
    for (let i = 0; i < floatSamples.length; i += 4) {
      const s = floatSamples[i];
      sumSq += s * s;
      count += 4;
      if (count >= winTarget) {
        windows.push(Math.sqrt(sumSq / Math.max(1, count / 4)));
        sumSq = 0;
        count = 0;
      }
    }
    if (count > 0) {
      windows.push(Math.sqrt(sumSq / Math.max(1, count / 4)));
    }
    return windows;
  }

  function buildWaveformFromRmsWindows(rmsWindows, durationSecs) {
    const binCount = Math.min(256, Math.max(24, Math.round(durationSecs * 12)));
    const bins = new Uint8Array(binCount);
    if (rmsWindows && rmsWindows.length > 0) {
      for (let i = 0; i < binCount; i++) {
        const start = Math.floor((i / binCount) * rmsWindows.length);
        const end = Math.max(start + 1, Math.floor(((i + 1) / binCount) * rmsWindows.length));
        let peak = 0;
        for (let j = start; j < end && j < rmsWindows.length; j++) {
          if (rmsWindows[j] > peak) peak = rmsWindows[j];
        }
        bins[i] = Math.min(255, Math.round(peak * 255 * 1.8));
      }
    }
    return encodeWaveformBins(bins);
  }

  function muxOpusPacketsToOgg(encodedPackets, exactTotalSamples = null) {
    const serial = (Math.random() * 0xffffffff) >>> 0;
    const pages = [];
    let seq = 0;
    let granulePos = 0;

    pages.push(
      buildOggPage([buildOpusHead(1, TARGET_RATE)], {
        serial,
        seq: seq++,
        granulePos: 0,
        bos: true
      })
    );

    pages.push(
      buildOggPage([buildOpusTags()], {
        serial,
        seq: seq++,
        granulePos: 0
      })
    );

    const PACKETS_PER_PAGE = 25;
    let finalGranulePos = 0;
    for (let i = 0; i < encodedPackets.length; i += PACKETS_PER_PAGE) {
      const prevGranulePos = granulePos;
      const batch = encodedPackets.slice(i, i + PACKETS_PER_PAGE);
      for (const pkt of batch) granulePos += pkt.samples;
      const isLast = i + PACKETS_PER_PAGE >= encodedPackets.length;
      const pageGranulePos =
        isLast &&
        exactTotalSamples > prevGranulePos &&
        exactTotalSamples <= granulePos
          ? exactTotalSamples
          : granulePos;
      finalGranulePos = pageGranulePos;
      pages.push(
        buildOggPage(
          batch.map((b) => b.data),
          {
            serial,
            seq: seq++,
            granulePos: pageGranulePos,
            eos: isLast
          }
        )
      );
    }

    const totalLen = pages.reduce((acc, p) => acc + p.length, 0);
    const oggBytes = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of pages) {
      oggBytes.set(p, pos);
      pos += p.length;
    }
    return { oggBytes, finalSamples: finalGranulePos };
  }

  async function encode48kPcmToVoiceMessage(pcm, existingWaveform = null, existingRmsWindows = null) {
    if (typeof AudioEncoder === "undefined") {
      throw new Error("Chrome WebCodecs AudioEncoder is not available.");
    }

    const durationSecs = Number((pcm.length / TARGET_RATE).toFixed(2));
    if (durationSecs < 0.2) {
      throw new Error("Audio clip is too short (minimum 0.2s).");
    }

    const rmsWindows = existingRmsWindows || computeRmsWindows(pcm, TARGET_RATE);
    const waveform = existingWaveform || computeWaveform(pcm, durationSecs);

    const encodedPackets = [];
    const encoder = new AudioEncoder({
      output: (chunk) => {
        const buf = new Uint8Array(chunk.byteLength);
        chunk.copyTo(buf);
        const samples = Math.round(((chunk.duration || 20000) / 1_000_000) * TARGET_RATE);
        encodedPackets.push({ data: buf, samples });
      },
      error: (err) => console.error("[DVM] AudioEncoder error:", err)
    });

    encoder.configure({
      codec: "opus",
      sampleRate: TARGET_RATE,
      numberOfChannels: 1,
      bitrate: OPUS_BITRATE,
      bitrateMode: "variable",
      opus: { application: "audio", frameDuration: 20000 }
    });

    const CHUNK_SAMPLES = 48000;
    for (let offset = 0; offset < pcm.length; offset += CHUNK_SAMPLES) {
      const remaining = pcm.length - offset;
      const rawLen = Math.min(CHUNK_SAMPLES, remaining);
      const paddedLen = Math.ceil(rawLen / 960) * 960;
      const slice = new Float32Array(paddedLen);
      slice.set(pcm.subarray(offset, offset + rawLen));

      const audioData = new AudioData({
        format: "f32-planar",
        sampleRate: TARGET_RATE,
        numberOfFrames: paddedLen,
        numberOfChannels: 1,
        timestamp: Math.round((offset / TARGET_RATE) * 1_000_000),
        data: slice
      });
      encoder.encode(audioData);
      audioData.close();

      if (encoder.encodeQueueSize > 16) {
        await new Promise((r) => setTimeout(r, 4));
      }
    }

    await encoder.flush();
    encoder.close();

    if (encodedPackets.length === 0) {
      throw new Error("Opus encoder produced no audio frames.");
    }

    let totalEncodedSamples = 0;
    for (let i = 0; i < encodedPackets.length; i++) {
      totalEncodedSamples += encodedPackets[i].samples;
    }
    const exactSamples = Math.min(pcm.length, totalEncodedSamples) || totalEncodedSamples;
    const muxed = muxOpusPacketsToOgg(encodedPackets, exactSamples);
    const finalSamples = muxed.finalSamples > 0 ? muxed.finalSamples : exactSamples;
    const exactDurationSecs = finalSamples > 0
      ? finalSamples / TARGET_RATE
      : durationSecs;

    return {
      oggBytes: muxed.oggBytes,
      durationSecs: exactDurationSecs,
      exactSamples: finalSamples,
      waveformBase64: waveform.waveformBase64,
      previewBars: waveform.previewBars,
      opusPackets: encodedPackets,
      rmsWindows
    };
  }

  async function convertArrayBufferToVoiceMessage(arrayBuffer) {
    const decodeCtx = new AudioContext();
    let decoded;
    try {
      decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
    } finally {
      await decodeCtx.close().catch(() => {});
    }

    if (decoded.duration < 0.2) {
      throw new Error("Audio clip is too short (minimum 0.2s).");
    }

    let pcm;
    if (decoded.sampleRate === TARGET_RATE && decoded.numberOfChannels === 1) {
      pcm = decoded.getChannelData(0);
    } else {
      const targetLength = Math.ceil(decoded.duration * TARGET_RATE);
      const offline = new OfflineAudioContext(1, targetLength, TARGET_RATE);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      pcm = rendered.getChannelData(0);
    }

    return encode48kPcmToVoiceMessage(pcm);
  }

  // Real-time streaming raw PCM -> Opus -> Ogg encoder for ANY mic sample rate
  function createLiveRecorderEncoder(inputSampleRate = TARGET_RATE) {
    const isNative48k = inputSampleRate === TARGET_RATE;
    const resampleRatio = inputSampleRate / TARGET_RATE;
    let resamplePos = 0;
    let prevSample = 0;

    const rawFallbackChunks = [];
    let totalSamples = 0;

    // Accumulate 80ms RMS windows for lightweight waveform generation
    const rmsWindows = [];
    let winSumSq = 0;
    let winCount = 0;
    const winTarget = Math.max(1, Math.round(inputSampleRate * 0.08));

    // Live 48kHz Opus encoder + incremental Ogg page muxer (zero post-stop lag)
    let encoder = null;
    const batchLen = 4800; // 100ms (5 x 960 Opus frames)
    const batchBuf = new Float32Array(batchLen);
    let batchFill = 0;
    let encodedOffset = 0;

    const PACKETS_PER_PAGE = 25;
    const oggSerial = (Math.random() * 0xffffffff) >>> 0;
    const oggPages = [];
    let oggTotalBytes = 0;
    let oggSeq = 0;
    let oggGranulePos = 0;
    let prevPageGranulePos = 0;
    const pendingPagePackets = [];
    const encodedPackets = [];

    function flushOggPage(isEos = false, eosGranulePos = null) {
      if (pendingPagePackets.length === 0) return prevPageGranulePos;
      const finalGranule =
        isEos &&
        eosGranulePos > prevPageGranulePos &&
        eosGranulePos <= oggGranulePos
          ? eosGranulePos
          : oggGranulePos;
      const page = buildOggPage(pendingPagePackets, {
        serial: oggSerial,
        seq: oggSeq++,
        granulePos: finalGranule,
        eos: isEos
      });
      oggPages.push(page);
      oggTotalBytes += page.length;
      prevPageGranulePos = finalGranule;
      pendingPagePackets.length = 0;
      return finalGranule;
    }

    if (typeof AudioEncoder !== "undefined") {
      const headPage = buildOggPage([buildOpusHead(1, TARGET_RATE)], {
        serial: oggSerial,
        seq: oggSeq++,
        granulePos: 0,
        bos: true
      });
      const tagsPage = buildOggPage([buildOpusTags()], {
        serial: oggSerial,
        seq: oggSeq++,
        granulePos: 0
      });
      oggPages.push(headPage, tagsPage);
      oggTotalBytes = headPage.length + tagsPage.length;

      encoder = new AudioEncoder({
        output: (chunk) => {
          const buf = new Uint8Array(chunk.byteLength);
          chunk.copyTo(buf);
          const samples = Math.round(((chunk.duration || 20000) / 1_000_000) * TARGET_RATE);
          // Keep at least 1 packet buffered so finish() can stamp EOS on the final page
          if (pendingPagePackets.length >= PACKETS_PER_PAGE) {
            flushOggPage(false);
          }
          oggGranulePos += samples;
          pendingPagePackets.push(buf);
          encodedPackets.push({ data: buf, samples });
        },
        error: (err) => console.error("[DVM] Live AudioEncoder error:", err)
      });
      encoder.configure({
        codec: "opus",
        sampleRate: TARGET_RATE,
        numberOfChannels: 1,
        bitrate: OPUS_BITRATE,
        bitrateMode: "variable",
        opus: { application: "audio", frameDuration: 20000 }
      });
    }

    function encodeBatch(samplesFloat32, frameCount) {
      const audioData = new AudioData({
        format: "f32-planar",
        sampleRate: TARGET_RATE,
        numberOfFrames: frameCount,
        numberOfChannels: 1,
        timestamp: Math.round((encodedOffset / TARGET_RATE) * 1_000_000),
        data: samplesFloat32
      });
      encoder.encode(audioData);
      audioData.close();
      encodedOffset += frameCount;
    }

    function pushSamples(float32Mono) {
      const len = float32Mono.length;
      if (len === 0) return;
      totalSamples += len;

      // Stride by 4 for lightweight RMS windowing
      for (let i = 0; i < len; i += 4) {
        const s = float32Mono[i];
        winSumSq += s * s;
        winCount += 4;
        if (winCount >= winTarget) {
          rmsWindows.push(Math.sqrt(winSumSq / Math.max(1, winCount / 4)));
          winSumSq = 0;
          winCount = 0;
        }
      }

      if (!encoder) {
        rawFallbackChunks.push(float32Mono.slice());
        return;
      }

      if (isNative48k) {
        let idx = 0;
        while (idx < len) {
          const space = batchLen - batchFill;
          const take = Math.min(space, len - idx);
          batchBuf.set(float32Mono.subarray(idx, idx + take), batchFill);
          batchFill += take;
          idx += take;

          if (batchFill === batchLen) {
            encodeBatch(batchBuf.slice(), batchLen);
            batchFill = 0;
          }
        }
      } else {
        // Real-time linear resampling into 48kHz batches (eliminates OfflineAudioContext lag on Stop)
        while (resamplePos < len - 1) {
          const i0 = Math.floor(resamplePos);
          const frac = resamplePos - i0;
          const s0 = i0 < 0 ? prevSample : float32Mono[i0];
          const s1 = float32Mono[i0 + 1];
          batchBuf[batchFill++] = s0 + (s1 - s0) * frac;
          if (batchFill === batchLen) {
            encodeBatch(batchBuf.slice(), batchLen);
            batchFill = 0;
          }
          resamplePos += resampleRatio;
        }
        prevSample = float32Mono[len - 1];
        resamplePos -= len;
      }
    }

    function buildWaveformFromWindows(durationSecs) {
      if (winCount > 0) {
        rmsWindows.push(Math.sqrt(winSumSq / Math.max(1, winCount / 4)));
        winSumSq = 0;
        winCount = 0;
      }
      return buildWaveformFromRmsWindows(rmsWindows, durationSecs);
    }

    function getDurationSecs() {
      if (encoder) {
        return (encodedOffset + batchFill) / TARGET_RATE;
      }
      return totalSamples / inputSampleRate;
    }

    async function finish() {
      const exactSamples48k = encoder
        ? encodedOffset + batchFill
        : Math.round((totalSamples / inputSampleRate) * TARGET_RATE);
      const durationSecs = Number((exactSamples48k / TARGET_RATE).toFixed(3));
      if (durationSecs < 0.2) {
        if (encoder) {
          try { encoder.close(); } catch {}
        }
        throw new Error("Recording is too short (minimum 0.2s).");
      }

      const waveform = buildWaveformFromWindows(durationSecs);

      if (encoder) {
        if (batchFill > 0) {
          const paddedLen = Math.ceil(batchFill / 960) * 960;
          const tail = new Float32Array(paddedLen);
          tail.set(batchBuf.subarray(0, batchFill));
          encodeBatch(tail, paddedLen);
          batchFill = 0;
        }
        await encoder.flush();
        encoder.close();

        const finalGranulePos = flushOggPage(true, exactSamples48k);

        if (oggPages.length <= 2) {
          throw new Error("Opus encoder produced no audio frames.");
        }

        const oggBytes = new Uint8Array(oggTotalBytes);
        let pos = 0;
        for (let i = 0; i < oggPages.length; i++) {
          oggBytes.set(oggPages[i], pos);
          pos += oggPages[i].length;
        }

        const finalSamples = finalGranulePos > 0 ? finalGranulePos : oggGranulePos;
        const exactDurationSecs = finalSamples > 0
          ? finalSamples / TARGET_RATE
          : durationSecs;

        return {
          oggBytes,
          durationSecs: exactDurationSecs,
          exactSamples: finalSamples,
          waveformBase64: waveform.waveformBase64,
          previewBars: waveform.previewBars,
          opusPackets: encodedPackets,
          rmsWindows: rmsWindows.slice()
        };
      }

      // Fallback when AudioEncoder is unavailable
      const merged = new Float32Array(totalSamples);
      let pos = 0;
      for (const c of rawFallbackChunks) {
        merged.set(c, pos);
        pos += c.length;
      }

      const targetLength = Math.ceil((totalSamples / inputSampleRate) * TARGET_RATE);
      const offline = new OfflineAudioContext(1, targetLength, TARGET_RATE);
      const buf = offline.createBuffer(1, totalSamples, inputSampleRate);
      buf.copyToChannel(merged, 0);
      const src = offline.createBufferSource();
      src.buffer = buf;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      return encode48kPcmToVoiceMessage(rendered.getChannelData(0), waveform, rmsWindows.slice());
    }

    function abort() {
      if (encoder) {
        try { encoder.close(); } catch {}
      }
      rawFallbackChunks.length = 0;
      oggPages.length = 0;
      pendingPagePackets.length = 0;
      encodedPackets.length = 0;
    }

    return { pushSamples, getDurationSecs, finish, abort };
  }

  function concatVoiceMessages(segments) {
    if (!Array.isArray(segments) || segments.length === 0) {
      throw new Error("No recorded segments to combine.");
    }
    if (segments.length === 1) {
      return segments[0];
    }

    const allPackets = [];
    const allRms = [];
    let totalPacketSamples = 0;
    let totalExactSamples = 0;

    for (const seg of segments) {
      let segPacketSamples = 0;
      if (Array.isArray(seg.opusPackets)) {
        for (let i = 0; i < seg.opusPackets.length; i++) {
          const pkt = seg.opusPackets[i];
          allPackets.push(pkt);
          segPacketSamples += pkt.samples;
        }
      }
      totalPacketSamples += segPacketSamples;
      totalExactSamples += seg.exactSamples > 0 ? seg.exactSamples : segPacketSamples;
      if (Array.isArray(seg.rmsWindows)) {
        for (let i = 0; i < seg.rmsWindows.length; i++) {
          allRms.push(seg.rmsWindows[i]);
        }
      }
    }

    if (allPackets.length === 0) {
      throw new Error("No audio frames available to combine.");
    }

    const targetSamples = Math.min(totalExactSamples, totalPacketSamples) || totalPacketSamples;
    const muxed = muxOpusPacketsToOgg(allPackets, targetSamples);
    const finalSamples = muxed.finalSamples > 0 ? muxed.finalSamples : targetSamples;
    const exactDurationSecs = finalSamples / TARGET_RATE;
    const waveform = buildWaveformFromRmsWindows(allRms, exactDurationSecs);

    return {
      oggBytes: muxed.oggBytes,
      durationSecs: exactDurationSecs,
      exactSamples: finalSamples,
      waveformBase64: waveform.waveformBase64,
      previewBars: waveform.previewBars,
      opusPackets: allPackets,
      rmsWindows: allRms
    };
  }

  return {
    convertArrayBufferToVoiceMessage,
    createLiveRecorderEncoder,
    concatVoiceMessages
  };
})();
