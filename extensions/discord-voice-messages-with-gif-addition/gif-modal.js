(() => {
  if (document.getElementById("dvm-gif-backdrop")) return;
  const store = window.DvmGifStore;
  if (!store) return;

  let state = {
    packs: [],
    syncUrl: "",
    lastSync: null,
    modalCols: store.DEFAULTS.modalCols,
    activePackId: null
  };
  let searchQuery = "";
  let activeReply = null;
  let sendingGif = false;
  let pendingSendCallbacks = new Map();
  let pendingReplyCallbacks = new Map();
  let reqSeq = 0;

  const backdrop = document.createElement("div");
  backdrop.id = "dvm-gif-backdrop";
  backdrop.innerHTML = `
    <div id="dvm-gif-modal" role="dialog" aria-modal="true" aria-label="GIF Packs">
      <div class="dvm-gif-header">
        <div class="dvm-gif-header-left">
          <h2 class="dvm-gif-title">GIF Packs</h2>
        </div>
        <div class="dvm-gif-header-right">
          <label class="dvm-gif-size-control" title="Release slider to change columns (3x–6x)">
            <span class="dvm-gif-size-label" id="dvm-gif-size-text">5x</span>
            <input type="range" class="dvm-gif-size-slider" id="dvm-gif-size-slider" min="0" max="3" step="1" value="2" aria-label="GIF grid columns" />
          </label>
          <button type="button" class="dvm-gif-btn secondary" id="dvm-gif-toggle-import">Import / Sync</button>
          <button type="button" class="dvm-gif-close" id="dvm-gif-close-x" title="Close" aria-label="Close">&times;</button>
        </div>
      </div>

      <div class="dvm-gif-drawer" id="dvm-gif-drawer">
        <div class="dvm-gif-drawer-row">
          <input type="text" class="dvm-gif-input flex" id="dvm-gif-sync-url" placeholder="GitHub Gist ID or JSON URL (e.g. a1b2c3d4...)" />
          <button type="button" class="dvm-gif-btn" id="dvm-gif-sync-btn">Sync Gist</button>
        </div>
        <div class="dvm-gif-drawer-row">
          <input type="text" class="dvm-gif-input flex" id="dvm-gif-pack-name" placeholder="Optional pack name (for flat URL arrays)" />
          <button type="button" class="dvm-gif-btn secondary" id="dvm-gif-file-btn">Upload JSON</button>
          <button type="button" class="dvm-gif-btn secondary" id="dvm-gif-export-btn">Export JSON</button>
          <input type="file" id="dvm-gif-file-input" accept=".json,application/json" style="display:none" />
        </div>
        <textarea class="dvm-gif-textarea" id="dvm-gif-json-input" placeholder='Paste JSON here — supports {"packs":[{"name":"Anime","gifs":["https://..."]}]}, {"Pack":["url"]}, or ["url1","url2"]'></textarea>
        <div class="dvm-gif-drawer-row">
          <p class="dvm-gif-hint" style="flex:1;">Each imported pack appears as its own separate tab.</p>
          <button type="button" class="dvm-gif-btn" id="dvm-gif-import-paste-btn">Import Pasted JSON</button>
        </div>
      </div>

      <div class="dvm-gif-reply" id="dvm-gif-reply" aria-live="polite">
        <span class="dvm-gif-reply-text" id="dvm-gif-reply-text"></span>
        <button type="button" class="dvm-gif-close" id="dvm-gif-reply-cancel" title="Cancel reply" aria-label="Cancel reply">&times;</button>
      </div>

      <div class="dvm-gif-packs-bar" id="dvm-gif-packs-bar" role="tablist" aria-label="GIF Packs"></div>

      <div class="dvm-gif-toolbar">
        <input type="search" class="dvm-gif-input flex" id="dvm-gif-search" placeholder="Search GIFs in this pack..." aria-label="Search GIFs in active pack" />
        <div class="dvm-gif-pack-actions" id="dvm-gif-pack-actions" style="display:none;">
          <button type="button" class="dvm-gif-btn secondary" id="dvm-gif-rename-btn" title="Rename active pack">Rename</button>
          <button type="button" class="dvm-gif-btn danger" id="dvm-gif-delete-btn" title="Delete active pack">Delete</button>
        </div>
      </div>

      <div class="dvm-gif-grid-wrap">
        <div class="dvm-gif-grid" id="dvm-gif-grid"></div>
        <div class="dvm-gif-empty" id="dvm-gif-empty" style="display:none;"></div>
      </div>

      <div class="dvm-gif-status" id="dvm-gif-status">
        <span id="dvm-gif-status-text">Click any GIF to send it directly to this Discord channel.</span>
        <span id="dvm-gif-sync-meta"></span>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const modalEl = backdrop.querySelector("#dvm-gif-modal");
  const sizeSlider = backdrop.querySelector("#dvm-gif-size-slider");
  const sizeText = backdrop.querySelector("#dvm-gif-size-text");
  const toggleImportBtn = backdrop.querySelector("#dvm-gif-toggle-import");
  const closeXBtn = backdrop.querySelector("#dvm-gif-close-x");
  const drawerEl = backdrop.querySelector("#dvm-gif-drawer");
  const syncUrlInput = backdrop.querySelector("#dvm-gif-sync-url");
  const syncBtn = backdrop.querySelector("#dvm-gif-sync-btn");
  const packNameInput = backdrop.querySelector("#dvm-gif-pack-name");
  const fileBtn = backdrop.querySelector("#dvm-gif-file-btn");
  const fileInput = backdrop.querySelector("#dvm-gif-file-input");
  const exportBtn = backdrop.querySelector("#dvm-gif-export-btn");
  const jsonInput = backdrop.querySelector("#dvm-gif-json-input");
  const importPasteBtn = backdrop.querySelector("#dvm-gif-import-paste-btn");
  const replyEl = backdrop.querySelector("#dvm-gif-reply");
  const replyTextEl = backdrop.querySelector("#dvm-gif-reply-text");
  const replyCancelBtn = backdrop.querySelector("#dvm-gif-reply-cancel");
  const packsBarEl = backdrop.querySelector("#dvm-gif-packs-bar");
  const searchInput = backdrop.querySelector("#dvm-gif-search");
  const packActionsEl = backdrop.querySelector("#dvm-gif-pack-actions");
  const renameBtn = backdrop.querySelector("#dvm-gif-rename-btn");
  const deleteBtn = backdrop.querySelector("#dvm-gif-delete-btn");
  const gridWrapEl = backdrop.querySelector(".dvm-gif-grid-wrap");
  const gridEl = backdrop.querySelector("#dvm-gif-grid");
  const emptyEl = backdrop.querySelector("#dvm-gif-empty");
  const statusEl = backdrop.querySelector("#dvm-gif-status");
  const statusTextEl = backdrop.querySelector("#dvm-gif-status-text");
  const syncMetaEl = backdrop.querySelector("#dvm-gif-sync-meta");

  let renderedGridKey = "";
  let hasLoadedStorage = false;
  let needsStorageSync = true;
  const BATCH_SIZE = 72;
  let activeFilteredGifs = [];
  let renderedCount = 0;
  let sentinelEl = null;
  let sentinelObserver = null;

  const gifViewport = store.createViewportGifController(gridWrapEl, gridEl, {
    thumbClassName: "dvm-gif-thumb",
    animClassName: "dvm-gif-anim",
    maxConcurrent: 14,
    maxLoadedDom: 96,
    maxAnimatedDom: 24,
    rootMargin: "24px 0px",
    colsGetter: () => state.modalCols || store.DEFAULTS.modalCols
  });

  function setStatus(msg, tone = "") {
    statusTextEl.textContent = msg;
    statusEl.className = "dvm-gif-status" + (tone ? ` ${tone}` : "");
  }

  const MODAL_SIZE_PRESETS = [
    { label: "3x", cols: 3, w: 480, h: 480 },
    { label: "4x", cols: 4, w: 580, h: 540 },
    { label: "5x", cols: 5, w: 700, h: 620 },
    { label: "6x", cols: 6, w: 820, h: 680 }
  ];

  function getModalPresetIndex(cols) {
    const idx = MODAL_SIZE_PRESETS.findIndex((p) => p.cols === Number(cols));
    return idx >= 0 ? idx : 2;
  }

  function applyModalCols(cols) {
    const idx = getModalPresetIndex(cols);
    const preset = MODAL_SIZE_PRESETS[idx];
    modalEl.style.setProperty("--dvm-gif-w", `${preset.w}px`);
    modalEl.style.setProperty("--dvm-gif-h", `${preset.h}px`);
    modalEl.style.setProperty("--dvm-gif-cols", String(preset.cols));
    sizeSlider.value = String(idx);
    sizeText.textContent = preset.label;
  }

  function getActivePack() {
    if (!state.packs.length) return null;
    return state.packs.find((p) => p.id === state.activePackId) || state.packs[0];
  }

  function updateSyncMeta() {
    if (state.lastSync) {
      const d = new Date(state.lastSync);
      syncMetaEl.textContent = `Synced ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    } else {
      syncMetaEl.textContent = `${state.packs.length} pack${state.packs.length === 1 ? "" : "s"}`;
    }
  }

  function renderReplyBanner() {
    if (!activeReply || !activeReply.messageId) {
      replyEl.classList.remove("visible");
      replyTextEl.textContent = "";
      return;
    }
    const snippet = activeReply.contentPreview ? ` — ${activeReply.contentPreview}` : "";
    replyTextEl.textContent = `Replying to ${activeReply.authorName || "Unknown"}${snippet}`;
    replyEl.classList.add("visible");
  }

  function renderPacksBar() {
    packsBarEl.innerHTML = "";
    const active = getActivePack();

    if (!state.packs.length) {
      packActionsEl.style.display = "none";
      return;
    }

    packActionsEl.style.display = "inline-flex";

    state.packs.forEach((pack) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      const isSelected = active && pack.id === active.id;
      btn.className = "dvm-gif-pack-tab" + (isSelected ? " active" : "");
      btn.setAttribute("aria-selected", isSelected ? "true" : "false");

      const nameSpan = document.createElement("span");
      nameSpan.textContent = pack.name;
      btn.appendChild(nameSpan);

      if (pack.source === "remote") {
        const tag = document.createElement("span");
        tag.className = "dvm-gif-pack-tag";
        tag.textContent = "API";
        btn.appendChild(tag);
      }

      const countSpan = document.createElement("span");
      countSpan.className = "dvm-gif-pack-count";
      countSpan.textContent = String(pack.gifs.length);
      btn.appendChild(countSpan);

      btn.addEventListener("click", () => {
        state.activePackId = pack.id;
        store.setActivePackId(pack.id);
        renderPacksBar();
        renderGrid();
      });

      packsBarEl.appendChild(btn);
    });
  }

  function createGifCardElement(gif) {
    const card = document.createElement("div");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.className = "dvm-gif-card";
    card.title = `${gif.title || "Send GIF"} — click to send`;
    card.dataset.gifSrc = gif.preview || gif.url;
    card.dataset.gifUrl = gif.url;
    card.dataset.gifAlt = gif.title || "GIF";

    const overlay = document.createElement("div");
    overlay.className = "dvm-gif-card-overlay";
    overlay.textContent = gif.title || gif.url;
    card.appendChild(overlay);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "dvm-gif-copy-btn";
    copyBtn.textContent = "Copy";
    copyBtn.title = "Copy GIF URL";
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
      const card = createGifCardElement(activeFilteredGifs[i]);
      newCards.push(card);
      frag.appendChild(card);
    }
    renderedCount = nextEnd;

    if (sentinelEl && sentinelEl.parentElement === gridEl) {
      gridEl.insertBefore(frag, sentinelEl);
    } else {
      gridEl.appendChild(frag);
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
    sentinelEl.className = "dvm-gif-sentinel";
    sentinelEl.dataset.dvmSentinel = "1";
    sentinelEl.setAttribute("aria-hidden", "true");
    gridEl.appendChild(sentinelEl);

    sentinelObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          appendNextBatch(backdrop.classList.contains("open"));
        }
      },
      { root: gridWrapEl, rootMargin: "180px 0px" }
    );
    sentinelObserver.observe(sentinelEl);
  }

  gridEl.addEventListener("click", async (e) => {
    const copyBtn = e.target.closest(".dvm-gif-copy-btn");
    if (copyBtn) {
      e.stopPropagation();
      const card = copyBtn.closest(".dvm-gif-card");
      const url = card?.dataset.gifUrl;
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        setStatus("Copied GIF URL to clipboard.", "ok");
      } catch {
        setStatus("Could not copy URL.", "error");
      }
      return;
    }

    const card = e.target.closest(".dvm-gif-card");
    const url = card?.dataset.gifUrl;
    if (url) {
      sendGifToChannel(url, true);
    }
  });

  gridEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest(".dvm-gif-copy-btn")) return;
    const card = e.target.closest(".dvm-gif-card");
    const url = card?.dataset.gifUrl;
    if (url) {
      e.preventDefault();
      sendGifToChannel(url, true);
    }
  });

  function renderGrid(force = false) {
    const active = getActivePack();
    const q = searchQuery.trim().toLowerCase();
    const nextKey = active ? `${active.id}|${active.gifs.length}|${active.importedAt || 0}|${q}` : "empty";
    if (!force && nextKey === renderedGridKey) {
      if (backdrop.classList.contains("open")) {
        gifViewport.observeAll();
      }
      return;
    }
    renderedGridKey = nextKey;

    disconnectSentinel();
    gifViewport.releaseAll();
    gridEl.innerHTML = "";
    gridWrapEl.scrollTop = 0;
    activeFilteredGifs = [];
    renderedCount = 0;

    if (!active) {
      emptyEl.style.display = "block";
      emptyEl.innerHTML =
        '<strong>No GIF packs imported yet</strong>Click <b>Import / Sync</b> above to upload a JSON file, paste JSON, or connect your synced JSON API URL.';
      return;
    }

    const gifs = q
      ? active.gifs.filter(
          (g) =>
            (g.title && g.title.toLowerCase().includes(q)) ||
            (g.url && g.url.toLowerCase().includes(q))
        )
      : active.gifs;

    if (!gifs.length) {
      emptyEl.style.display = "block";
      emptyEl.innerHTML = q
        ? `<strong>No matches in "${escapeHtml(active.name)}"</strong>Try a different search term.`
        : `<strong>This pack is empty</strong>`;
      return;
    }

    emptyEl.style.display = "none";
    activeFilteredGifs = gifs;

    appendNextBatch(false);
    ensureSentinel();

    if (backdrop.classList.contains("open")) {
      gifViewport.observeAll();
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderAll() {
    applyModalCols(state.modalCols);
    if (document.activeElement !== syncUrlInput) {
      syncUrlInput.value = state.syncUrl || "";
    }
    renderPacksBar();
    renderGrid();
    updateSyncMeta();
  }

  async function refreshFromStorage() {
    const loaded = await store.loadAll();
    state = { ...state, ...loaded };
    hasLoadedStorage = true;
    needsStorageSync = false;
    renderAll();
    if (state.packs.length) {
      store.triggerBackgroundPrecache(state.packs, state.activePackId);
    }
  }

  function requestActiveReply() {
    return new Promise((resolve) => {
      const reqId = `gif_reply_${++reqSeq}`;
      const timer = setTimeout(() => {
        pendingReplyCallbacks.delete(reqId);
        resolve(null);
      }, 350);
      pendingReplyCallbacks.set(reqId, (reply) => {
        clearTimeout(timer);
        resolve(reply || null);
      });
      window.postMessage({ source: "DVM_EXT_UI", type: "GET_ACTIVE_REPLY", reqId }, "*");
    });
  }

  function sendGifToChannel(url, closeOnSuccess = true) {
    return new Promise((resolve, reject) => {
      if (sendingGif) {
        reject(new Error("Already sending a GIF..."));
        return;
      }
      sendingGif = true;
      setStatus("Sending GIF...");
      const sendId = `gif_send_${++reqSeq}`;

      const timer = setTimeout(() => {
        pendingSendCallbacks.delete(sendId);
        sendingGif = false;
        const msg = "Timed out sending GIF. Reload Discord once and retry.";
        setStatus(msg, "error");
        reject(new Error(msg));
      }, 15000);

      pendingSendCallbacks.set(sendId, (ok, errMsg) => {
        clearTimeout(timer);
        sendingGif = false;
        if (ok) {
          setStatus("GIF sent!", "ok");
          activeReply = null;
          renderReplyBanner();
          if (closeOnSuccess) closeModal();
          resolve(true);
        } else {
          setStatus(errMsg || "Failed to send GIF.", "error");
          reject(new Error(errMsg || "Failed to send GIF."));
        }
      });

      window.postMessage(
        {
          source: "DVM_EXT_UI",
          type: "SEND_GIF_MESSAGE",
          payload: {
            sendId,
            url,
            reply: activeReply
          }
        },
        "*"
      );
    });
  }

  async function openModal() {
    backdrop.classList.add("open");
    if (!hasLoadedStorage || needsStorageSync) {
      await refreshFromStorage();
    } else {
      gifViewport.observeAll();
    }
    if (!state.packs.length) {
      drawerEl.classList.add("open");
    }
    searchInput.focus();
    requestActiveReply().then((reply) => {
      if (backdrop.classList.contains("open")) {
        activeReply = reply;
        renderReplyBanner();
      }
    });
  }

  function closeModal() {
    backdrop.classList.remove("open");
    gifViewport.pauseLoading();
  }

  // Only preview the label while dragging so the centered modal doesn't shift under the cursor
  sizeSlider.addEventListener("input", () => {
    const preset = MODAL_SIZE_PRESETS[Number(sizeSlider.value)] || MODAL_SIZE_PRESETS[2];
    sizeText.textContent = preset.label;
  });

  sizeSlider.addEventListener("change", () => {
    const preset = MODAL_SIZE_PRESETS[Number(sizeSlider.value)] || MODAL_SIZE_PRESETS[2];
    state.modalCols = preset.cols;
    applyModalCols(preset.cols);
    store.setModalCols(preset.cols);
  });

  toggleImportBtn.addEventListener("click", () => {
    drawerEl.classList.toggle("open");
  });

  closeXBtn.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  replyCancelBtn.addEventListener("click", () => {
    activeReply = null;
    renderReplyBanner();
  });

  let searchTimer = null;
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value || "";
    const active = getActivePack();
    if (active && active.gifs.length > 150) {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => renderGrid(), 110);
    } else {
      renderGrid();
    }
  });

  async function handleSyncApi() {
    const url = syncUrlInput.value.trim();
    if (!url) {
      setStatus("Enter a GitHub Gist ID or JSON URL first.", "error");
      return;
    }
    syncBtn.disabled = true;
    setStatus("Syncing packs...");
    try {
      const res = await store.syncFromUrl(url);
      state.packs = res.packs;
      state.syncUrl = res.syncUrl;
      state.lastSync = res.lastSync;
      state.activePackId = res.synced[0]?.id || state.activePackId;
      renderAll();
      setStatus(`Synced ${res.synced.length} pack${res.synced.length === 1 ? "" : "s"}.`, "ok");
      drawerEl.classList.remove("open");
    } catch (err) {
      setStatus(err.message || "Sync failed.", "error");
    } finally {
      syncBtn.disabled = false;
    }
  }

  syncBtn.addEventListener("click", handleSyncApi);
  syncUrlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      handleSyncApi();
    }
  });

  fileBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const fallbackName =
        packNameInput.value.trim() || file.name.replace(/\.json$/i, "").trim() || "Imported Pack";
      const res = await store.importPacks(text, fallbackName);
      state.packs = res.packs;
      state.activePackId = res.added[0]?.id || state.activePackId;
      packNameInput.value = "";
      renderAll();
      setStatus(`Imported ${res.added.length} pack${res.added.length === 1 ? "" : "s"}.`, "ok");
      drawerEl.classList.remove("open");
    } catch (err) {
      setStatus(err.message || "Failed to import JSON file.", "error");
    }
  });

  importPasteBtn.addEventListener("click", async () => {
    const raw = jsonInput.value.trim();
    if (!raw) {
      setStatus("Paste JSON data first.", "error");
      return;
    }
    try {
      const fallbackName = packNameInput.value.trim() || "Imported Pack";
      const res = await store.importPacks(raw, fallbackName);
      state.packs = res.packs;
      state.activePackId = res.added[0]?.id || state.activePackId;
      jsonInput.value = "";
      packNameInput.value = "";
      renderAll();
      setStatus(`Imported ${res.added.length} pack${res.added.length === 1 ? "" : "s"}.`, "ok");
      drawerEl.classList.remove("open");
    } catch (err) {
      setStatus(err.message || "Failed to parse JSON.", "error");
    }
  });

  exportBtn.addEventListener("click", () => {
    if (!state.packs.length) {
      setStatus("No packs to export yet.", "error");
      return;
    }
    const json = store.exportPacksJson(state.packs);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "discord-gif-packs.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("Exported packs to discord-gif-packs.json.", "ok");
  });

  renameBtn.addEventListener("click", async () => {
    const active = getActivePack();
    if (!active) return;
    const nextName = window.prompt("Rename GIF pack:", active.name);
    if (!nextName || !nextName.trim()) return;
    const nextPacks = await store.renamePack(active.id, nextName);
    if (nextPacks) {
      state.packs = nextPacks;
      renderAll();
      setStatus(`Renamed pack to "${nextName.trim()}".`, "ok");
    }
  });

  deleteBtn.addEventListener("click", async () => {
    const active = getActivePack();
    if (!active) return;
    if (!window.confirm(`Delete GIF pack "${active.name}"?`)) return;
    const nextPacks = await store.deletePack(active.id);
    state.packs = nextPacks;
    state.activePackId = nextPacks[0]?.id || null;
    renderAll();
    setStatus(`Deleted pack "${active.name}".`, "ok");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdrop.classList.contains("open")) {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  });

  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source !== "DVM_NET_HOOK") return;

    if (event.data.type === "ACTIVE_REPLY" && pendingReplyCallbacks.has(event.data.reqId)) {
      const cb = pendingReplyCallbacks.get(event.data.reqId);
      pendingReplyCallbacks.delete(event.data.reqId);
      cb(event.data.reply);
      return;
    }

    if (event.data.type === "GIF_SEND_OK" && pendingSendCallbacks.has(event.data.sendId)) {
      const cb = pendingSendCallbacks.get(event.data.sendId);
      pendingSendCallbacks.delete(event.data.sendId);
      cb(true);
      return;
    }

    if (event.data.type === "GIF_SEND_ERR" && pendingSendCallbacks.has(event.data.sendId)) {
      const cb = pendingSendCallbacks.get(event.data.sendId);
      pendingSendCallbacks.delete(event.data.sendId);
      cb(false, event.data.message);
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === "OPEN_GIF_MODAL") {
      openModal().then(() => sendResponse({ ok: true }));
      return true;
    }
    if (msg.action === "SEND_GIF_URL" && msg.url) {
      requestActiveReply()
        .then((reply) => {
          activeReply = reply;
          return sendGifToChannel(msg.url, false);
        })
        .then(() => sendResponse({ ok: true }))
        .catch((err) => sendResponse({ ok: false, error: err.message }));
      return true;
    }
  });

  window.addEventListener("pagehide", () => {
    disconnectSentinel();
    gifViewport.releaseAll();
    store.releaseMemoryThumbs();
  });

  store.onChange((changes) => {
    const changedKeys = Object.keys(changes || {});
    const onlyLocalUi =
      changedKeys.length > 0 &&
      changedKeys.every((k) => {
        if (k === store.KEYS.ACTIVE_PACK) return changes[k]?.newValue === state.activePackId;
        if (k === store.KEYS.MODAL_COLS) return changes[k]?.newValue === state.modalCols;
        return false;
      });
    if (onlyLocalUi) return;
    if (backdrop.classList.contains("open")) {
      refreshFromStorage();
    } else {
      needsStorageSync = true;
    }
  });

  // Inject GIF Packs button into Discord's chat input bar next to the Mic button
  let cachedGifBtn = null;
  function injectChatGifButton() {
    if (cachedGifBtn && cachedGifBtn.isConnected) return;
    const existing = document.getElementById("dvm-chat-gif-btn");
    if (existing) {
      cachedGifBtn = existing;
      return;
    }
    const buttonsBar =
      document.querySelector('form [class*="buttons_"]') ||
      document.querySelector('[class*="channelTextArea_"] [class*="buttons_"]');
    if (!buttonsBar) return;

    const btn = document.createElement("button");
    btn.id = "dvm-chat-gif-btn";
    btn.type = "button";
    btn.title = "Open Custom GIF Packs";
    btn.setAttribute("aria-label", "Open Custom GIF Packs");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-8.5 11.5c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-5c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v.75H7.25v3.5H9v-1.25H8v-1.25h2.5v3.25zm2.75 1H11.5v-7h1.75v7zm5.25-5.25h-2.5v1.25h2v1.5h-2v2.5h-1.75v-7h4.25v1.75z"/></svg>';
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModal();
    });

    const micBtn = document.getElementById("dvm-chat-mic-btn");
    if (micBtn && micBtn.parentElement === buttonsBar) {
      micBtn.insertAdjacentElement("afterend", btn);
    } else {
      buttonsBar.prepend(btn);
    }
    cachedGifBtn = btn;
  }

  injectChatGifButton();

  let injectTimer = null;
  const chatObserver = new MutationObserver(() => {
    if ((cachedGifBtn && cachedGifBtn.isConnected) || injectTimer) return;
    injectTimer = setTimeout(() => {
      injectTimer = null;
      injectChatGifButton();
    }, 250);
  });
  chatObserver.observe(document.body, { childList: true, subtree: true });
})();
