let stitched = null;
let previewObjectUrl = null;
let currentCaptureMeta = { title: '', url: '' };
let activeAnnotations = { crop: null, items: [] };
let lastGeneratedHistoryId = 0;
let fastExportCache = null;

const HISTORY_CHANNEL_NAME = 'ss_history_events';

function clearFastExportCache() {
  fastExportCache = null;
}

function hasActiveEdits() {
  return Boolean(
    (activeAnnotations.crop && activeAnnotations.crop.w > 2 && activeAnnotations.crop.h > 2) ||
    (Array.isArray(activeAnnotations.items) && activeAnnotations.items.length > 0)
  );
}

function buildFastExportKey(format, quality) {
  const q = format === 'png' ? '1' : String(Math.round((Number(quality) || 0.85) * 100));
  return `${format}|${q}`;
}

function getCachedExportBlob(format, quality) {
  if (!fastExportCache || hasActiveEdits()) return null;
  const key = buildFastExportKey(format, quality);
  return fastExportCache.key === key ? fastExportCache.blob : null;
}

function setCachedExportBlob(format, quality, blob) {
  if (!blob || hasActiveEdits()) return;
  fastExportCache = { key: buildFastExportKey(format, quality), blob };
}

function notifyHistoryChanged(action, id = null) {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(HISTORY_CHANNEL_NAME);
    ch.postMessage({ type: 'HISTORY_UPDATED', action, id });
    ch.close();
  } catch (_) {}
}

const EXPORT_FORMAT_KEY = 'ss_img_format';
const EXPORT_QUALITY_KEY = 'ss_img_quality';
const EXPORT_PAGE_MODE_KEY = 'ss_page_mode';

function yieldToUi() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createLoadTimer(statusEl, initialLabel = 'Loading capture...') {
  const startTime = performance.now();
  let currentLabel = initialLabel;
  let currentPct = 0;
  let stopped = false;

  const formatElapsed = () => `${((performance.now() - startTime) / 1000).toFixed(1)}s`;

  const render = () => {
    if (stopped || !statusEl) return;
    statusEl.style.display = 'block';
    const pct = Math.max(0, Math.min(100, Math.round(currentPct)));
    statusEl.innerText = `${currentLabel} ${pct}% (${formatElapsed()})`;
  };

  render();
  const intervalId = setInterval(render, 100);

  return {
    update(pct, label) {
      if (stopped) return;
      if (typeof pct === 'number' && Number.isFinite(pct)) {
        currentPct = Math.max(0, Math.min(100, pct));
      }
      if (typeof label === 'string' && label) {
        currentLabel = label;
      }
      render();
    },
    getElapsedText() {
      return formatElapsed();
    },
    stop() {
      if (!stopped) {
        stopped = true;
        clearInterval(intervalId);
      }
      return formatElapsed();
    }
  };
}

function getExportFormatSettings() {
  let format = 'png';
  let quality = 0.85;
  try {
    const savedFmt = localStorage.getItem(EXPORT_FORMAT_KEY);
    if (savedFmt === 'png' || savedFmt === 'jpeg' || savedFmt === 'webp') format = savedFmt;
    const savedQ = Number(localStorage.getItem(EXPORT_QUALITY_KEY));
    if (Number.isFinite(savedQ) && savedQ >= 0.5 && savedQ <= 1) quality = savedQ;
  } catch (_) {}
  return { format, quality };
}

function setExportFormatSettings({ format, quality }) {
  const cur = getExportFormatSettings();
  const nextFormat = (format === 'png' || format === 'jpeg' || format === 'webp') ? format : cur.format;
  const parsedQ = Number(quality);
  const nextQuality = (Number.isFinite(parsedQ) && parsedQ >= 0.5 && parsedQ <= 1) ? parsedQ : cur.quality;
  try {
    localStorage.setItem(EXPORT_FORMAT_KEY, nextFormat);
    localStorage.setItem(EXPORT_QUALITY_KEY, String(nextQuality));
  } catch (_) {}
  return { format: nextFormat, quality: nextQuality };
}

const EXPORT_PAGE_DIM_KEY = 'ss_page_dim';
const EXPORT_CUSTOM_PAGE_H_KEY = 'ss_custom_page_h';

const PAGE_DIM_PRESETS = {
  'a4-portrait': { pdfW: 595.28, pdfH: 841.89 },
  'a4-landscape': { pdfW: 841.89, pdfH: 595.28 },
  'letter-portrait': { pdfW: 612, pdfH: 792 },
  'letter-landscape': { pdfW: 792, pdfH: 612 },
  'slide-16-9': { pdfW: 960, pdfH: 540 },
  'square': { pdfW: 612, pdfH: 612 }
};

function getPageModeSettings() {
  try {
    const saved = localStorage.getItem(EXPORT_PAGE_MODE_KEY);
    if (saved === 'multi' || saved === 'single') return saved;
  } catch (_) {}
  return 'single';
}

function setPageModeSettings(mode) {
  const nextMode = mode === 'multi' ? 'multi' : 'single';
  try {
    localStorage.setItem(EXPORT_PAGE_MODE_KEY, nextMode);
  } catch (_) {}
  return nextMode;
}

function getMultiPageDimSettings() {
  let preset = 'a4-portrait';
  let customHeight = 1400;
  try {
    const savedPreset = localStorage.getItem(EXPORT_PAGE_DIM_KEY);
    if (savedPreset === 'custom' || (savedPreset && PAGE_DIM_PRESETS[savedPreset])) {
      preset = savedPreset;
    }
    const savedH = Number(localStorage.getItem(EXPORT_CUSTOM_PAGE_H_KEY));
    if (Number.isFinite(savedH) && savedH >= 200 && savedH <= 20000) {
      customHeight = Math.round(savedH);
    }
  } catch (_) {}
  return { preset, customHeight };
}

function setMultiPageDimSettings(preset, customHeight) {
  const nextPreset = (preset === 'custom' || (preset && PAGE_DIM_PRESETS[preset])) ? preset : 'a4-portrait';
  const parsedH = Number(customHeight);
  const nextCustomH = Number.isFinite(parsedH)
    ? Math.min(20000, Math.max(200, Math.round(parsedH)))
    : getMultiPageDimSettings().customHeight;
  try {
    localStorage.setItem(EXPORT_PAGE_DIM_KEY, nextPreset);
    localStorage.setItem(EXPORT_CUSTOM_PAGE_H_KEY, String(nextCustomH));
  } catch (_) {}
  return { preset: nextPreset, customHeight: nextCustomH };
}

function resolveMultiPageGeometry(sizeObj) {
  const w = Math.max(1, Number(sizeObj && sizeObj.width) || 1);
  const { preset, customHeight } = getMultiPageDimSettings();
  if (preset === 'custom') {
    const pageH = Math.max(200, Math.min(20000, customHeight));
    const pdfW = 595.28;
    const pdfH = Math.max(100, (pageH / w) * pdfW);
    return { pageH, pdfW, pdfH, preset };
  }
  const spec = PAGE_DIM_PRESETS[preset] || PAGE_DIM_PRESETS['a4-portrait'];
  const ratio = spec.pdfH / spec.pdfW;
  const pageH = Math.max(100, Math.round(w * ratio));
  return { pageH, pdfW: spec.pdfW, pdfH: spec.pdfH, preset };
}

function computeMultiPageRanges(sizeObj) {
  if (!sizeObj || sizeObj.width <= 0 || sizeObj.height <= 0) return [];
  const { pageH } = resolveMultiPageGeometry(sizeObj);
  const ranges = [];
  for (let yStart = 0; yStart < sizeObj.height; yStart += pageH) {
    const remaining = sizeObj.height - yStart;
    if (ranges.length > 0 && remaining <= 6) {
      ranges[ranges.length - 1].height += remaining;
      break;
    }
    ranges.push({
      yStart,
      height: Math.min(pageH, remaining),
      uniformHeight: pageH
    });
  }
  return ranges;
}

function formatCaptureStatusText(sizeObj, dpr = 1, options = {}) {
  const compact = Boolean(options.compact);
  const prefix = options.stoppedEarly
    ? (compact ? 'Stopped' : '✅ Stopped & saved!')
    : (compact ? '' : '✅ Ready!');
  const dprLabel = Math.round((dpr || 1) * 10) / 10;
  if (!sizeObj || sizeObj.width <= 0 || sizeObj.height <= 0) {
    return prefix || 'Ready';
  }
  if (getPageModeSettings() === 'multi') {
    const pageCount = Math.max(1, computeMultiPageRanges(sizeObj).length);
    const summary = `${pageCount} ${pageCount === 1 ? 'page' : 'pages'} · ${dprLabel}×`;
    if (compact) return prefix ? `${prefix} · ${summary}` : summary;
    return `${prefix} (${pageCount} ${pageCount === 1 ? 'page' : 'pages'} • ${dprLabel}×)`;
  }
  const dims = `${sizeObj.width}×${sizeObj.height}`;
  if (compact) return prefix ? `${prefix} · ${dims} · ${dprLabel}×` : `${dims} · ${dprLabel}×`;
  return `${prefix} (${sizeObj.width} × ${sizeObj.height} px • ${dprLabel}×)`;
}

const HISTORY_DB_NAME = 'ss_capture_history';
const HISTORY_DB_VERSION = 2;
const HISTORY_STORE = 'captures';
const HISTORY_META_STORE = 'meta';
const HISTORY_TILES_STORE = 'tiles';
const HISTORY_LIMIT = 5;

function setCaptureMeta(meta) {
  currentCaptureMeta = {
    title: (meta && typeof meta.title === 'string') ? meta.title : '',
    url: (meta && typeof meta.url === 'string') ? meta.url : ''
  };
}

function setAnnotations(state) {
  activeAnnotations = {
    crop: state && state.crop ? { ...state.crop } : null,
    items: state && Array.isArray(state.items) ? state.items.map((item) => ({ ...item })) : []
  };
  clearFastExportCache();
}

function getStitchedInfo() {
  if (!stitched) return null;
  return {
    width: stitched.width,
    height: stitched.height,
    dpr: stitched.dpr || 1,
    previewSrcHeight: stitched.previewSrcHeight || stitched.height
  };
}

function sanitizeFileSegment(str, maxLen = 45) {
  return String(str || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .slice(0, maxLen)
    .replace(/[-_.]+$/g, '');
}

function buildSmartFilename(ext, meta = currentCaptureMeta) {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let domain = '';
  if (meta && meta.url) {
    try {
      const u = new URL(meta.url);
      if (u.hostname) domain = sanitizeFileSegment(u.hostname.replace(/^www\./i, ''), 40);
    } catch (_) {}
  }
  const titlePart = sanitizeFileSegment(meta ? meta.title : '', 45);
  const parts = [];
  if (domain) parts.push(domain);
  if (titlePart && titlePart.toLowerCase() !== domain.toLowerCase()) parts.push(titlePart);
  if (parts.length === 0) return `screenshot-${dateStr}-${Date.now()}.${ext}`;
  parts.push(dateStr);
  return `${parts.join('_')}.${ext}`;
}

function openHistoryDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(HISTORY_DB_NAME, HISTORY_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HISTORY_STORE)) {
        db.createObjectStore(HISTORY_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(HISTORY_META_STORE)) {
        db.createObjectStore(HISTORY_META_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(HISTORY_TILES_STORE)) {
        const tileStore = db.createObjectStore(HISTORY_TILES_STORE, { keyPath: 'key' });
        tileStore.createIndex('captureId', 'captureId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function canvasToBlobSafe(canvas, mime, quality) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob || null), mime, quality);
    } catch (_) {
      resolve(null);
    }
  });
}

async function encodeHistoryTileBlob(tile) {
  const canWebp = tile.canvas.width <= 16383 && tile.height <= 16383;
  if (canWebp) {
    const webp = await canvasToBlobSafe(tile.canvas, 'image/webp', 0.9);
    if (webp) return webp;
  }
  const jpg = await canvasToBlobSafe(tile.canvas, 'image/jpeg', 0.92);
  if (jpg) return jpg;
  return await canvasToBlobSafe(tile.canvas, 'image/png');
}

async function deleteHistoryRecordFromDb(db, id) {
  return await new Promise((resolve, reject) => {
    const storeNames = [];
    if (db.objectStoreNames.contains(HISTORY_META_STORE)) storeNames.push(HISTORY_META_STORE);
    if (db.objectStoreNames.contains(HISTORY_TILES_STORE)) storeNames.push(HISTORY_TILES_STORE);
    if (db.objectStoreNames.contains(HISTORY_STORE)) storeNames.push(HISTORY_STORE);
    if (storeNames.length === 0) {
      resolve();
      return;
    }

    const tx = db.transaction(storeNames, 'readwrite');
    if (db.objectStoreNames.contains(HISTORY_META_STORE)) {
      tx.objectStore(HISTORY_META_STORE).delete(id);
    }
    if (db.objectStoreNames.contains(HISTORY_STORE)) {
      tx.objectStore(HISTORY_STORE).delete(id);
    }
    if (db.objectStoreNames.contains(HISTORY_TILES_STORE)) {
      const idx = tx.objectStore(HISTORY_TILES_STORE).index('captureId');
      const cursorReq = idx.openKeyCursor(IDBKeyRange.only(id));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          tx.objectStore(HISTORY_TILES_STORE).delete(cursor.primaryKey);
          cursor.continue();
        }
      };
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllHistoryIdsSorted(db) {
  const entries = [];
  if (db.objectStoreNames.contains(HISTORY_META_STORE)) {
    const metaList = await new Promise((resolve) => {
      const tx = db.transaction(HISTORY_META_STORE, 'readonly');
      const req = tx.objectStore(HISTORY_META_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    for (const m of metaList) {
      entries.push({ id: m.id, createdAt: m.createdAt || m.id });
    }
  }
  if (db.objectStoreNames.contains(HISTORY_STORE)) {
    const legacyKeys = await new Promise((resolve) => {
      const tx = db.transaction(HISTORY_STORE, 'readonly');
      const req = tx.objectStore(HISTORY_STORE).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    for (const k of legacyKeys) {
      if (!entries.some((e) => e.id === k)) {
        entries.push({ id: k, createdAt: Number(k) || 0 });
      }
    }
  }
  entries.sort((a, b) => b.createdAt - a.createdAt);
  return entries.map((e) => e.id);
}

async function saveStitchedToHistory(stitchedObj, thumbBlob, meta = currentCaptureMeta, onProgress = null) {
  if (!stitchedObj || !stitchedObj.tiles || stitchedObj.tiles.length === 0) return null;

  let encodedCount = 0;
  const totalTiles = stitchedObj.tiles.length;
  const tileBlobs = await Promise.all(
    stitchedObj.tiles.map(async (tile) => {
      const blob = await encodeHistoryTileBlob(tile);
      encodedCount++;
      if (typeof onProgress === 'function') {
        onProgress(encodedCount / totalTiles);
      }
      return { yStart: tile.yStart, height: tile.height, blob };
    })
  );
  if (tileBlobs.some((t) => !t.blob)) return null;

  const db = await openHistoryDb();
  try {
    const id = Math.max(Date.now(), lastGeneratedHistoryId + 1);
    lastGeneratedHistoryId = id;

    const existingIds = await getAllHistoryIdsSorted(db);
    for (let i = HISTORY_LIMIT - 1; i < existingIds.length; i++) {
      await deleteHistoryRecordFromDb(db, existingIds[i]).catch(() => {});
    }

    const metaEntry = {
      id,
      createdAt: id,
      width: stitchedObj.width,
      height: stitchedObj.height,
      dpr: stitchedObj.dpr,
      previewSrcHeight: stitchedObj.previewSrcHeight || stitchedObj.height,
      title: meta?.title || '',
      url: meta?.url || '',
      thumbBlob: thumbBlob || null,
      tileCount: tileBlobs.length
    };

    const remainingOldIds = existingIds.slice(0, Math.max(0, HISTORY_LIMIT - 1));
    while (true) {
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction([HISTORY_META_STORE, HISTORY_TILES_STORE], 'readwrite');
          const tileStore = tx.objectStore(HISTORY_TILES_STORE);
          for (let i = 0; i < tileBlobs.length; i++) {
            tileStore.put({
              key: `${id}_${i}`,
              captureId: id,
              index: i,
              yStart: tileBlobs[i].yStart,
              height: tileBlobs[i].height,
              blob: tileBlobs[i].blob
            });
          }
          tx.objectStore(HISTORY_META_STORE).put(metaEntry);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
        });
        if (tileBlobs.length === 1 && tileBlobs[0].blob && tileBlobs[0].blob.type === 'image/png') {
          setCachedExportBlob('png', 1, tileBlobs[0].blob);
        }
        notifyHistoryChanged('added', id);
        return id;
      } catch (err) {
        const isQuota = err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message || err)));
        if (isQuota && remainingOldIds.length > 0) {
          const oldestId = remainingOldIds.pop();
          await deleteHistoryRecordFromDb(db, oldestId).catch(() => {});
          continue;
        }
        throw err;
      }
    }
  } finally {
    db.close();
  }
}

async function listCaptureHistory() {
  const db = await openHistoryDb();
  try {
    const items = [];
    const seenIds = new Set();

    if (db.objectStoreNames.contains(HISTORY_META_STORE)) {
      const metaList = await new Promise((resolve, reject) => {
        const tx = db.transaction(HISTORY_META_STORE, 'readonly');
        const req = tx.objectStore(HISTORY_META_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      for (const m of metaList) {
        seenIds.add(m.id);
        items.push({
          id: m.id,
          createdAt: m.createdAt,
          width: m.width,
          height: m.height,
          dpr: m.dpr,
          title: m.title,
          url: m.url,
          thumbBlob: m.thumbBlob
        });
      }
    }

    if (db.objectStoreNames.contains(HISTORY_STORE)) {
      const legacyItems = await new Promise((resolve) => {
        const out = [];
        const tx = db.transaction(HISTORY_STORE, 'readonly');
        const req = tx.objectStore(HISTORY_STORE).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            const v = cursor.value;
            if (v && !seenIds.has(v.id)) {
              out.push({
                id: v.id,
                createdAt: v.createdAt,
                width: v.width,
                height: v.height,
                dpr: v.dpr,
                title: v.title,
                url: v.url,
                thumbBlob: v.thumbBlob
              });
            }
            cursor.continue();
          } else {
            resolve(out);
          }
        };
        req.onerror = () => resolve(out);
      });
      items.push(...legacyItems);
    }

    return items.sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

function clearPreviewTiles(containerEl) {
  if (!containerEl) return;
  for (const child of Array.from(containerEl.querySelectorAll('canvas'))) {
    child.width = 0;
    child.height = 0;
  }
  containerEl.innerHTML = '';
}

async function loadCaptureFromHistory(id, statusEl, previewImgEl, exportSectionEl, options = null) {
  const db = await openHistoryDb();
  let metaEntry = null;
  let legacyEntry = null;
  const externalTimer = options && options.timer ? options.timer : null;
  const ownTimer = externalTimer ? null : createLoadTimer(statusEl, 'Loading saved capture...');
  const timer = externalTimer || ownTimer;

  try {
    timer.update(5, 'Loading saved capture...');
    if (db.objectStoreNames.contains(HISTORY_META_STORE)) {
      metaEntry = await new Promise((resolve, reject) => {
        const tx = db.transaction(HISTORY_META_STORE, 'readonly');
        const req = tx.objectStore(HISTORY_META_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    }

    if (!metaEntry && db.objectStoreNames.contains(HISTORY_STORE)) {
      legacyEntry = await new Promise((resolve, reject) => {
        const tx = db.transaction(HISTORY_STORE, 'readonly');
        const req = tx.objectStore(HISTORY_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    }

    const entry = metaEntry || legacyEntry;
    if (!entry) {
      if (ownTimer) ownTimer.stop();
      return null;
    }

    releaseStitched();
    statusEl.style.display = 'block';
    if (options && typeof options.onMetaReady === 'function') {
      try { options.onMetaReady(entry); } catch (_) {}
    }

    const tiles = [];
    let cachedSinglePngBlob = null;

    if (metaEntry) {
      const tileCount = Number(metaEntry.tileCount) || 0;
      timer.update(12, `Reading saved capture (${tileCount} ${tileCount === 1 ? 'tile' : 'tiles'})...`);
      const tileRecords = await new Promise((resolve, reject) => {
        const tx = db.transaction(HISTORY_TILES_STORE, 'readonly');
        const idx = tx.objectStore(HISTORY_TILES_STORE).index('captureId');
        const req = idx.getAll(IDBKeyRange.only(id));
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      tileRecords.sort((a, b) => (a.index || 0) - (b.index || 0));
      if (tileRecords.length < tileCount) {
        throw new Error('Saved capture is incomplete');
      }
      let decodedCount = 0;
      const decodedTiles = await Promise.all(
        tileRecords.slice(0, tileCount).map(async (tb, i) => {
          if (!tb || !tb.blob) {
            throw new Error(`Missing tile ${i + 1} in saved capture`);
          }
          if (tileCount === 1 && tb.blob.type === 'image/png') {
            cachedSinglePngBlob = tb.blob;
          }
          const bmp = await createImageBitmap(tb.blob);
          const canvas = document.createElement('canvas');
          canvas.width = metaEntry.width;
          canvas.height = tb.height;
          const ctx = canvas.getContext('2d', { alpha: false });
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(bmp, 0, 0);
          bmp.close();
          decodedCount++;
          timer.update(20 + Math.round((decodedCount / Math.max(1, tileCount)) * 65), `Loading saved capture (${decodedCount}/${tileCount})...`);
          return { canvas, ctx, yStart: tb.yStart, height: tb.height };
        })
      );
      tiles.push(...decodedTiles);
    } else if (legacyEntry && Array.isArray(legacyEntry.tileBlobs) && legacyEntry.tileBlobs.length > 0) {
      const tileCount = legacyEntry.tileBlobs.length;
      for (let i = 0; i < tileCount; i++) {
        const tb = legacyEntry.tileBlobs[i];
        timer.update(10 + Math.round((i / Math.max(1, tileCount)) * 75), `Loading saved capture (${i + 1}/${tileCount})...`);
        if (tileCount === 1 && tb.blob && tb.blob.type === 'image/png') {
          cachedSinglePngBlob = tb.blob;
        }
        const bmp = await createImageBitmap(tb.blob);
        const canvas = document.createElement('canvas');
        canvas.width = legacyEntry.width;
        canvas.height = tb.height;
        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bmp, 0, 0);
        bmp.close();
        tiles.push({ canvas, ctx, yStart: tb.yStart, height: tb.height });
        if (i + 1 < tileCount) await yieldToUi();
      }
    }

    if (tiles.length === 0) {
      if (ownTimer) ownTimer.stop();
      return null;
    }

    timer.update(88, 'Preparing preview...');
    const fallbackThumbW = Math.min(900, entry.width);
    const fallbackThumbScale = fallbackThumbW / entry.width;
    const previewSrcH = entry.previewSrcHeight || Math.min(entry.height, Math.round(2400 / fallbackThumbScale));
    stitched = { width: entry.width, height: entry.height, dpr: entry.dpr || 1, tiles, previewSrcHeight: previewSrcH };
    setCaptureMeta({ title: entry.title, url: entry.url });
    if (cachedSinglePngBlob) {
      setCachedExportBlob('png', 1, cachedSinglePngBlob);
    }

    if (entry.thumbBlob) {
      if (previewImgEl) {
        previewObjectUrl = URL.createObjectURL(entry.thumbBlob);
        previewImgEl.src = previewObjectUrl;
      }
    } else if (previewImgEl) {
      const thumbCanvas = document.createElement('canvas');
      const thumbW = Math.min(900, entry.width);
      const thumbScale = thumbW / entry.width;
      const thumbSrcH = Math.min(entry.height, Math.round(2400 / thumbScale));
      thumbCanvas.width = thumbW;
      thumbCanvas.height = Math.max(1, Math.round(thumbSrcH * thumbScale));
      const thumbCtx = thumbCanvas.getContext('2d', { alpha: false });
      thumbCtx.imageSmoothingEnabled = true;
      thumbCtx.imageSmoothingQuality = 'high';
      drawTilesRegion(stitched, 0, thumbSrcH, thumbCtx, 0, thumbCanvas.width, thumbCanvas.height);
      const blob = await new Promise((resolve) => thumbCanvas.toBlob(resolve, 'image/jpeg', 0.9));
      thumbCanvas.width = 0;
      thumbCanvas.height = 0;
      if (blob) {
        previewObjectUrl = URL.createObjectURL(blob);
        previewImgEl.src = previewObjectUrl;
      }
    }

    if (ownTimer) {
      const elapsed = ownTimer.stop();
      statusEl.innerText = `${formatCaptureStatusText(stitched, stitched.dpr)} • ${elapsed}`;
    }
    exportSectionEl.style.display = 'block';
    return entry;
  } catch (err) {
    if (ownTimer) ownTimer.stop();
    throw err;
  } finally {
    db.close();
  }
}

async function deleteCaptureFromHistory(id) {
  const db = await openHistoryDb();
  try {
    await deleteHistoryRecordFromDb(db, id);
    notifyHistoryChanged('deleted', id);
  } finally {
    db.close();
  }
}

async function clearCaptureHistory() {
  const db = await openHistoryDb();
  try {
    const storeNames = [];
    if (db.objectStoreNames.contains(HISTORY_META_STORE)) storeNames.push(HISTORY_META_STORE);
    if (db.objectStoreNames.contains(HISTORY_TILES_STORE)) storeNames.push(HISTORY_TILES_STORE);
    if (db.objectStoreNames.contains(HISTORY_STORE)) storeNames.push(HISTORY_STORE);
    if (storeNames.length === 0) return;

    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeNames, 'readwrite');
      for (const name of storeNames) tx.objectStore(name).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    notifyHistoryChanged('cleared', null);
  } finally {
    db.close();
  }
}

function releaseStitched() {
  clearFastExportCache();
  if (stitched && stitched.tiles) {
    for (const tile of stitched.tiles) {
      tile.canvas.width = 0;
      tile.canvas.height = 0;
    }
  }
  stitched = null;
  activeAnnotations = { crop: null, items: [] };
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

async function decodeBitmap(dataUrl) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return await createImageBitmap(blob);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function fetchSlice(index) {
  const res = await chrome.runtime.sendMessage({ type: 'GET_CAPTURE_SLICE', index });
  return res ? res.slice : null;
}

function buildCatmullRomTable(srcSize, dstSize, padStart, paddedSize) {
  const idx = new Int32Array(dstSize * 4);
  const wts = new Float32Array(dstSize * 4);
  const ratio = srcSize / dstSize;
  const maxIdx = paddedSize - 1;

  for (let d = 0; d < dstSize; d++) {
    const f = (d + 0.5) * ratio - 0.5 + padStart;
    const base = Math.floor(f);
    const t = f - base;
    const t2 = t * t;
    const t3 = t2 * t;

    const o = d * 4;
    idx[o] = Math.max(0, Math.min(maxIdx, base - 1));
    idx[o + 1] = Math.max(0, Math.min(maxIdx, base));
    idx[o + 2] = Math.max(0, Math.min(maxIdx, base + 1));
    idx[o + 3] = Math.max(0, Math.min(maxIdx, base + 2));

    wts[o] = -0.5 * t3 + t2 - 0.5 * t;
    wts[o + 1] = 1.5 * t3 - 2.5 * t2 + 1.0;
    wts[o + 2] = -1.5 * t3 + 2.0 * t2 + 0.5 * t;
    wts[o + 3] = 0.5 * t3 - 0.5 * t2;
  }

  return { idx, wts };
}

function upscaleRegionBicubic(bitmap, srcX, srcY, srcW, srcH, dstW, dstH) {
  const padLeft = srcX > 0 ? 1 : 0;
  const padRight = (srcX + srcW < bitmap.width) ? 1 : 0;
  const padTop = srcY > 0 ? 1 : 0;
  const padBottom = (srcY + srcH < bitmap.height) ? 1 : 0;

  const cropX = srcX - padLeft;
  const cropY = srcY - padTop;
  const cropW = srcW + padLeft + padRight;
  const cropH = srcH + padTop + padBottom;

  const scratch = document.createElement('canvas');
  scratch.width = cropW;
  scratch.height = cropH;
  const sCtx = scratch.getContext('2d', { alpha: false, willReadFrequently: true });
  sCtx.imageSmoothingEnabled = false;
  sCtx.drawImage(bitmap, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  const srcData = sCtx.getImageData(0, 0, cropW, cropH).data;
  scratch.width = 0;
  scratch.height = 0;

  const hTab = buildCatmullRomTable(srcW, dstW, padLeft, cropW);
  const vTab = buildCatmullRomTable(srcH, dstH, padTop, cropH);
  const hIdx = hTab.idx;
  const hWts = hTab.wts;
  const vIdx = vTab.idx;
  const vWts = vTab.wts;

  const tmp = new Float32Array(cropH * dstW * 3);
  const srcRowStride = cropW * 4;
  const tmpRowStride = dstW * 3;

  for (let y = 0; y < cropH; y++) {
    const sRow = y * srcRowStride;
    const tRow = y * tmpRowStride;
    for (let x = 0; x < dstW; x++) {
      const o = x * 4;
      const i0 = sRow + (hIdx[o] << 2);
      const i1 = sRow + (hIdx[o + 1] << 2);
      const i2 = sRow + (hIdx[o + 2] << 2);
      const i3 = sRow + (hIdx[o + 3] << 2);
      const w0 = hWts[o];
      const w1 = hWts[o + 1];
      const w2 = hWts[o + 2];
      const w3 = hWts[o + 3];
      const dst = tRow + x * 3;

      for (let c = 0; c < 3; c++) {
        const p1 = srcData[i1 + c];
        const p2 = srcData[i2 + c];
        let v = srcData[i0 + c] * w0 + p1 * w1 + p2 * w2 + srcData[i3 + c] * w3;
        const lo = p1 < p2 ? p1 : p2;
        const hi = p1 > p2 ? p1 : p2;
        if (v < lo) v = lo;
        else if (v > hi) v = hi;
        tmp[dst + c] = v;
      }
    }
  }

  const outImg = new ImageData(dstW, dstH);
  const out = outImg.data;

  for (let y = 0; y < dstH; y++) {
    const o = y * 4;
    const r0 = vIdx[o] * tmpRowStride;
    const r1 = vIdx[o + 1] * tmpRowStride;
    const r2 = vIdx[o + 2] * tmpRowStride;
    const r3 = vIdx[o + 3] * tmpRowStride;
    const w0 = vWts[o];
    const w1 = vWts[o + 1];
    const w2 = vWts[o + 2];
    const w3 = vWts[o + 3];
    const outRow = y * dstW * 4;

    for (let x = 0; x < dstW; x++) {
      const tOff = x * 3;
      const oOff = outRow + (x << 2);
      for (let c = 0; c < 3; c++) {
        const p1 = tmp[r1 + tOff + c];
        const p2 = tmp[r2 + tOff + c];
        let v = tmp[r0 + tOff + c] * w0 + p1 * w1 + p2 * w2 + tmp[r3 + tOff + c] * w3;
        const lo = p1 < p2 ? p1 : p2;
        const hi = p1 > p2 ? p1 : p2;
        if (v < lo) v = lo;
        else if (v > hi) v = hi;
        out[oOff + c] = v;
      }
      out[oOff + 3] = 255;
    }
  }

  return outImg;
}

async function sharpenTileCanvas(canvas, ctx, scaleRatio, onChunkProgress = null) {
  const width = canvas.width;
  const height = canvas.height;
  if (width < 5 || height < 5 || scaleRatio <= 1.05) return;

  const radius = scaleRatio >= 2.25 ? 2 : 1;
  const strength = Math.min(1.35, 0.65 + (scaleRatio - 1) * 0.35);
  const fineStrength = scaleRatio >= 2.25 ? 0.45 : 0;
  const chunkRows = 1024;
  const rowStride = width * 4;
  const readCanvas = document.createElement('canvas');
  readCanvas.width = width;
  readCanvas.height = Math.min(height, chunkRows + radius * 2);
  const readCtx = readCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
  readCtx.imageSmoothingEnabled = false;
  let prevOverlap = null;

  try {
    for (let chunkTop = 0; chunkTop < height; chunkTop += chunkRows) {
      const chunkBottom = Math.min(height, chunkTop + chunkRows);
      const chunkH = chunkBottom - chunkTop;
      const y0 = Math.max(0, chunkTop - radius);
      const y1 = Math.min(height, chunkBottom + radius);
      const srcH = y1 - y0;

      readCtx.drawImage(canvas, 0, y0, width, srcH, 0, 0, width, srcH);
      const srcData = readCtx.getImageData(0, 0, width, srcH).data;
      if (prevOverlap) {
        srcData.set(prevOverlap, 0);
      }
      if (chunkBottom < height) {
        const overlapStart = (chunkBottom - radius - y0) * rowStride;
        prevOverlap = srcData.slice(overlapStart, overlapStart + radius * rowStride);
      } else {
        prevOverlap = null;
      }

      const lum = new Float32Array(width * srcH);
      for (let p = 0, i = 0; p < lum.length; p++, i += 4) {
        lum[p] = 0.299 * srcData[i] + 0.587 * srcData[i + 1] + 0.114 * srcData[i + 2];
      }

      const outImg = new ImageData(width, chunkH);
      const out = outImg.data;

      for (let y = 0; y < chunkH; y++) {
        const gy = chunkTop + y;
        const ly = gy - y0;
        const srcRowOffset = ly * rowStride;
        const outRowOffset = y * rowStride;

        if (gy < radius || gy >= height - radius) {
          out.set(srcData.subarray(srcRowOffset, srcRowOffset + rowStride), outRowOffset);
          continue;
        }

        for (let bx = 0; bx < radius; bx++) {
          const lOff = bx << 2;
          const rOff = (width - 1 - bx) << 2;
          for (let ch = 0; ch < 4; ch++) {
            out[outRowOffset + lOff + ch] = srcData[srcRowOffset + lOff + ch];
            out[outRowOffset + rOff + ch] = srcData[srcRowOffset + rOff + ch];
          }
        }

        const lRow = ly * width;
        const lUp = (ly - radius) * width;
        const lDn = (ly + radius) * width;
        const lUp1 = (ly - 1) * width;
        const lDn1 = (ly + 1) * width;

        for (let x = radius; x < width - radius; x++) {
          const c = lum[lRow + x];
          const l = lum[lRow + x - radius];
          const r = lum[lRow + x + radius];
          const u = lum[lUp + x];
          const d = lum[lDn + x];
          const ul = lum[lUp + x - radius];
          const ur = lum[lUp + x + radius];
          const dl = lum[lDn + x - radius];
          const dr = lum[lDn + x + radius];

          const blur = (4 * c + 2 * (l + r + u + d) + ul + ur + dl + dr) * 0.0625;
          let diff = (c - blur) * strength;

          if (fineStrength > 0) {
            const blur1 = (
              4 * c +
              2 * (lum[lRow + x - 1] + lum[lRow + x + 1] + lum[lUp1 + x] + lum[lDn1 + x]) +
              lum[lUp1 + x - 1] + lum[lUp1 + x + 1] + lum[lDn1 + x - 1] + lum[lDn1 + x + 1]
            ) * 0.0625;
            diff += (c - blur1) * fineStrength;
          }

          let deltaY = 0;
          if (diff > 2.2 || diff < -2.2) {
            let minY = c;
            let maxY = c;
            if (l < minY) minY = l; else if (l > maxY) maxY = l;
            if (r < minY) minY = r; else if (r > maxY) maxY = r;
            if (u < minY) minY = u; else if (u > maxY) maxY = u;
            if (d < minY) minY = d; else if (d > maxY) maxY = d;
            if (ul < minY) minY = ul; else if (ul > maxY) maxY = ul;
            if (ur < minY) minY = ur; else if (ur > maxY) maxY = ur;
            if (dl < minY) minY = dl; else if (dl > maxY) maxY = dl;
            if (dr < minY) minY = dr; else if (dr > maxY) maxY = dr;

            const maxUp = (maxY - c) + 2;
            const maxDown = (minY - c) - 2;
            deltaY = diff;
            if (deltaY > maxUp) deltaY = maxUp;
            else if (deltaY < maxDown) deltaY = maxDown;
          }

          const cIdx = srcRowOffset + (x << 2);
          const oIdx = outRowOffset + (x << 2);
          if (deltaY === 0) {
            out[oIdx] = srcData[cIdx];
            out[oIdx + 1] = srcData[cIdx + 1];
            out[oIdx + 2] = srcData[cIdx + 2];
            out[oIdx + 3] = 255;
          } else {
            out[oIdx] = srcData[cIdx] + deltaY;
            out[oIdx + 1] = srcData[cIdx + 1] + deltaY;
            out[oIdx + 2] = srcData[cIdx + 2] + deltaY;
            out[oIdx + 3] = 255;
          }
        }
      }

      ctx.putImageData(outImg, 0, chunkTop);
      if (typeof onChunkProgress === 'function') {
        onChunkProgress(chunkBottom / height);
      }
      await yieldToUi();
    }
  } finally {
    readCanvas.width = 0;
    readCanvas.height = 0;
  }
}

function extractLumaStripFromBitmap(bitmap, srcX, srcY, srcW, srcH, sampleW = 128) {
  const x = Math.max(0, Math.min(bitmap.width - 1, Math.round(srcX)));
  const y = Math.max(0, Math.min(bitmap.height - 1, Math.round(srcY)));
  const w = Math.max(1, Math.min(bitmap.width - x, Math.round(srcW)));
  const h = Math.max(1, Math.min(bitmap.height - y, Math.round(srcH)));
  const sw = Math.min(sampleW, Math.max(16, w));
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, x, y, w, h, 0, 0, sw, h);
  const rgba = ctx.getImageData(0, 0, sw, h).data;
  canvas.width = 0;
  canvas.height = 0;
  const luma = new Uint8Array(sw * h);
  for (let i = 0, j = 0; i < luma.length; i++, j += 4) {
    luma[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  }
  return { luma, sw, height: h };
}

function computeStripMeanVariance(strip) {
  const { luma, sw, height } = strip;
  let totalVar = 0;
  let rows = 0;
  const step = Math.max(1, Math.floor(height / 24));
  for (let r = 0; r < height; r += step) {
    const off = r * sw;
    let mean = 0;
    for (let x = 0; x < sw; x++) mean += luma[off + x];
    mean /= sw;
    let v = 0;
    for (let x = 0; x < sw; x++) {
      const d = luma[off + x] - mean;
      v += d * d;
    }
    totalVar += v / sw;
    rows++;
  }
  return rows > 0 ? totalVar / rows : 0;
}

function findSeamOverlapPx(prevTail, currBitmap, contentLeft, contentW, visTopPx, expectedOverlapPx, nativeDpr) {
  if (!prevTail || prevTail.height < 12) return expectedOverlapPx;
  if (prevTail.variance < 16) return expectedOverlapPx;

  const tailH = prevTail.height;
  const sw = prevTail.sw;
  const expectedMatchTopY = visTopPx + expectedOverlapPx - tailH;
  const searchRadius = Math.max(24, Math.round(96 * nativeDpr));
  const winTop = Math.max(visTopPx, expectedMatchTopY - searchRadius);
  const winBottom = Math.min(currBitmap.height, expectedMatchTopY + tailH + searchRadius);
  if (winBottom - winTop < tailH) return expectedOverlapPx;

  const currStrip = extractLumaStripFromBitmap(currBitmap, contentLeft, winTop, contentW, winBottom - winTop, sw);
  if (currStrip.sw !== sw || currStrip.height < tailH) return expectedOverlapPx;

  const maxLocalY = currStrip.height - tailH;
  const prevLuma = prevTail.luma;
  const currLuma = currStrip.luma;

  const bandMad = (localY, rowStep) => {
    let err = 0;
    let cnt = 0;
    for (let r = 0; r < tailH; r += rowStep) {
      const offP = r * sw;
      const offC = (localY + r) * sw;
      let rowErr = 0;
      for (let x = 0; x < sw; x++) {
        rowErr += Math.abs(prevLuma[offP + x] - currLuma[offC + x]);
      }
      err += rowErr / sw;
      cnt++;
    }
    return cnt > 0 ? err / cnt : Infinity;
  };

  let bestLocalY = -1;
  let bestErr = Infinity;
  const coarseStep = Math.max(2, Math.round(nativeDpr * 2));
  const coarseRowStep = Math.max(2, Math.floor(tailH / 16));
  for (let ly = 0; ly <= maxLocalY; ly += coarseStep) {
    const e = bandMad(ly, coarseRowStep);
    if (e < bestErr) {
      bestErr = e;
      bestLocalY = ly;
    }
  }
  if (bestLocalY < 0) return expectedOverlapPx;

  const fineStart = Math.max(0, bestLocalY - coarseStep - 2);
  const fineEnd = Math.min(maxLocalY, bestLocalY + coarseStep + 2);
  bestErr = Infinity;
  for (let ly = fineStart; ly <= fineEnd; ly++) {
    const e = bandMad(ly, 1);
    if (e < bestErr) {
      bestErr = e;
      bestLocalY = ly;
    }
  }

  const expectedLocalY = expectedMatchTopY - winTop;
  const expectedErr = (expectedLocalY >= 0 && expectedLocalY <= maxLocalY)
    ? bandMad(expectedLocalY, 1)
    : Infinity;

  const bestCandTopY = winTop + bestLocalY;
  const shiftPx = Math.abs(bestCandTopY - expectedMatchTopY);
  const accept = bestErr < 9.5 && (
    expectedErr === Infinity ||
    bestErr <= expectedErr - 0.35 ||
    shiftPx <= Math.round(6 * nativeDpr)
  );
  if (!accept) return expectedOverlapPx;

  return Math.max(0, Math.min(currBitmap.height - visTopPx, (bestCandTopY + tailH) - visTopPx));
}

async function stitchFromBackground(count, statusEl, previewImgEl, exportSectionEl, meta = null) {
  releaseStitched();
  const baseLabel = getPageModeSettings() === 'multi'
    ? 'Segmenting pages...'
    : 'Stitching image...';
  const externalTimer = meta && meta.timer ? meta.timer : null;
  const ownTimer = externalTimer ? null : createLoadTimer(statusEl, baseLabel);
  const timer = externalTimer || ownTimer;
  timer.update(2, baseLabel);

  try {
    if (meta && (meta.title || meta.url)) {
      setCaptureMeta(meta);
    } else {
      const bgMeta = await chrome.runtime.sendMessage({ type: 'GET_CAPTURE_META' }).catch(() => null);
      if (bgMeta) setCaptureMeta({ title: bgMeta.title, url: bgMeta.url });
    }

    if (count <= 0) {
      if (ownTimer) ownTimer.stop();
      statusEl.innerText = '❌ Nothing captured.';
      return null;
    }

    const tiles = [];
    let nativeDpr = 1;
    let targetDpr = 1;
    let scaleRatio = 1;
    let useNativeCopy = true;
    let srcLeftPx = 0;
    let srcWidthPx = 0;
    let outWidth = 0;
    let hasSidebars = false;
    let innerSrcLeftPx = 0;
    let innerSrcWidthPx = 0;
    let innerDstLeftPx = 0;
    let innerDstWidthPx = 0;
    let leftBgColor = '#ffffff';
    let rightBgColor = '#ffffff';
    let maxTileHeight = 8192;
    let capturedUntilDocPx = 0;
    let totalSrcHeight = 0;
    let totalPhysicalHeight = 0;
    let validSlices = 0;
    let prevTailStrip = null;

    function ensureTileForY(y) {
      const tileIndex = Math.max(0, Math.floor(y / maxTileHeight));
      while (tiles.length <= tileIndex) {
        const yStart = tiles.length * maxTileHeight;
        const tileCanvas = document.createElement('canvas');
        tileCanvas.width = outWidth;
        tileCanvas.height = maxTileHeight;
        const tCtx = tileCanvas.getContext('2d', { alpha: false, willReadFrequently: !useNativeCopy });
        tCtx.imageSmoothingEnabled = !useNativeCopy;
        if (!useNativeCopy) tCtx.imageSmoothingQuality = 'high';
        tiles.push({ canvas: tileCanvas, ctx: tCtx, yStart, height: maxTileHeight });
      }
      return tiles[tileIndex];
    }

    const loadSliceAndBitmap = async (idx) => {
      const slice = await fetchSlice(idx);
      if (!slice || !slice.dataUrl) return null;
      const bitmap = await decodeBitmap(slice.dataUrl);
      slice.dataUrl = null;
      return { step: slice.step, bitmap };
    };

    let nextLoadedPromise = count > 0 ? loadSliceAndBitmap(0) : null;
    for (let i = 0; i < count; i++) {
      timer.update(5 + Math.round((i / Math.max(1, count)) * 55), `${baseLabel} (${i + 1}/${count})`);
      const loaded = await nextLoadedPromise;
      nextLoadedPromise = (i + 1 < count) ? loadSliceAndBitmap(i + 1) : null;
      if (!loaded || !loaded.bitmap) continue;

      const { step, bitmap } = loaded;

      try {
        const isFirstSlice = validSlices === 0;
        if (isFirstSlice) {
          nativeDpr = bitmap.width / Math.max(1, step.windowWidth || bitmap.width);
          targetDpr = step.targetDpr
            ? Math.min(3, Math.max(1, Number(step.targetDpr) || nativeDpr))
            : nativeDpr;
          scaleRatio = targetDpr / nativeDpr;
          useNativeCopy = Math.abs(targetDpr - nativeDpr) <= 0.02;
          srcLeftPx = Math.round(step.visLeft * nativeDpr);
          srcWidthPx = Math.max(1, Math.min(bitmap.width - srcLeftPx, Math.round(step.visWidth * nativeDpr)));
          outWidth = useNativeCopy
            ? srcWidthPx
            : Math.max(1, Math.round(step.visWidth * targetDpr));
          // Keep tiles within safe GPU/canvas memory bounds at 2x/3x
          maxTileHeight = Math.min(8192, Math.max(1000, Math.floor(48_000_000 / Math.max(1, outWidth))));

          if (step.isInner && typeof step.scrollerLeft === 'number' && typeof step.scrollerWidth === 'number') {
            innerSrcLeftPx = Math.max(srcLeftPx, Math.min(srcLeftPx + srcWidthPx - 1, Math.round(step.scrollerLeft * nativeDpr)));
            innerSrcWidthPx = Math.max(1, Math.min(srcLeftPx + srcWidthPx - innerSrcLeftPx, Math.round(step.scrollerWidth * nativeDpr)));
            hasSidebars = (innerSrcLeftPx > srcLeftPx + 1) || (innerSrcLeftPx + innerSrcWidthPx < srcLeftPx + srcWidthPx - 1);
            if (hasSidebars) {
              innerDstLeftPx = useNativeCopy
                ? (innerSrcLeftPx - srcLeftPx)
                : Math.round((innerSrcLeftPx - srcLeftPx) * scaleRatio);
              innerDstWidthPx = useNativeCopy
                ? innerSrcWidthPx
                : Math.max(1, Math.min(outWidth - innerDstLeftPx, Math.round(innerSrcWidthPx * scaleRatio)));
              leftBgColor = step.leftBgColor || '#ffffff';
              rightBgColor = step.rightBgColor || '#ffffff';
            }
          }
        }

        const isLast = i === count - 1;
        const sliceTopDocPx = Math.round(step.docYAtVisTop * nativeDpr);
        const visTopPx = Math.round(step.visTop * nativeDpr);
        const plannedOverlapCss = step.plannedOverlapCss || Math.min(48, Math.max(16, Math.round((step.visHeight || 0) * 0.06)));
        const bottomTrimCss = isLast ? 0 : Math.min(72, Math.floor(plannedOverlapCss * 0.5), Math.floor((step.visHeight || 0) * 0.1));
        const bottomTrim = isLast ? 0 : Math.max(2, Math.round(bottomTrimCss * nativeDpr));
        const visHeightPx = Math.max(1, Math.min(bitmap.height - visTopPx, Math.round(step.visHeight * nativeDpr)) - bottomTrim);
        const maxDocPx = Math.round(step.scrollHeight * nativeDpr);
        const sliceBottomDocPx = Math.min(maxDocPx, sliceTopDocPx + visHeightPx);

        if (isFirstSlice) capturedUntilDocPx = sliceTopDocPx;
        validSlices++;

        const expectedOverlapPx = Math.max(0, capturedUntilDocPx - sliceTopDocPx);
        const contentLeftPx = hasSidebars ? innerSrcLeftPx : srcLeftPx;
        const contentWidthPx = hasSidebars ? innerSrcWidthPx : srcWidthPx;
        const overlapPx = (!isFirstSlice && prevTailStrip)
          ? findSeamOverlapPx(prevTailStrip, bitmap, contentLeftPx, contentWidthPx, visTopPx, expectedOverlapPx, nativeDpr)
          : expectedOverlapPx;
        const newHeightPx = Math.min(
          Math.max(0, bitmap.height - (visTopPx + overlapPx) - bottomTrim),
          Math.max(0, sliceBottomDocPx - (sliceTopDocPx + overlapPx))
        );
        if (newHeightPx <= 0) continue;

        const dstYStart = useNativeCopy ? totalSrcHeight : Math.round(totalSrcHeight * scaleRatio);
        const dstYEnd = useNativeCopy
          ? totalSrcHeight + newHeightPx
          : Math.round((totalSrcHeight + newHeightPx) * scaleRatio);
        const dstSliceH = dstYEnd - dstYStart;
        if (dstSliceH <= 0) {
          totalSrcHeight += newHeightPx;
          capturedUntilDocPx = sliceTopDocPx + overlapPx + newHeightPx;
          continue;
        }

        const useSidebarComposite = !isFirstSlice && hasSidebars;
        const sliceSrcStartY = visTopPx + overlapPx;
        const sliceSrcLeft = Math.max(0, Math.min(bitmap.width - 1, useSidebarComposite ? innerSrcLeftPx : srcLeftPx));
        const sliceSrcW = Math.max(1, Math.min(bitmap.width - sliceSrcLeft, useSidebarComposite ? innerSrcWidthPx : srcWidthPx));
        const sliceSrcH = Math.max(1, Math.min(bitmap.height - sliceSrcStartY, newHeightPx));
        const drawDstLeft = useSidebarComposite ? innerDstLeftPx : 0;
        const drawDstW = useSidebarComposite ? innerDstWidthPx : outWidth;
        const useBicubicUpscale = !useNativeCopy && scaleRatio > 1.05 && sliceSrcW >= 2 && sliceSrcH >= 2;
        let upscaledSliceImg = null;
        if (useBicubicUpscale) {
          upscaledSliceImg = upscaleRegionBicubic(
            bitmap,
            sliceSrcLeft,
            sliceSrcStartY,
            sliceSrcW,
            sliceSrcH,
            drawDstW,
            dstSliceH
          );
        }

        let remainingDst = dstSliceH;
        let curDstY = dstYStart;

        while (remainingDst > 0) {
          const tile = ensureTileForY(curDstY);
          const offsetInTile = curDstY - tile.yStart;
          const drawH = Math.min(remainingDst, tile.height - offsetInTile);
          if (drawH <= 0 || !Number.isFinite(drawH)) break;
          if (useSidebarComposite) {
            if (drawDstLeft > 0) {
              tile.ctx.fillStyle = leftBgColor;
              tile.ctx.fillRect(0, offsetInTile, drawDstLeft, drawH);
            }
            const rightStart = drawDstLeft + drawDstW;
            if (rightStart < outWidth) {
              tile.ctx.fillStyle = rightBgColor;
              tile.ctx.fillRect(rightStart, offsetInTile, outWidth - rightStart, drawH);
            }
          }
          if (useNativeCopy) {
            const curSrcY = sliceSrcStartY + (curDstY - dstYStart);
            const curDrawH = Math.max(1, Math.min(bitmap.height - curSrcY, drawH));
            tile.ctx.drawImage(
              bitmap,
              sliceSrcLeft, curSrcY, sliceSrcW, curDrawH,
              drawDstLeft, offsetInTile, drawDstW, drawH
            );
          } else if (upscaledSliceImg) {
            const imgOffsetY = curDstY - dstYStart;
            tile.ctx.putImageData(
              upscaledSliceImg,
              drawDstLeft,
              offsetInTile - imgOffsetY,
              0,
              imgOffsetY,
              drawDstW,
              drawH
            );
          } else {
            const segSrcY = sliceSrcStartY + ((curDstY - dstYStart) / dstSliceH) * sliceSrcH;
            const segSrcH = (drawH / dstSliceH) * sliceSrcH;
            tile.ctx.drawImage(
              bitmap,
              sliceSrcLeft, segSrcY, sliceSrcW, segSrcH,
              drawDstLeft, offsetInTile, drawDstW, drawH
            );
          }
          curDstY += drawH;
          remainingDst -= drawH;
        }

        totalSrcHeight += newHeightPx;
        totalPhysicalHeight = dstYEnd;
        capturedUntilDocPx = sliceTopDocPx + overlapPx + newHeightPx;

        if (!isLast) {
          const tailH = Math.min(Math.round(48 * nativeDpr), sliceSrcH);
          if (tailH >= 12) {
            const tail = extractLumaStripFromBitmap(
              bitmap,
              contentLeftPx,
              sliceSrcStartY + sliceSrcH - tailH,
              contentWidthPx,
              tailH,
              128
            );
            tail.variance = computeStripMeanVariance(tail);
            prevTailStrip = tail;
          } else {
            prevTailStrip = null;
          }
        } else {
          prevTailStrip = null;
        }
      } finally {
        bitmap.close();
      }
      await yieldToUi();
    }

    chrome.runtime.sendMessage({ type: 'CLEAR_CAPTURE' }).catch(() => {});

    if (validSlices === 0 || totalPhysicalHeight <= 0) {
      if (ownTimer) ownTimer.stop();
      statusEl.innerText = '❌ Nothing captured.';
      return null;
    }

    const lastTile = tiles[tiles.length - 1];
    const exactLastH = totalPhysicalHeight - lastTile.yStart;
    if (exactLastH > 0 && exactLastH < lastTile.height) {
      const trimmed = document.createElement('canvas');
      trimmed.width = outWidth;
      trimmed.height = exactLastH;
      const tCtx = trimmed.getContext('2d', { alpha: false, willReadFrequently: !useNativeCopy });
      tCtx.imageSmoothingEnabled = false;
      tCtx.drawImage(lastTile.canvas, 0, 0, outWidth, exactLastH, 0, 0, outWidth, exactLastH);
      lastTile.canvas.width = 0;
      lastTile.canvas.height = 0;
      lastTile.canvas = trimmed;
      lastTile.ctx = tCtx;
      lastTile.height = exactLastH;
    }

    if (!useNativeCopy && scaleRatio > 1.05) {
      for (let t = 0; t < tiles.length; t++) {
        const tile = tiles[t];
        await sharpenTileCanvas(tile.canvas, tile.ctx, scaleRatio, (frac) => {
          const overall = (t + frac) / Math.max(1, tiles.length);
          timer.update(60 + Math.round(overall * 15), 'Enhancing HiDPI sharpness...');
        });
      }
    }

    timer.update(76, 'Preparing thumbnail...');
    const outHeight = totalPhysicalHeight;
    const dpr = targetDpr;
    stitched = { width: outWidth, height: outHeight, dpr, tiles };

    const thumbCanvas = document.createElement('canvas');
    const thumbW = Math.min(900, outWidth);
    const thumbScale = thumbW / outWidth;
    const previewSrcH = Math.min(outHeight, Math.round(2400 / thumbScale));
    stitched.previewSrcHeight = previewSrcH;
    thumbCanvas.width = thumbW;
    thumbCanvas.height = Math.max(1, Math.round(previewSrcH * thumbScale));
    const thumbCtx = thumbCanvas.getContext('2d', { alpha: false });
    thumbCtx.imageSmoothingEnabled = true;
    thumbCtx.imageSmoothingQuality = 'high';
    drawTilesRegion(stitched, 0, previewSrcH, thumbCtx, 0, thumbCanvas.width, thumbCanvas.height);

    const thumbBlob = await new Promise((resolve) => thumbCanvas.toBlob(resolve, 'image/jpeg', 0.9));
    thumbCanvas.width = 0;
    thumbCanvas.height = 0;
    if (thumbBlob && previewImgEl) {
      previewObjectUrl = URL.createObjectURL(thumbBlob);
      previewImgEl.src = previewObjectUrl;
    }

    timer.update(80, 'Saving to history...');
    const savedId = await saveStitchedToHistory(stitched, thumbBlob, currentCaptureMeta, (frac) => {
      timer.update(80 + Math.round(frac * 10), 'Saving to history...');
    }).catch((err) => {
      console.warn('History save failed:', err);
      return null;
    });

    if (ownTimer) {
      const elapsed = ownTimer.stop();
      statusEl.innerText = `${formatCaptureStatusText(stitched, dpr, {
        stoppedEarly: Boolean(meta && meta.stoppedEarly)
      })} • ${elapsed}`;
    }
    exportSectionEl.style.display = 'block';

    return savedId;
  } catch (err) {
    if (ownTimer) ownTimer.stop();
    throw err;
  }
}

function drawTilesRegion(stitchedObj, srcY, srcH, targetCtx, dstY, dstW, dstH) {
  const exact1to1 = (dstW === stitchedObj.width && dstH === srcH);
  const scaleY = dstH / srcH;

  for (const tile of stitchedObj.tiles) {
    const overlapTop = Math.max(srcY, tile.yStart);
    const overlapBottom = Math.min(srcY + srcH, tile.yStart + tile.height);
    const h = overlapBottom - overlapTop;
    if (h <= 0) continue;

    const localDstY = exact1to1 ? (dstY + (overlapTop - srcY)) : (dstY + (overlapTop - srcY) * scaleY);
    const localDstH = exact1to1 ? h : (h * scaleY);

    targetCtx.drawImage(
      tile.canvas,
      0, overlapTop - tile.yStart, stitchedObj.width, h,
      0, localDstY, dstW, localDstH
    );
  }
}

function drawStitchedRegion(srcX, srcY, srcW, srcH, targetCtx, dstX, dstY, dstW, dstH) {
  if (!stitched || srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return;
  const clampedX = Math.max(0, Math.min(stitched.width - 1, srcX));
  const clampedW = Math.min(stitched.width - clampedX, srcW);
  if (clampedW <= 0) return;
  const scaleY = dstH / srcH;

  for (const tile of stitched.tiles) {
    const overlapTop = Math.max(srcY, tile.yStart);
    const overlapBottom = Math.min(srcY + srcH, tile.yStart + tile.height);
    const h = overlapBottom - overlapTop;
    if (h <= 0) continue;

    const localDstY = dstY + (overlapTop - srcY) * scaleY;
    const localDstH = h * scaleY;

    targetCtx.drawImage(
      tile.canvas,
      clampedX, overlapTop - tile.yStart, clampedW, h,
      dstX, localDstY, dstW, localDstH
    );
  }
}

async function renderFullPreviewTiles(containerEl, maxWidth = null, onProgress = null) {
  if (!containerEl) return false;
  clearPreviewTiles(containerEl);
  if (!stitched || !stitched.tiles || stitched.tiles.length === 0) return false;

  const viewerDpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  const effectiveMaxW = maxWidth || Math.max(2400, Math.round(1200 * viewerDpr));
  const previewW = Math.max(1, Math.min(effectiveMaxW, stitched.width));
  const scale = previewW / stitched.width;
  const maxStripH = 4000;
  const maxSrcStripH = Math.max(1, Math.floor(maxStripH / scale));
  const totalStrips = Math.max(1, Math.ceil(stitched.height / maxSrcStripH));
  let stripIdx = 0;

  for (let srcY = 0; srcY < stitched.height; srcY += maxSrcStripH) {
    const srcH = Math.min(maxSrcStripH, stitched.height - srcY);
    const dstH = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.className = 'preview-tile';
    canvas.width = previewW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = scale < 1;
    ctx.imageSmoothingQuality = 'high';
    drawTilesRegion(stitched, srcY, srcH, ctx, 0, previewW, dstH);
    containerEl.appendChild(canvas);
    stripIdx++;
    if (typeof onProgress === 'function') {
      onProgress(stripIdx / totalStrips);
    }
    if (stripIdx < totalStrips) {
      await yieldToUi();
    }
  }
  return true;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(typeStr, dataBytes) {
  const len = dataBytes.length;
  const chunk = new Uint8Array(12 + len);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, len, false);
  for (let i = 0; i < 4; i++) chunk[4 + i] = typeStr.charCodeAt(i);
  chunk.set(dataBytes, 8);
  view.setUint32(8 + len, crc32(chunk.subarray(4, 8 + len)), false);
  return chunk;
}

async function buildFullPngBlob(stitchedObj) {
  const { width, height, tiles } = stitchedObj;

  if (height <= 32500 && width * height <= 160_000_000) {
    let singleCanvas;
    if (tiles.length === 1) {
      singleCanvas = tiles[0].canvas;
    } else {
      singleCanvas = document.createElement('canvas');
      singleCanvas.width = width;
      singleCanvas.height = height;
      const ctx = singleCanvas.getContext('2d', { alpha: false });
      ctx.imageSmoothingEnabled = false;
      drawTilesRegion(stitchedObj, 0, height, ctx, 0, width, height);
    }
    const blob = await new Promise((resolve) => singleCanvas.toBlob(resolve, 'image/png'));
    if (tiles.length > 1) {
      singleCanvas.width = 0;
      singleCanvas.height = 0;
    }
    return blob;
  }

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const pngParts = [signature, makePngChunk('IHDR', ihdr)];
  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  const reader = cs.readable.getReader();

  const readPromise = (async () => {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.length > 0) pngParts.push(makePngChunk('IDAT', value));
    }
  })();

  const STRIP_ROWS = 256;
  const rowBytes = 1 + width * 3;
  for (const tile of tiles) {
    for (let y = 0; y < tile.height; y += STRIP_ROWS) {
      const rows = Math.min(STRIP_ROWS, tile.height - y);
      const rgba = tile.ctx.getImageData(0, y, width, rows).data;
      const scanlines = new Uint8Array(rows * rowBytes);

      let srcIdx = 0, dstIdx = 0;
      for (let r = 0; r < rows; r++) {
        scanlines[dstIdx++] = 0;
        for (let x = 0; x < width; x++) {
          scanlines[dstIdx++] = rgba[srcIdx++];
          scanlines[dstIdx++] = rgba[srcIdx++];
          scanlines[dstIdx++] = rgba[srcIdx++];
          srcIdx++;
        }
      }
      await writer.write(scanlines);
    }
  }
  await writer.close();
  await readPromise;

  pngParts.push(makePngChunk('IEND', new Uint8Array(0)));
  return new Blob(pngParts, { type: 'image/png' });
}

function buildZipBlob(entries) {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  const localParts = [];
  const cdParts = [];
  let offset = 0;
  let cdSize = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = entry.bytes;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const lfh = new Uint8Array(30);
    const lView = new DataView(lfh.buffer);
    lView.setUint32(0, 0x04034b50, true);
    lView.setUint16(4, 20, true);
    lView.setUint16(6, 0x0800, true);
    lView.setUint16(8, 0, true);
    lView.setUint16(10, dosTime, true);
    lView.setUint16(12, dosDate, true);
    lView.setUint32(14, crc, true);
    lView.setUint32(18, size, true);
    lView.setUint32(22, size, true);
    lView.setUint16(26, nameBytes.length, true);
    lView.setUint16(28, 0, true);

    localParts.push(lfh, nameBytes, dataBytes);

    const cdh = new Uint8Array(46);
    const cView = new DataView(cdh.buffer);
    cView.setUint32(0, 0x02014b50, true);
    cView.setUint16(4, 20, true);
    cView.setUint16(6, 20, true);
    cView.setUint16(8, 0x0800, true);
    cView.setUint16(10, 0, true);
    cView.setUint16(12, dosTime, true);
    cView.setUint16(14, dosDate, true);
    cView.setUint32(16, crc, true);
    cView.setUint32(20, size, true);
    cView.setUint32(24, size, true);
    cView.setUint16(28, nameBytes.length, true);
    cView.setUint16(30, 0, true);
    cView.setUint16(32, 0, true);
    cView.setUint16(34, 0, true);
    cView.setUint16(36, 0, true);
    cView.setUint32(38, 0, true);
    cView.setUint32(42, offset, true);

    cdParts.push(cdh, nameBytes);

    offset += 30 + nameBytes.length + size;
    cdSize += 46 + nameBytes.length;
  }

  const eocd = new Uint8Array(22);
  const eView = new DataView(eocd.buffer);
  eView.setUint32(0, 0x06054b50, true);
  eView.setUint16(4, 0, true);
  eView.setUint16(6, 0, true);
  eView.setUint16(8, entries.length, true);
  eView.setUint16(10, entries.length, true);
  eView.setUint32(12, cdSize, true);
  eView.setUint32(16, offset, true);
  eView.setUint16(20, 0, true);

  return new Blob([...localParts, ...cdParts, eocd], { type: 'application/zip' });
}

async function runBoundedPool(items, concurrency, workerFn) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);

  async function runWorker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) return;
      results[idx] = await workerFn(items[idx], idx);
    }
  }

  const workers = [];
  for (let w = 0; w < workerCount; w++) workers.push(runWorker());
  await Promise.all(workers);
  return results;
}

async function buildMultiPageZipBlob(stitchedObj, format = 'png', quality = 0.85) {
  const ranges = computeMultiPageRanges(stitchedObj);
  const { pageH } = resolveMultiPageGeometry(stitchedObj);
  const mime = format === 'webp' ? 'image/webp' : (format === 'jpeg' ? 'image/jpeg' : 'image/png');
  const ext = format === 'jpeg' ? 'jpg' : format;
  const maxDim = format === 'webp' ? 16383 : 32500;
  const maxPixels = 160_000_000;
  const padLen = Math.max(2, String(ranges.length).length);
  const useUniformHeight = ranges.length > 1;

  const entries = await runBoundedPool(ranges, 2, async (range, i) => {
    const targetPageH = useUniformHeight ? Math.max(pageH, range.height) : range.height;
    let scale = 1;
    if (targetPageH > maxDim) scale = Math.min(scale, maxDim / targetPageH);
    if (stitchedObj.width > maxDim) scale = Math.min(scale, maxDim / stitchedObj.width);
    if (stitchedObj.width * targetPageH * scale * scale > maxPixels) {
      scale = Math.min(scale, Math.sqrt(maxPixels / (stitchedObj.width * targetPageH)));
    }

    const canvas = document.createElement('canvas');
    try {
      canvas.width = Math.max(1, Math.round(stitchedObj.width * scale));
      canvas.height = Math.max(1, Math.round(targetPageH * scale));
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = scale < 1;
      if (scale < 1) ctx.imageSmoothingQuality = 'high';
      const drawH = Math.max(1, Math.round(range.height * scale));
      drawTilesRegion(stitchedObj, range.yStart, range.height, ctx, 0, canvas.width, drawH);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
      if (!blob) throw new Error(`Failed to encode page ${i + 1}`);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      return {
        name: `page-${String(i + 1).padStart(padLen, '0')}.${ext}`,
        bytes
      };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  });

  return buildZipBlob(entries);
}

async function encodeCanvasForPdf(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  const imgBytes = new Uint8Array(await blob.arrayBuffer());
  return {
    imgBytes,
    width: canvas.width,
    height: canvas.height,
    filter: 'DCTDecode'
  };
}

async function buildMultiPagePdfPages(stitchedObj) {
  const ranges = computeMultiPageRanges(stitchedObj);
  const { pdfW, pdfH } = resolveMultiPageGeometry(stitchedObj);
  const ptPerPx = pdfW / stitchedObj.width;
  const isSingleRange = ranges.length <= 1;

  return await runBoundedPool(ranges, 2, async (range) => {
    const rangeTop = range.yStart;
    const rangeBottom = range.yStart + range.height;
    const sliceHPt = range.height * ptPerPx;
    const pagePdfH = isSingleRange ? sliceHPt : Math.max(pdfH, sliceHPt);
    const images = [];

    for (const tile of stitchedObj.tiles) {
      const ovTop = Math.max(rangeTop, tile.yStart);
      const ovBottom = Math.min(rangeBottom, tile.yStart + tile.height);
      const ovH = ovBottom - ovTop;
      if (ovH <= 0) continue;

      let encoded;
      if (ovTop === tile.yStart && ovH === tile.height) {
        encoded = await encodeCanvasForPdf(tile.canvas);
      } else {
        const tmp = document.createElement('canvas');
        try {
          tmp.width = stitchedObj.width;
          tmp.height = ovH;
          const tCtx = tmp.getContext('2d', { alpha: false });
          tCtx.imageSmoothingEnabled = false;
          tCtx.drawImage(
            tile.canvas,
            0, ovTop - tile.yStart, stitchedObj.width, ovH,
            0, 0, stitchedObj.width, ovH
          );
          encoded = await encodeCanvasForPdf(tmp);
        } finally {
          tmp.width = 0;
          tmp.height = 0;
        }
      }

      const offsetInPage = ovTop - rangeTop;
      const yBottomPt = Math.max(0, pagePdfH - (offsetInPage + ovH) * ptPerPx).toFixed(2);
      const stripHPt = (ovH * ptPerPx).toFixed(2);
      images.push({ ...encoded, yBottomPt, stripHPt });
    }

    return {
      pdfW: pdfW.toFixed(2),
      pdfH: pagePdfH.toFixed(2),
      images
    };
  });
}

function buildPdfDocument(pdfPages) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let currentOffset = 0;

  function addString(str) {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    currentOffset += bytes.length;
  }
  function addBytes(bytes) {
    chunks.push(bytes);
    currentOffset += bytes.length;
  }
  function startObj(id) {
    offsets[id] = currentOffset;
    addString(`${id} 0 obj\n`);
  }

  addString('%PDF-1.4\n');
  addBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

  let nextId = 3;
  const pageEntries = pdfPages.map((page) => {
    const pageObjId = nextId++;
    const contentObjId = nextId++;
    const imgObjIds = page.images.map(() => nextId++);
    return { page, pageObjId, contentObjId, imgObjIds };
  });

  startObj(1);
  addString('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const kidRefs = pageEntries.map(e => `${e.pageObjId} 0 R`).join(' ');
  startObj(2);
  addString(`<< /Type /Pages /Kids [${kidRefs}] /Count ${pageEntries.length} >>\nendobj\n`);

  for (const entry of pageEntries) {
    const { page, pageObjId, contentObjId, imgObjIds } = entry;
    const xObjRefs = imgObjIds.map((id, i) => `/Im${i} ${id} 0 R`).join(' ');

    startObj(pageObjId);
    addString(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.pdfW} ${page.pdfH}] /Contents ${contentObjId} 0 R /Resources << /XObject << ${xObjRefs} >> >> >>\nendobj\n`);

    const contentStream = page.images
      .map((im, i) => `q ${page.pdfW} 0 0 ${im.stripHPt} 0 ${im.yBottomPt} cm /Im${i} Do Q`)
      .join('\n');

    startObj(contentObjId);
    addString(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

    page.images.forEach((im, i) => {
      startObj(imgObjIds[i]);
      addString(`<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${im.filter} /Length ${im.imgBytes.length} >>\nstream\n`);
      addBytes(im.imgBytes);
      addString('\nendstream\nendobj\n');
    });
  }

  const totalObjs = nextId;
  const xrefOffset = currentOffset;
  addString(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjs; i++) {
    addString(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
  }
  addString(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(245, 158, 11, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return `rgba(245, 158, 11, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawTextCalloutOnCtx(ctx, x, y, text, fontSize, color = '#ef4444') {
  const label = String(text || '').trim();
  if (!label) return;
  const fill = color || '#ef4444';
  const padX = Math.round(fontSize * 0.55);
  const padY = Math.round(fontSize * 0.32);
  const radius = Math.max(4, Math.round(fontSize * 0.32));

  ctx.save();
  ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textBaseline = 'top';
  const metrics = ctx.measureText(label);
  const boxW = Math.ceil(metrics.width) + padX * 2;
  const boxH = Math.ceil(fontSize * 1.2) + padY * 2;
  const bx = Math.round(x);
  const by = Math.round(y);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowBlur = Math.max(4, Math.round(fontSize * 0.35));
  ctx.shadowOffsetY = Math.max(1, Math.round(fontSize * 0.1));
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(bx, by, boxW, boxH, radius);
  } else {
    ctx.rect(bx, by, boxW, boxH);
  }
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(17, 17, 27, 0.35)';
  ctx.lineWidth = Math.max(1, Math.round(fontSize * 0.08));
  ctx.stroke();

  const lower = fill.toLowerCase();
  ctx.fillStyle = (lower === '#f59e0b' || lower === '#22c55e') ? '#11111b' : '#ffffff';
  ctx.fillText(label, bx + padX, by + padY);
  ctx.restore();
}

function drawArrowOnCtx(ctx, x1, y1, x2, y2, lineWidth, color = '#ef4444') {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  const angle = Math.atan2(dy, dx);
  const headLen = Math.max(lineWidth * 4.2, Math.min(48, len * 0.35));
  const shaftEndX = x2 - Math.cos(angle) * (headLen * 0.65);
  const shaftEndY = y2 - Math.sin(angle) * (headLen * 0.65);

  ctx.save();
  ctx.strokeStyle = color || '#ef4444';
  ctx.fillStyle = color || '#ef4444';
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function applyPixelateOnTile(tile, x, y, w, h, blockSize) {
  const rx = Math.max(0, Math.floor(x));
  const ry = Math.max(0, Math.floor(y));
  const rx2 = Math.min(tile.canvas.width, Math.ceil(x + w));
  const ry2 = Math.min(tile.height, Math.ceil(y + h));
  const rw = rx2 - rx;
  const rh = ry2 - ry;
  if (rw <= 0 || rh <= 0) return;

  const smallW = Math.max(1, Math.round(rw / blockSize));
  const smallH = Math.max(1, Math.round(rh / blockSize));
  const tmp = document.createElement('canvas');
  tmp.width = smallW;
  tmp.height = smallH;
  const tmpCtx = tmp.getContext('2d', { alpha: false });
  tmpCtx.imageSmoothingEnabled = true;
  tmpCtx.drawImage(tile.canvas, rx, ry, rw, rh, 0, 0, smallW, smallH);

  tile.ctx.save();
  tile.ctx.imageSmoothingEnabled = false;
  tile.ctx.drawImage(tmp, 0, 0, smallW, smallH, rx, ry, rw, rh);
  tile.ctx.restore();
  tmp.width = 0;
  tmp.height = 0;
}

function buildExportStitched(source, annotations) {
  const hasCrop = Boolean(annotations && annotations.crop && annotations.crop.w > 2 && annotations.crop.h > 2);
  const items = (annotations && Array.isArray(annotations.items)) ? annotations.items : [];
  if (!hasCrop && items.length === 0) {
    return { target: source, temporary: false };
  }

  const cropX = hasCrop ? Math.max(0, Math.min(source.width - 1, Math.round(annotations.crop.x))) : 0;
  const cropY = hasCrop ? Math.max(0, Math.min(source.height - 1, Math.round(annotations.crop.y))) : 0;
  const cropW = hasCrop ? Math.max(1, Math.min(source.width - cropX, Math.round(annotations.crop.w))) : source.width;
  const cropH = hasCrop ? Math.max(1, Math.min(source.height - cropY, Math.round(annotations.crop.h))) : source.height;

  const maxTileHeight = Math.min(12000, Math.max(1000, Math.floor(120_000_000 / Math.max(1, cropW))));
  const outTiles = [];
  for (let yStart = 0; yStart < cropH; yStart += maxTileHeight) {
    const h = Math.min(maxTileHeight, cropH - yStart);
    const canvas = document.createElement('canvas');
    canvas.width = cropW;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = false;

    const srcTop = cropY + yStart;
    const srcBottom = srcTop + h;
    for (const sTile of source.tiles) {
      const ovTop = Math.max(srcTop, sTile.yStart);
      const ovBottom = Math.min(srcBottom, sTile.yStart + sTile.height);
      const ovH = ovBottom - ovTop;
      if (ovH <= 0) continue;
      ctx.drawImage(
        sTile.canvas,
        cropX, ovTop - sTile.yStart, cropW, ovH,
        0, ovTop - srcTop, cropW, ovH
      );
    }
    outTiles.push({ canvas, ctx, yStart, height: h });
  }

  const dpr = source.dpr || 1;
  const strokeW = Math.max(3, Math.round(3 * dpr));
  const arrowW = Math.max(4, Math.round(4 * dpr));
  const textSize = Math.max(14, Math.round(18 * dpr));
  const blockSize = Math.max(10, Math.round(14 * dpr));

  for (const item of items) {
    if (item.type === 'blur') {
      const bx = item.x - cropX;
      const by = item.y - cropY;
      for (const tile of outTiles) {
        const localTop = Math.max(0, by - tile.yStart);
        const localBottom = Math.min(tile.height, by + item.h - tile.yStart);
        if (localBottom > localTop) {
          applyPixelateOnTile(tile, bx, localTop, item.w, localBottom - localTop, blockSize);
        }
      }
    } else if (item.type === 'highlight') {
      const hx = item.x - cropX;
      const hy = item.y - cropY;
      const color = item.color || '#f59e0b';
      for (const tile of outTiles) {
        if (hy + item.h < tile.yStart || hy > tile.yStart + tile.height) continue;
        tile.ctx.save();
        tile.ctx.translate(0, -tile.yStart);
        tile.ctx.fillStyle = hexToRgba(color, 0.24);
        tile.ctx.strokeStyle = color;
        tile.ctx.lineWidth = strokeW;
        tile.ctx.fillRect(hx, hy, item.w, item.h);
        tile.ctx.strokeRect(hx, hy, item.w, item.h);
        tile.ctx.restore();
      }
    } else if (item.type === 'arrow') {
      const ax1 = item.x1 - cropX;
      const ay1 = item.y1 - cropY;
      const ax2 = item.x2 - cropX;
      const ay2 = item.y2 - cropY;
      const minY = Math.min(ay1, ay2) - 60;
      const maxY = Math.max(ay1, ay2) + 60;
      for (const tile of outTiles) {
        if (maxY < tile.yStart || minY > tile.yStart + tile.height) continue;
        tile.ctx.save();
        tile.ctx.translate(0, -tile.yStart);
        drawArrowOnCtx(tile.ctx, ax1, ay1, ax2, ay2, arrowW, item.color || '#ef4444');
        tile.ctx.restore();
      }
    } else if (item.type === 'text') {
      const tx = item.x - cropX;
      const ty = item.y - cropY;
      const padBound = textSize * 3;
      for (const tile of outTiles) {
        if (ty + padBound < tile.yStart || ty - padBound > tile.yStart + tile.height) continue;
        tile.ctx.save();
        tile.ctx.translate(0, -tile.yStart);
        drawTextCalloutOnCtx(tile.ctx, tx, ty, item.text, textSize, item.color || '#ef4444');
        tile.ctx.restore();
      }
    }
  }

  return {
    target: { width: cropW, height: cropH, dpr, tiles: outTiles },
    temporary: true
  };
}

function releaseTemporaryStitched(prepared) {
  if (!prepared || !prepared.temporary || !prepared.target || !prepared.target.tiles) return;
  for (const tile of prepared.target.tiles) {
    tile.canvas.width = 0;
    tile.canvas.height = 0;
  }
}

async function copyRegionToClipboard(source, regionRect, items = []) {
  const prepared = buildExportStitched(source, { crop: regionRect, items });
  try {
    const blob = await buildFullPngBlob(prepared.target);
    if (!blob) throw new Error('Failed to encode PNG');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  } finally {
    releaseTemporaryStitched(prepared);
  }
}

async function buildFullImageBlob(stitchedObj, format = 'png', quality = 0.85) {
  if (format === 'png') {
    return await buildFullPngBlob(stitchedObj);
  }
  const mime = format === 'webp' ? 'image/webp' : 'image/jpeg';
  const { width, height, tiles } = stitchedObj;
  const maxDim = format === 'webp' ? 16383 : 32500;
  const maxPixels = 160_000_000;
  let scale = 1;
  if (height > maxDim) scale = Math.min(scale, maxDim / height);
  if (width > maxDim) scale = Math.min(scale, maxDim / width);
  if (width * height * scale * scale > maxPixels) {
    scale = Math.min(scale, Math.sqrt(maxPixels / (width * height)));
  }

  let canvas;
  let ownsCanvas = false;
  if (scale === 1 && tiles.length === 1) {
    canvas = tiles[0].canvas;
  } else {
    ownsCanvas = true;
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = scale < 1;
    ctx.imageSmoothingQuality = 'high';
    drawTilesRegion(stitchedObj, 0, height, ctx, 0, canvas.width, canvas.height);
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
  if (ownsCanvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
  return blob;
}

function bindExportButtons({
  btnCopy,
  btnPng,
  btnPdf,
  formatSelect,
  qualityInput,
  qualityValueEl,
  qualityRowEl,
  pageModeSelect,
  pageDimGroupEl,
  pageDimSelect,
  customPageHeightRowEl,
  customPageHeightInput,
  fixedFormat = null,
  copyButtonMode = 'visible',
  onMultiPageCopy = null,
  onPageModeChange = null
}) {
  const SVG_ICONS = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    copyDashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
    loader: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
  };

  function setBtnDisplay(btn, { iconKey, modernLabel, legacyLabel, title }) {
    if (!btn) return;
    const accessibleLabel = title || modernLabel || legacyLabel || '';
    if (accessibleLabel) {
      btn.title = accessibleLabel;
      btn.setAttribute('aria-label', accessibleLabel);
    }
    const labelEl = btn.querySelector('.btn-label');
    const iconEl = btn.querySelector('.btn-icon-slot');
    if (btn.dataset && btn.dataset.iconOnly === 'true') {
      if (iconEl && iconKey && SVG_ICONS[iconKey]) {
        iconEl.innerHTML = SVG_ICONS[iconKey];
      }
      return;
    }
    if (labelEl) {
      labelEl.textContent = modernLabel;
      if (iconEl && iconKey && SVG_ICONS[iconKey]) {
        iconEl.innerHTML = SVG_ICONS[iconKey];
      }
      return;
    }
    btn.innerText = legacyLabel;
  }

  function getActiveFormatSettings() {
    if (fixedFormat === 'png' || fixedFormat === 'jpeg' || fixedFormat === 'webp') {
      return { format: fixedFormat, quality: 1 };
    }
    return getExportFormatSettings();
  }

  function getFormatLabel(fmt) {
    if (fmt === 'jpeg') return 'JPG';
    if (fmt === 'webp') return 'WebP';
    return 'PNG';
  }

  function getCopyIdleState(pageMode) {
    if (pageMode === 'multi') {
      return copyButtonMode === 'dashboard'
        ? { iconKey: 'copyDashboard', modernLabel: 'Copy ↗', legacyLabel: '📋 Copy in Dashboard ↗', title: 'Copy pages in Dashboard' }
        : { iconKey: 'copy', modernLabel: 'Copy View', legacyLabel: '📋 Copy Visible', title: 'Copy visible region to clipboard (C)' };
    }
    return { iconKey: 'copy', modernLabel: 'Copy', legacyLabel: '📋 Copy to Clipboard', title: 'Copy full capture to clipboard (C)' };
  }

  function syncFormatUi() {
    const { format, quality } = getActiveFormatSettings();
    const pageMode = getPageModeSettings();
    const fmtLabel = getFormatLabel(format);
    if (formatSelect) formatSelect.value = format;
    if (qualityInput) qualityInput.value = String(Math.round(quality * 100));
    if (qualityValueEl) qualityValueEl.textContent = `${Math.round(quality * 100)}%`;
    if (qualityRowEl) qualityRowEl.style.display = format === 'png' ? 'none' : '';
    if (pageModeSelect) pageModeSelect.value = pageMode;
    const dimSettings = getMultiPageDimSettings();
    if (pageDimGroupEl) {
      pageDimGroupEl.style.display = pageMode === 'multi' ? 'inline-flex' : 'none';
    }
    if (pageDimSelect) pageDimSelect.value = dimSettings.preset;
    if (customPageHeightRowEl) {
      customPageHeightRowEl.style.display = (pageMode === 'multi' && dimSettings.preset === 'custom') ? 'inline-flex' : 'none';
    }
    if (customPageHeightInput && document.activeElement !== customPageHeightInput) {
      customPageHeightInput.value = String(dimSettings.customHeight);
    }
    if (!btnPng.disabled) {
      setBtnDisplay(btnPng, pageMode === 'multi'
        ? { iconKey: 'archive', modernLabel: 'ZIP', legacyLabel: '🖼️ Save ZIP', title: `Download multi-page ${fmtLabel} archive as ZIP (S)` }
        : { iconKey: 'image', modernLabel: fmtLabel, legacyLabel: `🖼️ Save ${fmtLabel}`, title: `Save ${fmtLabel} image (S)` });
    }
    if (!btnPdf.disabled) {
      setBtnDisplay(btnPdf, pageMode === 'multi'
        ? { iconKey: 'pdf', modernLabel: 'PDF', legacyLabel: '📄 Save Multi-PDF', title: 'Export multi-page PDF (P)' }
        : { iconKey: 'pdf', modernLabel: 'PDF', legacyLabel: '📄 Save PDF', title: 'Export single-page PDF (P)' });
    }
    if (!btnCopy.disabled) {
      setBtnDisplay(btnCopy, getCopyIdleState(pageMode));
    }
  }

  if (formatSelect) {
    formatSelect.addEventListener('change', () => {
      setExportFormatSettings({ format: formatSelect.value });
      syncFormatUi();
    });
  }
  if (qualityInput) {
    qualityInput.addEventListener('input', () => {
      const q = Math.min(100, Math.max(50, Number(qualityInput.value) || 85)) / 100;
      setExportFormatSettings({ quality: q });
      if (qualityValueEl) qualityValueEl.textContent = `${Math.round(q * 100)}%`;
    });
  }
  if (pageModeSelect) {
    pageModeSelect.addEventListener('change', () => {
      const nextMode = setPageModeSettings(pageModeSelect.value);
      syncFormatUi();
      if (typeof onPageModeChange === 'function') onPageModeChange(nextMode);
    });
  }

  if (pageDimSelect) {
    pageDimSelect.addEventListener('change', () => {
      setMultiPageDimSettings(pageDimSelect.value, customPageHeightInput ? customPageHeightInput.value : undefined);
      clearFastExportCache();
      syncFormatUi();
      if (typeof onPageModeChange === 'function') onPageModeChange(getPageModeSettings());
    });
  }

  if (customPageHeightInput) {
    const applyCustomHeight = () => {
      const val = Number(customPageHeightInput.value);
      if (!Number.isFinite(val) || val < 200) return;
      setMultiPageDimSettings('custom', val);
      clearFastExportCache();
      if (typeof onPageModeChange === 'function') onPageModeChange(getPageModeSettings());
    };
    customPageHeightInput.addEventListener('change', () => {
      const saved = setMultiPageDimSettings('custom', customPageHeightInput.value);
      customPageHeightInput.value = String(saved.customHeight);
      clearFastExportCache();
      if (typeof onPageModeChange === 'function') onPageModeChange(getPageModeSettings());
    });
    customPageHeightInput.addEventListener('input', applyCustomHeight);
  }
  syncFormatUi();

  async function handleCopy() {
    if (!stitched) return;
    const pageMode = getPageModeSettings();
    if (pageMode === 'multi' && typeof onMultiPageCopy === 'function') {
      await onMultiPageCopy();
      return;
    }

    btnCopy.disabled = true;
    btnCopy.classList.remove('copied-glow');
    setBtnDisplay(btnCopy, { iconKey: 'loader', modernLabel: 'Copying...', legacyLabel: '⏳ Copying...', title: 'Copying...' });
    const cachedBlob = getCachedExportBlob('png', 1);
    const prepared = cachedBlob ? null : buildExportStitched(stitched, activeAnnotations);
    try {
      const blob = cachedBlob || await buildFullPngBlob(prepared.target);
      if (!cachedBlob && blob) setCachedExportBlob('png', 1, blob);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      btnCopy.classList.add('copied-glow');
      setBtnDisplay(btnCopy, { iconKey: 'check', modernLabel: 'Copied', legacyLabel: '✅ Copied to Clipboard!', title: 'Copied!' });
      setTimeout(() => {
        btnCopy.classList.remove('copied-glow');
        setBtnDisplay(btnCopy, getCopyIdleState(getPageModeSettings()));
      }, 1000);
    } catch (e) {
      btnCopy.classList.remove('copied-glow');
      setBtnDisplay(btnCopy, { iconKey: 'alert', modernLabel: 'Too large', legacyLabel: '❌ Too huge for Clipboard (Use PNG/PDF)', title: 'Too large for clipboard — use Download or PDF' });
      setTimeout(() => {
        setBtnDisplay(btnCopy, getCopyIdleState(getPageModeSettings()));
      }, 3000);
    } finally {
      releaseTemporaryStitched(prepared);
      btnCopy.disabled = false;
    }
  }

  async function handlePng() {
    if (!stitched) return;
    const { format, quality } = getActiveFormatSettings();
    const pageMode = getPageModeSettings();
    const label = getFormatLabel(format);
    const ext = format === 'jpeg' ? 'jpg' : format;
    btnPng.disabled = true;
    setBtnDisplay(btnPng, {
      iconKey: 'loader',
      modernLabel: pageMode === 'multi' ? 'Zipping...' : 'Saving...',
      legacyLabel: pageMode === 'multi' ? '⏳ Building ZIP...' : `⏳ Encoding ${label}...`
    });
    const cachedBlob = pageMode === 'single' ? getCachedExportBlob(format, quality) : null;
    const prepared = cachedBlob ? null : buildExportStitched(stitched, activeAnnotations);
    try {
      if (pageMode === 'multi') {
        const zipBlob = await buildMultiPageZipBlob(prepared.target, format, quality);
        downloadBlob(zipBlob, buildSmartFilename('zip'));
        setBtnDisplay(btnPng, { iconKey: 'archive', modernLabel: 'ZIP', legacyLabel: '🖼️ Save ZIP' });
      } else {
        const blob = cachedBlob || await buildFullImageBlob(prepared.target, format, quality);
        if (!blob) throw new Error('Image encoding failed');
        if (!cachedBlob) setCachedExportBlob(format, quality, blob);
        downloadBlob(blob, buildSmartFilename(ext));
        setBtnDisplay(btnPng, { iconKey: 'image', modernLabel: label, legacyLabel: `🖼️ Save ${label}` });
      }
    } catch (e) {
      console.error(e);
      setBtnDisplay(btnPng, {
        iconKey: 'alert',
        modernLabel: 'Failed',
        legacyLabel: pageMode === 'multi' ? '❌ ZIP Failed' : `❌ ${label} Failed`
      });
    } finally {
      releaseTemporaryStitched(prepared);
      btnPng.disabled = false;
    }
  }

  async function handlePdf() {
    if (!stitched) return;
    const pageMode = getPageModeSettings();
    btnPdf.disabled = true;
    setBtnDisplay(btnPdf, { iconKey: 'loader', modernLabel: 'Exporting...', legacyLabel: '⏳ Building PDF...' });
    const prepared = buildExportStitched(stitched, activeAnnotations);
    try {
      const target = prepared.target;
      let pdfBlob;
      if (pageMode === 'multi') {
        const pdfPages = await buildMultiPagePdfPages(target);
        pdfBlob = buildPdfDocument(pdfPages);
      } else {
        const totalH = target.height;
        const ptPerPx = totalH * 0.75 > 14000 ? (14000 / totalH) : 0.75;
        const pdfW = (target.width * ptPerPx).toFixed(2);
        const pdfH = (totalH * ptPerPx).toFixed(2);

        const images = [];
        for (const tile of target.tiles) {
          const encoded = await encodeCanvasForPdf(tile.canvas);
          const yBottomPt = ((totalH - (tile.yStart + tile.height)) * ptPerPx).toFixed(2);
          const stripHPt = (tile.height * ptPerPx).toFixed(2);
          images.push({ ...encoded, yBottomPt, stripHPt });
        }
        pdfBlob = buildPdfDocument([{ pdfW, pdfH, images }]);
      }

      downloadBlob(pdfBlob, buildSmartFilename('pdf'));
      setBtnDisplay(btnPdf, {
        iconKey: 'pdf',
        modernLabel: 'PDF',
        legacyLabel: pageMode === 'multi' ? '📄 Save Multi-PDF' : '📄 Save PDF'
      });
    } catch (e) {
      console.error(e);
      setBtnDisplay(btnPdf, { iconKey: 'alert', modernLabel: 'Failed', legacyLabel: '❌ PDF Failed' });
    } finally {
      releaseTemporaryStitched(prepared);
      btnPdf.disabled = false;
    }
  }

  btnCopy.addEventListener('click', handleCopy);
  btnPng.addEventListener('click', handlePng);
  btnPdf.addEventListener('click', handlePdf);

  return {
    syncFormatUi,
    runAction: async (action) => {
      if (action === 'copy') await handleCopy();
      else if (action === 'png') await handlePng();
      else if (action === 'pdf') await handlePdf();
    }
  };
}
