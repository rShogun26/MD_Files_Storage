(() => {
  if (document.getElementById("dvm-modal-backdrop")) return;

  // Raw capture state
  let recStream = null;
  let recReader = null;
  let recPumpPromise = null;
  let keepAliveCtx = null;
  let keepAliveSrc = null;
  let fallbackCtx = null;
  let fallbackNode = null;
  let liveEncoder = null;

  let isRecording = false;
  let isPaused = false;
  let isPreparing = false;
  let uploadBatchSeq = 0;
  let fileDragDepth = 0;
  let recordingMode = "new"; // "new" | "continue"
  let recordingPriorSecs = 0;
  let latestRawLevel = 0;
  let pendingPeakLevel = 0;
  let smoothedLevel = 0;

  // Lightweight 60fps ring-buffer canvas state (zero per-frame allocations)
  const RING_CAP = 96;
  const scrollRing = new Float32Array(RING_CAP);
  let ringHead = 0;
  let animFrameId = null;
  let lastFrameAt = 0;
  let lastPlaybackDrawAt = 0;
  let scrollAccumMs = 0;
  let lastShownTimeStr = "";

  // Cached canvas dimensions (avoids per-frame getBoundingClientRect reflows)
  let canvasCtx = null;
  let canvasW = 0;
  let canvasH = 0;

  // Batch queue of ready voice messages:
  // [{ id, label, oggBytes, durationSecs, exactSamples, waveformBase64, previewBars, opusPackets, rmsWindows, previewUrl }]
  let queuedVoices = [];
  let voiceItemSeq = 0;
  let draggedVoiceId = null;
  let activePreviewId = null;
  let previewAudio = null;
  let activeReply = null; // { messageId, channelId, guildId, authorName, contentPreview, mentionAuthor }
  let exitWarningOpen = false;

  const naturalFileCollator = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: "base"
  });

  const backdrop = document.createElement("div");
  backdrop.id = "dvm-modal-backdrop";
  backdrop.innerHTML = `
    <div id="dvm-modal" role="dialog" aria-label="Record Voice Message">
      <div class="dvm-modal-top">
        <h2 class="dvm-modal-title">RECORD VOICE MESSAGE</h2>
        <button class="dvm-modal-close" id="dvm-close-x" title="Close">&times;</button>
      </div>

      <div class="dvm-modal-content">
        <div class="dvm-reply-banner" id="dvm-reply-banner" aria-live="polite">
          <div class="dvm-reply-info">
            <span class="dvm-reply-label">Replying to <strong class="dvm-reply-author" id="dvm-reply-author"></strong></span>
            <span class="dvm-reply-snippet" id="dvm-reply-snippet"></span>
          </div>
          <button type="button" class="dvm-reply-cancel" id="dvm-reply-cancel" title="Cancel reply" aria-label="Cancel reply">&times;</button>
        </div>

        <div class="dvm-top-actions">
          <button class="dvm-btn" id="dvm-rec-btn">Start recording</button>
          <button class="dvm-btn continue" id="dvm-continue-btn" style="display:none;">Continue recording</button>
          <button class="dvm-btn pause" id="dvm-pause-btn" style="display:none;">Pause</button>
          <button class="dvm-btn" id="dvm-upload-btn">Upload File(s)</button>
          <input type="file" id="dvm-file-input" accept="audio/*" multiple style="display:none" />
        </div>

        <div class="dvm-preview-header">
          <p class="dvm-preview-label">PREVIEW</p>
          <span class="dvm-preview-count" id="dvm-preview-count"></span>
        </div>

        <div class="dvm-preview-list" id="dvm-preview-list"></div>

        <div class="dvm-preview-pill" id="dvm-live-pill">
          <button class="dvm-play-circle" id="dvm-play-btn" disabled>&#9654;</button>
          <span class="dvm-rec-dot" id="dvm-rec-dot"></span>
          <span class="dvm-time" id="dvm-time">0:00</span>
          <canvas class="dvm-wave-canvas" id="dvm-wave-canvas"></canvas>
        </div>

        <div class="dvm-status-msg info" id="dvm-status-msg"></div>
      </div>

      <div class="dvm-modal-footer">
        <button type="button" class="dvm-btn reset" id="dvm-reset-btn" style="display:none;">Reset</button>
        <button class="dvm-btn" id="dvm-send-btn" disabled>Send</button>
      </div>

      <div class="dvm-drop-overlay" id="dvm-drop-overlay" aria-hidden="true">
        <div class="dvm-drop-box">
          <svg class="dvm-drop-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/>
          </svg>
          <div class="dvm-drop-title">Drop audio file(s) to upload</div>
          <div class="dvm-drop-sub">Multiple files are queued in natural filename order</div>
        </div>
      </div>

      <div class="dvm-exit-warning-overlay" id="dvm-exit-warning" role="alertdialog" aria-modal="true" aria-labelledby="dvm-exit-warning-title">
        <div class="dvm-exit-warning-card">
          <h3 class="dvm-exit-warning-title" id="dvm-exit-warning-title">Discard recorded audio?</h3>
          <p class="dvm-exit-warning-text">Your recorded voice message will be lost if you exit. Press <kbd class="dvm-kbd">Esc</kbd> again to discard and close.</p>
          <div class="dvm-exit-warning-actions">
            <button type="button" class="dvm-btn secondary" id="dvm-exit-keep-btn">Keep recording</button>
            <button type="button" class="dvm-btn danger" id="dvm-exit-discard-btn">Discard &amp; close</button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const replyBanner = backdrop.querySelector("#dvm-reply-banner");
  const replyAuthorEl = backdrop.querySelector("#dvm-reply-author");
  const replySnippetEl = backdrop.querySelector("#dvm-reply-snippet");
  const replyCancelBtn = backdrop.querySelector("#dvm-reply-cancel");
  const dropOverlayEl = backdrop.querySelector("#dvm-drop-overlay");
  const exitWarningEl = backdrop.querySelector("#dvm-exit-warning");
  const exitKeepBtn = backdrop.querySelector("#dvm-exit-keep-btn");
  const exitDiscardBtn = backdrop.querySelector("#dvm-exit-discard-btn");
  const recBtn = backdrop.querySelector("#dvm-rec-btn");
  const continueBtn = backdrop.querySelector("#dvm-continue-btn");
  const pauseBtn = backdrop.querySelector("#dvm-pause-btn");
  const uploadBtn = backdrop.querySelector("#dvm-upload-btn");
  const fileInput = backdrop.querySelector("#dvm-file-input");
  const previewCountEl = backdrop.querySelector("#dvm-preview-count");
  const previewListEl = backdrop.querySelector("#dvm-preview-list");
  const livePillEl = backdrop.querySelector("#dvm-live-pill");
  const playBtn = backdrop.querySelector("#dvm-play-btn");
  const recDot = backdrop.querySelector("#dvm-rec-dot");
  const timeEl = backdrop.querySelector("#dvm-time");
  const waveCanvas = backdrop.querySelector("#dvm-wave-canvas");
  const resetBtn = backdrop.querySelector("#dvm-reset-btn");
  const sendBtn = backdrop.querySelector("#dvm-send-btn");
  const statusEl = backdrop.querySelector("#dvm-status-msg");

  function formatTime(secs) {
    const s = Math.max(0, Math.floor(secs));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    return `${m}:${String(rem).padStart(2, "0")}`;
  }

  function formatVoiceDuration(secs) {
    const n = Number(secs);
    if (!Number.isFinite(n) || n <= 0) return "0:00";
    // Match Discord's native voice player rounding (Math.ceil on the Ogg duration)
    const s = Math.max(1, Math.ceil(n));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
    return `${m}:${String(rem).padStart(2, "0")}`;
  }

  function setTimeDisplay(secs) {
    const str = formatTime(secs);
    if (str !== lastShownTimeStr) {
      lastShownTimeStr = str;
      timeEl.textContent = str;
    }
  }

  function setDurationDisplay(secs) {
    const str = formatVoiceDuration(secs);
    if (str !== lastShownTimeStr) {
      lastShownTimeStr = str;
      timeEl.textContent = str;
    }
  }

  function getElapsedSeconds() {
    const capturedSecs = liveEncoder ? liveEncoder.getDurationSecs() : 0;
    return recordingPriorSecs + capturedSecs;
  }

  function setStatus(text, isError = false) {
    statusEl.textContent = text || "";
    statusEl.className = "dvm-status-msg" + (isError ? "" : " info");
  }

  function measureCanvas() {
    const rect = waveCanvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const w = Math.round(rect.width);
    const h = Math.max(24, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);

    if (waveCanvas.width !== targetW || waveCanvas.height !== targetH) {
      waveCanvas.width = targetW;
      waveCanvas.height = targetH;
    }
    canvasW = w;
    canvasH = h;
    canvasCtx = waveCanvas.getContext("2d");
    canvasCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWaveformOnCanvas(targetCanvas, bars = [], progress = 0) {
    const rect = targetCanvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    if (w <= 0) return;
    const h = Math.max(24, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (targetCanvas.width !== targetW || targetCanvas.height !== targetH) {
      targetCanvas.width = targetW;
      targetCanvas.height = targetH;
    }
    const ctx = targetCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    const barWidth = 3;
    const pitch = 6.5;
    const count = Math.max(10, Math.floor(w / pitch));
    const maxHalfSpan = (h - 6) / 2;

    ctx.lineCap = "round";
    ctx.lineWidth = barWidth;

    if (!bars || bars.length === 0) {
      ctx.strokeStyle = "#4e5058";
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = i * pitch + barWidth / 2;
        ctx.moveTo(x, cy);
        ctx.lineTo(x, cy);
      }
      ctx.stroke();
      return;
    }

    const splitIdx = Math.floor(progress * count);

    ctx.strokeStyle = "#9aa4ff";
    ctx.beginPath();
    for (let i = splitIdx; i < count; i++) {
      const idx = Math.min(bars.length - 1, Math.floor((i / count) * bars.length));
      const amp = bars[idx] / 255;
      const halfSpan = amp * maxHalfSpan;
      const x = i * pitch + barWidth / 2;
      ctx.moveTo(x, cy - halfSpan);
      ctx.lineTo(x, cy + halfSpan);
    }
    ctx.stroke();

    if (splitIdx > 0) {
      ctx.strokeStyle = "#5865f2";
      ctx.beginPath();
      for (let i = 0; i < splitIdx && i < count; i++) {
        const idx = Math.min(bars.length - 1, Math.floor((i / count) * bars.length));
        const amp = bars[idx] / 255;
        const halfSpan = amp * maxHalfSpan;
        const x = i * pitch + barWidth / 2;
        ctx.moveTo(x, cy - halfSpan);
        ctx.lineTo(x, cy + halfSpan);
      }
      ctx.stroke();
    }
  }

  function drawStaticWaveform(bars = [], progress = 0) {
    if (!canvasCtx || canvasW === 0) measureCanvas();
    if (!canvasCtx || canvasW === 0) return;
    drawWaveformOnCanvas(waveCanvas, bars, progress);
  }

  function drawScrollingLiveWaveform(now) {
    if (!canvasCtx || canvasW === 0) measureCanvas();
    if (!canvasCtx || canvasW === 0) return;

    const ctx = canvasCtx;
    const w = canvasW;
    const h = canvasH;
    const cy = h / 2;

    const barWidth = 3;
    const pitch = 6.5;
    const visibleCount = Math.min(RING_CAP - 1, Math.ceil(w / pitch) + 2);
    const stepMs = 58; // Smooth gentle scroll pace
    const maxHalfSpan = (h - 6) / 2;

    if (!isPaused) {
      const dt = lastFrameAt > 0 ? Math.min(50, Math.max(0, now - lastFrameAt)) : 16.67;
      lastFrameAt = now;

      // Time-independent exponential smoothing (fluid attack & soft decay)
      const target = Math.max(latestRawLevel, pendingPeakLevel * 0.85);
      const tau = target > smoothedLevel ? 45 : 130;
      smoothedLevel += (target - smoothedLevel) * (1 - Math.exp(-dt / tau));

      scrollAccumMs += dt;
      let pushed = false;
      while (scrollAccumMs >= stepMs) {
        const prev1 = scrollRing[(ringHead - 1 + RING_CAP) % RING_CAP];
        const prev2 = scrollRing[(ringHead - 2 + RING_CAP) % RING_CAP];
        // 3-tap low-pass blend so adjacent bars flow smoothly without jagged spikes
        const nextVal = smoothedLevel * 0.52 + prev1 * 0.34 + prev2 * 0.14;
        scrollRing[ringHead] = nextVal;
        ringHead = (ringHead + 1) % RING_CAP;
        scrollAccumMs -= stepMs;
        pushed = true;
      }
      if (pushed) {
        pendingPeakLevel = latestRawLevel;
      }
    }

    const offsetPx = (scrollAccumMs / stepMs) * pitch;

    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineWidth = barWidth;
    ctx.strokeStyle = isPaused ? "#f0b232" : "#9aa4ff";
    ctx.beginPath();

    const baseIdx = ringHead - visibleCount + RING_CAP * 2;
    for (let slot = 0; slot < visibleCount; slot++) {
      const x = slot * pitch - offsetPx + barWidth / 2;
      if (x < -barWidth || x > w + barWidth) continue;

      const halfSpan = scrollRing[(baseIdx + slot) % RING_CAP] * maxHalfSpan;
      ctx.moveTo(x, cy - halfSpan);
      ctx.lineTo(x, cy + halfSpan);
    }
    ctx.stroke();
  }

  function startAnimationLoop() {
    cancelAnimationLoop();
    lastFrameAt = performance.now();
    lastPlaybackDrawAt = 0;

    function frame(now) {
      if (isRecording) {
        // Stop rAF completely when paused or tab is hidden (0% idle CPU)
        if (isPaused || document.hidden) {
          animFrameId = null;
          return;
        }
        // Run at native 60fps (cap 120Hz/144Hz displays to ~60-72fps to save power)
        if (now - lastFrameAt >= 14) {
          setTimeDisplay(getElapsedSeconds());
          drawScrollingLiveWaveform(now);
        }
        animFrameId = requestAnimationFrame(frame);
      } else if (previewAudio && !previewAudio.paused && activePreviewId !== null) {
        if (now - lastPlaybackDrawAt >= 32) {
          lastPlaybackDrawAt = now;
          const item = queuedVoices.find((v) => v.id === activePreviewId);
          if (item) {
            const dur = previewAudio.duration || item.durationSecs || 1;
            const progress = Math.min(1, previewAudio.currentTime / dur);
            const row = previewListEl.querySelector(`[data-voice-id="${item.id}"]`);
            if (row) {
              const rowTime = row.querySelector(".dvm-time");
              const rowCanvas = row.querySelector(".dvm-wave-canvas");
              if (rowTime) rowTime.textContent = formatTime(previewAudio.currentTime);
              if (rowCanvas) drawWaveformOnCanvas(rowCanvas, item.previewBars, progress);
            }
          }
        }
        animFrameId = requestAnimationFrame(frame);
      } else {
        animFrameId = null;
      }
    }

    animFrameId = requestAnimationFrame(frame);
  }

  function cancelAnimationLoop() {
    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  function stopPreviewPlayback(resetRow = true) {
    if (!isRecording) cancelAnimationLoop();
    const prevId = activePreviewId;
    if (previewAudio) {
      previewAudio.pause();
      previewAudio = null;
    }
    activePreviewId = null;
    if (resetRow && prevId !== null) {
      const item = queuedVoices.find((v) => v.id === prevId);
      const row = previewListEl.querySelector(`[data-voice-id="${prevId}"]`);
      if (item && row) {
        const rowPlay = row.querySelector(".dvm-play-circle");
        const rowTime = row.querySelector(".dvm-time");
        const rowCanvas = row.querySelector(".dvm-wave-canvas");
        if (rowPlay) rowPlay.innerHTML = "&#9654;";
        if (rowTime) rowTime.textContent = formatVoiceDuration(item.durationSecs);
        if (rowCanvas) drawWaveformOnCanvas(rowCanvas, item.previewBars, 0);
      }
    }
  }

  function renderPreviewList() {
    previewListEl.innerHTML = "";
    const count = queuedVoices.length;

    if (count > 1) {
      previewCountEl.textContent = `${count} AUDIOS`;
    } else if (count === 1) {
      previewCountEl.textContent = "1 AUDIO";
    } else {
      previewCountEl.textContent = "";
    }

    const showLivePill = isRecording || count === 0;
    livePillEl.style.display = showLivePill ? "flex" : "none";

    for (let i = 0; i < count; i++) {
      const item = queuedVoices[i];
      const itemWrap = document.createElement("div");
      itemWrap.className = "dvm-preview-item";

      if (item.label) {
        const nameEl = document.createElement("div");
        nameEl.className = "dvm-item-name";
        nameEl.textContent = item.label;
        nameEl.title = item.label;
        itemWrap.appendChild(nameEl);
      }

      const row = document.createElement("div");
      row.className = "dvm-preview-pill";
      row.dataset.voiceId = String(item.id);

      if (count > 1) {
        row.classList.toggle("draggable", !isRecording);
        row.draggable = !isRecording;

        row.addEventListener("dragstart", (e) => {
          if (isRecording) {
            e.preventDefault();
            return;
          }
          hideExitWarning();
          draggedVoiceId = item.id;
          row.classList.add("dragging");
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", String(item.id));
          }
        });

        row.addEventListener("dragover", (e) => {
          if (draggedVoiceId === null || draggedVoiceId === item.id || isRecording) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
          row.classList.add("drag-over");
        });

        row.addEventListener("dragleave", () => {
          row.classList.remove("drag-over");
        });

        row.addEventListener("drop", (e) => {
          e.preventDefault();
          row.classList.remove("drag-over");
          if (draggedVoiceId === null || draggedVoiceId === item.id || isRecording) return;
          const fromIdx = queuedVoices.findIndex((v) => v.id === draggedVoiceId);
          const toIdx = queuedVoices.findIndex((v) => v.id === item.id);
          draggedVoiceId = null;
          if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
            reorderQueuedVoice(fromIdx, toIdx);
          }
        });

        row.addEventListener("dragend", () => {
          draggedVoiceId = null;
          row.classList.remove("dragging");
          previewListEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
        });

        const idxEl = document.createElement("span");
        idxEl.className = "dvm-item-idx";
        idxEl.textContent = String(i + 1);
        idxEl.title = "Drag to reorder";
        row.appendChild(idxEl);
      }

      const rowPlayBtn = document.createElement("button");
      rowPlayBtn.type = "button";
      rowPlayBtn.className = "dvm-play-circle";
      rowPlayBtn.innerHTML = activePreviewId === item.id && previewAudio && !previewAudio.paused
        ? "&#10074;&#10074;"
        : "&#9654;";
      rowPlayBtn.disabled = isRecording;
      rowPlayBtn.setAttribute("aria-label", `Play voice message ${i + 1}`);
      rowPlayBtn.addEventListener("click", () => togglePreviewItemPlayback(item.id));
      row.appendChild(rowPlayBtn);

      const rowTimeEl = document.createElement("span");
      rowTimeEl.className = "dvm-time";
      rowTimeEl.textContent = formatVoiceDuration(item.durationSecs);
      row.appendChild(rowTimeEl);

      const rowCanvas = document.createElement("canvas");
      rowCanvas.className = "dvm-wave-canvas";
      rowCanvas.addEventListener("click", (e) => scrubPreviewItem(item.id, rowCanvas, e));
      row.appendChild(rowCanvas);

      if (count > 1) {
        const reorderWrap = document.createElement("div");
        reorderWrap.className = "dvm-reorder-controls";

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "dvm-reorder-btn";
        upBtn.title = "Move up";
        upBtn.setAttribute("aria-label", `Move voice message ${i + 1} up`);
        upBtn.innerHTML = "&#9650;";
        upBtn.disabled = isRecording || i === 0;
        upBtn.addEventListener("click", () => reorderQueuedVoice(i, i - 1));

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "dvm-reorder-btn";
        downBtn.title = "Move down";
        downBtn.setAttribute("aria-label", `Move voice message ${i + 1} down`);
        downBtn.innerHTML = "&#9660;";
        downBtn.disabled = isRecording || i === count - 1;
        downBtn.addEventListener("click", () => reorderQueuedVoice(i, i + 1));

        reorderWrap.appendChild(upBtn);
        reorderWrap.appendChild(downBtn);
        row.appendChild(reorderWrap);
      }

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "dvm-item-remove";
      removeBtn.title = "Remove audio";
      removeBtn.setAttribute("aria-label", `Remove voice message ${i + 1}`);
      removeBtn.innerHTML = "&times;";
      removeBtn.disabled = isRecording;
      removeBtn.addEventListener("click", () => removeQueuedVoice(item.id));
      row.appendChild(removeBtn);

      itemWrap.appendChild(row);
      previewListEl.appendChild(itemWrap);
    }

    if (backdrop.classList.contains("open")) {
      requestAnimationFrame(() => {
        for (const item of queuedVoices) {
          const rowCanvas = previewListEl.querySelector(
            `[data-voice-id="${item.id}"] .dvm-wave-canvas`
          );
          if (rowCanvas) drawWaveformOnCanvas(rowCanvas, item.previewBars, 0);
        }
        if (showLivePill && !isRecording) {
          measureCanvas();
          drawStaticWaveform([]);
        }
      });
    }

    updateActionButtonsState();
  }

  function updateActionButtonsState() {
    const count = queuedVoices.length;
    const hasAudio = count > 0;

    continueBtn.style.display = hasAudio && !isRecording ? "inline-block" : "none";
    resetBtn.style.display = hasAudio && !isRecording ? "inline-block" : "none";
    recBtn.disabled = isPreparing;
    continueBtn.disabled = isPreparing;
    uploadBtn.disabled = isRecording || isPreparing;
    resetBtn.disabled = isPreparing;
    sendBtn.disabled = !hasAudio || isRecording || isPreparing;
    sendBtn.textContent = count > 1 ? `Send (${count})` : "Send";
  }

  function togglePreviewItemPlayback(voiceId) {
    hideExitWarning();
    if (isRecording) return;
    const item = queuedVoices.find((v) => v.id === voiceId);
    if (!item?.previewUrl) return;

    const row = previewListEl.querySelector(`[data-voice-id="${voiceId}"]`);
    const rowPlay = row?.querySelector(".dvm-play-circle");

    if (activePreviewId === voiceId && previewAudio && !previewAudio.paused) {
      previewAudio.pause();
      if (rowPlay) rowPlay.innerHTML = "&#9654;";
      cancelAnimationLoop();
      return;
    }

    if (activePreviewId !== voiceId) {
      stopPreviewPlayback(true);
      activePreviewId = voiceId;
      previewAudio = new Audio(item.previewUrl);
      previewAudio.onended = () => {
        stopPreviewPlayback(true);
      };
    }

    previewAudio.play();
    if (rowPlay) rowPlay.innerHTML = "&#10074;&#10074;";
    startAnimationLoop();
  }

  function scrubPreviewItem(voiceId, targetCanvas, e) {
    hideExitWarning();
    if (isRecording) return;
    const item = queuedVoices.find((v) => v.id === voiceId);
    if (!item?.previewUrl) return;

    const rect = targetCanvas.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));

    if (activePreviewId !== voiceId || !previewAudio) {
      stopPreviewPlayback(true);
      activePreviewId = voiceId;
      previewAudio = new Audio(item.previewUrl);
      previewAudio.onended = () => {
        stopPreviewPlayback(true);
      };
    }

    const dur = previewAudio.duration || item.durationSecs;
    previewAudio.currentTime = frac * dur;
    const row = previewListEl.querySelector(`[data-voice-id="${voiceId}"]`);
    const rowTime = row?.querySelector(".dvm-time");
    if (rowTime) rowTime.textContent = formatTime(previewAudio.currentTime);
    drawWaveformOnCanvas(targetCanvas, item.previewBars, frac);
  }

  function reorderQueuedVoice(fromIdx, toIdx) {
    hideExitWarning();
    if (isRecording) return;
    if (
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= queuedVoices.length ||
      toIdx >= queuedVoices.length ||
      fromIdx === toIdx
    ) {
      return;
    }
    const [moved] = queuedVoices.splice(fromIdx, 1);
    queuedVoices.splice(toIdx, 0, moved);
    renderPreviewList();
  }

  function removeQueuedVoice(voiceId) {
    hideExitWarning();
    if (isRecording) return;
    if (activePreviewId === voiceId) {
      stopPreviewPlayback(false);
    }
    const idx = queuedVoices.findIndex((v) => v.id === voiceId);
    if (idx === -1) return;
    const [removed] = queuedVoices.splice(idx, 1);
    if (removed?.previewUrl) {
      URL.revokeObjectURL(removed.previewUrl);
    }
    renderPreviewList();
  }

  function clearAllQueuedVoices() {
    stopPreviewPlayback(false);
    for (const item of queuedVoices) {
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    }
    queuedVoices = [];
    setTimeDisplay(0);
    renderPreviewList();
  }

  function addQueuedVoice(voiceObj, label = "") {
    const blob = new Blob([voiceObj.oggBytes], { type: "audio/ogg" });
    const previewUrl = URL.createObjectURL(blob);
    queuedVoices.push({
      ...voiceObj,
      id: ++voiceItemSeq,
      label,
      previewUrl
    });
    renderPreviewList();
    previewListEl.scrollTop = previewListEl.scrollHeight;
  }

  function replaceLastQueuedVoice(voiceObj, label = "") {
    const last = queuedVoices[queuedVoices.length - 1];
    if (!last) {
      addQueuedVoice(voiceObj, label);
      return;
    }
    if (activePreviewId === last.id) {
      stopPreviewPlayback(false);
    }
    if (last.previewUrl) {
      URL.revokeObjectURL(last.previewUrl);
    }
    const blob = new Blob([voiceObj.oggBytes], { type: "audio/ogg" });
    const previewUrl = URL.createObjectURL(blob);
    queuedVoices[queuedVoices.length - 1] = {
      ...voiceObj,
      id: last.id,
      label: label || last.label || "",
      previewUrl
    };
    renderPreviewList();
    previewListEl.scrollTop = previewListEl.scrollHeight;
  }

  function sortFilesNaturally(files) {
    if (files.length <= 1) return files;
    return files.slice().sort((a, b) => {
      const byName = naturalFileCollator.compare(a.name || "", b.name || "");
      if (byName !== 0) return byName;
      return (a.lastModified || 0) - (b.lastModified || 0);
    });
  }

  async function prepareFilesInOrder(fileList) {
    const rawFiles = Array.from(fileList || []);
    if (rawFiles.length === 0) return;

    const files = sortFilesNaturally(rawFiles);

    hideExitWarning();
    const myBatchSeq = ++uploadBatchSeq;
    isPreparing = true;
    updateActionButtonsState();

    const errors = [];
    try {
      for (let i = 0; i < files.length; i++) {
        if (myBatchSeq !== uploadBatchSeq || !backdrop.classList.contains("open")) {
          return;
        }
        const file = files[i];
        const prefix = files.length > 1 ? `(${i + 1}/${files.length}) ` : "";
        setStatus(`Preparing ${prefix}${file.name}...`);
        try {
          const buf = await file.arrayBuffer();
          if (myBatchSeq !== uploadBatchSeq || !backdrop.classList.contains("open")) {
            return;
          }
          const result = await window.DvmAudio.convertArrayBufferToVoiceMessage(buf);
          if (myBatchSeq !== uploadBatchSeq || !backdrop.classList.contains("open")) {
            return;
          }
          addQueuedVoice(result, file.name);
        } catch (err) {
          errors.push(`${file.name}: ${err.message}`);
        }
      }
    } finally {
      if (myBatchSeq === uploadBatchSeq) {
        isPreparing = false;
        updateActionButtonsState();
      }
    }

    if (myBatchSeq !== uploadBatchSeq || !backdrop.classList.contains("open")) {
      return;
    }

    if (errors.length > 0) {
      setStatus(errors.join(" | "), true);
    } else {
      setStatus("");
    }
  }

  function extractMonoFloat32(audioData) {
    const frames = audioData.numberOfFrames;
    const channels = audioData.numberOfChannels || 1;
    const ch0 = new Float32Array(frames);
    audioData.copyTo(ch0, { planeIndex: 0, format: "f32-planar" });

    if (channels > 1) {
      const ch1 = new Float32Array(frames);
      audioData.copyTo(ch1, { planeIndex: 1, format: "f32-planar" });
      for (let i = 0; i < frames; i++) {
        ch0[i] = 0.5 * (ch0[i] + ch1[i]);
      }
    }
    return ch0;
  }

  function updateLevelFromPcm(pcm) {
    const len = pcm.length;
    if (len === 0) return;
    // Stride by 8 for ~87.5% less CPU with virtually identical RMS envelope
    let sumSq = 0;
    let count = 0;
    for (let i = 0; i < len; i += 8) {
      const s = pcm[i];
      sumSq += s * s;
      count++;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, count));
    // Soft noise gate so room silence stays calm at baseline dots
    const level = rms < 0.006 ? 0 : Math.min(1, Math.pow((rms - 0.006) * 3.0, 0.72));
    latestRawLevel = level;
    if (level > pendingPeakLevel) pendingPeakLevel = level;
  }

  function updateRecordingUI() {
    const micBtn = document.getElementById("dvm-chat-mic-btn");
    if (isRecording) {
      recBtn.textContent = "Stop recording";
      recBtn.classList.add("recording");
      waveCanvas.classList.add("live");
      pauseBtn.style.display = "inline-block";
      uploadBtn.disabled = true;
      if (micBtn) micBtn.classList.add("recording");

      if (isPaused) {
        pauseBtn.textContent = "Resume";
        pauseBtn.classList.remove("pause");
        recDot.className = "dvm-rec-dot paused";
        setStatus("Paused.");
      } else {
        pauseBtn.textContent = "Pause";
        pauseBtn.classList.add("pause");
        recDot.className = "dvm-rec-dot active";
        setStatus("");
      }
    } else {
      recBtn.textContent = "Start recording";
      recBtn.classList.remove("recording");
      waveCanvas.classList.remove("live");
      pauseBtn.style.display = "none";
      pauseBtn.textContent = "Pause";
      pauseBtn.classList.add("pause");
      uploadBtn.disabled = isPreparing;
      recDot.className = "dvm-rec-dot";
      if (micBtn) micBtn.classList.remove("recording");
    }
    renderPreviewList();
  }

  async function cleanupCaptureHardware() {
    if (recReader) {
      try { await recReader.cancel(); } catch {}
      recReader = null;
    }
    if (recPumpPromise) {
      try { await recPumpPromise; } catch {}
      recPumpPromise = null;
    }
    if (keepAliveSrc) {
      try { keepAliveSrc.disconnect(); } catch {}
      keepAliveSrc = null;
    }
    if (keepAliveCtx) {
      try { await keepAliveCtx.close(); } catch {}
      keepAliveCtx = null;
    }
    if (fallbackNode) {
      try { fallbackNode.disconnect(); } catch {}
      fallbackNode = null;
    }
    if (fallbackCtx) {
      try { await fallbackCtx.close(); } catch {}
      fallbackCtx = null;
    }
    if (recStream) {
      recStream.getTracks().forEach((t) => t.stop());
      recStream = null;
    }
  }

  async function startRecording(mode = "new") {
    hideExitWarning();
    hideDropOverlay();
    stopPreviewPlayback(true);
    const isContinue = mode === "continue" && queuedVoices.length > 0;
    recordingMode = isContinue ? "continue" : "new";
    const priorDurationSecs = isContinue
      ? Number(queuedVoices[queuedVoices.length - 1].durationSecs) || 0
      : 0;
    setStatus("");
    try {
      recStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          voiceIsolation: false,
          googEchoCancellation: false,
          googAutoGainControl: false,
          googNoiseSuppression: false,
          googHighpassFilter: false,
          channelCount: { ideal: 1 },
          sampleRate: { ideal: 48000 }
        }
      });

      const track = recStream.getAudioTracks()[0];
      const trackRate = track?.getSettings?.().sampleRate || 48000;

      scrollRing.fill(0);
      ringHead = 0;
      scrollAccumMs = 0;
      latestRawLevel = 0;
      pendingPeakLevel = 0;
      smoothedLevel = 0;
      isRecording = true;
      isPaused = false;
      recordingPriorSecs = priorDurationSecs;
      liveEncoder = null;
      setTimeDisplay(priorDurationSecs);

      if (typeof MediaStreamTrackProcessor !== "undefined") {
        // Keep an active silent AudioContext so Chrome exempts this tab from background CPU throttling
        try {
          keepAliveCtx = new AudioContext({ sampleRate: 48000 });
          keepAliveSrc = keepAliveCtx.createMediaStreamSource(recStream);
          const silentGain = keepAliveCtx.createGain();
          silentGain.gain.value = 0;
          keepAliveSrc.connect(silentGain);
          silentGain.connect(keepAliveCtx.destination);
          keepAliveCtx.onstatechange = () => {
            if (isRecording && keepAliveCtx && keepAliveCtx.state === "suspended") {
              keepAliveCtx.resume().catch(() => {});
            }
          };
          if (keepAliveCtx.state === "suspended") {
            keepAliveCtx.resume().catch(() => {});
          }
        } catch {}

        let processor;
        try {
          processor = new MediaStreamTrackProcessor({ track, maxBufferSize: 120 });
        } catch {
          processor = new MediaStreamTrackProcessor({ track });
        }
        recReader = processor.readable.getReader();

        recPumpPromise = (async () => {
          while (true) {
            const { value: audioData, done } = await recReader.read();
            if (done || !audioData) break;

            if (!isRecording || isPaused) {
              audioData.close();
              continue;
            }

            if (!liveEncoder) {
              liveEncoder = window.DvmAudio.createLiveRecorderEncoder(
                audioData.sampleRate || trackRate
              );
            }

            const mono = extractMonoFloat32(audioData);
            audioData.close();

            if (!document.hidden) {
              updateLevelFromPcm(mono);
            }
            liveEncoder.pushSamples(mono);
          }
        })();
      } else {
        fallbackCtx = new AudioContext({ sampleRate: 48000 });
        liveEncoder = window.DvmAudio.createLiveRecorderEncoder(fallbackCtx.sampleRate);
        const src = fallbackCtx.createMediaStreamSource(recStream);
        fallbackNode = fallbackCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = fallbackCtx.createGain();
        silentGain.gain.value = 0;

        fallbackNode.onaudioprocess = (e) => {
          if (!isRecording || isPaused) return;
          const copy = new Float32Array(e.inputBuffer.getChannelData(0));
          if (!document.hidden) {
            updateLevelFromPcm(copy);
          }
          liveEncoder.pushSamples(copy);
        };

        src.connect(fallbackNode);
        fallbackNode.connect(silentGain);
        silentGain.connect(fallbackCtx.destination);
      }

      updateRecordingUI();
      measureCanvas();
      startAnimationLoop();
    } catch (err) {
      isRecording = false;
      recordingMode = "new";
      recordingPriorSecs = 0;
      await cleanupCaptureHardware();
      updateRecordingUI();
      setStatus("Microphone access denied: " + err.message, true);
    }
  }

  function pauseRecording() {
    if (!isRecording || isPaused) return;
    isPaused = true;
    latestRawLevel = 0;
    pendingPeakLevel = 0;
    cancelAnimationLoop();
    setTimeDisplay(getElapsedSeconds());
    drawScrollingLiveWaveform(performance.now());
    updateRecordingUI();
  }

  function resumeRecording() {
    if (!isRecording || !isPaused) return;
    isPaused = false;
    if (keepAliveCtx && keepAliveCtx.state === "suspended") {
      keepAliveCtx.resume().catch(() => {});
    }
    if (fallbackCtx && fallbackCtx.state === "suspended") {
      fallbackCtx.resume().catch(() => {});
    }
    updateRecordingUI();
    startAnimationLoop();
  }

  async function stopRecording(discard = false) {
    if (!isRecording) return;
    const modeAtStop = recordingMode;
    isRecording = false;
    isPaused = false;
    recordingMode = "new";
    recordingPriorSecs = 0;
    cancelAnimationLoop();
    updateRecordingUI();

    await cleanupCaptureHardware();

    if (discard) {
      if (liveEncoder) {
        liveEncoder.abort();
        liveEncoder = null;
      }
      clearAllQueuedVoices();
      return;
    }

    if (!liveEncoder) {
      renderPreviewList();
      setStatus("No audio captured.", true);
      return;
    }

    try {
      const encoderRef = liveEncoder;
      liveEncoder = null;
      const segment = await encoderRef.finish();
      if (modeAtStop === "continue" && queuedVoices.length > 0) {
        const lastVoice = queuedVoices[queuedVoices.length - 1];
        const combined = window.DvmAudio.concatVoiceMessages([lastVoice, segment]);
        replaceLastQueuedVoice(combined, lastVoice.label);
      } else {
        addQueuedVoice(segment, "Recording");
      }
      setStatus("");
    } catch (err) {
      renderPreviewList();
      setStatus(err.message, true);
    }
  }

  let replyReqSeq = 0;
  const replyRequests = new Map();

  function renderReplyBanner() {
    if (activeReply && activeReply.messageId) {
      replyAuthorEl.textContent = activeReply.authorName || "Unknown";
      replySnippetEl.textContent = activeReply.contentPreview || "";
      replyBanner.classList.add("visible");
    } else {
      replyAuthorEl.textContent = "";
      replySnippetEl.textContent = "";
      replyBanner.classList.remove("visible");
    }
  }

  function setActiveReply(reply) {
    activeReply = reply && reply.messageId ? reply : null;
    renderReplyBanner();
  }

  function requestActiveReplyFromPage() {
    return new Promise((resolve) => {
      const reqId = String(++replyReqSeq);
      const timer = setTimeout(() => {
        replyRequests.delete(reqId);
        resolve(null);
      }, 250);
      replyRequests.set(reqId, (reply) => {
        clearTimeout(timer);
        resolve(reply || null);
      });
      window.postMessage(
        { source: "DVM_EXT_UI", type: "GET_ACTIVE_REPLY", reqId },
        "*"
      );
    });
  }

  function dismissDiscordReplyBar() {
    const replyBar =
      document.querySelector('form [class*="replyBar_"]') ||
      document.querySelector('[class*="channelTextArea_"] [class*="replyBar_"]') ||
      document.querySelector('[class*="attachedBars_"] [class*="replyBar_"]');
    if (!replyBar) return;
    const closeBtn =
      replyBar.querySelector('[class*="closeButton_"]') ||
      replyBar.querySelector('button[aria-label*="Cancel" i]') ||
      replyBar.querySelector('button[aria-label*="Close" i]');
    if (closeBtn) closeBtn.click();
  }

  function hasUnsavedAudio() {
    return isRecording || isPreparing || queuedVoices.length > 0;
  }

  function showExitWarning() {
    exitWarningOpen = true;
    exitWarningEl.classList.add("visible");
  }

  function hideExitWarning() {
    if (!exitWarningOpen) return;
    exitWarningOpen = false;
    exitWarningEl.classList.remove("visible");
  }

  function showDropOverlay() {
    dropOverlayEl.classList.add("visible");
  }

  function hideDropOverlay() {
    fileDragDepth = 0;
    dropOverlayEl.classList.remove("visible");
  }

  function isFileDragEvent(e) {
    if (draggedVoiceId !== null) return false;
    const dt = e.dataTransfer;
    if (!dt) return false;
    if (dt.types) {
      for (let i = 0; i < dt.types.length; i++) {
        if (dt.types[i] === "Files") return true;
      }
    }
    return Boolean(dt.files && dt.files.length > 0);
  }

  function extractDroppedFiles(dataTransfer) {
    if (!dataTransfer) return [];
    const items = dataTransfer.items;
    if (items && items.length > 0) {
      const files = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind !== "file") continue;
        const entry = typeof item.webkitGetAsEntry === "function" ? item.webkitGetAsEntry() : null;
        if (entry && entry.isDirectory) continue;
        const file = item.getAsFile();
        if (file) files.push(file);
      }
      return files;
    }
    return Array.from(dataTransfer.files || []);
  }

  function requestCloseModal() {
    if (!hasUnsavedAudio()) {
      closeModal();
      return;
    }
    if (!exitWarningOpen) {
      showExitWarning();
      return;
    }
    closeModal();
  }

  function openModal() {
    hideExitWarning();
    hideDropOverlay();
    backdrop.classList.add("open");
    renderPreviewList();
    if (!isRecording) {
      requestActiveReplyFromPage().then((reply) => {
        if (backdrop.classList.contains("open") && !isRecording) {
          setActiveReply(reply);
        }
      });
    }
  }

  function closeModal() {
    hideExitWarning();
    hideDropOverlay();
    uploadBatchSeq++;
    isPreparing = false;
    if (isRecording) {
      stopRecording(true);
    } else {
      clearAllQueuedVoices();
    }
    cancelAnimationLoop();
    backdrop.classList.remove("open");
    setActiveReply(null);
    setStatus("");
    updateActionButtonsState();
  }

  window.addEventListener("resize", () => {
    if (backdrop.classList.contains("open")) {
      if (isRecording || queuedVoices.length === 0) {
        measureCanvas();
        if (!isRecording) drawStaticWaveform([]);
      }
      for (const item of queuedVoices) {
        const rowCanvas = previewListEl.querySelector(
          `[data-voice-id="${item.id}"] .dvm-wave-canvas`
        );
        if (rowCanvas) drawWaveformOnCanvas(rowCanvas, item.previewBars, 0);
      }
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!isRecording) return;
    if (keepAliveCtx && keepAliveCtx.state === "suspended") {
      keepAliveCtx.resume().catch(() => {});
    }
    if (fallbackCtx && fallbackCtx.state === "suspended") {
      fallbackCtx.resume().catch(() => {});
    }
    if (document.hidden) {
      cancelAnimationLoop();
    } else {
      setTimeDisplay(getElapsedSeconds());
      if (!isPaused) {
        startAnimationLoop();
      }
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!backdrop.classList.contains("open")) return;
    e.preventDefault();
    e.stopPropagation();
    requestCloseModal();
  }, true);

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) {
      requestCloseModal();
    }
  });

  backdrop.addEventListener("dragenter", (e) => {
    if (!backdrop.classList.contains("open") || !isFileDragEvent(e)) return;
    e.preventDefault();
    e.stopPropagation();
    fileDragDepth++;
    if (!isRecording && !isPreparing) {
      showDropOverlay();
    }
  });

  backdrop.addEventListener("dragover", (e) => {
    if (!backdrop.classList.contains("open") || !isFileDragEvent(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = isRecording || isPreparing ? "none" : "copy";
    }
    if (!isRecording && !isPreparing && !dropOverlayEl.classList.contains("visible")) {
      showDropOverlay();
    }
  });

  backdrop.addEventListener("dragleave", (e) => {
    if (!backdrop.classList.contains("open") || !isFileDragEvent(e)) return;
    e.preventDefault();
    e.stopPropagation();
    fileDragDepth = Math.max(0, fileDragDepth - 1);
    if (fileDragDepth === 0) {
      hideDropOverlay();
    }
  });

  backdrop.addEventListener("drop", async (e) => {
    if (!backdrop.classList.contains("open") || !isFileDragEvent(e)) return;
    e.preventDefault();
    e.stopPropagation();
    hideDropOverlay();

    if (isRecording) {
      setStatus("Stop recording before dropping audio files.", true);
      return;
    }
    if (isPreparing) return;

    const files = extractDroppedFiles(e.dataTransfer);
    if (files.length === 0) {
      setStatus("Please drop audio files (folders are not supported).", true);
      return;
    }
    await prepareFilesInOrder(files);
  });

  backdrop.querySelector("#dvm-close-x").addEventListener("click", requestCloseModal);

  exitKeepBtn.addEventListener("click", hideExitWarning);
  exitDiscardBtn.addEventListener("click", closeModal);

  replyCancelBtn.addEventListener("click", () => {
    hideExitWarning();
    setActiveReply(null);
    dismissDiscordReplyBar();
  });

  recBtn.addEventListener("click", () => {
    hideExitWarning();
    if (isPreparing) return;
    if (!isRecording) startRecording("new");
    else stopRecording(false);
  });

  continueBtn.addEventListener("click", () => {
    hideExitWarning();
    if (isPreparing) return;
    if (!isRecording && queuedVoices.length > 0) {
      startRecording("continue");
    }
  });

  pauseBtn.addEventListener("click", () => {
    hideExitWarning();
    if (!isPaused) pauseRecording();
    else resumeRecording();
  });

  uploadBtn.addEventListener("click", () => {
    hideExitWarning();
    if (isRecording || isPreparing) return;
    fileInput.click();
  });

  resetBtn.addEventListener("click", () => {
    hideExitWarning();
    if (isRecording || isPreparing) return;
    clearAllQueuedVoices();
    setStatus("");
  });

  fileInput.addEventListener("change", async () => {
    const files = Array.from(fileInput.files || []);
    fileInput.value = "";
    if (files.length === 0) return;
    await prepareFilesInOrder(files);
  });

  let sendSeq = 0;
  const pendingUploads = new Map();
  const outboundSendQueue = [];
  let activeDispatchedSendId = null;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 15; // r = 15

  function pumpOutboundSendQueue() {
    if (activeDispatchedSendId !== null || outboundSendQueue.length === 0) return;
    const next = outboundSendQueue.shift();
    activeDispatchedSendId = next.sendId;
    const oggBytes = next.payload.oggBytes;
    const transfer =
      oggBytes instanceof Uint8Array &&
      oggBytes.byteOffset === 0 &&
      oggBytes.byteLength === oggBytes.buffer.byteLength
        ? [oggBytes.buffer]
        : [];
    window.postMessage(
      {
        source: "DVM_EXT_UI",
        type: "SEND_VOICE_MESSAGE",
        payload: next.payload
      },
      "*",
      transfer
    );
  }

  function buildStaticWaveSvg(bars) {
    const count = 32;
    const pitch = 5;
    const w = count * pitch;
    const h = 24;
    const cy = h / 2;
    const maxHalf = 9.5;
    let lines = "";
    for (let i = 0; i < count; i++) {
      const idx = bars && bars.length > 0
        ? Math.min(bars.length - 1, Math.floor((i / count) * bars.length))
        : 0;
      const amp = bars && bars.length > 0 ? bars[idx] / 255 : 0.08;
      const half = Math.max(1.2, amp * maxHalf);
      const x = (i * pitch + 2.5).toFixed(1);
      lines += `<line x1="${x}" y1="${(cy - half).toFixed(1)}" x2="${x}" y2="${(cy + half).toFixed(1)}"/>`;
    }
    return `<svg class="dvm-pending-wave" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
  }

  function isScrolledNearBottom(scroller) {
    if (!scroller) return false;
    return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= 96;
  }

  function findDiscordMessageEl(msgList, messageId, channelId) {
    if (!messageId) return null;
    if (channelId) {
      const exact = document.getElementById(`chat-messages-${channelId}-${messageId}`);
      if (exact) return exact;
    }
    if (!msgList) return null;
    const suffix = `-${messageId}`;
    const children = msgList.children;
    for (let i = children.length - 1; i >= 0; i--) {
      const id = children[i].id;
      if (id && id.endsWith(suffix)) return children[i];
    }
    return null;
  }

  function removePendingEntry(sendId) {
    const entry = pendingUploads.get(sendId);
    if (!entry) return;
    pendingUploads.delete(sendId);
    if (entry.observer) {
      entry.observer.disconnect();
      entry.observer = null;
    }
    if (entry.fallbackTimer) {
      clearTimeout(entry.fallbackTimer);
      entry.fallbackTimer = null;
    }
    const scroller = entry.scroller;
    const stickToBottom = isScrolledNearBottom(scroller);
    if (entry.el.isConnected) {
      entry.el.remove();
    }
    if (stickToBottom && scroller) {
      scroller.scrollTop = scroller.scrollHeight;
    }
  }

  function createPendingVoiceBubble(sendId, durationSecs, previewBars, replyContext = null) {
    const msgList = document.querySelector('ol[data-list-id="chat-messages"]');
    if (!msgList) return;

    const li = document.createElement("li");
    li.className = "dvm-pending-msg";

    if (replyContext && replyContext.messageId) {
      const replyHeader = document.createElement("div");
      replyHeader.className = "dvm-pending-reply";

      const spine = document.createElement("span");
      spine.className = "dvm-pending-reply-spine";
      spine.setAttribute("aria-hidden", "true");
      replyHeader.appendChild(spine);

      const author = document.createElement("span");
      author.className = "dvm-pending-reply-author";
      author.textContent = `@${replyContext.authorName || "Unknown"}`;
      replyHeader.appendChild(author);

      if (replyContext.contentPreview) {
        const snippet = document.createElement("span");
        snippet.className = "dvm-pending-reply-snippet";
        snippet.textContent = replyContext.contentPreview;
        replyHeader.appendChild(snippet);
      }

      li.appendChild(replyHeader);
    }

    const pillWrap = document.createElement("div");
    pillWrap.innerHTML = `
      <div class="dvm-pending-pill">
        <div class="dvm-ring-wrap" aria-label="Uploading voice message">
          <svg class="dvm-ring-svg" viewBox="0 0 36 36" aria-hidden="true">
            <circle class="dvm-ring-track" cx="18" cy="18" r="15"/>
            <circle class="dvm-ring-fill" cx="18" cy="18" r="15"
              stroke-dasharray="${RING_CIRCUMFERENCE.toFixed(2)}"
              stroke-dashoffset="${(RING_CIRCUMFERENCE * 0.96).toFixed(2)}"/>
          </svg>
          <span class="dvm-ring-play" aria-hidden="true">&#9654;</span>
        </div>
        ${buildStaticWaveSvg(previewBars)}
        <span class="dvm-pending-dur">${formatVoiceDuration(durationSecs)}</span>
      </div>
      <div class="dvm-pending-err"></div>
    `;
    while (pillWrap.firstElementChild) {
      li.appendChild(pillWrap.firstElementChild);
    }

    const spacer = msgList.querySelector('[class*="scrollerSpacer_"]');
    if (spacer) msgList.insertBefore(li, spacer);
    else msgList.appendChild(li);

    const scroller = msgList.closest('[class*="scroller_"]');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;

    pendingUploads.set(sendId, {
      el: li,
      ring: li.querySelector(".dvm-ring-fill"),
      errEl: li.querySelector(".dvm-pending-err"),
      msgList,
      scroller,
      observer: null,
      fallbackTimer: null
    });
  }

  function updatePendingVoiceBubble(sendId, pct) {
    const entry = pendingUploads.get(sendId);
    if (!entry) return;
    const clamped = Math.max(0, Math.min(100, pct));
    entry.ring.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - clamped / 100)).toFixed(2);
  }

  function finishPendingVoiceBubble(sendId, errMsg = null, messageId = null, channelId = null) {
    const entry = pendingUploads.get(sendId);
    if (!entry) return;

    if (errMsg) {
      pendingUploads.delete(sendId);
      if (entry.observer) entry.observer.disconnect();
      if (entry.fallbackTimer) clearTimeout(entry.fallbackTimer);
      entry.el.classList.add("err");
      entry.errEl.textContent = errMsg;
      entry.el.addEventListener("click", () => entry.el.remove(), { once: true });
      setTimeout(() => entry.el.remove(), 5000);
      return;
    }

    entry.ring.style.strokeDashoffset = "0";
    entry.el.classList.add("confirmed");

    if (!entry.el.isConnected) {
      removePendingEntry(sendId);
      return;
    }

    if (messageId && entry.msgList && entry.msgList.isConnected) {
      if (findDiscordMessageEl(entry.msgList, messageId, channelId)) {
        removePendingEntry(sendId);
        return;
      }

      entry.observer = new MutationObserver(() => {
        if (!entry.el.isConnected || findDiscordMessageEl(entry.msgList, messageId, channelId)) {
          removePendingEntry(sendId);
        }
      });
      entry.observer.observe(entry.msgList, { childList: true });
      entry.fallbackTimer = setTimeout(() => removePendingEntry(sendId), 6000);
      return;
    }

    entry.fallbackTimer = setTimeout(() => removePendingEntry(sendId), 150);
  }

  sendBtn.addEventListener("click", () => {
    if (queuedVoices.length === 0 || isRecording || isPreparing) return;
    hideExitWarning();

    const batch = queuedVoices.slice();
    const replySnapshot = activeReply ? { ...activeReply } : null;

    for (let i = 0; i < batch.length; i++) {
      const item = batch[i];
      const sendId = String(++sendSeq);
      const itemReply = i === 0 ? replySnapshot : null;
      // Preserve exact Ogg duration (rounded up at ms precision so Math.ceil never drifts down)
      const apiDurationSecs = Math.ceil(item.durationSecs * 1000) / 1000;
      const payload = {
        sendId,
        oggBytes: item.oggBytes,
        durationSecs: apiDurationSecs,
        waveform: item.waveformBase64,
        reply: itemReply
      };

      createPendingVoiceBubble(sendId, item.durationSecs, item.previewBars, itemReply);
      outboundSendQueue.push({ sendId, payload });
    }

    if (replySnapshot) {
      dismissDiscordReplyBar();
    }
    setActiveReply(null);
    clearAllQueuedVoices();
    closeModal();
    pumpOutboundSendQueue();
  });

  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== "DVM_NET_HOOK") return;

    if (event.data.type === "ACTIVE_REPLY") {
      const resolver = replyRequests.get(event.data.reqId);
      if (resolver) {
        replyRequests.delete(event.data.reqId);
        resolver(event.data.reply || null);
      }
    } else if (event.data.type === "SEND_PROGRESS") {
      updatePendingVoiceBubble(event.data.sendId, event.data.pct);
    } else if (event.data.type === "SEND_OK") {
      if (event.data.sendId === activeDispatchedSendId) {
        activeDispatchedSendId = null;
        pumpOutboundSendQueue();
      }
      finishPendingVoiceBubble(
        event.data.sendId,
        null,
        event.data.messageId || null,
        event.data.channelId || null
      );
    } else if (event.data.type === "SEND_ERR") {
      if (event.data.sendId === activeDispatchedSendId) {
        activeDispatchedSendId = null;
        pumpOutboundSendQueue();
      }
      console.error("[DVM] Send failed:", event.data.message);
      finishPendingVoiceBubble(event.data.sendId, event.data.message || "Failed to send");
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === "OPEN_MODAL") {
      openModal();
      sendResponse({ ok: true });
    } else if (msg.action === "GET_STATE") {
      sendResponse({
        isRecording,
        isPaused,
        elapsedSecs: getElapsedSeconds(),
        hasPrepared: queuedVoices.length > 0
      });
    } else if (msg.action === "TOGGLE_PAUSE") {
      if (isRecording) {
        if (isPaused) resumeRecording();
        else pauseRecording();
      }
      sendResponse({ isRecording, isPaused, elapsedSecs: getElapsedSeconds() });
    } else if (msg.action === "STOP_RECORDING") {
      if (isRecording) {
        stopRecording(false).then(() => {
          openModal();
          sendResponse({ ok: true });
        });
        return true;
      }
      sendResponse({ ok: true });
    }
  });

  // Inject mic button into Discord's chat input bar
  function injectChatMicButton() {
    if (document.getElementById("dvm-chat-mic-btn")) return;
    const buttonsBar =
      document.querySelector('form [class*="buttons_"]') ||
      document.querySelector('[class*="channelTextArea_"] [class*="buttons_"]');
    if (!buttonsBar) return;

    const btn = document.createElement("button");
    btn.id = "dvm-chat-mic-btn";
    btn.type = "button";
    btn.title = "Record Voice Message";
    btn.setAttribute("aria-label", "Record Voice Message");
    if (isRecording) btn.classList.add("recording");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/></svg>';
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModal();
    });
    buttonsBar.prepend(btn);
  }

  injectChatMicButton();

  let injectScheduled = false;
  const chatObserver = new MutationObserver(() => {
    if (injectScheduled || document.getElementById("dvm-chat-mic-btn")) return;
    injectScheduled = true;
    requestAnimationFrame(() => {
      injectScheduled = false;
      injectChatMicButton();
    });
  });
  chatObserver.observe(document.body, { childList: true, subtree: true });
})();