const port = chrome.runtime.connect({ name: 'popup' });

const btnFull = document.getElementById('btnFull');
const btnFromHere = document.getElementById('btnFromHere');
const btnVisible = document.getElementById('btnVisible');
const btnRegion = document.getElementById('btnRegion');
const btnStop = document.getElementById('btnStop');
const btnStopLabel = document.getElementById('btnStopLabel');
const statusText = document.getElementById('status');

function setStatusUI(text, state = 'loading') {
  statusText.style.display = 'block';
  statusText.dataset.state = state;
  statusText.innerText = text;
}

function setStopLabel(text) {
  if (btnStopLabel) {
    btnStopLabel.textContent = text;
  } else {
    btnStop.innerText = text;
  }
}
const exportSection = document.getElementById('export-section');
const previewBox = document.getElementById('preview-box');
const previewImg = document.getElementById('preview-img');
const btnHistory = document.getElementById('btnHistory');
const btnOpenViewer = document.getElementById('btnOpenViewer');

const btnSettings = document.getElementById('btnSettings');
const settingsPanel = document.getElementById('settingsPanel');
const qualityBadge = document.getElementById('qualityBadge');
const qualityButtons = Array.from(document.querySelectorAll('.quality-btn'));
const stopBehaviorSelect = document.getElementById('stopBehaviorSelect');
const delaySelect = document.getElementById('delaySelect');

let lastSavedHistoryId = null;
let lastStoppedEarly = false;

function openViewerTab(historyId = null, from = null) {
  const baseUrl = chrome.runtime.getURL('viewer.html');
  const params = new URLSearchParams();
  if (historyId) params.set('id', String(historyId));
  if (from) params.set('from', from);
  const qs = params.toString();
  const url = qs ? `${baseUrl}?${qs}` : baseUrl;
  chrome.tabs.create({ url });
}

async function refreshHistoryCount() {
  try {
    const items = await listCaptureHistory();
    btnHistory.textContent = items.length > 0 ? `History (${items.length})` : 'History';
  } catch (_) {}
}

btnHistory.addEventListener('click', () => openViewerTab(null));
btnOpenViewer.addEventListener('click', () => openViewerTab(lastSavedHistoryId));
previewBox.addEventListener('click', () => openViewerTab(lastSavedHistoryId));
refreshHistoryCount();

const popupHistoryChannel = (typeof BroadcastChannel !== 'undefined')
  ? new BroadcastChannel(HISTORY_CHANNEL_NAME)
  : null;

if (popupHistoryChannel) {
  popupHistoryChannel.addEventListener('message', (event) => {
    const msg = event && event.data;
    if (msg && msg.type === 'HISTORY_UPDATED') {
      refreshHistoryCount();
    }
  });
}

window.addEventListener('pagehide', () => {
  if (popupHistoryChannel) popupHistoryChannel.close();
  releaseStitched();
});

let selectedDpr = Number(localStorage.getItem('ss_dpr_v3')) || 1;
if (![1, 2, 3].includes(selectedDpr)) selectedDpr = 1;

const savedStopBehavior = localStorage.getItem('ss_stop_behavior');
if (savedStopBehavior && ['save', 'cancel'].includes(savedStopBehavior)) {
  stopBehaviorSelect.value = savedStopBehavior;
}
stopBehaviorSelect.addEventListener('change', () => {
  localStorage.setItem('ss_stop_behavior', stopBehaviorSelect.value);
  if (btnStop.style.display !== 'none' && !btnStop.disabled) {
    setStopLabel(getStopButtonLabel(activeCaptureMode, stopBehaviorSelect.value));
  }
});

let activeCaptureMode = 'full';

function getStopButtonLabel(mode, stopBehavior) {
  if (mode === 'visible' || mode === 'region') return 'Cancel Capture';
  return stopBehavior === 'cancel' ? 'Stop & Cancel' : 'Stop & Save Now';
}

const savedDelay = localStorage.getItem('ss_capture_delay');
if (savedDelay && ['0', '3', '5'].includes(savedDelay)) {
  delaySelect.value = savedDelay;
}
delaySelect.addEventListener('change', () => {
  localStorage.setItem('ss_capture_delay', delaySelect.value);
});

function applySelectedDpr(value) {
  selectedDpr = value;
  qualityBadge.textContent = `${value}×`;
  qualityButtons.forEach((btn) => {
    const active = Number(btn.dataset.dpr) === value;
    btn.setAttribute('aria-checked', String(active));
  });
}

applySelectedDpr(selectedDpr);

btnSettings.addEventListener('click', () => {
  const isOpen = !settingsPanel.hidden;
  settingsPanel.hidden = isOpen;
  btnSettings.setAttribute('aria-expanded', String(!isOpen));
});

qualityButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = Number(btn.dataset.dpr) || 1;
    applySelectedDpr(val);
    localStorage.setItem('ss_dpr_v3', String(val));
  });
});

function setBusy(busy) {
  btnFull.disabled = busy;
  btnFromHere.disabled = busy;
  btnVisible.disabled = busy;
  btnRegion.disabled = busy;
  btnStop.disabled = false;
  btnStop.style.display = busy ? 'inline-flex' : 'none';
}

const exportActions = bindExportButtons({
  btnCopy: document.getElementById('btnCopy'),
  btnPng: document.getElementById('btnPng'),
  btnPdf: document.getElementById('btnPdf'),
  pageModeSelect: document.getElementById('pageModeSelect'),
  fixedFormat: 'png',
  copyButtonMode: 'dashboard',
  onMultiPageCopy: () => {
    setStatusUI('Opening dashboard to copy pages...', 'loading');
    openViewerTab(lastSavedHistoryId, 'clipboard');
  },
  onPageModeChange: () => {
    const info = getStitchedInfo();
    if (info && exportSection.style.display !== 'none') {
      setStatusUI(formatCaptureStatusText(info, info.dpr, { stoppedEarly: lastStoppedEarly, compact: true }), 'ready');
    }
  }
});

let isStitching = false;

async function handleFinishedCapture(count, meta) {
  const historyId = meta && meta.historyId ? Number(meta.historyId) : null;
  if (isStitching || (!historyId && count <= 0)) return;
  isStitching = true;
  try {
    lastStoppedEarly = Boolean(meta && meta.stoppedEarly);
    if (historyId && Number.isFinite(historyId)) {
      statusText.dataset.state = 'loading';
      const entry = await loadCaptureFromHistory(historyId, statusText, previewImg, exportSection);
      if (entry) {
        lastSavedHistoryId = entry.id;
        chrome.runtime.sendMessage({ type: 'CLEAR_CAPTURE' }).catch(() => {});
        const info = getStitchedInfo();
        if (info) {
          setStatusUI(formatCaptureStatusText(info, info.dpr, { stoppedEarly: lastStoppedEarly, compact: true }), 'ready');
        }
        await refreshHistoryCount();
        return;
      }
    }
    if (count > 0) {
      statusText.dataset.state = 'loading';
      lastSavedHistoryId = await stitchFromBackground(count, statusText, previewImg, exportSection, {
        title: meta && meta.title,
        url: meta && meta.url,
        stoppedEarly: lastStoppedEarly
      });
      const info = getStitchedInfo();
      if (info) {
        setStatusUI(formatCaptureStatusText(info, info.dpr, { stoppedEarly: lastStoppedEarly, compact: true }), 'ready');
      }
      await refreshHistoryCount();
    }
  } catch (err) {
    setStatusUI(`Load failed: ${err?.message || err}`, 'error');
  } finally {
    isStitching = false;
  }
}

port.onMessage.addListener(async (msg) => {
  if (msg.type === 'PROGRESS') {
    setStatusUI(msg.text, 'loading');
  } else if (msg.type === 'CAPTURE_DONE') {
    setBusy(false);
    if (msg.cancelled) {
      setStatusUI('Capture cancelled.', 'loading');
      return;
    }
    if (msg.error) {
      setStatusUI(msg.error, 'error');
      return;
    }
    await handleFinishedCapture(msg.count || 0, {
      historyId: msg.historyId || null,
      title: msg.title,
      url: msg.url,
      stoppedEarly: msg.stoppedEarly
    });
  }
});

async function syncCaptureState() {
  try {
    const state = await chrome.runtime.sendMessage({ type: 'GET_CAPTURE_STATE' });
    if (!state) return;

    if (state.inProgress) {
      activeCaptureMode = state.mode || 'full';
      setBusy(true);
      setStopLabel(getStopButtonLabel(activeCaptureMode, state.stopBehavior || stopBehaviorSelect.value));
      exportSection.style.display = 'none';
      setStatusUI(state.progressText || 'Capturing in background...', 'loading');
    } else {
      setBusy(false);
      if (state.error) {
        setStatusUI(state.error, 'error');
      } else if (state.savedHistoryId || state.count > 0) {
        await handleFinishedCapture(state.count || 0, {
          historyId: state.savedHistoryId || null,
          title: state.title,
          url: state.url,
          stoppedEarly: state.stoppedEarly
        });
      }
    }
  } catch (_) {}
}

syncCaptureState();

async function startCapture(mode) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const delaySec = Number(delaySelect.value) || 0;
  const stopBehavior = stopBehaviorSelect.value === 'cancel' ? 'cancel' : 'save';
  activeCaptureMode = mode;
  lastStoppedEarly = false;
  settingsPanel.hidden = true;
  btnSettings.setAttribute('aria-expanded', 'false');
  setBusy(true);
  setStopLabel(getStopButtonLabel(mode, stopBehavior));
  exportSection.style.display = 'none';
  setStatusUI(
    mode === 'region'
      ? 'Drag on page to select region (Esc to cancel)...'
      : (delaySec > 0 ? `Starting in ${delaySec}s...` : 'Starting capture...'),
    'loading'
  );

  try {
    const res = await chrome.runtime.sendMessage({
      type: 'START_CAPTURE',
      tabId: tab.id,
      windowId: tab.windowId,
      mode,
      fromCurrentPosition: mode === 'fromHere',
      targetDpr: selectedDpr,
      stopBehavior,
      delaySec
    });

    if (!res || !res.started) {
      await syncCaptureState();
      return;
    }

    if (mode === 'region') {
      window.close();
    }
  } catch (err) {
    setBusy(false);
    setStatusUI(`Could not start capture: ${err?.message || err}`, 'error');
  }
}

btnFull.addEventListener('click', () => startCapture('full'));
btnFromHere.addEventListener('click', () => startCapture('fromHere'));
btnVisible.addEventListener('click', () => startCapture('visible'));
btnRegion.addEventListener('click', () => startCapture('region'));
btnStop.addEventListener('click', () => {
  const stopBehavior = stopBehaviorSelect.value === 'cancel' ? 'cancel' : 'save';
  btnStop.disabled = true;
  setStopLabel(stopBehavior === 'cancel' ? 'Cancelling...' : 'Stopping & Saving...');
  chrome.runtime.sendMessage({ type: 'STOP_CAPTURE', stopBehavior });
});
