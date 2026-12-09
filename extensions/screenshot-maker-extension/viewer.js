(async () => {
  const statusPillEl = document.getElementById('status-pill');
  const statusEl = document.getElementById('status');
  const previewTiles = document.getElementById('preview-tiles');
  const pageMarkersEl = document.getElementById('page-markers');
  const annotateCanvas = document.getElementById('annotate-canvas');
  const annotateCtx = annotateCanvas.getContext('2d');
  const textInputOverlay = document.getElementById('text-input-overlay');
  const exportSection = document.getElementById('export-section');
  const historyBar = document.getElementById('history-bar');
  const historyList = document.getElementById('history-list');
  const btnLoadLatest = document.getElementById('btnLoadLatest');
  const btnClearHistory = document.getElementById('btnClearHistory');
  const annotateHint = document.getElementById('annotate-hint');
  const btnCopy = document.getElementById('btnCopy');
  const btnPng = document.getElementById('btnPng');
  const btnPdf = document.getElementById('btnPdf');
  const btnUndo = document.getElementById('btnUndo');
  const btnReset = document.getElementById('btnReset');
  const colorSwatches = Array.from(document.querySelectorAll('.color-swatch'));
  const toolButtons = {
    crop: document.getElementById('toolCrop'),
    highlight: document.getElementById('toolHighlight'),
    arrow: document.getElementById('toolArrow'),
    blur: document.getElementById('toolBlur'),
    text: document.getElementById('toolText')
  };

  let activeTool = null;
  let activeColor = '#ef4444';
  let cropRect = null;
  let annotationItems = [];
  let undoStack = [];
  let dragState = null;
  let pendingTextPoint = null;
  let lastStoppedEarly = false;
  let activeHistoryId = null;
  let pendingLatestHistoryId = null;
  let lastLoadTimeText = '';
  const historyThumbUrls = [];
  let previewPlaceholderUrl = null;

  function clearPreviewPlaceholderUrl() {
    if (previewPlaceholderUrl) {
      URL.revokeObjectURL(previewPlaceholderUrl);
      previewPlaceholderUrl = null;
    }
  }

  function showThumbnailPlaceholder(thumbBlob) {
    if (!thumbBlob || !previewTiles) return;
    clearPreviewPlaceholderUrl();
    clearPreviewTiles(previewTiles);
    previewPlaceholderUrl = URL.createObjectURL(thumbBlob);
    const img = document.createElement('img');
    img.className = 'preview-tile';
    img.alt = 'Loading full resolution preview';
    img.src = previewPlaceholderUrl;
    previewTiles.appendChild(img);
    exportSection.style.display = 'block';
  }

  function setStatus(text, state = 'ready', title = '') {
    statusEl.innerText = text;
    if (statusPillEl) {
      statusPillEl.dataset.state = state;
      if (title) statusPillEl.title = title;
      else statusPillEl.removeAttribute('title');
    }
  }

  const COPY_STATE_ICONS = {
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
    loader: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
  };

  function setCopyBtnState(label, iconKey = null, glow = false) {
    btnCopy.classList.toggle('copied-glow', Boolean(glow));
    if (label) {
      btnCopy.title = label;
      btnCopy.setAttribute('aria-label', label);
    }
    const iconEl = btnCopy.querySelector('.btn-icon-slot');
    if (iconEl && iconKey && COPY_STATE_ICONS[iconKey]) {
      iconEl.innerHTML = COPY_STATE_ICONS[iconKey];
    }
    const labelEl = btnCopy.querySelector('.btn-label');
    if (labelEl) labelEl.textContent = label;
    else if (btnCopy.dataset.iconOnly !== 'true') btnCopy.innerText = label;
  }

  function updateViewerStatus(extraHint = '') {
    const info = getStitchedInfo();
    if (!info) return;
    const effectiveSize = (cropRect && cropRect.w > 2 && cropRect.h > 2)
      ? { width: Math.round(cropRect.w), height: Math.round(cropRect.h) }
      : { width: info.width, height: info.height };
    let text = formatCaptureStatusText(effectiveSize, info.dpr, { stoppedEarly: lastStoppedEarly, compact: true });
    if (lastLoadTimeText) text += ` · ${lastLoadTimeText}`;
    if (extraHint) text += ` · ${extraHint}`;
    const fullTitle = lastLoadTimeText
      ? `Ready — ${effectiveSize.width}×${effectiveSize.height}px (${Math.round((info.dpr || 1) * 10) / 10}×) • Loaded in ${lastLoadTimeText}`
      : `Ready — ${effectiveSize.width}×${effectiveSize.height}px`;
    setStatus(text, 'ready', fullTitle);
  }

  function renderPageMarkers() {
    if (!pageMarkersEl) return;
    pageMarkersEl.innerHTML = '';
    pageMarkersEl.classList.toggle('annotating', Boolean(activeTool));

    const info = getStitchedInfo();
    if (!info || getPageModeSettings() !== 'multi') return;

    const baseX = cropRect ? Math.max(0, Math.min(info.width - 1, Math.round(cropRect.x))) : 0;
    const baseY = cropRect ? Math.max(0, Math.min(info.height - 1, Math.round(cropRect.y))) : 0;
    const baseW = cropRect ? Math.max(1, Math.min(info.width - baseX, Math.round(cropRect.w))) : info.width;
    const baseH = cropRect ? Math.max(1, Math.min(info.height - baseY, Math.round(cropRect.h))) : info.height;

    const ranges = computeMultiPageRanges({ width: baseW, height: baseH });
    const totalPages = ranges.length;
    const leftPct = (baseX / info.width) * 100;
    const widthPct = (baseW / info.width) * 100;

    ranges.forEach((range, idx) => {
      const pageNum = idx + 1;
      const band = document.createElement('div');
      band.className = 'page-marker-band';
      band.style.top = `${((baseY + range.yStart) / info.height) * 100}%`;
      band.style.height = `${(range.height / info.height) * 100}%`;
      band.style.left = `${leftPct}%`;
      band.style.width = `${widthPct}%`;

      const bar = document.createElement('div');
      bar.className = 'page-marker-bar';

      const labelPill = document.createElement('span');
      labelPill.className = 'page-label-pill';
      labelPill.textContent = `Page ${pageNum} of ${totalPages}`;

      const copyPageBtn = document.createElement('button');
      copyPageBtn.type = 'button';
      copyPageBtn.className = 'page-copy-btn';
      const copyIconSvg = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
      const setPageCopyLabel = (label) => {
        copyPageBtn.innerHTML = `${copyIconSvg}<span>${label}</span>`;
      };
      setPageCopyLabel(`Copy Page ${pageNum}`);
      copyPageBtn.title = `Copy Page ${pageNum} to Clipboard`;
      copyPageBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const regionRect = {
          x: baseX,
          y: baseY + range.yStart,
          w: baseW,
          h: range.height
        };
        copyPageBtn.disabled = true;
        setPageCopyLabel('Copying...');
        try {
          await copyRegionToClipboard(stitched, regionRect, annotationItems);
          setPageCopyLabel(`Copied Page ${pageNum}`);
          setStatus(`Copied page ${pageNum}/${totalPages}`, 'ready');
        } catch (err) {
          setPageCopyLabel('Too large');
          setStatus(`Page ${pageNum} too large — use ZIP or PDF`, 'error');
        } finally {
          setTimeout(() => {
            copyPageBtn.disabled = false;
            setPageCopyLabel(`Copy Page ${pageNum}`);
            updateViewerStatus();
          }, 2000);
        }
      });

      bar.appendChild(labelPill);
      bar.appendChild(copyPageBtn);
      band.appendChild(bar);
      pageMarkersEl.appendChild(band);
    });
  }

  async function copyVisibleRegionToClipboard() {
    const info = getStitchedInfo();
    if (!info) return;

    const tilesRect = previewTiles.getBoundingClientRect();
    if (tilesRect.height <= 0) return;

    const toolbar = document.querySelector('.toolbar');
    const toolbarBottom = toolbar ? Math.max(0, Math.ceil(toolbar.getBoundingClientRect().bottom) + 8) : 0;
    let visTopPx = Math.max(toolbarBottom, tilesRect.top);
    let visBottomPx = Math.min(window.innerHeight, tilesRect.bottom);
    if (visBottomPx <= visTopPx + 4) {
      visTopPx = Math.max(0, tilesRect.top);
      visBottomPx = Math.min(window.innerHeight, tilesRect.bottom);
    }
    if (visBottomPx <= visTopPx + 4) {
      setStatus('Scroll over screenshot to copy view', 'error');
      return;
    }

    const y1 = Math.max(0, Math.floor(((visTopPx - tilesRect.top) / tilesRect.height) * info.height));
    const y2 = Math.min(info.height, Math.ceil(((visBottomPx - tilesRect.top) / tilesRect.height) * info.height));

    const regionX = cropRect ? Math.max(0, Math.min(info.width - 1, Math.round(cropRect.x))) : 0;
    const regionW = cropRect ? Math.max(1, Math.min(info.width - regionX, Math.round(cropRect.w))) : info.width;
    const cropTop = cropRect ? Math.max(0, Math.min(info.height - 1, Math.round(cropRect.y))) : 0;
    const cropBottom = cropRect ? Math.min(info.height, cropTop + Math.max(1, Math.round(cropRect.h))) : info.height;

    const regionY = Math.max(cropTop, y1);
    const regionBottom = Math.min(cropBottom, y2);
    const regionH = regionBottom - regionY;

    if (regionH < 4) {
      setStatus('Scroll over cropped area to copy', 'error');
      return;
    }

    btnCopy.disabled = true;
    setCopyBtnState('Copying...', 'loader', false);
    let resetDelayMs = 1000;
    try {
      await copyRegionToClipboard(stitched, { x: regionX, y: regionY, w: regionW, h: regionH }, annotationItems);
      setCopyBtnState('Copied!', 'check', true);
      setStatus('Copied visible area', 'ready');
    } catch (e) {
      resetDelayMs = 2000;
      setCopyBtnState('Too large', 'alert', false);
      setStatus('Visible area too large — use ZIP or PDF', 'error');
    } finally {
      btnCopy.disabled = false;
      setTimeout(() => {
        btnCopy.classList.remove('copied-glow');
        exportActions.syncFormatUi();
        updateViewerStatus();
      }, resetDelayMs);
    }
  }

  const exportActions = bindExportButtons({
    btnCopy,
    btnPng: document.getElementById('btnPng'),
    btnPdf: document.getElementById('btnPdf'),
    formatSelect: document.getElementById('imgFormatSelect'),
    qualityInput: document.getElementById('imgQualityRange'),
    qualityValueEl: document.getElementById('imgQualityVal'),
    qualityRowEl: document.getElementById('imgQualityRow'),
    pageModeSelect: document.getElementById('pageModeSelect'),
    pageDimGroupEl: document.getElementById('multiPageDimGroup'),
    pageDimSelect: document.getElementById('pageDimSelect'),
    customPageHeightRowEl: document.getElementById('customPageHeightRow'),
    customPageHeightInput: document.getElementById('customPageHeightInput'),
    copyButtonMode: 'visible',
    onMultiPageCopy: copyVisibleRegionToClipboard,
    onPageModeChange: () => {
      renderPageMarkers();
      updateViewerStatus();
      renderHistory(activeHistoryId);
    }
  });

  window.addEventListener('storage', (e) => {
    if (
      e.key === EXPORT_PAGE_MODE_KEY ||
      e.key === EXPORT_PAGE_DIM_KEY ||
      e.key === EXPORT_CUSTOM_PAGE_H_KEY ||
      e.key === EXPORT_FORMAT_KEY ||
      e.key === EXPORT_QUALITY_KEY
    ) {
      exportActions.syncFormatUi();
      renderPageMarkers();
      updateViewerStatus();
      renderHistory(activeHistoryId);
    }
  });

  function syncAnnotationsToExport() {
    setAnnotations({ crop: cropRect, items: annotationItems });
    const hasEdits = Boolean(cropRect || annotationItems.length > 0);
    btnUndo.disabled = undoStack.length === 0;
    btnReset.disabled = !hasEdits;
    if (activeTool) {
      const labels = {
        crop: 'Drag to set crop area',
        highlight: 'Drag to highlight',
        arrow: 'Drag to draw arrow',
        blur: 'Drag to blur/redact',
        text: 'Click anywhere to place text label'
      };
      annotateHint.textContent = labels[activeTool] || '';
    } else if (hasEdits) {
      const parts = [];
      if (cropRect) {
        if (getPageModeSettings() === 'multi') {
          const pages = Math.max(1, computeMultiPageRanges({ width: cropRect.w, height: cropRect.h }).length);
          parts.push(`Cropped (${pages} ${pages === 1 ? 'page' : 'pages'})`);
        } else {
          parts.push(`Cropped (${Math.round(cropRect.w)}×${Math.round(cropRect.h)})`);
        }
      }
      if (annotationItems.length > 0) {
        parts.push(`${annotationItems.length} annotation${annotationItems.length === 1 ? '' : 's'}`);
      }
      annotateHint.textContent = parts.join(' • ');
    } else {
      annotateHint.textContent = '';
    }
    renderPageMarkers();
    updateViewerStatus();
  }

  function pushUndoSnapshot() {
    undoStack.push({
      crop: cropRect ? { ...cropRect } : null,
      items: annotationItems.map((it) => ({ ...it }))
    });
    if (undoStack.length > 50) undoStack.shift();
  }

  function setActiveTool(tool) {
    hideTextInputOverlay();
    activeTool = activeTool === tool ? null : tool;
    Object.entries(toolButtons).forEach(([name, btn]) => {
      if (btn) btn.classList.toggle('active', activeTool === name);
    });
    annotateCanvas.classList.toggle('drawing', Boolean(activeTool));
    annotateCanvas.classList.toggle('text-mode', activeTool === 'text');
    if (pageMarkersEl) pageMarkersEl.classList.toggle('annotating', Boolean(activeTool));
    syncAnnotationsToExport();
  }

  Object.entries(toolButtons).forEach(([name, btn]) => {
    if (!btn) return;
    btn.addEventListener('click', () => setActiveTool(name));
  });

  colorSwatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      activeColor = swatch.dataset.color || '#ef4444';
      colorSwatches.forEach((s) => {
        const isSelected = s === swatch;
        s.classList.toggle('active', isSelected);
        s.setAttribute('aria-pressed', String(isSelected));
      });
      if (textInputOverlay) textInputOverlay.style.borderColor = activeColor;
    });
  });

  btnUndo.addEventListener('click', () => {
    if (undoStack.length === 0) return;
    const prev = undoStack.pop();
    cropRect = prev.crop;
    annotationItems = prev.items;
    syncAnnotationsToExport();
    redrawAnnotations();
  });

  btnReset.addEventListener('click', () => {
    if (!cropRect && annotationItems.length === 0) return;
    pushUndoSnapshot();
    cropRect = null;
    annotationItems = [];
    syncAnnotationsToExport();
    redrawAnnotations();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (textInputOverlay && textInputOverlay.style.display === 'block') {
        hideTextInputOverlay();
        return;
      }
      if (activeTool) setActiveTool(null);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      if (document.activeElement === textInputOverlay) return;
      if (undoStack.length > 0) {
        e.preventDefault();
        btnUndo.click();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable)) {
      return;
    }
    if (!getStitchedInfo()) return;
    const key = e.key.toLowerCase();
    if (key === 's' && btnPng && !btnPng.disabled) {
      e.preventDefault();
      btnPng.click();
    } else if (key === 'p' && btnPdf && !btnPdf.disabled) {
      e.preventDefault();
      btnPdf.click();
    } else if (key === 'c' && btnCopy && !btnCopy.disabled) {
      e.preventDefault();
      btnCopy.click();
    }
  });

  function syncAnnotateCanvasSize() {
    const rect = previewTiles.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    // Clamp backing canvas size so tall 2x/3x multi-page captures stay within browser canvas limits
    const maxW = 2048;
    const maxH = 16384;
    const scale = Math.min(1, maxW / rect.width, maxH / rect.height);
    const w = Math.max(1, Math.round(rect.width * scale));
    const h = Math.max(1, Math.round(rect.height * scale));
    if (annotateCanvas.width !== w || annotateCanvas.height !== h) {
      annotateCanvas.width = w;
      annotateCanvas.height = h;
    }
  }

  function redrawAnnotations() {
    const info = getStitchedInfo();
    if (!info) return;
    syncAnnotateCanvasSize();
    const cw = annotateCanvas.width;
    const ch = annotateCanvas.height;
    if (cw <= 0 || ch <= 0) return;

    const sx = cw / info.width;
    const sy = ch / info.height;
    annotateCtx.clearRect(0, 0, cw, ch);

    const effectiveCrop = (dragState && dragState.tool === 'crop' && dragState.previewRect)
      ? dragState.previewRect
      : cropRect;

    if (effectiveCrop && effectiveCrop.w > 2 && effectiveCrop.h > 2) {
      const cx = effectiveCrop.x * sx;
      const cy = effectiveCrop.y * sy;
      const crw = effectiveCrop.w * sx;
      const crh = effectiveCrop.h * sy;
      annotateCtx.save();
      annotateCtx.fillStyle = 'rgba(17, 17, 27, 0.55)';
      annotateCtx.fillRect(0, 0, cw, cy);
      annotateCtx.fillRect(0, cy + crh, cw, ch - (cy + crh));
      annotateCtx.fillRect(0, cy, cx, crh);
      annotateCtx.fillRect(cx + crw, cy, cw - (cx + crw), crh);
      annotateCtx.strokeStyle = '#8b5cf6';
      annotateCtx.lineWidth = 2;
      annotateCtx.setLineDash([6, 4]);
      annotateCtx.strokeRect(cx, cy, crw, crh);
      annotateCtx.restore();
    }

    const itemsToDraw = [...annotationItems];
    if (dragState && dragState.previewItem) itemsToDraw.push(dragState.previewItem);

    for (const item of itemsToDraw) {
      if (item.type === 'highlight') {
        const color = item.color || '#f59e0b';
        annotateCtx.save();
        annotateCtx.fillStyle = hexToRgba(color, 0.24);
        annotateCtx.strokeStyle = color;
        annotateCtx.lineWidth = 2;
        annotateCtx.fillRect(item.x * sx, item.y * sy, item.w * sx, item.h * sy);
        annotateCtx.strokeRect(item.x * sx, item.y * sy, item.w * sx, item.h * sy);
        annotateCtx.restore();
      } else if (item.type === 'blur') {
        annotateCtx.save();
        annotateCtx.fillStyle = 'rgba(17, 17, 27, 0.72)';
        annotateCtx.strokeStyle = '#94a3b8';
        annotateCtx.lineWidth = 1.5;
        annotateCtx.setLineDash([4, 3]);
        annotateCtx.fillRect(item.x * sx, item.y * sy, item.w * sx, item.h * sy);
        annotateCtx.strokeRect(item.x * sx, item.y * sy, item.w * sx, item.h * sy);
        annotateCtx.restore();
      } else if (item.type === 'arrow') {
        drawArrowOnCtx(
          annotateCtx,
          item.x1 * sx,
          item.y1 * sy,
          item.x2 * sx,
          item.y2 * sy,
          Math.max(2, Math.round(3 * sx * (info.dpr || 1))),
          item.color || '#ef4444'
        );
      } else if (item.type === 'text') {
        const fontSize = Math.max(11, Math.round(18 * (info.dpr || 1) * sy));
        drawTextCalloutOnCtx(annotateCtx, item.x * sx, item.y * sy, item.text, fontSize, item.color || '#ef4444');
      }
    }
  }

  function pointerToImageCoords(e) {
    const info = getStitchedInfo();
    const rect = annotateCanvas.getBoundingClientRect();
    if (!info || rect.width <= 0 || rect.height <= 0) return null;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x: nx * info.width, y: ny * info.height, localX: e.clientX - rect.left, localY: e.clientY - rect.top };
  }

  function hideTextInputOverlay() {
    pendingTextPoint = null;
    if (textInputOverlay) {
      textInputOverlay.style.display = 'none';
      textInputOverlay.value = '';
    }
  }

  if (textInputOverlay) {
    textInputOverlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        hideTextInputOverlay();
        return;
      }
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        const text = textInputOverlay.value.trim();
        if (text && pendingTextPoint) {
          pushUndoSnapshot();
          annotationItems.push({
            type: 'text',
            x: pendingTextPoint.x,
            y: pendingTextPoint.y,
            text,
            color: activeColor
          });
          syncAnnotationsToExport();
          redrawAnnotations();
        }
        hideTextInputOverlay();
      }
    });
  }

  annotateCanvas.addEventListener('pointerdown', (e) => {
    if (!activeTool || e.button !== 0) return;
    const pt = pointerToImageCoords(e);
    if (!pt) return;

    if (activeTool === 'text') {
      pendingTextPoint = { x: pt.x, y: pt.y };
      textInputOverlay.style.display = 'block';
      textInputOverlay.style.left = `${Math.max(4, pt.localX)}px`;
      textInputOverlay.style.top = `${Math.max(4, pt.localY)}px`;
      textInputOverlay.style.borderColor = activeColor;
      textInputOverlay.value = '';
      textInputOverlay.focus();
      return;
    }

    e.preventDefault();
    annotateCanvas.setPointerCapture(e.pointerId);
    dragState = { tool: activeTool, startX: pt.x, startY: pt.y, previewRect: null, previewItem: null };
  });

  annotateCanvas.addEventListener('pointermove', (e) => {
    if (!dragState) return;
    const pt = pointerToImageCoords(e);
    if (!pt) return;

    const x = Math.min(dragState.startX, pt.x);
    const y = Math.min(dragState.startY, pt.y);
    const w = Math.abs(pt.x - dragState.startX);
    const h = Math.abs(pt.y - dragState.startY);

    if (dragState.tool === 'crop') {
      dragState.previewRect = { x, y, w, h };
    } else if (dragState.tool === 'highlight' || dragState.tool === 'blur') {
      dragState.previewItem = { type: dragState.tool, x, y, w, h, color: activeColor };
    } else if (dragState.tool === 'arrow') {
      dragState.previewItem = {
        type: 'arrow',
        x1: dragState.startX,
        y1: dragState.startY,
        x2: pt.x,
        y2: pt.y,
        color: activeColor
      };
    }
    redrawAnnotations();
  });

  annotateCanvas.addEventListener('pointerup', () => {
    if (!dragState) return;
    const finished = dragState;
    dragState = null;

    if (finished.tool === 'crop' && finished.previewRect && finished.previewRect.w > 8 && finished.previewRect.h > 8) {
      pushUndoSnapshot();
      cropRect = finished.previewRect;
    } else if (finished.previewItem) {
      const it = finished.previewItem;
      const valid = it.type === 'arrow'
        ? Math.hypot(it.x2 - it.x1, it.y2 - it.y1) > 8
        : (it.w > 6 && it.h > 6);
      if (valid) {
        pushUndoSnapshot();
        annotationItems.push(it);
      }
    }
    syncAnnotationsToExport();
    redrawAnnotations();
  });

  window.addEventListener('resize', () => {
    if (getStitchedInfo()) {
      syncAnnotateCanvasSize();
      redrawAnnotations();
    }
  });

  function clearHistoryThumbUrls() {
    while (historyThumbUrls.length > 0) {
      URL.revokeObjectURL(historyThumbUrls.pop());
    }
  }

  async function selectHistoryEntry(id) {
    const timer = createLoadTimer(statusEl, 'Loading saved capture...');
    try {
      if (btnLoadLatest && id === pendingLatestHistoryId) {
        pendingLatestHistoryId = null;
        btnLoadLatest.style.display = 'none';
      }
      const entry = await loadCaptureFromHistory(id, statusEl, null, exportSection, {
        timer,
        onMetaReady: (metaEntry) => {
          if (metaEntry && metaEntry.thumbBlob) {
            showThumbnailPlaceholder(metaEntry.thumbBlob);
          }
        }
      });
      if (!entry) {
        clearPreviewPlaceholderUrl();
        timer.stop();
        setStatus('Capture not found', 'error');
        return;
      }
      activeHistoryId = entry.id;
      lastStoppedEarly = false;
      cropRect = null;
      annotationItems = [];
      undoStack = [];
      setActiveTool(null);

      await renderFullPreviewTiles(previewTiles, null, (frac) => {
        timer.update(88 + Math.round(frac * 11), 'Rendering preview...');
      });
      clearPreviewPlaceholderUrl();
      exportSection.style.display = 'block';
      lastLoadTimeText = timer.stop();
      exportActions.syncFormatUi();
      syncAnnotationsToExport();
      syncAnnotateCanvasSize();
      redrawAnnotations();
      await renderHistory(activeHistoryId);
    } catch (err) {
      timer.stop();
      console.error('Failed to load history capture:', err);
      setStatus(`Load failed: ${err?.message || err}`, 'error');
    }
  }

  async function renderHistory(selectedId = activeHistoryId) {
    if (!historyBar || !historyList) return;
    clearHistoryThumbUrls();
    try {
      const items = await listCaptureHistory();
      if (!items || items.length === 0) {
        historyBar.style.display = 'none';
        historyList.innerHTML = '';
        return;
      }
      historyBar.style.display = 'block';
      historyList.innerHTML = '';
      const isMulti = getPageModeSettings() === 'multi';

      for (const item of items) {
        const card = document.createElement('div');
        card.className = `history-item${item.id === selectedId ? ' active' : ''}`;
        card.setAttribute('role', 'button');
        card.tabIndex = 0;

        if (item.thumbBlob) {
          const img = document.createElement('img');
          img.className = 'history-thumb';
          const url = URL.createObjectURL(item.thumbBlob);
          historyThumbUrls.push(url);
          img.src = url;
          img.alt = item.title || 'Capture thumbnail';
          card.appendChild(img);
        }

        const titleEl = document.createElement('div');
        titleEl.className = 'history-title';
        titleEl.textContent = item.title || item.url || 'Untitled capture';
        card.appendChild(titleEl);

        const metaEl = document.createElement('div');
        metaEl.className = 'history-meta';
        const dprLabel = Math.round((item.dpr || 1) * 10) / 10;
        if (isMulti) {
          const pages = Math.max(1, computeMultiPageRanges({ width: item.width, height: item.height }).length);
          metaEl.textContent = `${pages} ${pages === 1 ? 'page' : 'pages'} • ${dprLabel}×`;
        } else {
          metaEl.textContent = `${item.width}×${item.height} • ${dprLabel}×`;
        }
        card.appendChild(metaEl);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'history-del';
        delBtn.textContent = '×';
        delBtn.title = 'Delete from history';
        delBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await deleteCaptureFromHistory(item.id).catch(() => {});
          await renderHistory(activeHistoryId);
        });
        card.appendChild(delBtn);

        card.addEventListener('click', () => selectHistoryEntry(item.id));
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectHistoryEntry(item.id);
          }
        });
        historyList.appendChild(card);
      }
    } catch (err) {
      console.warn('Could not load history list:', err);
    }
  }

  if (btnLoadLatest) {
    btnLoadLatest.addEventListener('click', () => {
      const targetId = pendingLatestHistoryId;
      pendingLatestHistoryId = null;
      btnLoadLatest.style.display = 'none';
      if (targetId) selectHistoryEntry(targetId);
    });
  }

  if (btnClearHistory) {
    btnClearHistory.addEventListener('click', async () => {
      pendingLatestHistoryId = null;
      if (btnLoadLatest) btnLoadLatest.style.display = 'none';
      await clearCaptureHistory().catch(() => {});
      await renderHistory(null);
    });
  }

  const historyChannel = (typeof BroadcastChannel !== 'undefined')
    ? new BroadcastChannel(HISTORY_CHANNEL_NAME)
    : null;

  if (historyChannel) {
    historyChannel.addEventListener('message', async (event) => {
      const msg = event && event.data;
      if (!msg || msg.type !== 'HISTORY_UPDATED') return;
      if (msg.action === 'added' && msg.id && msg.id !== activeHistoryId) {
        await renderHistory(activeHistoryId);
        if (!getStitchedInfo()) {
          await selectHistoryEntry(msg.id);
        } else if (btnLoadLatest) {
          pendingLatestHistoryId = msg.id;
          btnLoadLatest.style.display = 'inline-block';
        }
      } else if (msg.action === 'deleted' || msg.action === 'cleared') {
        if (msg.action === 'cleared' || msg.id === pendingLatestHistoryId) {
          pendingLatestHistoryId = null;
          if (btnLoadLatest) btnLoadLatest.style.display = 'none';
        }
        await renderHistory(activeHistoryId);
      }
    });
  }

  window.addEventListener('pagehide', () => {
    if (historyChannel) historyChannel.close();
    clearPreviewPlaceholderUrl();
    clearHistoryThumbUrls();
    clearPreviewTiles(previewTiles);
    releaseStitched();
  });

  async function initViewer() {
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('id') ? Number(params.get('id')) : null;
    const fromSource = params.get('from') || '';
    const initialLabel = getPageModeSettings() === 'multi'
      ? 'Loading multi-page capture...'
      : 'Loading capture...';
    const timer = createLoadTimer(statusEl, initialLabel);

    try {
      let loaded = false;

      if (requestedId && Number.isFinite(requestedId)) {
        const entry = await loadCaptureFromHistory(requestedId, statusEl, null, exportSection, { timer });
        if (entry) {
          activeHistoryId = entry.id;
          loaded = true;
        }
      }

      if (!loaded) {
        timer.update(5, 'Checking recent capture...');
        const meta = await chrome.runtime.sendMessage({ type: 'GET_CAPTURE_META' }).catch(() => null);
        if (meta && meta.error) {
          timer.stop();
          statusEl.innerText = meta.error;
          await renderHistory(null);
          return;
        }
        if (meta && meta.savedHistoryId) {
          lastStoppedEarly = Boolean(meta.stoppedEarly);
          const entry = await loadCaptureFromHistory(meta.savedHistoryId, statusEl, null, exportSection, { timer });
          if (entry) {
            activeHistoryId = entry.id;
            loaded = true;
            chrome.runtime.sendMessage({ type: 'CLEAR_CAPTURE' }).catch(() => {});
          }
        } else if (meta && meta.count > 0) {
          lastStoppedEarly = Boolean(meta.stoppedEarly);
          activeHistoryId = await stitchFromBackground(meta.count, statusEl, null, exportSection, {
            title: meta.title,
            url: meta.url,
            stoppedEarly: lastStoppedEarly,
            timer
          });
          loaded = Boolean(getStitchedInfo());
        }
      }

      if (!loaded) {
        timer.update(10, 'Loading latest saved capture...');
        const items = await listCaptureHistory().catch(() => []);
        if (items.length > 0) {
          const entry = await loadCaptureFromHistory(items[0].id, statusEl, null, exportSection, { timer });
          if (entry) {
            activeHistoryId = entry.id;
            loaded = true;
          }
        }
      }

      if (!loaded || !getStitchedInfo()) {
        timer.stop();
        setStatus('No capture loaded', 'loading', 'Start a capture from the extension popup');
        await renderHistory(null);
        return;
      }

      await renderFullPreviewTiles(previewTiles, null, (frac) => {
        timer.update(88 + Math.round(frac * 11), 'Rendering preview...');
      });

      exportSection.style.display = 'block';
      lastLoadTimeText = timer.stop();
      exportActions.syncFormatUi();
      syncAnnotationsToExport();
      syncAnnotateCanvasSize();
      redrawAnnotations();

      if (fromSource === 'clipboard') {
        updateViewerStatus('Use Copy Page or Copy View');
      }

      await renderHistory(activeHistoryId);
    } catch (err) {
      timer.stop();
      console.error('Viewer initialization failed:', err);
      setStatus(`Load failed: ${err?.message || err}`, 'error');
      await renderHistory(activeHistoryId);
    }
  }

  initViewer();
})();
