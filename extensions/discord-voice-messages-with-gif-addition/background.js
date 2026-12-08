(() => {
  const THUMB_DB_NAME = "dvm_gif_thumb_cache_v2";
  const THUMB_STORE_NAME = "thumbs";
  const MAX_IDB_ENTRIES = 1600;
  const MAX_MEM_ENTRIES = 800;
  const HIGH_CONCURRENCY = 12;
  const FETCH_TIMEOUT_MS = 10000;
  const MAX_GIF_FRAME1_BYTES = 768 * 1024;
  const MAX_FETCH_BYTES = 10 * 1024 * 1024;
  const NEGATIVE_TTL_MS = 120000;

  const memCache = new Map();
  const negativeCache = new Map();
  const inFlightMap = new Map();
  const inFlightControllers = new Map();

  const highQueue = [];
  const highQueuedKeys = new Set();

  let highActive = 0;
  let idbPromise = null;
  let pruneScheduled = false;

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunk = 0x4000;
    let binary = "";
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  // Parses GIF87a/GIF89a byte stream incrementally and returns byte offset right after Frame 1
  function findGifFrame1End(buf, len) {
    if (len < 14) return 0;
    if (
      buf[0] !== 0x47 || buf[1] !== 0x49 || buf[2] !== 0x46 ||
      buf[3] !== 0x38 || (buf[4] !== 0x37 && buf[4] !== 0x39) || buf[5] !== 0x61
    ) {
      return -1;
    }

    const packed = buf[10];
    const gctSize = (packed & 0x80) ? 3 * (1 << ((packed & 0x07) + 1)) : 0;
    let pos = 13 + gctSize;
    if (pos >= len) return 0;

    while (pos < len) {
      const intro = buf[pos++];
      if (intro === 0x3b) {
        return pos;
      }
      if (intro === 0x21) {
        if (pos >= len) return 0;
        pos++; // skip extension label
        while (true) {
          if (pos >= len) return 0;
          const subLen = buf[pos++];
          if (subLen === 0) break;
          pos += subLen;
          if (pos > len) return 0;
        }
        continue;
      }
      if (intro === 0x2c) {
        if (pos + 9 > len) return 0;
        const imgPacked = buf[pos + 8];
        const lctSize = (imgPacked & 0x80) ? 3 * (1 << ((imgPacked & 0x07) + 1)) : 0;
        pos += 9 + lctSize + 1; // 9-byte descriptor + LCT + 1-byte LZW min code size
        if (pos > len) return 0;
        while (true) {
          if (pos >= len) return 0;
          const subLen = buf[pos++];
          if (subLen === 0) {
            return pos;
          }
          pos += subLen;
          if (pos > len) return 0;
        }
      }
      return -1;
    }
    return 0;
  }

  function getMem(key) {
    const val = memCache.get(key);
    if (!val) return null;
    memCache.delete(key);
    memCache.set(key, val);
    return val;
  }

  function setMem(key, dataUrl) {
    if (!dataUrl) return;
    memCache.delete(key);
    while (memCache.size >= MAX_MEM_ENTRIES) {
      const oldest = memCache.keys().next().value;
      memCache.delete(oldest);
    }
    memCache.set(key, dataUrl);
  }

  function openDb() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(THUMB_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(THUMB_STORE_NAME)) {
            const os = db.createObjectStore(THUMB_STORE_NAME, { keyPath: "key" });
            os.createIndex("ts", "ts", { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function idbGetBatch(keys) {
    const out = new Map();
    if (!keys.length) return out;
    const db = await openDb();
    if (!db) return out;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(THUMB_STORE_NAME, "readonly");
        const os = tx.objectStore(THUMB_STORE_NAME);
        for (const key of keys) {
          const req = os.get(key);
          req.onsuccess = () => {
            const d = req.result?.dataUrl;
            if (d) out.set(key, d);
          };
        }
        tx.oncomplete = () => resolve(out);
        tx.onerror = () => resolve(out);
        tx.onabort = () => resolve(out);
      } catch {
        resolve(out);
      }
    });
  }

  function schedulePrune() {
    if (pruneScheduled) return;
    pruneScheduled = true;
    setTimeout(async () => {
      pruneScheduled = false;
      const db = await openDb();
      if (!db) return;
      try {
        const tx = db.transaction(THUMB_STORE_NAME, "readwrite");
        const os = tx.objectStore(THUMB_STORE_NAME);
        const countReq = os.count();
        countReq.onsuccess = () => {
          const total = countReq.result || 0;
          if (total <= MAX_IDB_ENTRIES) return;
          let toDelete = total - MAX_IDB_ENTRIES;
          const idx = os.index("ts");
          const curReq = idx.openCursor();
          curReq.onsuccess = (e) => {
            const cursor = e.target.result;
            if (cursor && toDelete > 0) {
              cursor.delete();
              toDelete--;
              cursor.continue();
            }
          };
        };
      } catch {}
    }, 3500);
  }

  async function idbPut(key, dataUrl) {
    if (!dataUrl || dataUrl.length > 160000) return;
    const db = await openDb();
    if (!db) return;
    try {
      const tx = db.transaction(THUMB_STORE_NAME, "readwrite");
      tx.objectStore(THUMB_STORE_NAME).put({
        key,
        dataUrl,
        ts: Date.now(),
        size: dataUrl.length
      });
      tx.oncomplete = () => schedulePrune();
    } catch {}
  }

  async function blobToStaticWebpDataUrl(blob) {
    if (!blob || !blob.size) return null;
    if (typeof createImageBitmap === "function" && typeof OffscreenCanvas === "function") {
      let bmp = null;
      try {
        bmp = await createImageBitmap(blob);
        const scale = Math.min(1, 136 / Math.max(1, bmp.width), 102 / Math.max(1, bmp.height));
        const tw = Math.max(1, Math.round(bmp.width * scale));
        const th = Math.max(1, Math.round(bmp.height * scale));
        const canvas = new OffscreenCanvas(tw, th);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(bmp, 0, 0, tw, th);
          const outBlob = await canvas.convertToBlob({ type: "image/webp", quality: 0.64 });
          if (outBlob && outBlob.size > 0) {
            const buf = await outBlob.arrayBuffer();
            return `data:image/webp;base64,${arrayBufferToBase64(buf)}`;
          }
        }
      } catch {
      } finally {
        if (bmp && typeof bmp.close === "function") {
          try { bmp.close(); } catch {}
        }
      }
    }

    if (blob.size <= 32 * 1024 && blob.type && blob.type.startsWith("image/")) {
      const buf = await blob.arrayBuffer();
      return `data:${blob.type};base64,${arrayBufferToBase64(buf)}`;
    }
    return null;
  }

  async function fetchGifFrame1OrBlob(url, externalSignal) {
    if (externalSignal?.aborted) return { status: "aborted", blob: null };

    const ac = new AbortController();
    const onExternalAbort = () => {
      try { ac.abort(); } catch {}
    };
    if (externalSignal) {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try { ac.abort(); } catch {}
    }, FETCH_TIMEOUT_MS);

    let reader = null;
    try {
      const res = await fetch(url, {
        cache: "force-cache",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: ac.signal
      });
      if (!res.ok) return { status: "http-error", blob: null };

      const cl = Number(res.headers.get("content-length") || 0);
      if (cl > MAX_FETCH_BYTES) {
        try { ac.abort(); } catch {}
        return { status: "too-large", blob: null };
      }

      const ctype = (res.headers.get("content-type") || "").toLowerCase();
      if (ctype && !ctype.startsWith("image/") && !ctype.includes("octet-stream")) {
        return { status: "bad-type", blob: null };
      }

      if (!res.body || typeof res.body.getReader !== "function") {
        const blob = await res.blob();
        if (!blob || blob.size > MAX_FETCH_BYTES) return { status: "too-large", blob: null };
        return { status: "ok", blob };
      }

      reader = res.body.getReader();
      let capacity = cl > 0 && cl <= 262144 ? cl : 65536;
      let buf = new Uint8Array(capacity);
      let len = 0;
      let isGif = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || !value.byteLength) continue;

        if (len + value.byteLength > MAX_FETCH_BYTES) {
          try { reader.cancel(); } catch {}
          try { ac.abort(); } catch {}
          return { status: "too-large", blob: null };
        }

        if (len + value.byteLength > capacity) {
          let nextCap = capacity * 2;
          while (nextCap < len + value.byteLength) nextCap *= 2;
          nextCap = Math.min(nextCap, MAX_FETCH_BYTES);
          const nextBuf = new Uint8Array(nextCap);
          nextBuf.set(buf.subarray(0, len));
          buf = nextBuf;
          capacity = nextCap;
        }

        buf.set(value, len);
        len += value.byteLength;

        if (isGif === null && len >= 6) {
          isGif =
            buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 &&
            buf[3] === 0x38 && (buf[4] === 0x37 || buf[4] === 0x39) && buf[5] === 0x61;
        }

        if (isGif) {
          const frame1End = findGifFrame1End(buf, len);
          if (frame1End > 0) {
            const needsTrailer = buf[frame1End - 1] !== 0x3b;
            const out = new Uint8Array(frame1End + (needsTrailer ? 1 : 0));
            out.set(buf.subarray(0, frame1End));
            if (needsTrailer) out[frame1End] = 0x3b;

            try { reader.cancel(); } catch {}
            try { ac.abort(); } catch {}
            return { status: "ok", blob: new Blob([out], { type: "image/gif" }) };
          }
          if (frame1End === -1 || len >= MAX_GIF_FRAME1_BYTES) {
            isGif = false;
          }
        }
      }

      if (len === 0) return { status: "network-error", blob: null };
      const finalMime = isGif ? "image/gif" : (ctype || "application/octet-stream");
      return { status: "ok", blob: new Blob([buf.subarray(0, len)], { type: finalMime }) };
    } catch {
      if (externalSignal?.aborted && !timedOut) {
        return { status: "aborted", blob: null };
      }
      return { status: timedOut ? "timeout" : "network-error", blob: null };
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  async function fetchAndStoreThumb(cacheKey, rawUrl) {
    const memHit = getMem(cacheKey);
    if (memHit) return memHit;

    const negExp = negativeCache.get(cacheKey);
    if (negExp && negExp > Date.now()) return null;

    if (inFlightMap.has(cacheKey)) {
      return inFlightMap.get(cacheKey);
    }

    const controller = new AbortController();
    inFlightControllers.set(cacheKey, controller);

    const job = (async () => {
      try {
        const dbHitMap = await idbGetBatch([cacheKey]);
        const dbHit = dbHitMap.get(cacheKey);
        if (dbHit) {
          setMem(cacheKey, dbHit);
          return dbHit;
        }

        const result = await fetchGifFrame1OrBlob(rawUrl, controller.signal);
        if (result.status === "aborted" || controller.signal.aborted) {
          return null;
        }

        if (result.status !== "ok" || !result.blob) {
          negativeCache.set(cacheKey, Date.now() + NEGATIVE_TTL_MS);
          return null;
        }

        const dataUrl = await blobToStaticWebpDataUrl(result.blob);
        if (!dataUrl) {
          negativeCache.set(cacheKey, Date.now() + NEGATIVE_TTL_MS);
          return null;
        }

        setMem(cacheKey, dataUrl);
        idbPut(cacheKey, dataUrl);
        return dataUrl;
      } finally {
        if (inFlightControllers.get(cacheKey) === controller) {
          inFlightControllers.delete(cacheKey);
        }
        inFlightMap.delete(cacheKey);
      }
    })();

    inFlightMap.set(cacheKey, job);
    return job;
  }

  function pumpQueues() {
    while (highActive < HIGH_CONCURRENCY && highQueue.length > 0) {
      const task = highQueue.shift();
      highQueuedKeys.delete(task.cacheKey);
      highActive++;
      fetchAndStoreThumb(task.cacheKey, task.rawUrl)
        .then((dataUrl) => task.resolve(dataUrl))
        .catch(() => task.resolve(null))
        .finally(() => {
          highActive = Math.max(0, highActive - 1);
          pumpQueues();
        });
    }
  }

  function enqueueHigh(cacheKey, rawUrl) {
    const memHit = getMem(cacheKey);
    if (memHit) return Promise.resolve(memHit);
    return new Promise((resolve) => {
      highQueue.push({ cacheKey, rawUrl, resolve });
      highQueuedKeys.add(cacheKey);
      pumpQueues();
    });
  }

  function cancelThumbFetch(cacheKey) {
    if (!cacheKey) return;
    if (highQueuedKeys.has(cacheKey)) {
      highQueuedKeys.delete(cacheKey);
      for (let i = highQueue.length - 1; i >= 0; i--) {
        if (highQueue[i].cacheKey === cacheKey) {
          const [removed] = highQueue.splice(i, 1);
          try { removed.resolve(null); } catch {}
        }
      }
    }
    const ctrl = inFlightControllers.get(cacheKey);
    if (ctrl) {
      try { ctrl.abort(); } catch {}
      inFlightControllers.delete(cacheKey);
      inFlightMap.delete(cacheKey);
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== "object") return;

    if (msg.action === "GET_CACHED_THUMBS") {
      const keys = Array.isArray(msg.keys) ? msg.keys.slice(0, 80) : [];
      const result = {};
      const missing = [];
      for (const k of keys) {
        const mem = getMem(k);
        if (mem) result[k] = mem;
        else missing.push(k);
      }
      if (!missing.length) {
        sendResponse({ ok: true, thumbs: result });
        return;
      }
      idbGetBatch(missing)
        .then((hits) => {
          for (const [k, d] of hits.entries()) {
            setMem(k, d);
            result[k] = d;
          }
          sendResponse({ ok: true, thumbs: result });
        })
        .catch(() => sendResponse({ ok: true, thumbs: result }));
      return true;
    }

    if (msg.action === "FETCH_THUMB_PRIORITY" || msg.action === "WARM_THUMB_FROM_CACHE") {
      const cacheKey = msg.cacheKey;
      const rawUrl = msg.rawUrl;
      if (!cacheKey || !rawUrl) {
        sendResponse({ ok: false, dataUrl: null });
        return;
      }
      enqueueHigh(cacheKey, rawUrl)
        .then((dataUrl) => sendResponse({ ok: Boolean(dataUrl), dataUrl: dataUrl || null }))
        .catch(() => sendResponse({ ok: false, dataUrl: null }));
      return true;
    }

    if (msg.action === "CANCEL_THUMB_FETCH") {
      cancelThumbFetch(msg.cacheKey);
      sendResponse({ ok: true });
      return;
    }

    if (msg.action === "PRECACHE_PACKS" || msg.action === "ENSURE_PRECACHE_STORAGE") {
      sendResponse({ ok: true });
      return;
    }
  });
})();