let popupPort = null;
let stopRequested = false;
let lastCapture = { slices: [], error: null, title: '', url: '', stoppedEarly: false, savedHistoryId: null };
let captureState = {
  inProgress: false,
  mode: 'full',
  stopBehavior: 'save',
  tabId: null,
  windowId: null,
  progressText: '',
  title: '',
  url: ''
};
const notificationTargets = new Map();

const HISTORY_DB_NAME = 'ss_capture_history';
const HISTORY_DB_VERSION = 2;
const HISTORY_STORE = 'captures';
const HISTORY_META_STORE = 'meta';
const HISTORY_TILES_STORE = 'tiles';
const HISTORY_LIMIT = 5;
const HISTORY_CHANNEL_NAME = 'ss_history_events';
let lastBgHistoryId = 0;

function notifyHistoryUpdatedFromBg(action, id = null) {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(HISTORY_CHANNEL_NAME);
    ch.postMessage({ type: 'HISTORY_UPDATED', action, id });
    ch.close();
  } catch (_) {}
}

function openBgHistoryDb() {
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

function deleteBgHistoryRecord(db, id) {
  return new Promise((resolve, reject) => {
    const storeNames = [];
    if (db.objectStoreNames.contains(HISTORY_META_STORE)) storeNames.push(HISTORY_META_STORE);
    if (db.objectStoreNames.contains(HISTORY_TILES_STORE)) storeNames.push(HISTORY_TILES_STORE);
    if (db.objectStoreNames.contains(HISTORY_STORE)) storeNames.push(HISTORY_STORE);
    if (storeNames.length === 0) return resolve();

    const tx = db.transaction(storeNames, 'readwrite');
    if (db.objectStoreNames.contains(HISTORY_META_STORE)) {
      tx.objectStore(HISTORY_META_STORE).delete(id);
    }
    if (db.objectStoreNames.contains(HISTORY_STORE)) {
      tx.objectStore(HISTORY_STORE).delete(id);
    }
    if (db.objectStoreNames.contains(HISTORY_TILES_STORE)) {
      const idx = tx.objectStore(HISTORY_TILES_STORE).index('captureId');
      const req = idx.openKeyCursor(IDBKeyRange.only(id));
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          tx.objectStore(HISTORY_TILES_STORE).delete(cursor.primaryKey);
          cursor.continue();
        }
      };
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

async function getBgHistoryIdsSorted(db) {
  const entries = [];
  if (db.objectStoreNames.contains(HISTORY_META_STORE)) {
    const metaList = await new Promise((resolve) => {
      const tx = db.transaction(HISTORY_META_STORE, 'readonly');
      const req = tx.objectStore(HISTORY_META_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    for (const m of metaList) {
      if (m && m.id != null) entries.push({ id: m.id, createdAt: m.createdAt || m.id });
    }
  }
  if (db.objectStoreNames.contains(HISTORY_STORE)) {
    const seen = new Set(entries.map((e) => e.id));
    const legacy = await new Promise((resolve) => {
      const out = [];
      const tx = db.transaction(HISTORY_STORE, 'readonly');
      const req = tx.objectStore(HISTORY_STORE).openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (c) {
          const v = c.value;
          if (v && v.id != null && !seen.has(v.id)) {
            out.push({ id: v.id, createdAt: v.createdAt || v.id });
          }
          c.continue();
        } else {
          resolve(out);
        }
      };
      req.onerror = () => resolve(out);
    });
    entries.push(...legacy);
  }
  entries.sort((a, b) => b.createdAt - a.createdAt);
  return entries.map((e) => e.id);
}

function extractBgLumaStrip(bitmap, sx, sy, swSrc, shSrc, targetW = 128) {
  const x = Math.max(0, Math.min(bitmap.width - 1, Math.round(sx)));
  const y = Math.max(0, Math.min(bitmap.height - 1, Math.round(sy)));
  const w = Math.max(1, Math.min(bitmap.width - x, Math.round(swSrc)));
  const h = Math.max(1, Math.min(bitmap.height - y, Math.round(shSrc)));
  const sw = Math.min(targetW, Math.max(16, w));
  const canvas = new OffscreenCanvas(sw, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bitmap, x, y, w, h, 0, 0, sw, h);
  const rgba = ctx.getImageData(0, 0, sw, h).data;
  const luma = new Uint8Array(sw * h);
  for (let i = 0, j = 0; i < luma.length; i++, j += 4) {
    luma[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  }
  return { luma, sw, height: h };
}

function computeBgStripVariance(strip) {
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

function findBgSeamOverlapPx(prevTail, currBitmap, contentLeft, contentW, visTopPx, expectedOverlapPx, nativeDpr) {
  if (!prevTail || prevTail.height < 12 || prevTail.variance < 16) return expectedOverlapPx;

  const tailH = prevTail.height;
  const sw = prevTail.sw;
  const expectedMatchTopY = visTopPx + expectedOverlapPx - tailH;
  const searchRadius = Math.max(24, Math.round(96 * nativeDpr));
  const winTop = Math.max(visTopPx, expectedMatchTopY - searchRadius);
  const winBottom = Math.min(currBitmap.height, expectedMatchTopY + tailH + searchRadius);
  if (winBottom - winTop < tailH) return expectedOverlapPx;

  const currStrip = extractBgLumaStrip(currBitmap, contentLeft, winTop, contentW, winBottom - winTop, sw);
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

async function encodeBgTileFast(canvas) {
  const canWebp = canvas.width <= 16383 && canvas.height <= 16383;
  if (canWebp) {
    try {
      const webp = await canvas.convertToBlob({ type: 'image/webp', quality: 0.9 });
      if (webp) return webp;
    } catch (_) {}
  }
  try {
    const jpg = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
    if (jpg) return jpg;
  } catch (_) {}
  return await canvas.convertToBlob({ type: 'image/png' });
}

async function decodeSliceBitmapBg(dataUrl) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return await createImageBitmap(blob);
}

async function stitchAndSaveHistoryInBackground(rawSlices, meta) {
  if (!Array.isArray(rawSlices) || rawSlices.length === 0) return null;
  if (typeof OffscreenCanvas === 'undefined' || typeof indexedDB === 'undefined') return null;

  const count = rawSlices.length;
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
      const tileCanvas = new OffscreenCanvas(outWidth, maxTileHeight);
      const tCtx = tileCanvas.getContext('2d', { alpha: false });
      tCtx.imageSmoothingEnabled = !useNativeCopy;
      if (!useNativeCopy) tCtx.imageSmoothingQuality = 'high';
      tiles.push({ canvas: tileCanvas, ctx: tCtx, yStart, height: maxTileHeight });
    }
    return tiles[tileIndex];
  }

  // Prefetch next bitmap in parallel while compositing current slice
  let nextBitmapPromise = rawSlices[0] && rawSlices[0].dataUrl
    ? decodeSliceBitmapBg(rawSlices[0].dataUrl)
    : Promise.resolve(null);

  for (let i = 0; i < count; i++) {
    const slice = rawSlices[i];
    const bitmap = await nextBitmapPromise;
    nextBitmapPromise = (i + 1 < count && rawSlices[i + 1] && rawSlices[i + 1].dataUrl)
      ? decodeSliceBitmapBg(rawSlices[i + 1].dataUrl)
      : Promise.resolve(null);

    if (!bitmap || !slice || !slice.step) continue;
    const step = slice.step;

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
        ? findBgSeamOverlapPx(prevTailStrip, bitmap, contentLeftPx, contentWidthPx, visTopPx, expectedOverlapPx, nativeDpr)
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
          const tail = extractBgLumaStrip(
            bitmap,
            contentLeftPx,
            sliceSrcStartY + sliceSrcH - tailH,
            contentWidthPx,
            tailH,
            128
          );
          tail.variance = computeBgStripVariance(tail);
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
  }

  if (validSlices === 0 || totalPhysicalHeight <= 0 || tiles.length === 0) return null;

  // Trim last tile to exact height
  const lastTile = tiles[tiles.length - 1];
  const exactLastH = totalPhysicalHeight - lastTile.yStart;
  if (exactLastH > 0 && exactLastH < lastTile.height) {
    const trimmed = new OffscreenCanvas(outWidth, exactLastH);
    const tCtx = trimmed.getContext('2d', { alpha: false });
    tCtx.imageSmoothingEnabled = false;
    tCtx.drawImage(lastTile.canvas, 0, 0, outWidth, exactLastH, 0, 0, outWidth, exactLastH);
    lastTile.canvas = trimmed;
    lastTile.ctx = tCtx;
    lastTile.height = exactLastH;
  }

  // Generate thumbnail and encode all tiles IN PARALLEL for maximum speed
  const outHeight = totalPhysicalHeight;
  const thumbW = Math.min(900, outWidth);
  const thumbScale = thumbW / outWidth;
  const previewSrcH = Math.min(outHeight, Math.round(2400 / thumbScale));
  const thumbCanvas = new OffscreenCanvas(thumbW, Math.max(1, Math.round(previewSrcH * thumbScale)));
  const thumbCtx = thumbCanvas.getContext('2d', { alpha: false });
  thumbCtx.imageSmoothingEnabled = true;
  thumbCtx.imageSmoothingQuality = 'high';
  const scaleY = thumbCanvas.height / previewSrcH;
  for (const tile of tiles) {
    const overlapTop = Math.max(0, tile.yStart);
    const overlapBottom = Math.min(previewSrcH, tile.yStart + tile.height);
    const h = overlapBottom - overlapTop;
    if (h <= 0) continue;
    thumbCtx.drawImage(
      tile.canvas,
      0, overlapTop - tile.yStart, outWidth, h,
      0, overlapTop * scaleY, thumbCanvas.width, h * scaleY
    );
  }

  const [thumbBlob, encodedTiles] = await Promise.all([
    thumbCanvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 }).catch(() => null),
    Promise.all(
      tiles.map(async (tile) => ({
        yStart: tile.yStart,
        height: tile.height,
        blob: await encodeBgTileFast(tile.canvas)
      }))
    )
  ]);

  if (encodedTiles.some((t) => !t.blob)) return null;

  const db = await openBgHistoryDb();
  try {
    const id = Math.max(Date.now(), lastBgHistoryId + 1);
    lastBgHistoryId = id;

    const existingIds = await getBgHistoryIdsSorted(db);
    for (let i = HISTORY_LIMIT - 1; i < existingIds.length; i++) {
      await deleteBgHistoryRecord(db, existingIds[i]).catch(() => {});
    }

    const metaEntry = {
      id,
      createdAt: id,
      width: outWidth,
      height: outHeight,
      dpr: targetDpr,
      previewSrcHeight: previewSrcH,
      title: (meta && meta.title) || '',
      url: (meta && meta.url) || '',
      thumbBlob: thumbBlob || null,
      tileCount: encodedTiles.length
    };

    const remainingOldIds = existingIds.slice(0, Math.max(0, HISTORY_LIMIT - 1));
    while (true) {
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction([HISTORY_META_STORE, HISTORY_TILES_STORE], 'readwrite');
          const tileStore = tx.objectStore(HISTORY_TILES_STORE);
          for (let i = 0; i < encodedTiles.length; i++) {
            tileStore.put({
              key: `${id}_${i}`,
              captureId: id,
              index: i,
              yStart: encodedTiles[i].yStart,
              height: encodedTiles[i].height,
              blob: encodedTiles[i].blob
            });
          }
          tx.objectStore(HISTORY_META_STORE).put(metaEntry);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
        });
        notifyHistoryUpdatedFromBg('added', id);
        return id;
      } catch (err) {
        const isQuota = err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message || err)));
        if (isQuota && remainingOldIds.length > 0) {
          const oldestId = remainingOldIds.pop();
          await deleteBgHistoryRecord(db, oldestId).catch(() => {});
          continue;
        }
        throw err;
      }
    }
  } finally {
    db.close();
  }
}

const NOTIFICATION_ICON = chrome.runtime.getURL('icons/icon128.png');

function setBadge(text, color) {
  try {
    chrome.action.setBadgeText({ text: text || '' });
    if (color) chrome.action.setBadgeBackgroundColor({ color });
  } catch (_) {}
}

async function switchToCapturedTab(tabId, windowId) {
  if (typeof tabId !== 'number') return false;
  try {
    const tab = await chrome.tabs.get(tabId);
    const targetWindowId = tab.windowId ?? windowId;
    if (typeof targetWindowId === 'number') {
      await chrome.windows.update(targetWindowId, { focused: true }).catch(() => {});
    }
    await chrome.tabs.update(tabId, { active: true });
    return true;
  } catch (_) {
    return false;
  }
}

function showCompletionNotification(tabId, windowId, errorMsg) {
  const notificationId = `ss_done_${Date.now()}`;
  notificationTargets.set(notificationId, { tabId, windowId });

  const isError = Boolean(errorMsg);
  chrome.notifications.create(notificationId, {
    type: 'basic',
    iconUrl: NOTIFICATION_ICON,
    title: isError ? 'Screenshot Failed' : 'Screenshot Completed',
    message: isError
      ? errorMsg
      : 'Your screenshot is ready. Click to switch back to the captured tab.',
    buttons: isError
      ? [{ title: 'Switch to Tab' }]
      : [{ title: 'Switch to Tab' }, { title: 'Open Preview' }],
    priority: 2
  });
}

chrome.notifications.onClicked.addListener(async (notificationId) => {
  const target = notificationTargets.get(notificationId);
  notificationTargets.delete(notificationId);
  chrome.notifications.clear(notificationId);

  if (target) {
    const switched = await switchToCapturedTab(target.tabId, target.windowId);
    if (!switched && (lastCapture.savedHistoryId || lastCapture.slices.length > 0 || lastCapture.error)) {
      const viewerUrl = lastCapture.savedHistoryId
        ? `${chrome.runtime.getURL('viewer.html')}?id=${lastCapture.savedHistoryId}`
        : chrome.runtime.getURL('viewer.html');
      chrome.tabs.create({ url: viewerUrl });
    }
  }
});

chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  const target = notificationTargets.get(notificationId);
  notificationTargets.delete(notificationId);
  chrome.notifications.clear(notificationId);

  if (buttonIndex === 1) {
    setBadge('');
    const viewerUrl = lastCapture.savedHistoryId
      ? `${chrome.runtime.getURL('viewer.html')}?id=${lastCapture.savedHistoryId}`
      : chrome.runtime.getURL('viewer.html');
    chrome.tabs.create({ url: viewerUrl });
    return;
  }

  if (target) {
    const switched = await switchToCapturedTab(target.tabId, target.windowId);
    if (!switched && (lastCapture.savedHistoryId || lastCapture.slices.length > 0 || lastCapture.error)) {
      const viewerUrl = lastCapture.savedHistoryId
        ? `${chrome.runtime.getURL('viewer.html')}?id=${lastCapture.savedHistoryId}`
        : chrome.runtime.getURL('viewer.html');
      chrome.tabs.create({ url: viewerUrl });
    }
  }
});

chrome.notifications.onClosed.addListener((notificationId) => {
  notificationTargets.delete(notificationId);
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'popup') {
    popupPort = port;
    port.onDisconnect.addListener(() => {
      if (popupPort === port) popupPort = null;
    });
  }
});

function notifyPopup(msg) {
  if (popupPort) {
    try {
      popupPort.postMessage(msg);
    } catch (_) {}
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURE_MIN_INTERVAL_MS = 510;

function withTimeout(promise, ms, fallbackValue = undefined) {
  let timerId = null;
  return Promise.race([
    Promise.resolve(promise).finally(() => {
      if (timerId !== null) clearTimeout(timerId);
    }),
    new Promise((resolve) => {
      timerId = setTimeout(() => resolve(fallbackValue), ms);
    })
  ]);
}

async function decodeLumaStrip(dataUrl, sampleWidth = 96) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob);
  const width = bitmap.width;
  const height = bitmap.height;
  const sw = Math.min(sampleWidth, Math.max(16, width));
  const canvas = new OffscreenCanvas(sw, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, width, height, 0, 0, sw, height);
  bitmap.close();
  const rgba = ctx.getImageData(0, 0, sw, height).data;
  const luma = new Uint8Array(sw * height);
  for (let i = 0, j = 0; i < luma.length; i++, j += 4) {
    luma[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  }
  return { luma, sw, width, height };
}

function rowMad(a, b, sw, rowA, rowB) {
  const offA = rowA * sw;
  const offB = rowB * sw;
  let sum = 0;
  for (let x = 0; x < sw; x++) {
    sum += Math.abs(a[offA + x] - b[offB + x]);
  }
  return sum / sw;
}

function rowVariance(luma, sw, row) {
  const off = row * sw;
  let mean = 0;
  for (let x = 0; x < sw; x++) mean += luma[off + x];
  mean /= sw;
  let v = 0;
  for (let x = 0; x < sw; x++) {
    const d = luma[off + x] - mean;
    v += d * d;
  }
  return v / sw;
}

function compareFramesForScroll(prev, curr) {
  const sw = prev.sw;
  const h = Math.min(prev.height, curr.height);
  if (h < 40 || prev.sw !== curr.sw) {
    return { identical: true, shiftPx: 0, headerPx: 0, footerPx: 0 };
  }

  // Check if frames are identical across middle 70%
  const midStart = Math.floor(h * 0.15);
  const midEnd = Math.floor(h * 0.85);
  let totalDiff = 0;
  let sampledRows = 0;
  for (let y = midStart; y < midEnd; y += 2) {
    totalDiff += rowMad(prev.luma, curr.luma, sw, y, y);
    sampledRows++;
  }
  const avgMidDiff = sampledRows > 0 ? totalDiff / sampledRows : 0;
  if (avgMidDiff < 0.7) {
    return { identical: true, shiftPx: 0, headerPx: 0, footerPx: 0 };
  }

  // Detect fixed top toolbar/header (e.g. Chrome PDF viewer toolbar)
  const maxHeader = Math.floor(h * 0.25);
  let headerPx = 0;
  for (let y = 0; y < maxHeader; y++) {
    if (rowMad(prev.luma, curr.luma, sw, y, y) < 1.5) {
      headerPx = y + 1;
    } else {
      break;
    }
  }
  if (headerPx > 0 && headerPx < 12) headerPx = 0;

  // Detect fixed bottom bar
  const minFooterY = Math.floor(h * 0.82);
  let footerPx = 0;
  for (let y = h - 1; y >= minFooterY; y--) {
    if (rowMad(prev.luma, curr.luma, sw, y, y) < 1.5) {
      footerPx = h - y;
    } else {
      break;
    }
  }
  if (footerPx > 0 && footerPx < 12) footerPx = 0;

  const contentTop = Math.min(h - 20, headerPx + (headerPx > 0 ? 4 : 0));
  const contentBottom = Math.max(contentTop + 20, h - footerPx - (footerPx > 0 ? 4 : 0));
  const contentH = contentBottom - contentTop;

  // Choose an informative template band in curr (preferring non-blank rows near top of curr)
  const templateH = Math.min(72, Math.max(24, Math.floor(contentH * 0.22)));
  let templateY = contentTop;
  let bestVar = -1;
  const maxTemplateStart = Math.min(contentTop + Math.floor(contentH * 0.45), contentBottom - templateH);
  for (let y = contentTop; y <= maxTemplateStart; y += 8) {
    let bandVar = 0;
    for (let r = 0; r < templateH; r += 4) {
      bandVar += rowVariance(curr.luma, sw, y + r);
    }
    if (bandVar > bestVar) {
      bestVar = bandVar;
      templateY = y;
      if (bandVar > 4500) break;
    }
  }

  // Coarse search for dy (how many pixels prev scrolled up to become curr)
  // prev[templateY + dy] === curr[templateY]
  const minDy = 8;
  const maxDy = contentBottom - templateH - templateY;
  if (maxDy <= minDy) {
    return { identical: false, shiftPx: 0, headerPx, footerPx, matched: false };
  }

  let bestDy = 0;
  let bestErr = Infinity;
  for (let dy = minDy; dy <= maxDy; dy += 3) {
    let err = 0;
    let cnt = 0;
    for (let r = 0; r < templateH; r += 3) {
      err += rowMad(prev.luma, curr.luma, sw, templateY + dy + r, templateY + r);
      cnt++;
    }
    const meanErr = err / cnt;
    if (meanErr < bestErr) {
      bestErr = meanErr;
      bestDy = dy;
    }
  }

  // Fine 1-pixel search around bestDy
  const fineStart = Math.max(minDy, bestDy - 4);
  const fineEnd = Math.min(maxDy, bestDy + 4);
  for (let dy = fineStart; dy <= fineEnd; dy++) {
    let err = 0;
    let cnt = 0;
    for (let r = 0; r < templateH; r += 2) {
      err += rowMad(prev.luma, curr.luma, sw, templateY + dy + r, templateY + r);
      cnt++;
    }
    const meanErr = err / cnt;
    if (meanErr < bestErr) {
      bestErr = meanErr;
      bestDy = dy;
    }
  }

  const matched = bestErr < 9.5;
  return {
    identical: false,
    shiftPx: matched ? bestDy : 0,
    headerPx,
    footerPx,
    matched
  };
}

async function captureViaWheelScroll({
  tabId,
  captureWindowId,
  lastCaptureRef,
  viewInfo,
  effectiveDpr,
  fromCurrentPosition,
  captureStartTime,
  debuggerAttached
}) {
  const wheelX = Math.max(20, Math.round(viewInfo.cssWidth * 0.5));
  const wheelY = Math.max(80, Math.round(viewInfo.cssHeight * 0.5));
  const wheelStepCss = Math.max(180, Math.round(viewInfo.cssHeight * 0.65));

  const sendWheel = async (deltaY) => {
    await withTimeout(
      chrome.debugger.sendCommand({ tabId }, 'Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x: wheelX,
        y: wheelY,
        deltaX: 0,
        deltaY,
        modifiers: 0
      }).catch(() => {}),
      1500
    );
  };

  if (!fromCurrentPosition) {
    // Jump to top (works in Chrome PDF viewer, embedded viewers, and virtual scrollers)
    await withTimeout(
      chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Home',
        code: 'Home',
        windowsVirtualKeyCode: 36,
        nativeVirtualKeyCode: 36
      }).catch(() => {}),
      800
    );
    await withTimeout(
      chrome.debugger.sendCommand({ tabId }, 'Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Home',
        code: 'Home',
        windowsVirtualKeyCode: 36,
        nativeVirtualKeyCode: 36
      }).catch(() => {}),
      800
    );
    await sendWheel(-50000);
    await sleepResponsive(220, () => stopRequested);
  }

  const slices = [];
  let prevStrip = null;
  let cumulativeCssY = 0;
  let detectedHeaderCss = 0;
  let detectedFooterCss = 0;
  let nativeDpr = viewInfo.nativeDpr || 1;
  const maxWheelSlices = 120;

  for (let i = 0; i < maxWheelSlices; i++) {
    if (stopRequested) {
      if (captureState.stopBehavior === 'cancel' || slices.length > 0) break;
    }

    const elapsedSec = ((Date.now() - captureStartTime) / 1000).toFixed(1);
    const progressText = `Capturing ${effectiveDpr}×... (Part ${i + 1} • ${elapsedSec}s)`;
    captureState.progressText = progressText;
    setBadge(`#${i + 1}`, '#3b82f6');
    notifyPopup({ type: 'PROGRESS', text: progressText });

    const shouldAbort = () => stopRequested && (captureState.stopBehavior === 'cancel' || slices.length > 0);
    const dataUrl = await captureSliceSafe(tabId, captureWindowId, lastCaptureRef, shouldAbort, debuggerAttached);
    if (!dataUrl || shouldAbort()) break;

    const currStrip = await decodeLumaStrip(dataUrl);
    if (i === 0) {
      nativeDpr = currStrip.width / Math.max(1, viewInfo.cssWidth || currStrip.width);
      slices.push({
        dataUrl,
        step: {
          actualScrollTop: 0,
          scrollHeight: viewInfo.cssHeight,
          windowWidth: viewInfo.cssWidth,
          windowHeight: viewInfo.cssHeight,
          targetDpr: effectiveDpr > 1 ? effectiveDpr : undefined,
          visTop: 0,
          visLeft: 0,
          visWidth: viewInfo.clientWidth || viewInfo.cssWidth,
          visHeight: viewInfo.cssHeight,
          docYAtVisTop: 0,
          docYAtVisBottom: viewInfo.cssHeight
        }
      });
      prevStrip = currStrip;
    } else {
      const cmp = compareFramesForScroll(prevStrip, currStrip);
      if (cmp.identical) {
        break;
      }
      if (cmp.headerPx > 0 && detectedHeaderCss === 0) {
        detectedHeaderCss = Math.round(cmp.headerPx / nativeDpr);
      }
      if (cmp.footerPx > 0 && detectedFooterCss === 0) {
        detectedFooterCss = Math.round(cmp.footerPx / nativeDpr);
      }
      const shiftCss = cmp.matched && cmp.shiftPx > 0
        ? cmp.shiftPx / nativeDpr
        : wheelStepCss;
      cumulativeCssY += shiftCss;

      const visTop = detectedHeaderCss;
      const visHeight = Math.max(20, viewInfo.cssHeight - detectedHeaderCss - detectedFooterCss);
      const docYAtVisTop = cumulativeCssY + visTop;
      const docYAtVisBottom = docYAtVisTop + visHeight;

      slices.push({
        dataUrl,
        step: {
          actualScrollTop: cumulativeCssY,
          scrollHeight: docYAtVisBottom,
          windowWidth: viewInfo.cssWidth,
          windowHeight: viewInfo.cssHeight,
          targetDpr: effectiveDpr > 1 ? effectiveDpr : undefined,
          visTop,
          visLeft: 0,
          visWidth: viewInfo.clientWidth || viewInfo.cssWidth,
          visHeight,
          docYAtVisTop,
          docYAtVisBottom
        }
      });
      prevStrip = currStrip;
    }

    await sendWheel(wheelStepCss);
    const ok = await sleepResponsive(210, shouldAbort);
    if (!ok) break;
  }

  // Finalize total scrollHeight across all slices so export.js does not clip early
  if (slices.length > 0) {
    const finalHeight = slices[slices.length - 1].step.docYAtVisBottom;
    for (const sl of slices) {
      sl.step.scrollHeight = Math.max(sl.step.scrollHeight, finalHeight);
    }
  }

  return slices;
}

async function cancelRegionSelectionOnTab(tabId) {
  if (typeof tabId !== 'number') return;
  try {
    await withTimeout(
      chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          if (typeof window.__ss_cancelRegionSelect === 'function') {
            window.__ss_cancelRegionSelect();
          } else {
            const existing = document.getElementById('__ss_region_overlay');
            if (existing) existing.remove();
          }
        }
      }),
      1000
    );
  } catch (_) {}
}

chrome.tabs.onRemoved.addListener((closedTabId) => {
  if (captureState.inProgress && captureState.tabId === closedTabId) {
    stopRequested = true;
    captureState.stopBehavior = 'cancel';
  }
});

async function sleepResponsive(ms, shouldAbort) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (shouldAbort && shouldAbort()) return false;
    await sleep(Math.min(50, end - Date.now()));
  }
  return !(shouldAbort && shouldAbort());
}

async function attachHighResDebugger(tabId, cssWidth, cssHeight, effectiveDpr, shouldAbort) {
  if (!chrome.debugger) return { attached: false, metricsOverridden: false };
  const attachResult = await withTimeout(
    chrome.debugger.attach({ tabId }, '1.3').then(() => 'ok').catch(() => 'err'),
    3000,
    'timeout'
  );
  if (attachResult !== 'ok') {
    return { attached: false, metricsOverridden: false };
  }

  let metricsOverridden = false;
  if (effectiveDpr > 1) {
    const w = Math.max(1, Math.round(cssWidth || 0));
    const h = Math.max(1, Math.round(cssHeight || 0));
    try {
      const overrideResult = await withTimeout(
        chrome.debugger.sendCommand({ tabId }, 'Emulation.setDeviceMetricsOverride', {
          width: w,
          height: h,
          deviceScaleFactor: effectiveDpr,
          mobile: false,
          screenWidth: w,
          screenHeight: h
        }).then(() => 'ok'),
        1500,
        'timeout'
      );
      if (overrideResult === 'ok') {
        metricsOverridden = true;
        await withTimeout(
          chrome.scripting.executeScript({
            target: { tabId },
            func: () => Promise.race([
              (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
              new Promise((r) => setTimeout(r, 120))
            ])
          }).catch(() => {}),
          300
        );
        await sleepResponsive(90, shouldAbort);
      }
    } catch (_) {
      metricsOverridden = false;
    }
  }

  return { attached: true, metricsOverridden };
}

async function waitForTabActive(tabId, shouldAbort) {
  let announcedPause = false;
  let prevProgressText = captureState.progressText;

  while (true) {
    if (shouldAbort && shouldAbort()) return null;
    const tab = await chrome.tabs.get(tabId);
    if (tab.active) {
      if (announcedPause) {
        captureState.progressText = prevProgressText;
        notifyPopup({ type: 'PROGRESS', text: prevProgressText });
        const ok = await sleepResponsive(160, shouldAbort);
        if (!ok) return null;
      }
      return tab;
    }
    if (!announcedPause) {
      announcedPause = true;
      prevProgressText = captureState.progressText;
      const pauseText = 'Paused — switch back to captured tab to resume...';
      captureState.progressText = pauseText;
      setBadge('II', '#f59e0b');
      notifyPopup({ type: 'PROGRESS', text: pauseText });
    }
    const ok = await sleepResponsive(200, shouldAbort);
    if (!ok) return null;
  }
}

async function captureSliceSafe(tabId, windowId, lastCaptureRef, shouldAbort, useDebugger) {
  if (useDebugger) {
    if (shouldAbort && shouldAbort()) return null;
    try {
      const res = await withTimeout(
        chrome.debugger.sendCommand({ tabId }, 'Page.captureScreenshot', {
          format: 'png',
          fromSurface: true,
          optimizeForSpeed: true
        }),
        8000,
        null
      );
      if (res && res.data) return `data:image/png;base64,${res.data}`;
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (/optimizeForSpeed/i.test(msg)) {
        const res = await withTimeout(
          chrome.debugger.sendCommand({ tabId }, 'Page.captureScreenshot', {
            format: 'png',
            fromSurface: true
          }),
          8000,
          null
        );
        if (res && res.data) return `data:image/png;base64,${res.data}`;
      }
      // Fall through to captureVisibleTab if debugger was detached or failed
      if (!/detached|target closed|not attached/i.test(msg)) {
        throw err;
      }
    }
  }

  if (lastCaptureRef.time > 0) {
    const elapsed = Date.now() - lastCaptureRef.time;
    if (elapsed < CAPTURE_MIN_INTERVAL_MS) {
      const ok = await sleepResponsive(CAPTURE_MIN_INTERVAL_MS - elapsed, shouldAbort);
      if (!ok) return null;
    }
  }

  const maxAttempts = 4;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (shouldAbort && shouldAbort()) return null;
    const activeTab = await waitForTabActive(tabId, shouldAbort);
    if (!activeTab) return null;
    const targetWindowId = typeof activeTab.windowId === 'number'
      ? activeTab.windowId
      : (typeof windowId === 'number' ? windowId : null);

    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(targetWindowId, { format: 'png' });
      lastCaptureRef.time = Date.now();
      return dataUrl;
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (/MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND|quota/i.test(msg) && attempt < maxAttempts - 1) {
        const ok = await sleepResponsive(320 * (attempt + 1), shouldAbort);
        if (!ok) return null;
        continue;
      }
      if (/activeTab|<all_urls>|cannot be edited right now/i.test(msg) && attempt < maxAttempts - 1) {
        const ok = await sleepResponsive(220, shouldAbort);
        if (!ok) return null;
        continue;
      }
      throw err;
    }
  }
  return null;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'START_CAPTURE') {
    if (captureState.inProgress) {
      sendResponse({ started: false, busy: true });
      return false;
    }
    const mode = msg.mode || (msg.fromCurrentPosition ? 'fromHere' : 'full');
    const delaySec = Math.min(10, Math.max(0, Number(msg.delaySec) || 0));
    const stopBehavior = msg.stopBehavior === 'cancel' ? 'cancel' : 'save';
    runRetinaCapture(msg.tabId, msg.windowId, mode, msg.targetDpr, delaySec, stopBehavior);
    sendResponse({ started: true });
    return false;
  }

  if (msg.type === 'STOP_CAPTURE') {
    stopRequested = true;
    if (msg.stopBehavior === 'cancel' || msg.stopBehavior === 'save') {
      captureState.stopBehavior = msg.stopBehavior;
    }
    if (captureState.inProgress) {
      if (captureState.mode === 'region') {
        captureState.stopBehavior = 'cancel';
        captureState.progressText = 'Cancelling region selection...';
        notifyPopup({ type: 'PROGRESS', text: captureState.progressText });
        cancelRegionSelectionOnTab(captureState.tabId);
      } else if (captureState.mode === 'visible') {
        captureState.stopBehavior = 'cancel';
        captureState.progressText = 'Cancelling capture...';
        notifyPopup({ type: 'PROGRESS', text: captureState.progressText });
      } else if (captureState.mode === 'full' || captureState.mode === 'fromHere') {
        captureState.progressText = captureState.stopBehavior === 'cancel'
          ? 'Cancelling capture...'
          : 'Stopping & saving captured portion...';
        notifyPopup({ type: 'PROGRESS', text: captureState.progressText });
      }
    }
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'GET_CAPTURE_STATE') {
    sendResponse({
      inProgress: captureState.inProgress,
      mode: captureState.mode,
      stopBehavior: captureState.stopBehavior,
      progressText: captureState.progressText,
      tabId: captureState.tabId,
      count: lastCapture.slices.length,
      savedHistoryId: lastCapture.savedHistoryId || null,
      error: lastCapture.error,
      stoppedEarly: Boolean(lastCapture.stoppedEarly),
      title: lastCapture.title || captureState.title,
      url: lastCapture.url || captureState.url
    });
    return false;
  }

  if (msg.type === 'GET_CAPTURE_META') {
    sendResponse({
      count: lastCapture.slices.length,
      savedHistoryId: lastCapture.savedHistoryId || null,
      error: lastCapture.error,
      stoppedEarly: Boolean(lastCapture.stoppedEarly),
      title: lastCapture.title || captureState.title,
      url: lastCapture.url || captureState.url
    });
    return false;
  }

  if (msg.type === 'GET_CAPTURE_SLICE') {
    const slice = lastCapture.slices[msg.index] || null;
    if (lastCapture.slices[msg.index]) lastCapture.slices[msg.index] = null;
    sendResponse({ slice });
    return false;
  }

  if (msg.type === 'CLEAR_CAPTURE') {
    lastCapture.slices = [];
    lastCapture.savedHistoryId = null;
    lastCapture.error = null;
    lastCapture.stoppedEarly = false;
    setBadge('');
    sendResponse({ ok: true });
    return false;
  }
});

async function runCountdown(delaySec) {
  for (let remaining = delaySec; remaining > 0; remaining--) {
    if (stopRequested) return false;
    const text = `Starting capture in ${remaining}s...`;
    captureState.progressText = text;
    setBadge(`${remaining}s`, '#f59e0b');
    notifyPopup({ type: 'PROGRESS', text });
    for (let step = 0; step < 5; step++) {
      await sleep(200);
      if (stopRequested) return false;
    }
  }
  return !stopRequested;
}

async function selectRegionOnPage(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => new Promise((resolve) => {
      if (typeof window.__ss_cancelRegionSelect === 'function') {
        try { window.__ss_cancelRegionSelect(); } catch (_) {}
      }
      const existing = document.getElementById('__ss_region_overlay');
      if (existing) existing.remove();

      let settled = false;
      const overlay = document.createElement('div');
      overlay.id = '__ss_region_overlay';
      Object.assign(overlay.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '2147483647',
        cursor: 'crosshair',
        background: 'rgba(17, 17, 27, 0.35)',
        userSelect: 'none',
        touchAction: 'none'
      });

      const banner = document.createElement('div');
      banner.textContent = 'Drag to select region • Press Esc or Right-Click to cancel';
      Object.assign(banner.style, {
        position: 'fixed',
        top: '14px',
        left: '50%',
        transform: 'translateX(-50%)',
        background: '#1e1e2e',
        color: '#ffffff',
        border: '1px solid #45475a',
        borderRadius: '8px',
        padding: '7px 14px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        fontSize: '12px',
        fontWeight: '600',
        boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        pointerEvents: 'none'
      });

      const box = document.createElement('div');
      Object.assign(box.style, {
        position: 'fixed',
        display: 'none',
        border: '2px solid #3b82f6',
        background: 'rgba(59, 130, 246, 0.12)',
        boxShadow: '0 0 0 9999px rgba(17, 17, 27, 0.45)',
        pointerEvents: 'none',
        boxSizing: 'border-box'
      });

      const dimBadge = document.createElement('div');
      Object.assign(dimBadge.style, {
        position: 'fixed',
        display: 'none',
        background: '#11111b',
        color: '#cdd6f4',
        border: '1px solid #45475a',
        borderRadius: '4px',
        padding: '2px 6px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '11px',
        fontWeight: '600',
        pointerEvents: 'none'
      });

      overlay.appendChild(box);
      overlay.appendChild(dimBadge);
      overlay.appendChild(banner);
      document.documentElement.appendChild(overlay);

      let dragging = false;
      let startX = 0;
      let startY = 0;

      function finish(value) {
        if (settled) return;
        settled = true;
        window.removeEventListener('keydown', onKeyDown, true);
        document.removeEventListener('visibilitychange', onVisibilityChange, true);
        if (window.__ss_cancelRegionSelect === cancelSelf) {
          delete window.__ss_cancelRegionSelect;
        }
        overlay.remove();
        resolve(value);
      }

      function cancelSelf() {
        dragging = false;
        finish(null);
      }

      window.__ss_cancelRegionSelect = cancelSelf;

      function onKeyDown(e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cancelSelf();
        }
      }

      function onVisibilityChange() {
        if (document.hidden) {
          cancelSelf();
        }
      }

      function updateBox(curX, curY) {
        const left = Math.max(0, Math.min(startX, curX));
        const top = Math.max(0, Math.min(startY, curY));
        const right = Math.min(window.innerWidth, Math.max(startX, curX));
        const bottom = Math.min(window.innerHeight, Math.max(startY, curY));
        const width = Math.round(right - left);
        const height = Math.round(bottom - top);
        box.style.left = `${left}px`;
        box.style.top = `${top}px`;
        box.style.width = `${width}px`;
        box.style.height = `${height}px`;
        dimBadge.textContent = `${width} × ${height}`;
        dimBadge.style.left = `${Math.min(window.innerWidth - 90, left)}px`;
        dimBadge.style.top = `${top > 28 ? top - 26 : bottom + 6}px`;
        return { left, top, width, height };
      }

      overlay.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        cancelSelf();
      });

      overlay.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) {
          cancelSelf();
          return;
        }
        e.preventDefault();
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        overlay.style.background = 'transparent';
        box.style.display = 'block';
        dimBadge.style.display = 'block';
        updateBox(e.clientX, e.clientY);
        try { overlay.setPointerCapture(e.pointerId); } catch (_) {}
      });

      overlay.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        updateBox(e.clientX, e.clientY);
      });

      overlay.addEventListener('pointercancel', () => {
        if (!dragging) return;
        cancelSelf();
      });

      overlay.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        dragging = false;
        const rect = updateBox(e.clientX, e.clientY);
        if (rect.width < 4 || rect.height < 4) {
          finish(null);
        } else {
          finish(rect);
        }
      });

      window.addEventListener('keydown', onKeyDown, true);
      document.addEventListener('visibilitychange', onVisibilityChange, true);
    })
  });
  return result || null;
}

async function runRetinaCapture(tabId, windowId, mode = 'full', targetDpr = 1, delaySec = 0, stopBehavior = 'save') {
  const fromCurrentPosition = mode === 'fromHere';
  const isSingleShot = mode === 'visible' || mode === 'region';
  const normalizedStopBehavior = stopBehavior === 'cancel' ? 'cancel' : 'save';
  stopRequested = false;
  const tabInfo = await chrome.tabs.get(tabId).catch(() => null);
  const pageTitle = tabInfo?.title || '';
  const pageUrl = tabInfo?.url || '';
  lastCapture = { slices: [], error: null, title: pageTitle, url: pageUrl, stoppedEarly: false };
  captureState = {
    inProgress: true,
    mode,
    stopBehavior: normalizedStopBehavior,
    tabId,
    windowId: typeof windowId === 'number' ? windowId : null,
    progressText: mode === 'region' ? 'Select a region on the page...' : 'Starting capture...',
    title: pageTitle,
    url: pageUrl
  };
  setBadge(mode === 'region' ? 'SEL' : '...', '#3b82f6');
  const captureWindowId = typeof tabInfo?.windowId === 'number'
    ? tabInfo.windowId
    : (typeof windowId === 'number' ? windowId : null);
  const lastCaptureRef = { time: 0 };
  let debuggerAttached = false;
  let metricsOverridden = false;
  let detachPromise = null;
  let cancelledByUser = false;
  const rawSlices = [];

  const detachDebuggerNow = () => {
    if (detachPromise) return detachPromise;
    if (!debuggerAttached) return Promise.resolve();
    debuggerAttached = false;
    const shouldClearMetrics = metricsOverridden;
    metricsOverridden = false;
    detachPromise = (async () => {
      if (shouldClearMetrics) {
        await withTimeout(
          chrome.debugger.sendCommand({ tabId }, 'Emulation.clearDeviceMetricsOverride').catch(() => {}),
          300
        );
      }
      await withTimeout(chrome.debugger.detach({ tabId }).catch(() => {}), 1500);
    })();
    return detachPromise;
  };

  try {
    notifyPopup({ type: 'PROGRESS', text: captureState.progressText });

    let regionRect = null;
    if (mode === 'region') {
      regionRect = await selectRegionOnPage(tabId);
      if (!regionRect) {
        cancelledByUser = true;
        return;
      }
      await sleep(80);
    }

    if (delaySec > 0) {
      const ok = await runCountdown(delaySec);
      if (!ok) {
        cancelledByUser = true;
        return;
      }
    }

    const effectiveDpr = Math.min(3, Math.max(1, Number(targetDpr) || 1));

    const [{ result: viewInfo }] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => ({
        cssWidth: window.innerWidth,
        cssHeight: window.innerHeight,
        clientWidth: document.documentElement.clientWidth || window.innerWidth,
        clientHeight: document.documentElement.clientHeight || window.innerHeight,
        nativeDpr: window.devicePixelRatio || 1
      })
    });

    // For 1x single-shot captures (Visible Area / Selected Region), use native captureVisibleTab
    // directly so Chrome never shows the debugger infobar or steals popup focus.
    const needsDebugger = !isSingleShot || effectiveDpr > 1;
    if (needsDebugger) {
      const dbgState = await attachHighResDebugger(
        tabId,
        viewInfo.cssWidth,
        viewInfo.cssHeight,
        effectiveDpr,
        () => stopRequested
      );
      debuggerAttached = dbgState.attached;
      metricsOverridden = dbgState.metricsOverridden;
    }

    if (stopRequested && captureState.stopBehavior === 'cancel') {
      cancelledByUser = true;
      return;
    }

    if (isSingleShot) {
      const progressText = mode === 'region'
        ? `Capturing region (${effectiveDpr}×)...`
        : `Capturing visible area (${effectiveDpr}×)...`;
      captureState.progressText = progressText;
      setBadge('...', '#3b82f6');
      notifyPopup({ type: 'PROGRESS', text: progressText });

      const dataUrl = await captureSliceSafe(tabId, captureWindowId, lastCaptureRef, () => stopRequested, debuggerAttached);
      detachDebuggerNow();
      if (!dataUrl) {
        cancelledByUser = true;
        return;
      }

      const visLeft = regionRect ? regionRect.left : 0;
      const visTop = regionRect ? regionRect.top : 0;
      const visWidth = regionRect ? regionRect.width : viewInfo.clientWidth;
      const visHeight = regionRect ? regionRect.height : viewInfo.clientHeight;

      lastCapture = {
        slices: [
          {
            dataUrl,
            step: {
              actualScrollTop: 0,
              scrollHeight: visHeight,
              windowWidth: viewInfo.cssWidth,
              windowHeight: viewInfo.cssHeight,
              targetDpr: effectiveDpr,
              visTop,
              visLeft,
              visWidth,
              visHeight,
              docYAtVisTop: 0,
              docYAtVisBottom: visHeight
            }
          }
        ],
        error: null,
        stoppedEarly: false,
        title: pageTitle,
        url: pageUrl
      };
      return;
    }

    const [{ result: initInfo }] = await chrome.scripting.executeScript({
      target: { tabId },
      args: [fromCurrentPosition],
      func: async (fromCurrentPos) => {
        let styleEl = document.getElementById('__ss_fast_style');
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = '__ss_fast_style';
          styleEl.innerHTML = `
            *, html, body {
              scroll-behavior: auto !important;
              scroll-snap-type: none !important;
              scroll-snap-align: none !important;
              overflow-anchor: none !important;
              overscroll-behavior: none !important;
              content-visibility: visible !important;
              animation: none !important;
              transition: none !important;
              -webkit-mask-image: none !important;
              mask-image: none !important;
            }
            [data-__ss-hidden="1"], [data-__ss-hidden="1"] * {
              visibility: hidden !important;
              opacity: 0 !important;
            }
          `;
          (document.head || document.documentElement).appendChild(styleEl);
        }

        const docEl = document.scrollingElement || document.documentElement;
        const bodyEl = document.body;
        const origWinX = window.scrollX || window.pageXOffset || 0;
        const origWinY = window.scrollY || window.pageYOffset || 0;
        const origDocTop = docEl ? docEl.scrollTop : 0;
        const origBodyTop = bodyEl ? bodyEl.scrollTop : 0;

        window.__ss_origWindowScroll = { x: origWinX, y: origWinY };
        window.__ss_origDocScrollTop = origDocTop;
        window.__ss_origBodyScrollTop = origBodyTop;
        window.__ss_decodedImgs = new WeakSet();

        function instantWindowScroll(x, y) {
          try {
            window.scrollTo({ left: x, top: y, behavior: 'instant' });
          } catch (_) {
            window.scrollTo(x, y);
          }
        }

        function canElementScrollY(el, isViewport) {
          if (!el) return false;
          const viewH = isViewport ? (window.innerHeight || el.clientHeight) : el.clientHeight;
          if (el.scrollHeight <= viewH + 2) return false;
          if (isViewport) {
            const curY = window.scrollY || window.pageYOffset || el.scrollTop || 0;
            if (curY > 0) return true;
            instantWindowScroll(origWinX, 1);
            if ((window.scrollY || window.pageYOffset || el.scrollTop || 0) <= 0) {
              el.scrollTop = 1;
            }
            const moved = (window.scrollY || window.pageYOffset || el.scrollTop || 0) > 0;
            if (moved) {
              instantWindowScroll(origWinX, 0);
              el.scrollTop = 0;
            }
            return moved;
          }
          if (el.scrollTop > 0) return true;
          const st = window.getComputedStyle(el);
          const oy = st.overflowY;
          if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') return false;
          const prev = el.scrollTop;
          el.scrollTop = 1;
          const moved = el.scrollTop > 0;
          el.scrollTop = prev;
          return moved;
        }

        const vw = window.innerWidth || 1;
        const vh = window.innerHeight || 1;
        const canScrollDoc = canElementScrollY(docEl, true);
        const docScrollSpan = canScrollDoc ? Math.max(0, docEl.scrollHeight - vh) : 0;

        let canScrollBody = false;
        let bodyFillsViewport = false;
        let bodyScrollSpan = 0;
        if (!canScrollDoc && bodyEl && bodyEl !== docEl) {
          const bRect = bodyEl.getBoundingClientRect();
          bodyFillsViewport = bRect.top <= 4 && bRect.left <= 4 && bRect.width >= vw * 0.9 && bRect.height >= vh * 0.9;
          canScrollBody = canElementScrollY(bodyEl, false);
          bodyScrollSpan = canScrollBody ? Math.max(0, bodyEl.scrollHeight - bodyEl.clientHeight) : 0;
        }

        let scroller = docEl;
        let useInner = false;
        let isBodyScroller = false;
        let iframeOwnerEl = null;

        let bestInner = null;
        let bestInnerIframe = null;
        let bestScore = 0;
        let bestInnerSpan = 0;
        const checked = new Set();

        function considerCandidate(el, frameEl = null) {
          if (!el || el === bodyEl || el === document.documentElement || checked.has(el)) return;
          checked.add(el);
          if (el.clientHeight > vh + 24) return;
          if (el.scrollHeight <= el.clientHeight + 20) return;
          const r = el.getBoundingClientRect();
          const fRect = frameEl ? frameEl.getBoundingClientRect() : null;
          const left = fRect ? fRect.left + r.left : r.left;
          const top = fRect ? fRect.top + r.top : r.top;
          const right = fRect ? fRect.left + r.right : r.right;
          const bottom = fRect ? fRect.top + r.bottom : r.bottom;
          const visLeft = Math.max(0, left);
          const visTop = Math.max(0, top);
          const visRight = Math.min(vw, right);
          const visBottom = Math.min(vh, bottom);
          const visW = visRight - visLeft;
          const visH = visBottom - visTop;
          if (visW < vw * 0.38 || visH < vh * 0.38) return;
          if (!canElementScrollY(el, false)) return;
          const span = el.scrollHeight - el.clientHeight;
          const score = span * visW;
          if (score > bestScore) {
            bestScore = score;
            bestInner = el;
            bestInnerIframe = frameEl;
            bestInnerSpan = span;
          }
        }

        const ratios = [0.25, 0.5, 0.75];
        for (const rx of ratios) {
          for (const ry of ratios) {
            const stack = document.elementsFromPoint(vw * rx, vh * ry);
            for (let el of stack) {
              while (el && el !== bodyEl && el !== document.documentElement) {
                considerCandidate(el, null);
                el = el.parentElement || (el.getRootNode && el.getRootNode().host);
              }
            }
          }
        }

        // Also walk DOM + open shadowRoots + same-origin iframes (capped for speed)
        const walkStack = document.body ? [document.body] : [];
        let visited = 0;
        while (walkStack.length > 0 && visited < 1800) {
          const node = walkStack.pop();
          if (!node || node.nodeType !== 1) continue;
          visited++;
          if (node.tagName === 'IFRAME') {
            try {
              const iDoc = node.contentDocument;
              if (iDoc) {
                const iScroll = iDoc.scrollingElement || iDoc.documentElement;
                if (iScroll && iScroll.scrollHeight > (node.clientHeight || 0) + 20) {
                  considerCandidate(iScroll, node);
                }
              }
            } catch (_) {}
            continue;
          }
          considerCandidate(node, null);
          if (node.shadowRoot) {
            const sKids = node.shadowRoot.children;
            for (let i = sKids.length - 1; i >= 0; i--) walkStack.push(sKids[i]);
          }
          const kids = node.children;
          for (let i = kids.length - 1; i >= 0; i--) walkStack.push(kids[i]);
        }

        const outerSpan = Math.max(docScrollSpan, bodyFillsViewport ? bodyScrollSpan : 0);
        if (bestInner && (outerSpan < 40 || bestInnerSpan > Math.max(outerSpan * 2, outerSpan + 200))) {
          scroller = bestInner;
          useInner = true;
          iframeOwnerEl = bestInnerIframe;
        } else if (canScrollDoc && docScrollSpan >= 40) {
          scroller = docEl;
          useInner = false;
        } else if (canScrollBody && bodyFillsViewport && bodyScrollSpan >= 40) {
          scroller = bodyEl;
          useInner = false;
          isBodyScroller = true;
        } else if (canScrollBody && bodyScrollSpan >= 40) {
          scroller = bodyEl;
          useInner = !bodyFillsViewport;
          isBodyScroller = bodyFillsViewport;
        } else {
          scroller = docEl;
          useInner = false;
        }

        const detectedScrollSpan = scroller
          ? Math.max(0, (scroller.scrollHeight || 0) - (useInner ? (scroller.clientHeight || vh) : vh))
          : 0;
        const hasLargeEmbedOrIframe = Boolean(
          document.querySelector('embed[type*="pdf" i], object[type*="pdf" i]') ||
          Array.from(document.querySelectorAll('iframe, embed, object')).some((el) => {
            const r = el.getBoundingClientRect();
            return r.width >= vw * 0.5 && r.height >= vh * 0.5;
          })
        );

        window.__ss_scroller = scroller;
        window.__ss_isInner = useInner;
        window.__ss_isBodyScroller = isBodyScroller;
        window.__ss_iframeOwnerEl = iframeOwnerEl;
        window.__ss_origScrollTop = scroller ? scroller.scrollTop : 0;
        window.__ss_hiddenEls = [];
        window.__ss_unstuckEls = [];

        const initialScrollTop = (useInner || isBodyScroller)
          ? Math.max(0, scroller.scrollTop || 0)
          : Math.max(0, origWinY || origDocTop || (scroller ? scroller.scrollTop : 0) || 0);

        if (!fromCurrentPos) {
          instantWindowScroll(origWinX, 0);
          if (docEl) docEl.scrollTop = 0;
          if (bodyEl) bodyEl.scrollTop = 0;
          if (scroller) scroller.scrollTop = 0;
          await new Promise((r) => {
            let settled = false;
            const done = () => {
              if (!settled) {
                settled = true;
                r();
              }
            };
            requestAnimationFrame(() => requestAnimationFrame(done));
            setTimeout(done, 70);
          });
          instantWindowScroll(origWinX, 0);
          if (docEl) docEl.scrollTop = 0;
          if (bodyEl && (isBodyScroller || scroller === bodyEl)) bodyEl.scrollTop = 0;
          if (scroller) scroller.scrollTop = 0;
        }

        let headerOffset = 0;
        if (useInner) {
          const sRect0 = (iframeOwnerEl || scroller).getBoundingClientRect();
          const rawTop0 = Math.max(0, Math.round(sRect0.top));
          if (rawTop0 > 0 && rawTop0 < vh * 0.35) {
            headerOffset = rawTop0;
          }
        }
        window.__ss_headerOffset = headerOffset;

        window.__ss_hideEl = function hideEl(el) {
          if (!el || el.dataset.__ssHidden === '1') return;
          el.dataset.__ssHidden = '1';
          el.dataset.__ssOldVis = el.style.getPropertyValue('visibility');
          el.dataset.__ssOldVisPrio = el.style.getPropertyPriority('visibility');
          el.style.setProperty('visibility', 'hidden', 'important');
          window.__ss_hiddenEls.push(el);
        };

        window.__ss_unstickEl = function unstickEl(el) {
          if (!el || el.dataset.__ssUnstuck === '1' || el.dataset.__ssHidden === '1') return;
          el.dataset.__ssUnstuck = '1';
          const props = ['position', 'top', 'bottom', 'left', 'right'];
          const saved = {};
          for (const p of props) {
            saved[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)];
          }
          el.dataset.__ssOldSticky = JSON.stringify(saved);
          el.style.setProperty('position', 'relative', 'important');
          el.style.setProperty('top', 'auto', 'important');
          el.style.setProperty('bottom', 'auto', 'important');
          el.style.setProperty('left', 'auto', 'important');
          el.style.setProperty('right', 'auto', 'important');
          window.__ss_unstuckEls.push(el);
        };

        function containsDeep(ancestor, node) {
          if (!ancestor || !node) return false;
          if (ancestor === node) return true;
          if (ancestor.contains && ancestor.contains(node)) return true;
          let cur = node;
          while (cur) {
            if (cur === ancestor) return true;
            cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
          }
          return false;
        }

        window.__ss_collectElements = function collectElements() {
          const skipTags = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'BR', 'HR', 'PATH', 'OPTION', 'SVG']);
          const out = [];
          const stack = document.documentElement ? [document.documentElement] : [];
          while (stack.length > 0) {
            const node = stack.pop();
            if (!node || node.nodeType !== 1) continue;
            if (skipTags.has(node.tagName)) continue;
            out.push(node);
            if (node.shadowRoot) {
              const sKids = node.shadowRoot.children;
              for (let i = sKids.length - 1; i >= 0; i--) stack.push(sKids[i]);
            }
            const kids = node.children;
            for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
          }
          return out;
        };

        // Batched read-then-write overlay hiding for inner scrollers
        window.__ss_hideInnerOverlays = function hideInnerOverlays(sEl, includeTop, candidateEls = null) {
          const curVw = window.innerWidth || 1;
          const curVh = window.innerHeight || 1;
          const sRect = sEl.getBoundingClientRect();
          if (sRect.width <= 0 || sRect.height <= 0) return;
          const maxOverlayH = sRect.height * 0.52;
          const allEls = candidateEls || (window.__ss_collectElements ? window.__ss_collectElements() : []);
          const toHide = [];

          for (let i = 0; i < allEls.length; i++) {
            const el = allEls[i];
            if (!el || el === sEl || el.dataset.__ssHidden === '1') continue;
            if (containsDeep(el, sEl)) continue;
            if (el.closest && el.closest('[data-__ss-hidden="1"]')) continue;

            const isInsideScroller = containsDeep(sEl, el);
            const r = el.getBoundingClientRect();
            if (r.width < 4 || r.height < 4 || r.height >= maxOverlayH) continue;

            const overlapLeft = Math.max(r.left, sRect.left);
            const overlapRight = Math.min(r.right, sRect.right);
            const overlapTop = Math.max(r.top, sRect.top);
            const overlapBottom = Math.min(r.bottom, sRect.bottom);
            if (overlapRight - overlapLeft < 4 || overlapBottom - overlapTop < 4) continue;

            const st = window.getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;

            // Hide pointer-events:none gradient/fade masks at the top/bottom of chat scrollers
            // (elementsFromPoint skips pointer-events:none, which otherwise leaves faded seams).
            const isFadeMask =
              st.pointerEvents === 'none' &&
              r.width >= sRect.width * 0.35 &&
              r.height <= Math.min(220, sRect.height * 0.35) &&
              (r.top <= sRect.top + 32 || r.bottom >= sRect.bottom - 32) &&
              (/gradient/i.test(st.backgroundImage || '') || (st.backdropFilter && st.backdropFilter !== 'none')) &&
              (!el.textContent || el.textContent.trim().length === 0);
            if (isFadeMask) {
              toHide.push(el);
              continue;
            }

            if (isInsideScroller) continue;

            if ((r.left < sRect.left - 8 || r.right > sRect.right + 8) && r.height > sRect.height * 0.5) continue;

            if (
              !includeTop &&
              r.top <= sRect.top + 12 &&
              r.bottom <= sRect.top + Math.min(140, sRect.height * 0.22) &&
              r.width >= sRect.width * 0.55
            ) {
              continue;
            }

            const px = Math.max(1, Math.min(curVw - 2, (overlapLeft + overlapRight) * 0.5));
            const py = Math.max(1, Math.min(curVh - 2, (overlapTop + overlapBottom) * 0.5));
            const stack = document.elementsFromPoint(px, py);
            let sIdx = -1;
            let eIdx = -1;
            for (let k = 0; k < stack.length; k++) {
              const hit = stack[k];
              if (eIdx === -1 && (hit === el || containsDeep(el, hit))) eIdx = k;
              if (sIdx === -1 && (hit === sEl || containsDeep(sEl, hit))) sIdx = k;
              if (eIdx !== -1 && sIdx !== -1) break;
            }
            if (eIdx === -1 || (sIdx !== -1 && eIdx >= sIdx)) continue;

            let target = el;
            while (
              target.parentElement &&
              target.parentElement !== document.body &&
              target.parentElement !== document.documentElement &&
              !containsDeep(target.parentElement, sEl)
            ) {
              const pRect = target.parentElement.getBoundingClientRect();
              if (pRect.height >= maxOverlayH) break;
              if (pRect.left < sRect.left - 8 || pRect.right > sRect.right + 8) break;
              target = target.parentElement;
            }
            toHide.push(target);
          }

          for (let i = 0; i < toHide.length; i++) {
            window.__ss_hideEl(toHide[i]);
          }
        };

        // Batched read-then-write fixed/sticky/popover cleanup (zero layout thrashing)
        window.__ss_hideFixedAndSticky = function hideFixedAndSticky(sEl, phase, isMidPageStart, candidateEls = null) {
          const curVw = window.innerWidth || 1;
          const curVh = window.innerHeight || 1;
          const allEls = candidateEls || (window.__ss_collectElements ? window.__ss_collectElements() : []);
          const toHide = [];
          const toUnstick = [];

          for (let i = 0; i < allEls.length; i++) {
            const el = allEls[i];
            if (!el || el === sEl || el.dataset.__ssHidden === '1') continue;
            if (containsDeep(el, sEl)) continue;
            if (el.closest && el.closest('[data-__ss-hidden="1"]')) continue;

            const st = window.getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
            const pos = st.position;
            if (pos !== 'fixed' && pos !== 'sticky' && pos !== 'absolute') continue;

            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;

            if (pos === 'fixed') {
              if (r.width >= curVw * 0.88 && r.height >= curVh * 0.88) continue;
              if (phase === 'scroll') {
                toHide.push(el);
              } else {
                const isSidebar = r.height >= curVh * 0.5 && (r.left <= 8 || r.right >= curVw - 8);
                if (isSidebar) continue;
                const isBottomFloating = r.top > curVh * 0.4 && r.height < curVh * 0.5;
                const isMidFloatingPill = r.top > 40 && r.width < curVw * 0.55 && r.height < curVh * 0.3;
                const isTopOccluding = isMidPageStart && r.bottom <= curVh * 0.45 && r.height < curVh * 0.4;
                if (isBottomFloating || isMidFloatingPill || isTopOccluding) {
                  toHide.push(el);
                }
              }
            } else if (pos === 'sticky') {
              const isSidebar = r.height >= curVh * 0.5 && (r.left <= 8 || r.right >= curVw - 8);
              if (isSidebar && phase === 'init') continue;
              const isBottomSticky = r.top > curVh * 0.4 && r.height < curVh * 0.5;
              const isFloatingStickyPill = r.width < curVw * 0.55 && r.height < curVh * 0.25 && r.top > 40;
              if (isBottomSticky || isFloatingStickyPill) {
                toHide.push(el);
              } else if (phase === 'scroll' || isMidPageStart) {
                toUnstick.push(el);
              }
            } else if (pos === 'absolute') {
              const role = el.getAttribute && el.getAttribute('role');
              const isPopover =
                el.hasAttribute('popover') ||
                el.hasAttribute('data-radix-popper-content-wrapper') ||
                el.hasAttribute('data-floating-ui-portal') ||
                el.hasAttribute('data-tippy-root') ||
                role === 'tooltip';
              if (isPopover && r.width < curVw * 0.55 && r.height < curVh * 0.35) {
                toHide.push(el);
              } else if (phase === 'init') {
                const zi = parseInt(st.zIndex, 10);
                if (Number.isFinite(zi) && zi >= 5 && r.height < curVh * 0.45 && r.width < curVw * 0.9) {
                  window.__ss_absTrackers.push({ el, top: r.top });
                }
              }
            }
          }

          if (phase === 'scroll' && window.__ss_absTrackers && window.__ss_absTrackers.length > 0) {
            const curTop = (window.__ss_isInner || window.__ss_isBodyScroller)
              ? Math.max(0, sEl.scrollTop || 0)
              : Math.max(0, window.scrollY || window.pageYOffset || sEl.scrollTop || 0);
            if (Math.abs(curTop - (window.__ss_initScrollTopForTrackers || 0)) > 30) {
              for (let i = 0; i < window.__ss_absTrackers.length; i++) {
                const tr = window.__ss_absTrackers[i];
                if (!tr.el || !tr.el.isConnected || tr.el.dataset.__ssHidden === '1') continue;
                const nr = tr.el.getBoundingClientRect();
                if (nr.height > 0 && Math.abs(nr.top - tr.top) < 10) {
                  toHide.push(tr.el);
                }
              }
            }
          }

          for (let i = 0; i < toHide.length; i++) window.__ss_hideEl(toHide[i]);
          for (let i = 0; i < toUnstick.length; i++) window.__ss_unstickEl(toUnstick[i]);

          if (window.__ss_isInner && window.__ss_hideInnerOverlays) {
            window.__ss_hideInnerOverlays(sEl, phase === 'scroll' || Boolean(isMidPageStart), candidateEls);
          }
        };

        // Fast <1ms probe for slices 2+ to catch newly mounted sticky/fixed headers without scanning the entire DOM
        window.__ss_probeDynamicOverlays = function probeDynamicOverlays(sEl) {
          const curVw = window.innerWidth || 1;
          const curVh = window.innerHeight || 1;
          const seen = new Set();
          const xs = [0.12, 0.35, 0.5, 0.65, 0.88];
          const ys = [8, 36, 72, Math.round(curVh * 0.5), curVh - 72, curVh - 36, curVh - 8];

          for (let yi = 0; yi < ys.length; yi++) {
            const py = Math.max(1, Math.min(curVh - 2, ys[yi]));
            for (let xi = 0; xi < xs.length; xi++) {
              const px = Math.max(1, Math.min(curVw - 2, Math.round(curVw * xs[xi])));
              const hits = document.elementsFromPoint(px, py);
              for (let hi = 0; hi < hits.length; hi++) {
                let el = hits[hi];
                while (el && el !== document.body && el !== document.documentElement) {
                  if (seen.has(el)) break;
                  seen.add(el);
                  el = el.parentElement || (el.getRootNode && el.getRootNode().host) || null;
                }
              }
            }
          }

          if (seen.size > 0) {
            window.__ss_hideFixedAndSticky(sEl, 'scroll', false, Array.from(seen));
          }
        };

        function sampleRegionBgColor(x, y) {
          const clampedX = Math.max(1, Math.min(vw - 2, Math.round(x)));
          const clampedY = Math.max(1, Math.min(vh - 2, Math.round(y)));
          const stack = document.elementsFromPoint(clampedX, clampedY);
          for (let i = 0; i < stack.length; i++) {
            const bg = window.getComputedStyle(stack[i]).backgroundColor;
            if (!bg || bg === 'transparent') continue;
            const m = bg.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
            if (m) {
              const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
              if (alpha >= 0.85) {
                return `rgb(${Math.round(parseFloat(m[1]))}, ${Math.round(parseFloat(m[2]))}, ${Math.round(parseFloat(m[3]))})`;
              }
            }
          }
          const bodyBg = bodyEl ? window.getComputedStyle(bodyEl).backgroundColor : '';
          if (bodyBg && bodyBg !== 'transparent' && !/,\s*0\s*\)$/.test(bodyBg)) return bodyBg;
          return '#ffffff';
        }

        const scrollerViewH = useInner ? (scroller.clientHeight || vh) : vh;
        const remainingSpan = scroller.scrollHeight - (fromCurrentPos ? initialScrollTop : 0);
        const willMultiSlice = remainingSpan > scrollerViewH + 10;
        const midPageStart = fromCurrentPos && initialScrollTop > 10;
        window.__ss_willMultiSlice = willMultiSlice;
        window.__ss_absTrackers = [];
        window.__ss_initScrollTopForTrackers = fromCurrentPos ? initialScrollTop : 0;

        if (useInner) {
          const sRectInit = scroller.getBoundingClientRect();
          const sampleY = Math.min(vh - 8, Math.max(8, sRectInit.bottom - 8));
          window.__ss_leftBgColor = sRectInit.left > 4
            ? sampleRegionBgColor(sRectInit.left * 0.5, sampleY)
            : null;
          window.__ss_rightBgColor = (vw - sRectInit.right) > 4
            ? sampleRegionBgColor(sRectInit.right + (vw - sRectInit.right) * 0.5, sampleY)
            : null;
        } else {
          window.__ss_leftBgColor = null;
          window.__ss_rightBgColor = null;
        }

        if (willMultiSlice || midPageStart) {
          window.__ss_hideFixedAndSticky(scroller, 'init', midPageStart);
        }

        return {
          isInner: useInner,
          initialScrollTop,
          headerOffset,
          scrollableSpan: detectedScrollSpan,
          hasLargeEmbedOrIframe,
          cssWidth: window.innerWidth,
          cssHeight: window.innerHeight,
          nativeDpr: window.devicePixelRatio || 1
        };
      }
    });

    const startTargetY = fromCurrentPosition ? initInfo.initialScrollTop : 0;
    const captureStartTime = Date.now();

    // If no DOM scroller was detected (e.g. Chrome PDF viewer, <embed>, cross-origin iframe,
    // or virtualized canvas scroller), use CDP mouseWheel + pixel-overlap capture!
    if ((initInfo.scrollableSpan || 0) < 20 && debuggerAttached) {
      const wheelSlices = await captureViaWheelScroll({
        tabId,
        captureWindowId,
        lastCaptureRef,
        viewInfo,
        effectiveDpr,
        fromCurrentPosition,
        captureStartTime,
        debuggerAttached
      });
      rawSlices.push(...wheelSlices);
      detachDebuggerNow();
      if (stopRequested && captureState.stopBehavior === 'cancel') {
        cancelledByUser = true;
        lastCapture = { slices: [], error: null, title: pageTitle, url: pageUrl, stoppedEarly: false };
        return;
      }
      const stoppedEarly = Boolean(stopRequested && rawSlices.length > 0);
      lastCapture = { slices: rawSlices, error: null, title: pageTitle, url: pageUrl, stoppedEarly };
      return;
    }

    let nextTargetCssY = startTargetY;
    let prevActualCssY = -999999;
    let sliceCount = 0;
    const maxSlices = 250;

    while ((!stopRequested || (sliceCount === 0 && captureState.stopBehavior !== 'cancel')) && sliceCount < maxSlices) {
      const [{ result: step }] = await chrome.scripting.executeScript({
        target: { tabId },
        args: [nextTargetCssY, sliceCount === 1, sliceCount > 0, prevActualCssY],
        func: (targetY, hideFixedNow, hasPrev, prevY) => {
          const s = window.__ss_scroller;
          if (hideFixedNow && window.__ss_hideFixedAndSticky) {
            window.__ss_hideFixedAndSticky(s, 'scroll', false);
          }

          if (window.__ss_isInner || window.__ss_isBodyScroller) {
            s.scrollTop = targetY;
          } else {
            const winX = window.__ss_origWindowScroll ? window.__ss_origWindowScroll.x : 0;
            try {
              window.scrollTo({ left: winX, top: targetY, behavior: 'instant' });
            } catch (_) {
              window.scrollTo(winX, targetY);
            }
            if (Math.abs((window.scrollY || window.pageYOffset || s.scrollTop || 0) - targetY) > 1) {
              s.scrollTop = targetY;
            }
          }

          const curTopSync = (window.__ss_isInner || window.__ss_isBodyScroller)
            ? Math.max(0, s.scrollTop || 0)
            : Math.max(0, window.scrollY || window.pageYOffset || s.scrollTop || 0);

          if (hasPrev && Math.abs(curTopSync - prevY) < 1) {
            return { stuck: true, actualScrollTop: curTopSync };
          }

          return new Promise((resolve) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              const actualScrollTop = (window.__ss_isInner || window.__ss_isBodyScroller)
                ? Math.max(0, s.scrollTop || 0)
                : Math.max(0, window.scrollY || window.pageYOffset || s.scrollTop || 0);

              let visTop;
              let visLeft;
              let visWidth;
              let visHeight;
              let scrollStepHeight;
              let docYAtVisTop;
              let docYAtVisBottom;
              let scrollHeight;
              let scrollerLeft = null;
              let scrollerWidth = null;

              const isQuirks = document.compatMode === 'BackCompat';
              const docClientW = !isQuirks ? document.documentElement.clientWidth : 0;
              const docClientH = !isQuirks ? document.documentElement.clientHeight : 0;
              const clientW = (docClientW && window.innerWidth - docClientW <= 28) ? docClientW : window.innerWidth;
              const clientH = (docClientH && window.innerHeight - docClientH <= 28) ? docClientH : window.innerHeight;
              const viewportW = Math.max(1, Math.min(window.innerWidth, clientW));
              const viewportH = Math.max(1, Math.min(window.innerHeight, clientH));

              if (window.__ss_isInner) {
                const headerOffset = window.__ss_headerOffset || 0;
                const boxEl = window.__ss_iframeOwnerEl || s;
                const rawRect = boxEl.getBoundingClientRect();
                const rectRight = Math.min(rawRect.right, rawRect.left + (boxEl.clientWidth || rawRect.width));
                const rectBottom = Math.min(rawRect.bottom, rawRect.top + (boxEl.clientHeight || rawRect.height));
                const rawVisTop = Math.max(0, rawRect.top);
                scrollerLeft = Math.max(0, Math.min(viewportW - 1, rawRect.left));
                const scrollerRight = Math.max(scrollerLeft + 1, Math.min(viewportW, rectRight));
                scrollerWidth = Math.max(1, scrollerRight - scrollerLeft);
                visTop = (!hasPrev && headerOffset > 0) ? 0 : rawVisTop;
                visLeft = 0;
                visWidth = viewportW;
                const visBottom = (!hasPrev && !window.__ss_willMultiSlice)
                  ? viewportH
                  : Math.min(viewportH, rectBottom);
                visHeight = Math.max(1, visBottom - visTop);
                scrollStepHeight = Math.max(1, Math.min(viewportH, rectBottom) - rawVisTop);
                docYAtVisTop = (!hasPrev && headerOffset > 0)
                  ? actualScrollTop
                  : headerOffset + actualScrollTop + (rawVisTop - rawRect.top);
                docYAtVisBottom = docYAtVisTop + visHeight;
                scrollHeight = Math.max(s.scrollHeight + headerOffset, docYAtVisBottom);
              } else {
                visTop = 0;
                visLeft = 0;
                visWidth = viewportW;
                visHeight = viewportH;
                scrollStepHeight = visHeight;
                docYAtVisTop = actualScrollTop;
                docYAtVisBottom = docYAtVisTop + visHeight;
                scrollHeight = Math.max(s.scrollHeight, docYAtVisBottom);
              }

              resolve({
                actualScrollTop,
                scrollHeight,
                windowWidth: window.innerWidth,
                windowHeight: window.innerHeight,
                visTop,
                visLeft,
                visWidth,
                visHeight,
                scrollStepHeight,
                docYAtVisTop,
                docYAtVisBottom,
                isInner: Boolean(window.__ss_isInner),
                scrollerLeft,
                scrollerWidth,
                leftBgColor: window.__ss_leftBgColor || null,
                rightBgColor: window.__ss_rightBgColor || null
              });
            };

            const decodeVisibleImages = () => {
              const vh = window.innerHeight || 1000;
              const vw = window.innerWidth || 1000;
              const decodes = [];
              const imgs = document.images;
              const decodedSet = window.__ss_decodedImgs;
              for (let i = 0; i < imgs.length && decodes.length < 12; i++) {
                const img = imgs[i];
                if (!img || !img.decode || !img.complete || img.naturalWidth === 0) continue;
                if (decodedSet && decodedSet.has(img)) continue;
                const r = img.getBoundingClientRect();
                if (r.bottom < -50 || r.top > vh + 50 || r.right < -50 || r.left > vw + 50) continue;
                if (decodedSet) decodedSet.add(img);
                decodes.push(img.decode().catch(() => {}));
              }
              if (decodes.length === 0) {
                finish();
              } else {
                Promise.race([
                  Promise.all(decodes),
                  new Promise((r) => setTimeout(r, 45))
                ]).then(finish);
              }
            };

            let framesDone = false;
            const afterFrames = () => {
              if (framesDone) return;
              framesDone = true;
              decodeVisibleImages();
            };

            requestAnimationFrame(() => {
              if (hideFixedNow && window.__ss_hideFixedAndSticky) {
                window.__ss_hideFixedAndSticky(s, 'scroll', false);
              } else if (hasPrev && window.__ss_probeDynamicOverlays) {
                window.__ss_probeDynamicOverlays(s);
              }
              requestAnimationFrame(afterFrames);
            });

            // Safety fallback only if tab rAF is throttled
            setTimeout(() => {
              if (!framesDone && hasPrev && window.__ss_probeDynamicOverlays) {
                window.__ss_probeDynamicOverlays(s);
              }
              afterFrames();
            }, 180);
          });
        }
      });

      if (step.stuck || (sliceCount > 0 && Math.abs(step.actualScrollTop - prevActualCssY) < 1)) {
        break;
      }

      if (stopRequested) {
        if (captureState.stopBehavior === 'cancel') {
          cancelledByUser = true;
          break;
        }
        if (rawSlices.length > 0) {
          break;
        }
      }

      const totalSpan = Math.max(1, step.scrollHeight - (fromCurrentPosition ? startTargetY : 0));
      const capturedSpan = Math.max(0, step.docYAtVisBottom - (fromCurrentPosition ? startTargetY : 0));
      const pct = Math.min(99, Math.round((capturedSpan / totalSpan) * 100));
      const elapsedSec = ((Date.now() - captureStartTime) / 1000).toFixed(1);
      const progressText = `Capturing ${effectiveDpr}×... ${pct}% (${elapsedSec}s • Part ${sliceCount + 1})`;
      captureState.progressText = progressText;
      setBadge(`${pct}%`, '#3b82f6');
      notifyPopup({
        type: 'PROGRESS',
        text: progressText
      });

      const shouldAbortCapture = () =>
        stopRequested && (captureState.stopBehavior === 'cancel' || rawSlices.length > 0);
      const dataUrl = await captureSliceSafe(tabId, captureWindowId, lastCaptureRef, shouldAbortCapture, debuggerAttached);
      if (!dataUrl || shouldAbortCapture()) {
        detachDebuggerNow();
        break;
      }

      const stepSpan = step.scrollStepHeight || step.visHeight;
      const overlapPx = Math.min(180, Math.max(48, Math.round(stepSpan * 0.18)));
      step.plannedOverlapCss = overlapPx;
      if (effectiveDpr > 1) {
        step.targetDpr = effectiveDpr;
      }
      rawSlices.push({ dataUrl, step });

      prevActualCssY = step.actualScrollTop;
      nextTargetCssY = step.actualScrollTop + Math.max(40, stepSpan - overlapPx);
      sliceCount++;

      if (step.docYAtVisBottom >= step.scrollHeight - 2) {
        detachDebuggerNow();
        break;
      }
    }

    detachDebuggerNow();

    if (stopRequested && captureState.stopBehavior === 'cancel') {
      cancelledByUser = true;
      lastCapture = { slices: [], error: null, title: pageTitle, url: pageUrl, stoppedEarly: false, savedHistoryId: null };
      return;
    }

    const stoppedEarly = Boolean(stopRequested && rawSlices.length > 0);
    lastCapture = { slices: rawSlices, error: null, title: pageTitle, url: pageUrl, stoppedEarly, savedHistoryId: null };
  } catch (err) {
    if (stopRequested && captureState.stopBehavior === 'cancel') {
      cancelledByUser = true;
      lastCapture = { slices: [], error: null, title: pageTitle, url: pageUrl, stoppedEarly: false, savedHistoryId: null };
    } else if (rawSlices.length > 0 && stopRequested) {
      lastCapture = { slices: rawSlices, error: null, title: pageTitle, url: pageUrl, stoppedEarly: true, savedHistoryId: null };
    } else {
      console.error(err);
      const msg = String(err.message || err);
      lastCapture = {
        slices: [],
        error: `❌ Error: ${msg}`,
        stoppedEarly: false,
        title: pageTitle,
        url: pageUrl,
        savedHistoryId: null
      };
    }
  } finally {
    await Promise.allSettled([
      detachDebuggerNow(),
      isSingleShot ? cancelRegionSelectionOnTab(tabId) : withTimeout(restorePage(tabId).catch(() => {}), 3000)
    ]);

    // Stitch and save to IndexedDB history directly in the background service worker
    // so it always completes even when the popup is closed, with zero IPC slice overhead.
    if (!cancelledByUser && !lastCapture.error && lastCapture.slices.length > 0) {
      captureState.progressText = 'Saving to history...';
      setBadge('...', '#6366f1');
      notifyPopup({ type: 'PROGRESS', text: 'Saving to history...' });
      try {
        const savedId = await stitchAndSaveHistoryInBackground(lastCapture.slices, {
          title: lastCapture.title,
          url: lastCapture.url
        });
        if (savedId) {
          lastCapture.savedHistoryId = savedId;
          lastCapture.slices = [];
        }
      } catch (saveErr) {
        console.warn('Background history save failed, falling back to foreground stitch:', saveErr);
      }
    }

    captureState.inProgress = false;
    captureState.progressText = '';
    stopRequested = false;

    const hasResult = Boolean(lastCapture.savedHistoryId) || lastCapture.slices.length > 0;
    if (popupPort) {
      setBadge('');
      if (cancelledByUser) {
        notifyPopup({ type: 'CAPTURE_DONE', cancelled: true, count: 0 });
      } else {
        notifyPopup({
          type: 'CAPTURE_DONE',
          count: lastCapture.slices.length,
          historyId: lastCapture.savedHistoryId || null,
          error: lastCapture.error,
          stoppedEarly: Boolean(lastCapture.stoppedEarly),
          title: lastCapture.title,
          url: lastCapture.url
        });
      }
    } else if (!cancelledByUser && (hasResult || lastCapture.error)) {
      if (isSingleShot && hasResult && !lastCapture.error) {
        setBadge('');
        const viewerUrl = lastCapture.savedHistoryId
          ? `${chrome.runtime.getURL('viewer.html')}?id=${lastCapture.savedHistoryId}`
          : chrome.runtime.getURL('viewer.html');
        chrome.tabs.create({ url: viewerUrl });
      } else {
        setBadge(lastCapture.error ? '!' : '✓', lastCapture.error ? '#ef4444' : '#10b981');
        showCompletionNotification(tabId, captureState.windowId, lastCapture.error);
      }
    } else {
      setBadge('');
    }
  }
}

async function restorePage(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const styleEl = document.getElementById('__ss_fast_style');
      if (styleEl) styleEl.remove();

      if (window.__ss_hiddenEls) {
        for (const el of window.__ss_hiddenEls) {
          if (el.dataset.__ssOldVis) {
            el.style.setProperty('visibility', el.dataset.__ssOldVis, el.dataset.__ssOldVisPrio || '');
          } else {
            el.style.removeProperty('visibility');
          }
          delete el.dataset.__ssHidden;
          delete el.dataset.__ssOldVis;
          delete el.dataset.__ssOldVisPrio;
        }
      }

      if (window.__ss_unstuckEls) {
        for (const el of window.__ss_unstuckEls) {
          try {
            const saved = el.dataset.__ssOldSticky ? JSON.parse(el.dataset.__ssOldSticky) : null;
            for (const p of ['position', 'top', 'bottom', 'left', 'right']) {
              if (saved && saved[p] && saved[p][0]) {
                el.style.setProperty(p, saved[p][0], saved[p][1] || '');
              } else {
                el.style.removeProperty(p);
              }
            }
          } catch (_) {
            for (const p of ['position', 'top', 'bottom', 'left', 'right']) {
              el.style.removeProperty(p);
            }
          }
          delete el.dataset.__ssUnstuck;
          delete el.dataset.__ssOldSticky;
        }
      }

      const docEl = document.scrollingElement || document.documentElement;
      if (window.__ss_origDocScrollTop !== undefined && docEl) {
        docEl.scrollTop = window.__ss_origDocScrollTop;
      }
      if (window.__ss_origBodyScrollTop !== undefined && document.body) {
        document.body.scrollTop = window.__ss_origBodyScrollTop;
      }
      if (window.__ss_origWindowScroll) {
        window.scrollTo(window.__ss_origWindowScroll.x, window.__ss_origWindowScroll.y);
      }
      if (window.__ss_scroller && window.__ss_origScrollTop !== undefined) {
        window.__ss_scroller.scrollTop = window.__ss_origScrollTop;
      }

      delete window.__ss_scroller;
      delete window.__ss_isInner;
      delete window.__ss_isBodyScroller;
      delete window.__ss_origScrollTop;
      delete window.__ss_origWindowScroll;
      delete window.__ss_origDocScrollTop;
      delete window.__ss_origBodyScrollTop;
      delete window.__ss_headerOffset;
      delete window.__ss_willMultiSlice;
      delete window.__ss_leftBgColor;
      delete window.__ss_rightBgColor;
      delete window.__ss_absTrackers;
      delete window.__ss_initScrollTopForTrackers;
      delete window.__ss_hiddenEls;
      delete window.__ss_unstuckEls;
      delete window.__ss_decodedImgs;
      delete window.__ss_hideEl;
      delete window.__ss_unstickEl;
      delete window.__ss_collectElements;
      delete window.__ss_hideInnerOverlays;
      delete window.__ss_hideFixedAndSticky;
      delete window.__ss_probeDynamicOverlays;
    }
  });
}
