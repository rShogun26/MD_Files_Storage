const store = window.DvmGifStore;

// Header tabs & popup size slider
const tabVoice = document.getElementById("tab-voice");
const tabGifs = document.getElementById("tab-gifs");
const panelVoice = document.getElementById("panel-voice");
const panelGifs = document.getElementById("panel-gifs");
const popupSizeSlider = document.getElementById("popup-size-slider");
const popupSizeLabel = document.getElementById("popup-size-label");

// Voice controls
const stateLabel = document.getElementById("state-label");
const timerLabel = document.getElementById("timer-label");
const openBtn = document.getElementById("open-btn");
const recControls = document.getElementById("rec-controls");
const pauseBtn = document.getElementById("pause-btn");
const stopBtn = document.getElementById("stop-btn");
const noteEl = document.getElementById("note");

// GIF controls
const openGifModalBtn = document.getElementById("open-gif-modal-btn");
const toggleImportBtn = document.getElementById("toggle-import-btn");
const gifDrawer = document.getElementById("gif-drawer");
const syncUrlInput = document.getElementById("sync-url-input");
const syncApiBtn = document.getElementById("sync-api-btn");
const packNameInput = document.getElementById("pack-name-input");
const uploadJsonBtn = document.getElementById("upload-json-btn");
const exportJsonBtn = document.getElementById("export-json-btn");
const jsonFileInput = document.getElementById("json-file-input");
const pasteJsonInput = document.getElementById("paste-json-input");
const importPasteBtn = document.getElementById("import-paste-btn");
const packsBar = document.getElementById("packs-bar");
const gifSearchRow = document.getElementById("gif-search-row");
const gifSearchInput = document.getElementById("gif-search-input");
const deletePackBtn = document.getElementById("delete-pack-btn");
const gifGridWrap = document.getElementById("gif-grid-wrap");
const gifGrid = document.getElementById("gif-grid");
const gifEmpty = document.getElementById("gif-empty");
const gifStatus = document.getElementById("gif-status");

let discordTabId = null;
let gifState = {
  packs: [],
  syncUrl: "",
  lastSync: null,
  popupCols: store.DEFAULTS.popupCols,
  activePackId: null
};
let gifSearchQuery = "";
let renderedGridKey = "";
const BATCH_SIZE = 72;
let activeFilteredGifs = [];
let renderedCount = 0;
let sentinelEl = null;
let sentinelObserver = null;
let isVoiceRecording = false;
let pollTimer = null;

const CHANNEL_URL_RE = /\/channels\/(?:@me|\d+)\/\d+/;

const POPUP_SIZE_PRESETS = [
  { label: "3x", cols: 3, w: 380, gridH: 340 },
  { label: "4x", cols: 4, w: 460, gridH: 370 },
  { label: "5x", cols: 5, w: 540, gridH: 400 },
  { label: "6x", cols: 6, w: 600, gridH: 404 }
];

const gifViewport = store.createViewportGifController(gifGridWrap, gifGrid, {
  thumbClassName: "gif-thumb",
  animClassName: "gif-anim",
  maxConcurrent: 14,
  maxLoadedDom: 96,
  maxAnimatedDom: 24,
  rootMargin: "24px 0px",
  colsGetter: () => gifState.popupCols || store.DEFAULTS.popupCols
});

function getPopupPresetIndex(cols) {
  const idx = POPUP_SIZE_PRESETS.findIndex((p) => p.cols === Number(cols));
  return idx >= 0 ? idx : 2;
}

function applyPopupCols(cols) {
  const idx = getPopupPresetIndex(cols);
  const preset = POPUP_SIZE_PRESETS[idx];
  document.documentElement.style.setProperty("--popup-w", `${preset.w}px`);
  document.documentElement.style.setProperty("--popup-cols", String(preset.cols));
  document.documentElement.style.setProperty("--popup-grid-h", `${preset.gridH}px`);
  popupSizeSlider.value = String(idx);
  popupSizeLabel.textContent = preset.label;
}

function scheduleNextPoll() {
  clearTimeout(pollTimer);
  pollTimer = null;
  if (!panelVoice.classList.contains("active") || document.hidden) return;
  const delay = isVoiceRecording ? 750 : 2500;
  pollTimer = setTimeout(async () => {
    await refreshState();
    scheduleNextPoll();
  }, delay);
}

function switchTab(tab, persist = true) {
  const isVoice = tab === "voice";
  tabVoice.classList.toggle("active", isVoice);
  tabVoice.setAttribute("aria-selected", isVoice ? "true" : "false");
  tabGifs.classList.toggle("active", !isVoice);
  tabGifs.setAttribute("aria-selected", !isVoice ? "true" : "false");
  panelVoice.classList.toggle("active", isVoice);
  panelGifs.classList.toggle("active", !isVoice);
  if (isVoice) {
    gifViewport.pauseLoading();
    refreshState().then(scheduleNextPoll);
  } else {
    clearTimeout(pollTimer);
    pollTimer = null;
    gifViewport.observeAll();
  }
  if (persist) {
    chrome.storage.local.set({ dvm_popup_tab: tab });
  }
}

tabVoice.addEventListener("click", () => switchTab("voice"));
tabGifs.addEventListener("click", () => switchTab("gifs"));

popupSizeSlider.addEventListener("input", () => {
  const preset = POPUP_SIZE_PRESETS[Number(popupSizeSlider.value)] || POPUP_SIZE_PRESETS[2];
  popupSizeLabel.textContent = preset.label;
});

popupSizeSlider.addEventListener("change", () => {
  const preset = POPUP_SIZE_PRESETS[Number(popupSizeSlider.value)] || POPUP_SIZE_PRESETS[2];
  gifState.popupCols = preset.cols;
  applyPopupCols(preset.cols);
  store.setPopupCols(preset.cols);
});

// --- Voice logic ---
function formatTime(secs) {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function applyState(st) {
  if (!st) return;
  isVoiceRecording = Boolean(st.isRecording);
  timerLabel.textContent = formatTime(st.elapsedSecs || 0);
  if (st.isRecording) {
    recControls.style.display = "flex";
    if (st.isPaused) {
      stateLabel.textContent = "Paused";
      stateLabel.className = "badge paused";
      pauseBtn.textContent = "Resume";
      pauseBtn.className = "btn";
    } else {
      stateLabel.textContent = "Recording (Background Active)";
      stateLabel.className = "badge rec";
      pauseBtn.textContent = "Pause";
      pauseBtn.className = "btn secondary";
    }
  } else {
    recControls.style.display = "none";
    stateLabel.textContent = st.hasPrepared ? "Preview Ready" : "Ready";
    stateLabel.className = "badge";
  }
}

async function findBestDiscordTab() {
  const [focusedActive] = await chrome.tabs.query({
    url: "https://discord.com/*",
    active: true,
    lastFocusedWindow: true
  });
  if (focusedActive && CHANNEL_URL_RE.test(focusedActive.url || "")) {
    return focusedActive;
  }

  const [focusedWindowTabs, allTabs] = await Promise.all([
    chrome.tabs.query({ url: "https://discord.com/*", lastFocusedWindow: true }),
    chrome.tabs.query({ url: "https://discord.com/*" })
  ]);
  if (!allTabs.length) return null;

  return (
    focusedWindowTabs.find((t) => t.active) ||
    focusedWindowTabs.find((t) => CHANNEL_URL_RE.test(t.url || "")) ||
    allTabs.find((t) => t.active && CHANNEL_URL_RE.test(t.url || "")) ||
    allTabs.find((t) => CHANNEL_URL_RE.test(t.url || "")) ||
    focusedActive ||
    allTabs.find((t) => t.active) ||
    allTabs[0]
  );
}

async function refreshState() {
  const tab = await findBestDiscordTab();
  if (!tab) {
    discordTabId = null;
    stateLabel.textContent = "Discord Not Open";
    openBtn.disabled = true;
    openGifModalBtn.disabled = true;
    return;
  }
  discordTabId = tab.id;
  openBtn.disabled = false;
  openGifModalBtn.disabled = false;
  try {
    const st = await chrome.tabs.sendMessage(discordTabId, { action: "GET_STATE" });
    applyState(st);
  } catch {
    noteEl.textContent = "Reload your discord.com tab once to connect.";
  }
}

openBtn.addEventListener("click", async () => {
  if (!discordTabId) return;
  await chrome.tabs.update(discordTabId, { active: true });
  await chrome.tabs.sendMessage(discordTabId, { action: "OPEN_MODAL" });
  window.close();
});

pauseBtn.addEventListener("click", async () => {
  if (!discordTabId) return;
  const st = await chrome.tabs.sendMessage(discordTabId, { action: "TOGGLE_PAUSE" });
  applyState(st);
});

stopBtn.addEventListener("click", async () => {
  if (!discordTabId) return;
  await chrome.tabs.sendMessage(discordTabId, { action: "STOP_RECORDING" });
  await chrome.tabs.update(discordTabId, { active: true });
  window.close();
});

// --- GIF packs logic ---
function setGifStatus(msg, tone = "") {
  gifStatus.textContent = msg;
  gifStatus.className = "gif-status" + (tone ? ` ${tone}` : "");
}

function getActivePack() {
  if (!gifState.packs.length) return null;
  return gifState.packs.find((p) => p.id === gifState.activePackId) || gifState.packs[0];
}

function renderGifPacks() {
  packsBar.innerHTML = "";
  const active = getActivePack();

  if (!gifState.packs.length) {
    gifSearchRow.style.display = "none";
    return;
  }

  gifSearchRow.style.display = "flex";

  gifState.packs.forEach((pack) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    const isSelected = active && pack.id === active.id;
    btn.className = "pack-tab" + (isSelected ? " active" : "");
    btn.setAttribute("aria-selected", isSelected ? "true" : "false");

    const name = document.createElement("span");
    name.textContent = pack.name;
    btn.appendChild(name);

    if (pack.source === "remote") {
      const api = document.createElement("span");
      api.className = "pack-api";
      api.textContent = "API";
      btn.appendChild(api);
    }

    const count = document.createElement("span");
    count.className = "pack-count";
    count.textContent = String(pack.gifs.length);
    btn.appendChild(count);

    btn.addEventListener("click", () => {
      gifState.activePackId = pack.id;
      store.setActivePackId(pack.id);
      renderGifPacks();
      renderGifGrid();
    });

    packsBar.appendChild(btn);
  });
}

function createPopupCardElement(gif) {
  const card = document.createElement("div");
  card.setAttribute("role", "button");
  card.setAttribute("tabindex", "0");
  card.className = "gif-card";
  card.title = `${gif.title || "GIF"} — click to send`;
  card.dataset.gifSrc = gif.preview || gif.url;
  card.dataset.gifUrl = gif.url;
  card.dataset.gifAlt = gif.title || "GIF";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "gif-copy";
  copyBtn.textContent = "Copy";
  card.appendChild(copyBtn);

  return card;
}

function disconnectSentinel() {
  if (sentinelObserver) {
    sentinelObserver.disconnect();
    sentinelObserver = null;
  }
  if (sentinelEl) {
    sentinelEl.remove();
    sentinelEl = null;
  }
}

function appendNextBatch(observeNew = true) {
  if (renderedCount >= activeFilteredGifs.length) {
    disconnectSentinel();
    return;
  }
  const nextEnd = Math.min(activeFilteredGifs.length, renderedCount + BATCH_SIZE);
  const frag = document.createDocumentFragment();
  const newCards = [];
  for (let i = renderedCount; i < nextEnd; i++) {
    const card = createPopupCardElement(activeFilteredGifs[i]);
    newCards.push(card);
    frag.appendChild(card);
  }
  renderedCount = nextEnd;

  if (sentinelEl && sentinelEl.parentElement === gifGrid) {
    gifGrid.insertBefore(frag, sentinelEl);
  } else {
    gifGrid.appendChild(frag);
  }

  if (observeNew) {
    for (const c of newCards) {
      gifViewport.observeCard(c);
    }
  }

  if (renderedCount >= activeFilteredGifs.length) {
    disconnectSentinel();
  }
}

function ensureSentinel() {
  if (renderedCount >= activeFilteredGifs.length) return;
  sentinelEl = document.createElement("div");
  sentinelEl.className = "gif-sentinel";
  sentinelEl.dataset.dvmSentinel = "1";
  sentinelEl.setAttribute("aria-hidden", "true");
  gifGrid.appendChild(sentinelEl);

  sentinelObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        appendNextBatch(panelGifs.classList.contains("active"));
      }
    },
    { root: gifGridWrap, rootMargin: "160px 0px" }
  );
  sentinelObserver.observe(sentinelEl);
}

async function handleCardSend(url) {
  const bestTab = await findBestDiscordTab();
  if (bestTab) discordTabId = bestTab.id;

  if (discordTabId) {
    setGifStatus("Sending GIF to Discord...");
    try {
      const res = await chrome.tabs.sendMessage(discordTabId, {
        action: "SEND_GIF_URL",
        url
      });
      if (res?.ok) {
        setGifStatus("Sent to Discord!", "ok");
        return;
      }
      setGifStatus(res?.error || "Could not send to Discord.", "err");
    } catch {
      setGifStatus("Reload your discord.com tab once to send.", "err");
    }
  } else {
    try {
      await navigator.clipboard.writeText(url);
      setGifStatus("Discord not open — copied GIF URL instead.", "ok");
    } catch {
      setGifStatus("Open Discord Web to send.", "err");
    }
  }
}

gifGrid.addEventListener("click", async (e) => {
  const copyBtn = e.target.closest(".gif-copy");
  if (copyBtn) {
    e.stopPropagation();
    const card = copyBtn.closest(".gif-card");
    const url = card?.dataset.gifUrl;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setGifStatus("Copied GIF URL.", "ok");
    } catch {
      setGifStatus("Copy failed.", "err");
    }
    return;
  }

  const card = e.target.closest(".gif-card");
  const url = card?.dataset.gifUrl;
  if (url) {
    handleCardSend(url);
  }
});

gifGrid.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  if (e.target.closest(".gif-copy")) return;
  const card = e.target.closest(".gif-card");
  const url = card?.dataset.gifUrl;
  if (url) {
    e.preventDefault();
    handleCardSend(url);
  }
});

function renderGifGrid(force = false) {
  const active = getActivePack();
  const q = gifSearchQuery.trim().toLowerCase();
  const nextKey = active ? `${active.id}|${active.gifs.length}|${active.importedAt || 0}|${q}` : "empty";
  if (!force && nextKey === renderedGridKey) {
    return;
  }
  renderedGridKey = nextKey;

  disconnectSentinel();
  gifViewport.releaseAll();
  gifGrid.innerHTML = "";
  gifGridWrap.scrollTop = 0;
  activeFilteredGifs = [];
  renderedCount = 0;

  if (!active) {
    gifEmpty.style.display = "block";
    gifEmpty.textContent = "No GIF packs yet. Click Import / Sync to upload JSON or connect your JSON API URL.";
    return;
  }

  const list = q
    ? active.gifs.filter(
        (g) =>
          (g.title && g.title.toLowerCase().includes(q)) ||
          (g.url && g.url.toLowerCase().includes(q))
      )
    : active.gifs;

  if (!list.length) {
    gifEmpty.style.display = "block";
    gifEmpty.textContent = q ? `No GIFs matching "${gifSearchQuery}" in ${active.name}.` : "This pack is empty.";
    return;
  }

  gifEmpty.style.display = "none";
  activeFilteredGifs = list;

  appendNextBatch(false);
  ensureSentinel();

  if (panelGifs.classList.contains("active")) {
    gifViewport.observeAll();
  }
}

async function loadGifState() {
  const loaded = await store.loadAll();
  gifState = { ...gifState, ...loaded };
  applyPopupCols(gifState.popupCols);
  if (document.activeElement !== syncUrlInput) {
    syncUrlInput.value = gifState.syncUrl || "";
  }
  renderGifPacks();
  renderGifGrid();
  if (gifState.packs.length) {
    store.triggerBackgroundPrecache(gifState.packs, gifState.activePackId);
  }
}

openGifModalBtn.addEventListener("click", async () => {
  if (!discordTabId) return;
  await chrome.tabs.update(discordTabId, { active: true });
  await chrome.tabs.sendMessage(discordTabId, { action: "OPEN_GIF_MODAL" });
  window.close();
});

toggleImportBtn.addEventListener("click", () => {
  gifDrawer.classList.toggle("open");
});

async function handlePopupSync() {
  const url = syncUrlInput.value.trim();
  if (!url) {
    setGifStatus("Enter a GitHub Gist ID or JSON URL first.", "err");
    return;
  }
  syncApiBtn.disabled = true;
  setGifStatus("Syncing packs...");
  try {
    const res = await store.syncFromUrl(url);
    gifState.packs = res.packs;
    gifState.syncUrl = res.syncUrl;
    gifState.lastSync = res.lastSync;
    gifState.activePackId = res.synced[0]?.id || gifState.activePackId;
    renderGifPacks();
    renderGifGrid();
    setGifStatus(`Synced ${res.synced.length} pack${res.synced.length === 1 ? "" : "s"}.`, "ok");
    gifDrawer.classList.remove("open");
  } catch (err) {
    setGifStatus(err.message || "Sync failed.", "err");
  } finally {
    syncApiBtn.disabled = false;
  }
}

syncApiBtn.addEventListener("click", handlePopupSync);
syncUrlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    handlePopupSync();
  }
});

uploadJsonBtn.addEventListener("click", () => jsonFileInput.click());
jsonFileInput.addEventListener("change", async () => {
  const file = jsonFileInput.files?.[0];
  jsonFileInput.value = "";
  if (!file) return;
  try {
    const text = await file.text();
    const fallbackName =
      packNameInput.value.trim() || file.name.replace(/\.json$/i, "").trim() || "Imported Pack";
    const res = await store.importPacks(text, fallbackName);
    gifState.packs = res.packs;
    gifState.activePackId = res.added[0]?.id || gifState.activePackId;
    packNameInput.value = "";
    renderGifPacks();
    renderGifGrid();
    setGifStatus(`Imported ${res.added.length} pack${res.added.length === 1 ? "" : "s"}.`, "ok");
    gifDrawer.classList.remove("open");
  } catch (err) {
    setGifStatus(err.message || "Import failed.", "err");
  }
});

importPasteBtn.addEventListener("click", async () => {
  const raw = pasteJsonInput.value.trim();
  if (!raw) {
    setGifStatus("Paste JSON first.", "err");
    return;
  }
  try {
    const fallbackName = packNameInput.value.trim() || "Imported Pack";
    const res = await store.importPacks(raw, fallbackName);
    gifState.packs = res.packs;
    gifState.activePackId = res.added[0]?.id || gifState.activePackId;
    pasteJsonInput.value = "";
    packNameInput.value = "";
    renderGifPacks();
    renderGifGrid();
    setGifStatus(`Imported ${res.added.length} pack${res.added.length === 1 ? "" : "s"}.`, "ok");
    gifDrawer.classList.remove("open");
  } catch (err) {
    setGifStatus(err.message || "Invalid JSON.", "err");
  }
});

exportJsonBtn.addEventListener("click", () => {
  if (!gifState.packs.length) {
    setGifStatus("No packs to export.", "err");
    return;
  }
  const json = store.exportPacksJson(gifState.packs);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "discord-gif-packs.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  setGifStatus("Exported discord-gif-packs.json.", "ok");
});

let popupSearchTimer = null;
gifSearchInput.addEventListener("input", () => {
  gifSearchQuery = gifSearchInput.value || "";
  const active = getActivePack();
  if (active && active.gifs.length > 150) {
    clearTimeout(popupSearchTimer);
    popupSearchTimer = setTimeout(() => renderGifGrid(), 110);
  } else {
    renderGifGrid();
  }
});

deletePackBtn.addEventListener("click", async () => {
  const active = getActivePack();
  if (!active) return;
  const nextPacks = await store.deletePack(active.id);
  gifState.packs = nextPacks;
  gifState.activePackId = nextPacks[0]?.id || null;
  renderGifPacks();
  renderGifGrid();
  setGifStatus(`Deleted "${active.name}".`, "ok");
});

window.addEventListener("pagehide", () => {
  clearTimeout(pollTimer);
  disconnectSentinel();
  gifViewport.releaseAll();
  store.releaseMemoryThumbs();
});
window.addEventListener("beforeunload", () => {
  clearTimeout(pollTimer);
  disconnectSentinel();
  gifViewport.releaseAll();
  store.releaseMemoryThumbs();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(pollTimer);
    pollTimer = null;
    gifViewport.pauseLoading();
  } else if (panelGifs.classList.contains("active")) {
    gifViewport.observeAll();
  } else {
    refreshState().then(scheduleNextPoll);
  }
});

store.onChange((changes) => {
  const changedKeys = Object.keys(changes || {});
  const onlyLocalUi =
    changedKeys.length > 0 &&
    changedKeys.every((k) => {
      if (k === store.KEYS.ACTIVE_PACK) return changes[k]?.newValue === gifState.activePackId;
      if (k === store.KEYS.POPUP_COLS) return changes[k]?.newValue === gifState.popupCols;
      return false;
    });
  if (onlyLocalUi) return;
  loadGifState();
});

Promise.all([
  new Promise((resolve) => chrome.storage.local.get(["dvm_popup_tab"], (res) => resolve(res || {}))),
  loadGifState()
]).then(([tabRes]) => {
  if (tabRes && tabRes.dvm_popup_tab === "gifs") {
    switchTab("gifs", false);
  } else {
    scheduleNextPoll();
  }
});

refreshState();