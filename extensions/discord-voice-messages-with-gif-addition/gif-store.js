(() => {
  if (window.DvmGifStore) return;

  const KEYS = {
    PACKS: "dvm_gif_packs",
    SYNC_URL: "dvm_gif_sync_url",
    LAST_SYNC: "dvm_gif_last_sync",
    POPUP_SIZE: "dvm_popup_size",
    MODAL_SIZE: "dvm_modal_size",
    POPUP_COLS: "dvm_popup_cols",
    MODAL_COLS: "dvm_modal_cols",
    ACTIVE_PACK: "dvm_active_pack_id"
  };

  const DEFAULTS = {
    popupSize: 540,
    modalSize: 700,
    popupCols: 5,
    modalCols: 5
  };

  function clamp(num, min, max, fallback) {
    const n = Number(num);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function makeId(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function sanitizeHttpUrl(raw) {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
      return parsed.href;
    } catch {
      return null;
    }
  }

  function extractTimestamp(obj) {
    if (!obj || typeof obj !== "object") return null;
    const raw = obj.createdAt ?? obj.addedAt ?? obj.updatedAt ?? obj.timestamp ?? obj.date ?? obj.ts;
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      return raw < 1e12 ? raw * 1000 : raw;
    }
    if (typeof raw === "string" && raw.trim()) {
      const num = Number(raw);
      if (Number.isFinite(num) && num > 0) return num < 1e12 ? num * 1000 : num;
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return null;
  }

  function normalizeGifItem(item, index = 0) {
    if (typeof item === "string") {
      const url = sanitizeHttpUrl(item);
      if (!url) return null;
      return {
        id: makeId("gif"),
        url,
        preview: url,
        title: deriveTitleFromUrl(url, index)
      };
    }
    if (!item || typeof item !== "object") return null;

    const rawUrl = item.url || item.src || item.gif || item.link || item.media || item.href;
    const url = sanitizeHttpUrl(rawUrl);
    if (!url) return null;

    const rawPreview = item.preview || item.thumb || item.thumbnail || item.preview_url || item.poster;
    const preview = sanitizeHttpUrl(rawPreview) || url;
    const rawTitle = item.title || item.note || item.name || item.label || item.alt || item.tag;
    const title = typeof rawTitle === "string" && rawTitle.trim()
      ? rawTitle.trim().slice(0, 80)
      : deriveTitleFromUrl(url, index);
    const addedAt = extractTimestamp(item);

    const normalized = {
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : makeId("gif"),
      url,
      preview,
      title,
      fav: Boolean(item.fav),
      pinned: Boolean(item.pinned)
    };
    if (addedAt !== null) normalized.addedAt = addedAt;
    return normalized;
  }

  function deriveTitleFromUrl(url, index) {
    try {
      const u = new URL(url);
      const seg = u.pathname.split("/").filter(Boolean).pop() || "";
      const clean = decodeURIComponent(seg)
        .replace(/\.[a-z0-9]{2,5}$/i, "")
        .replace(/[-_]+/g, " ")
        .trim();
      if (clean && clean.length <= 48) return clean;
    } catch {}
    return `GIF ${index + 1}`;
  }

  function normalizeGifArray(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    let hasTimestamps = false;
    for (let i = 0; i < list.length; i++) {
      const g = normalizeGifItem(list[i], i);
      if (!g || seen.has(g.url)) continue;
      seen.add(g.url);
      if (typeof g.addedAt === "number") hasTimestamps = true;
      out.push({ gif: g, idx: i });
    }
    if (hasTimestamps) {
      out.sort((a, b) => {
        const ta = typeof a.gif.addedAt === "number" ? a.gif.addedAt : -1;
        const tb = typeof b.gif.addedAt === "number" ? b.gif.addedAt : -1;
        if (tb !== ta) return tb - ta;
        return a.idx - b.idx;
      });
    }
    return out.map((entry) => entry.gif);
  }

  function buildPack(name, rawGifs, options = {}) {
    const gifs = normalizeGifArray(rawGifs);
    if (gifs.length === 0) return null;
    const cleanName = typeof name === "string" && name.trim()
      ? name.trim().slice(0, 60)
      : "Imported Pack";
    let latestAt = Number.isFinite(options.latestAt) ? options.latestAt : null;
    for (const g of gifs) {
      if (typeof g.addedAt === "number" && (latestAt === null || g.addedAt > latestAt)) {
        latestAt = g.addedAt;
      }
    }
    const pack = {
      id: typeof options.id === "string" && options.id.trim() ? options.id.trim() : makeId("pack"),
      name: cleanName,
      source: options.source === "remote" ? "remote" : "local",
      importedAt: Number.isFinite(options.importedAt) ? options.importedAt : Date.now(),
      gifs
    };
    if (latestAt !== null) pack.latestAt = latestAt;
    return pack;
  }

  function looksLikePackObject(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
    return Array.isArray(obj.gifs) || Array.isArray(obj.items) || Array.isArray(obj.urls);
  }

  function getItemPackName(item) {
    if (!item || typeof item !== "object") return "";
    const raw = item.pack ?? item.category ?? item.folder ?? item.group;
    return typeof raw === "string" ? raw.trim() : "";
  }

  function hasPerItemPackField(list) {
    if (!Array.isArray(list)) return false;
    return list.some((entry) => getItemPackName(entry).length > 0);
  }

  function groupItemsByPack(list, fallbackPackName, source, now) {
    const grouped = new Map();
    const defaultName =
      typeof fallbackPackName === "string" && fallbackPackName.trim()
        ? fallbackPackName.trim()
        : "Uncategorized";

    list.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;
      const packName = getItemPackName(entry) || defaultName;
      if (!grouped.has(packName)) grouped.set(packName, []);
      grouped.get(packName).push(entry);
    });

    const out = [];
    let idx = 0;
    grouped.forEach((items, packName) => {
      const pack = buildPack(packName, items, { source, importedAt: now + idx });
      if (pack) out.push(pack);
      idx++;
    });
    return out;
  }

  function parseImportedJson(input, fallbackPackName = "Imported Pack", source = "local") {
    let data = input;
    if (typeof input === "string") {
      try {
        data = JSON.parse(input);
      } catch (err) {
        throw new Error(`Invalid JSON: ${err.message}`);
      }
    }

    if (!data || typeof data !== "object") {
      throw new Error("JSON must be an object or array of packs/GIFs.");
    }

    const packs = [];
    const now = Date.now();

    if (!Array.isArray(data) && Array.isArray(data.packs)) {
      data.packs.forEach((p, idx) => {
        if (!looksLikePackObject(p)) return;
        const list = p.gifs || p.items || p.urls;
        const pack = buildPack(p.name || p.title || `Pack ${idx + 1}`, list, {
          id: p.id,
          source,
          importedAt: now + idx
        });
        if (pack) packs.push(pack);
      });
    } else if (looksLikePackObject(data)) {
      const list = data.gifs || data.items || data.urls;
      if (hasPerItemPackField(list)) {
        packs.push(...groupItemsByPack(list, fallbackPackName, source, now));
      } else {
        const pack = buildPack(data.name || data.title || fallbackPackName, list, {
          id: data.id,
          source,
          importedAt: now
        });
        if (pack) packs.push(pack);
      }
    } else if (Array.isArray(data)) {
      const hasPackObjects = data.some((entry) => looksLikePackObject(entry));
      if (hasPackObjects) {
        data.forEach((p, idx) => {
          if (!looksLikePackObject(p)) return;
          const list = p.gifs || p.items || p.urls;
          const pack = buildPack(p.name || p.title || `Pack ${idx + 1}`, list, {
            id: p.id,
            source,
            importedAt: now + idx
          });
          if (pack) packs.push(pack);
        });
      } else if (hasPerItemPackField(data)) {
        packs.push(...groupItemsByPack(data, fallbackPackName, source, now));
      } else {
        const pack = buildPack(fallbackPackName, data, { source, importedAt: now });
        if (pack) packs.push(pack);
      }
    } else {
      const entries = Object.entries(data);
      entries.forEach(([key, val], idx) => {
        if (Array.isArray(val)) {
          const pack = buildPack(key, val, { source, importedAt: now + idx });
          if (pack) packs.push(pack);
        } else if (looksLikePackObject(val)) {
          const list = val.gifs || val.items || val.urls;
          const pack = buildPack(val.name || key, list, {
            id: val.id,
            source,
            importedAt: now + idx
          });
          if (pack) packs.push(pack);
        }
      });
    }

    if (packs.length === 0) {
      throw new Error("No valid HTTP/HTTPS GIF URLs found in JSON.");
    }

    if (packs.some((p) => typeof p.latestAt === "number")) {
      packs.sort((a, b) => {
        const ta = typeof a.latestAt === "number" ? a.latestAt : -1;
        const tb = typeof b.latestAt === "number" ? b.latestAt : -1;
        return tb - ta;
      });
    }

    return packs;
  }

  function exportPacksJson(packs) {
    const payload = {
      version: 1,
      packs: (packs || []).map((p) => ({
        id: p.id,
        name: p.name,
        gifs: (p.gifs || []).map((g) => ({
          url: g.url,
          preview: g.preview && g.preview !== g.url ? g.preview : undefined,
          title: g.title || undefined,
          addedAt: typeof g.addedAt === "number" ? g.addedAt : undefined
        }))
      }))
    };
    return JSON.stringify(payload, null, 2);
  }

  async function storageGet(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (res) => resolve(res || {}));
    });
  }

  async function storageSet(values) {
    return new Promise((resolve, reject) => {
      chrome.storage.local.set(values, () => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve();
      });
    });
  }

  async function loadAll() {
    const res = await storageGet(Object.values(KEYS));
    return {
      packs: Array.isArray(res[KEYS.PACKS]) ? res[KEYS.PACKS] : [],
      syncUrl: typeof res[KEYS.SYNC_URL] === "string" ? res[KEYS.SYNC_URL] : "",
      lastSync: Number.isFinite(res[KEYS.LAST_SYNC]) ? res[KEYS.LAST_SYNC] : null,
      popupSize: clamp(res[KEYS.POPUP_SIZE], 280, 620, DEFAULTS.popupSize),
      modalSize: clamp(res[KEYS.MODAL_SIZE], 420, 880, DEFAULTS.modalSize),
      popupCols: clamp(res[KEYS.POPUP_COLS], 3, 6, DEFAULTS.popupCols),
      modalCols: clamp(res[KEYS.MODAL_COLS], 3, 6, DEFAULTS.modalCols),
      activePackId: typeof res[KEYS.ACTIVE_PACK] === "string" ? res[KEYS.ACTIVE_PACK] : null
    };
  }

  function hasRuntimeMessaging() {
    return typeof chrome !== "undefined" && Boolean(chrome.runtime && typeof chrome.runtime.sendMessage === "function");
  }

  function sendRuntimeMsg(msg) {
    if (!hasRuntimeMessaging()) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (res) => {
          if (chrome.runtime.lastError) resolve(null);
          else resolve(res || null);
        });
      } catch {
        resolve(null);
      }
    });
  }

  function triggerBackgroundPrecache() {}

  async function savePacks(packs) {
    await storageSet({ [KEYS.PACKS]: packs });
  }

  async function importPacks(rawTextOrObj, fallbackPackName = "Imported Pack") {
    const incoming = parseImportedJson(rawTextOrObj, fallbackPackName, "local");
    const state = await loadAll();
    const existingIds = new Set(state.packs.map((p) => p.id));
    const uniqueIncoming = incoming.map((p) => ({
      ...p,
      id: existingIds.has(p.id) ? makeId("pack") : p.id
    }));
    const nextPacks = [...uniqueIncoming, ...state.packs];
    await storageSet({
      [KEYS.PACKS]: nextPacks,
      [KEYS.ACTIVE_PACK]: uniqueIncoming[0].id
    });
    return { added: uniqueIncoming, packs: nextPacks };
  }

  function extractGistId(raw) {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^[a-f0-9]{20,40}$/i.test(trimmed) || /^\d{5,20}$/.test(trimmed)) {
      return trimmed;
    }
    const slashMatch = trimmed.match(/^[a-z0-9-]+\/([a-f0-9]{20,40}|\d{5,20})$/i);
    if (slashMatch) return slashMatch[1];
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname === "gist.github.com") {
        const parts = parsed.pathname.split("/").filter(Boolean);
        const candidate = parts.length >= 2 ? parts[1] : parts[0];
        if (candidate && (/^[a-f0-9]{20,40}$/i.test(candidate) || /^\d{5,20}$/.test(candidate))) {
          return candidate;
        }
      }
    } catch {}
    return null;
  }

  async function fetchGistPacks(gistId) {
    const apiUrl = `https://api.github.com/gists/${encodeURIComponent(gistId)}`;
    const res = await fetch(apiUrl, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!res.ok) {
      throw new Error(`Gist fetch failed (HTTP ${res.status}). Check that the Gist ID is valid and public.`);
    }
    const gist = await res.json();
    const files = Object.values((gist && gist.files) || {}).filter(Boolean);
    if (!files.length) {
      throw new Error("Gist contains no files.");
    }

    const jsonFiles = files.filter((f) => /\.json$/i.test(f.filename || ""));
    const targetFiles = jsonFiles.length ? jsonFiles : files;
    const remotePacks = [];

    for (const file of targetFiles) {
      let content = typeof file.content === "string" ? file.content : "";
      if ((file.truncated || !content) && file.raw_url) {
        const rawRes = await fetch(file.raw_url, { cache: "no-store" });
        if (!rawRes.ok) {
          throw new Error(`Failed to fetch Gist file "${file.filename}" (HTTP ${rawRes.status}).`);
        }
        content = await rawRes.text();
      }
      const fallbackName =
        (file.filename || "Gist Pack").replace(/\.json$/i, "").trim() || "Gist Pack";
      try {
        const parsed = parseImportedJson(content, fallbackName, "remote");
        remotePacks.push(...parsed);
      } catch (err) {
        if (targetFiles.length === 1) throw err;
      }
    }

    if (!remotePacks.length) {
      throw new Error("No valid GIF pack JSON found in this Gist.");
    }
    return remotePacks;
  }

  async function syncFromUrl(input) {
    const raw = typeof input === "string" ? input.trim() : "";
    const gistId = extractGistId(raw);
    let remotePacks;
    let savedSource;

    if (gistId) {
      remotePacks = await fetchGistPacks(gistId);
      savedSource = gistId;
    } else {
      const cleanUrl = sanitizeHttpUrl(raw);
      if (!cleanUrl) {
        throw new Error("Enter a valid GitHub Gist ID or http(s):// JSON URL.");
      }
      const res = await fetch(cleanUrl, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Sync failed (HTTP ${res.status}).`);
      }
      const text = await res.text();
      remotePacks = parseImportedJson(text, "Synced Pack", "remote");
      savedSource = cleanUrl;
    }

    const state = await loadAll();
    const localPacks = state.packs.filter((p) => p.source !== "remote");
    const nextPacks = [...remotePacks, ...localPacks];
    const now = Date.now();
    const nextActiveId = remotePacks[0]?.id || state.activePackId;
    await storageSet({
      [KEYS.PACKS]: nextPacks,
      [KEYS.SYNC_URL]: savedSource,
      [KEYS.LAST_SYNC]: now,
      [KEYS.ACTIVE_PACK]: nextActiveId
    });
    return { synced: remotePacks, packs: nextPacks, lastSync: now, syncUrl: savedSource };
  }

  async function saveSyncUrl(url) {
    const trimmed = typeof url === "string" ? url.trim() : "";
    await storageSet({ [KEYS.SYNC_URL]: trimmed });
  }

  async function deletePack(packId) {
    const state = await loadAll();
    const nextPacks = state.packs.filter((p) => p.id !== packId);
    const nextActive = state.activePackId === packId ? (nextPacks[0]?.id || null) : state.activePackId;
    await storageSet({
      [KEYS.PACKS]: nextPacks,
      [KEYS.ACTIVE_PACK]: nextActive
    });
    return nextPacks;
  }

  async function renamePack(packId, newName) {
    const clean = typeof newName === "string" ? newName.trim().slice(0, 60) : "";
    if (!clean) return null;
    const state = await loadAll();
    const nextPacks = state.packs.map((p) => (p.id === packId ? { ...p, name: clean } : p));
    await savePacks(nextPacks);
    return nextPacks;
  }

  async function setPopupSize(px) {
    const val = clamp(px, 280, 620, DEFAULTS.popupSize);
    await storageSet({ [KEYS.POPUP_SIZE]: val });
    return val;
  }

  async function setModalSize(px) {
    const val = clamp(px, 420, 880, DEFAULTS.modalSize);
    await storageSet({ [KEYS.MODAL_SIZE]: val });
    return val;
  }

  async function setPopupCols(cols) {
    const val = clamp(cols, 3, 6, DEFAULTS.popupCols);
    await storageSet({ [KEYS.POPUP_COLS]: val });
    return val;
  }

  async function setModalCols(cols) {
    const val = clamp(cols, 3, 6, DEFAULTS.modalCols);
    await storageSet({ [KEYS.MODAL_COLS]: val });
    return val;
  }

  async function setActivePackId(packId) {
    await storageSet({ [KEYS.ACTIVE_PACK]: packId || null });
  }

  function onChange(callback) {
    const listener = (changes, area) => {
      if (area !== "local") return;
      const relevant = Object.values(KEYS).some((k) => k in changes);
      if (relevant) callback(changes);
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  // --- Shared Two-Layer Static + Viewport Animation Controller ---

  const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(?:$|\?)/i;
  const STATIC_IMG_EXT_RE = /\.(png|jpe?g|bmp|ico|svg)(?:$|\?)/i;
  const TENOR_HOST_RE = /^(?:media\d*|c)\.tenor\.com$/;
  const TENOR_ID_RE = /\/[^/]+(?:AAAAC|AAAAd|AAAAM|AAAAe|AAAAF)\//;

  function normalizeTenorUrl(u) {
    const copy = new URL(u.href);
    const host = copy.hostname.toLowerCase();
    if (/^media\d+\.tenor\.com$/.test(host)) {
      copy.hostname = "media.tenor.com";
      if (copy.pathname.startsWith("/m/")) {
        copy.pathname = copy.pathname.slice(2);
      }
    }
    return copy;
  }

  function normalizeGitHubUrl(u) {
    const host = u.hostname.toLowerCase();
    if (host === "github.com") {
      const m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
      if (m) {
        return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
      }
      const rawM = u.pathname.match(/^\/([^/]+)\/([^/]+)\/raw\/(.+)$/);
      if (rawM) {
        return `https://raw.githubusercontent.com/${rawM[1]}/${rawM[2]}/${rawM[3]}`;
      }
    }
    return null;
  }

  function getStaticPreviewInfo(rawUrl) {
    const candidates = [];
    const add = (url) => {
      if (url && !candidates.includes(url)) candidates.push(url);
    };
    let hasDirectStatic = false;

    try {
      const u = new URL(rawUrl);
      const host = u.hostname.toLowerCase();
      const ghRaw = normalizeGitHubUrl(u);

      if (ghRaw) {
        add(ghRaw);
        if (STATIC_IMG_EXT_RE.test(ghRaw)) {
          hasDirectStatic = true;
        }
      } else if (TENOR_HOST_RE.test(host) && TENOR_ID_RE.test(u.pathname)) {
        const base = normalizeTenorUrl(u);
        const pngUrl = new URL(base.href);
        pngUrl.pathname = pngUrl.pathname
          .replace(/(AAAAC|AAAAd|AAAAM|AAAAe|AAAAF)\//, "AAAAF/")
          .replace(/\.(?:gif|webp|mp4|webm)$/i, ".png");
        add(pngUrl.href);

        const altPngUrl = new URL(base.href);
        altPngUrl.pathname = altPngUrl.pathname
          .replace(/(AAAAC|AAAAd|AAAAM|AAAAe|AAAAF)\//, "AAAAe/")
          .replace(/\.(?:gif|webp|mp4|webm)$/i, ".png");
        add(altPngUrl.href);

        const tinyGifUrl = new URL(base.href);
        tinyGifUrl.pathname = tinyGifUrl.pathname
          .replace(/(AAAAC|AAAAd|AAAAM|AAAAe|AAAAF)\//, "AAAAM/")
          .replace(/\.(?:png|webp|mp4|webm)$/i, ".gif");
        add(tinyGifUrl.href);

        hasDirectStatic = true;
      } else if (host.endsWith("giphy.com")) {
        if (/\/(?:giphy|200w?|100w?|giphy-downsized(?:_large|_medium|_s)?)\.(?:gif|webp)$/i.test(u.pathname)) {
          const staticUrl = new URL(u.href);
          staticUrl.pathname = staticUrl.pathname.replace(
            /\/(?:giphy|200w?|100w?|giphy-downsized(?:_large|_medium|_s)?)\.(?:gif|webp)$/i,
            "/200w_s.gif"
          );
          add(staticUrl.href);
          hasDirectStatic = true;
        } else if (host === "i.giphy.com") {
          const directMatch = u.pathname.match(/^\/([A-Za-z0-9]+)\.(?:gif|webp)$/i);
          if (directMatch) {
            const staticUrl = new URL(u.href);
            staticUrl.pathname = `/media/${directMatch[1]}/200w_s.gif`;
            add(staticUrl.href);
            hasDirectStatic = true;
          }
        }
      } else if (
        (host === "cdn.discordapp.com" || host === "media.discordapp.net") &&
        u.pathname.startsWith("/attachments/") &&
        !VIDEO_EXT_RE.test(u.pathname)
      ) {
        const webpUrl = new URL(u.href);
        webpUrl.hostname = "media.discordapp.net";
        webpUrl.searchParams.delete("animated");
        webpUrl.searchParams.set("format", "webp");
        webpUrl.searchParams.set("width", "160");
        webpUrl.searchParams.set("height", "120");
        add(webpUrl.href);
        hasDirectStatic = true;
      } else if (
        (host === "cdn.discordapp.com" || host === "media.discordapp.net") &&
        (u.pathname.startsWith("/stickers/") || u.pathname.startsWith("/emojis/"))
      ) {
        const targetSize = u.pathname.startsWith("/emojis/") ? 64 : 96;
        const staticSticker = new URL(u.href);
        staticSticker.hostname = "media.discordapp.net";
        staticSticker.searchParams.set("size", String(targetSize));
        staticSticker.searchParams.set("passthrough", "false");
        add(staticSticker.href);

        const sizedOnly = new URL(u.href);
        sizedOnly.hostname = "media.discordapp.net";
        sizedOnly.searchParams.set("size", String(targetSize));
        sizedOnly.searchParams.delete("passthrough");
        add(sizedOnly.href);
        hasDirectStatic = true;
      } else if (host === "i.imgur.com" || host === "imgur.com") {
        const imgurMatch = u.pathname.match(/^\/([A-Za-z0-9]{5,8})\.(?:gifv|gif|webp|png|jpe?g)$/i);
        if (imgurMatch) {
          add(`https://i.imgur.com/${imgurMatch[1]}t.jpg`);
          add(`https://i.imgur.com/${imgurMatch[1]}.gif`);
          hasDirectStatic = true;
        }
      } else if (STATIC_IMG_EXT_RE.test(u.pathname)) {
        hasDirectStatic = true;
      }
    } catch {}

    add(rawUrl);
    return { candidates, hasDirectStatic };
  }

  function getStaticPreviewUrl(rawUrl) {
    return getStaticPreviewInfo(rawUrl).candidates[0] || rawUrl;
  }

  function getAnimatedPreviewUrl(rawUrl) {
    try {
      const u = new URL(rawUrl);
      const host = u.hostname.toLowerCase();
      const ghRaw = normalizeGitHubUrl(u);
      if (ghRaw) return ghRaw;

      if (TENOR_HOST_RE.test(host) && TENOR_ID_RE.test(u.pathname)) {
        const anim = normalizeTenorUrl(u);
        anim.pathname = anim.pathname
          .replace(/(AAAAC|AAAAd|AAAAM|AAAAe|AAAAF)\//, "AAAAM/")
          .replace(/\.(?:png|webp|mp4|webm)$/i, ".gif");
        return anim.href;
      }

      if (host.endsWith("giphy.com")) {
        if (/\/(?:giphy|200w?|100w?|giphy-downsized(?:_large|_medium|_s)?)\.(?:gif|webp)$/i.test(u.pathname)) {
          u.pathname = u.pathname.replace(
            /\/(?:giphy|200w?|100w?|giphy-downsized(?:_large|_medium|_s)?)\.(?:gif|webp)$/i,
            "/200w.gif"
          );
          return u.href;
        }
        if (host === "i.giphy.com") {
          const directMatch = u.pathname.match(/^\/([A-Za-z0-9]+)\.(?:gif|webp)$/i);
          if (directMatch) {
            u.pathname = `/media/${directMatch[1]}/200w.gif`;
            return u.href;
          }
        }
      }

      if (
        (host === "cdn.discordapp.com" || host === "media.discordapp.net") &&
        u.pathname.startsWith("/attachments/") &&
        !VIDEO_EXT_RE.test(u.pathname)
      ) {
        u.hostname = "media.discordapp.net";
        u.searchParams.set("format", "webp");
        u.searchParams.set("animated", "true");
        u.searchParams.set("width", "160");
        u.searchParams.set("height", "120");
        return u.href;
      }

      if (
        (host === "cdn.discordapp.com" || host === "media.discordapp.net") &&
        (u.pathname.startsWith("/stickers/") || u.pathname.startsWith("/emojis/"))
      ) {
        const targetSize = u.pathname.startsWith("/emojis/") ? 64 : 160;
        u.hostname = "media.discordapp.net";
        u.searchParams.delete("passthrough");
        u.searchParams.set("size", String(targetSize));
        return u.href;
      }

      if (host === "i.imgur.com" || host === "imgur.com") {
        const imgurMatch = u.pathname.match(/^\/([A-Za-z0-9]{5,8})\.gifv$/i);
        if (imgurMatch) {
          return `https://i.imgur.com/${imgurMatch[1]}.gif`;
        }
      }
    } catch {}
    return rawUrl;
  }

  function getThumbCacheKey(rawUrl) {
    try {
      const u = new URL(rawUrl);
      const host = u.hostname.toLowerCase();
      if ((host === "cdn.discordapp.com" || host === "media.discordapp.net") && u.pathname.startsWith("/attachments/")) {
        return `dc:${u.pathname}`;
      }
    } catch {}
    return rawUrl;
  }

  const THUMB_DB_NAME = "dvm_gif_thumb_cache_v2";
  const THUMB_STORE_NAME = "thumbs";
  const MAX_MEM_THUMBS = 800;
  const MAX_RESOLVED_URLS = 1000;

  const memThumbMap = new Map();
  const resolvedFallbackMap = new Map();
  const failedAnimUrls = new Set();
  const activeThumbWaiters = new Map();
  let localExtIdbPromise = null;

  function isExtensionOrigin() {
    return typeof location !== "undefined" && location.protocol === "chrome-extension:";
  }

  function openLocalExtDb() {
    if (!isExtensionOrigin() || typeof indexedDB === "undefined") return Promise.resolve(null);
    if (localExtIdbPromise) return localExtIdbPromise;
    localExtIdbPromise = new Promise((resolve) => {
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
    return localExtIdbPromise;
  }

  async function localExtIdbGetBatch(keys) {
    const out = new Map();
    if (!keys.length) return out;
    const db = await openLocalExtDb();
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

  function getMemThumb(cacheKey) {
    const val = memThumbMap.get(cacheKey);
    if (!val) return null;
    memThumbMap.delete(cacheKey);
    memThumbMap.set(cacheKey, val);
    return val;
  }

  function setMemThumb(cacheKey, dataUrl) {
    if (!dataUrl) return;
    memThumbMap.delete(cacheKey);
    while (memThumbMap.size >= MAX_MEM_THUMBS) {
      const oldest = memThumbMap.keys().next().value;
      memThumbMap.delete(oldest);
    }
    memThumbMap.set(cacheKey, dataUrl);
  }

  function getResolvedFallback(cacheKey) {
    const val = resolvedFallbackMap.get(cacheKey);
    if (!val) return null;
    resolvedFallbackMap.delete(cacheKey);
    resolvedFallbackMap.set(cacheKey, val);
    return val;
  }

  function setResolvedFallback(cacheKey, url) {
    if (!url) return;
    resolvedFallbackMap.delete(cacheKey);
    while (resolvedFallbackMap.size >= MAX_RESOLVED_URLS) {
      const oldest = resolvedFallbackMap.keys().next().value;
      resolvedFallbackMap.delete(oldest);
    }
    resolvedFallbackMap.set(cacheKey, url);
  }

  async function fetchCachedThumbBatch(keys) {
    if (!keys.length) return new Map();
    if (isExtensionOrigin()) {
      return await localExtIdbGetBatch(keys);
    }
    if (hasRuntimeMessaging()) {
      const res = await sendRuntimeMsg({ action: "GET_CACHED_THUMBS", keys });
      const out = new Map();
      if (res?.thumbs) {
        for (const [k, v] of Object.entries(res.thumbs)) {
          if (v) out.set(k, v);
        }
      }
      return out;
    }
    return new Map();
  }

  function releaseMemoryThumbs() {
    memThumbMap.clear();
    resolvedFallbackMap.clear();
  }

  function createViewportGifController(scrollRoot, targetGrid, options = {}) {
    const thumbClassName = options.thumbClassName || "dvm-gif-thumb";
    const animClassName = options.animClassName || options.imgClassName || "dvm-gif-anim";
    const maxConcurrent = 16;
    const maxLoadedDom = clamp(Math.max(options.maxLoadedDom ?? 200, 200), 120, 300, 200);
    const getCols = typeof options.colsGetter === "function" ? options.colsGetter : () => 5;
    const getMaxAnimatedDom = () => clamp(Math.max(options.maxAnimatedDom ?? 24, getCols() * 6), 12, 42, 30);
    const zoneRootMargin = "140px 0px";

    let zoneObserver = null;
    let viewportObserver = null;
    let resizeObserver = null;
    let generation = 0;
    let activeNetCount = 0;
    let isScrolling = false;
    let scrollIdleTimer = null;
    let rafSweepId = null;
    let listenersAttached = false;

    const cardStates = new WeakMap();
    const pendingQueue = [];
    const loadedOrder = [];
    const idbBatchPending = new Map();
    let idbBatchTimer = null;

    function getState(card) {
      let st = cardStates.get(card);
      if (!st) {
        st = {
          status: "idle",
          inZone: false,
          inViewport: false,
          cancelStatic: null,
          loadedStaticUrl: null,
          animReady: false
        };
        cardStates.set(card, st);
      }
      return st;
    }

    function attachThumbElement(card, srcUrl) {
      card.classList.remove("is-loading", "is-error");
      const st = getState(card);
      st.loadedStaticUrl = srcUrl;

      const existing = card.querySelector(`img.${thumbClassName}`);
      if (existing) {
        if (existing.getAttribute("src") === srcUrl || existing.src === srcUrl) return existing;
        existing.onload = null;
        existing.onerror = null;
        existing.remove();
      }
      const img = document.createElement("img");
      img.className = thumbClassName;
      img.alt = card.dataset.gifAlt || "GIF";
      img.decoding = "async";
      img.loading = "eager";
      img.referrerPolicy = "no-referrer";
      img.draggable = false;
      img.src = srcUrl;
      card.insertBefore(img, card.firstChild);
      return img;
    }

    function removeAnimElement(card) {
      const animImg = card.querySelector(`img.${animClassName}`);
      if (animImg) {
        animImg.onload = null;
        animImg.onerror = null;
        animImg.removeAttribute("src");
        animImg.remove();
      }
      const st = getState(card);
      st.animReady = false;
    }

    function attachAnimElement(card) {
      const rawSrc = card.dataset.gifSrc;
      if (!rawSrc) return;
      const st = getState(card);
      if (!st.inViewport || st.status !== "loaded") return;

      let animUrl = getAnimatedPreviewUrl(rawSrc);
      if (failedAnimUrls.has(animUrl)) {
        animUrl = rawSrc;
      }

      if (!animUrl || animUrl === st.loadedStaticUrl) return;

      const existing = card.querySelector(`img.${animClassName}`);
      if (existing) {
        if (existing.getAttribute("src") === animUrl || existing.src === animUrl) return;
        existing.onload = null;
        existing.onerror = null;
        existing.remove();
      }

      const img = document.createElement("img");
      img.className = animClassName;
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      img.decoding = "async";
      img.loading = "eager";
      img.referrerPolicy = "no-referrer";
      img.draggable = false;

      const markReady = () => {
        if (!card.isConnected || !st.inViewport || !img.isConnected) return;
        st.animReady = true;
        img.classList.add("ready");
      };

      img.onload = () => {
        img.onload = null;
        markReady();
      };
      img.onerror = () => {
        img.onerror = null;
        if (animUrl !== rawSrc) {
          failedAnimUrls.add(animUrl);
          if (card.isConnected && st.inViewport && img.isConnected && rawSrc !== st.loadedStaticUrl) {
            animUrl = rawSrc;
            img.src = rawSrc;
            return;
          }
        }
        img.removeAttribute("src");
        img.remove();
      };

      img.src = animUrl;
      const thumbEl = card.querySelector(`img.${thumbClassName}`);
      if (thumbEl && thumbEl.nextSibling) {
        card.insertBefore(img, thumbEl.nextSibling);
      } else {
        card.insertBefore(img, card.firstChild);
      }

      if (img.complete && img.naturalWidth > 0) {
        markReady();
      }
    }

    function syncViewportAnimations() {
      if (isScrolling || !targetGrid) return;

      const maxAnim = getMaxAnimatedDom();
      let activeCount = 0;

      const children = targetGrid.children;
      for (let i = 0; i < children.length; i++) {
        const card = children[i];
        if (!card.dataset || card.dataset.dvmSentinel) continue;
        const st = getState(card);
        if (!st.inViewport) {
          removeAnimElement(card);
          continue;
        }
        if (st.status === "loaded" && activeCount < maxAnim) {
          attachAnimElement(card);
          activeCount++;
        } else if (activeCount >= maxAnim) {
          removeAnimElement(card);
        }
      }
    }

    function sweepVisibleCards() {
      if (!scrollRoot || !targetGrid) return;
      const rootRect = scrollRoot.getBoundingClientRect();
      if (!rootRect.height || !rootRect.width) return;

      const zoneMargin = 140;
      const topLimit = rootRect.top - zoneMargin;
      const bottomLimit = rootRect.bottom + zoneMargin;

      const children = targetGrid.children;
      for (let i = 0; i < children.length; i++) {
        const card = children[i];
        if (!card.dataset || card.dataset.dvmSentinel || !card.dataset.gifSrc) continue;
        const rect = card.getBoundingClientRect();
        if (rect.height === 0 && rect.width === 0) continue;

        const inZone = rect.bottom >= topLimit && rect.top <= bottomLimit;
        const inView = rect.bottom > rootRect.top && rect.top < rootRect.bottom;
        const st = getState(card);

        if (!inView) {
          st.inViewport = false;
          removeAnimElement(card);
        } else {
          st.inViewport = true;
        }

        if (inZone) {
          st.inZone = true;
          if (st.status === "idle" || st.status === "evicted") {
            scheduleCard(card, inView);
          } else if (st.status === "queued" && inView) {
            const qItem = pendingQueue.find((it) => it.card === card);
            if (qItem) qItem.priority = 0;
          }
        } else {
          st.inZone = false;
          if (st.status === "cache" || st.status === "queued" || st.status === "loading") {
            abortCardLoad(card);
          }
        }
      }

      if (!isScrolling) {
        syncViewportAnimations();
      }
    }

    function scheduleRafSweep() {
      if (rafSweepId !== null) return;
      rafSweepId = requestAnimationFrame(() => {
        rafSweepId = null;
        sweepVisibleCards();
      });
    }

    function onRootScroll() {
      isScrolling = true;
      clearTimeout(scrollIdleTimer);
      scrollIdleTimer = setTimeout(() => {
        isScrolling = false;
        sweepVisibleCards();
      }, 45);
    }

    function ensureListeners() {
      if (listenersAttached || !scrollRoot) return;
      listenersAttached = true;
      scrollRoot.addEventListener("scroll", onRootScroll, { passive: true });
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(() => scheduleRafSweep());
        resizeObserver.observe(scrollRoot);
      }
    }

    function evictExcessOffscreen(cap = maxLoadedDom) {
      while (loadedOrder.length > cap) {
        const candidateIdx = loadedOrder.findIndex((c) => {
          const st = getState(c);
          return !st.inZone && !st.inViewport;
        });
        if (candidateIdx < 0) break;
        const [evictCard] = loadedOrder.splice(candidateIdx, 1);
        const evictSt = getState(evictCard);
        evictSt.status = "evicted";
        evictSt.loadedStaticUrl = null;
        removeAnimElement(evictCard);
        const img = evictCard.querySelector(`img.${thumbClassName}`);
        if (img) {
          img.onload = null;
          img.onerror = null;
          img.removeAttribute("src");
          img.remove();
        }
      }
    }

    function recordLoaded(card) {
      const idx = loadedOrder.indexOf(card);
      if (idx >= 0) loadedOrder.splice(idx, 1);
      loadedOrder.push(card);
      evictExcessOffscreen(maxLoadedDom);
      if (getState(card).inViewport && !isScrolling) {
        attachAnimElement(card);
      }
    }

    function removeFromQueue(card) {
      for (let i = pendingQueue.length - 1; i >= 0; i--) {
        if (pendingQueue[i].card === card) {
          pendingQueue.splice(i, 1);
        }
      }
    }

    function abortCardLoad(card) {
      const st = getState(card);
      removeFromQueue(card);
      if (st.cancelStatic) {
        try { st.cancelStatic(); } catch {}
        st.cancelStatic = null;
      }
      if (st.status === "cache" || st.status === "queued" || st.status === "loading") {
        st.status = "idle";
        card.classList.remove("is-loading");
      }
    }

    function loadStaticViaImgTag(card, st, candidates, hasDirectStatic, cacheKey, gen) {
      return new Promise((resolve) => {
        if (gen !== generation || !card.isConnected || !st.inZone) {
          if (st.status === "loading") st.status = "idle";
          card.classList.remove("is-loading");
          resolve();
          return;
        }
        let settled = false;
        let idx = 0;
        let timer = null;
        let currentUrl = candidates[0];
        const img = attachThumbElement(card, currentUrl);

        const finish = (ok, aborted = false, timedOut = false) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          img.onload = null;
          img.onerror = null;
          st.cancelStatic = null;
          card.classList.remove("is-loading");

          if (aborted) {
            img.removeAttribute("src");
            img.remove();
            st.loadedStaticUrl = null;
            if (st.status === "loading") st.status = "idle";
          } else if (gen === generation && card.isConnected) {
            if (ok) {
              st.status = "loaded";
              setResolvedFallback(cacheKey, currentUrl);
              recordLoaded(card);
            } else if (timedOut) {
              img.removeAttribute("src");
              img.remove();
              st.loadedStaticUrl = null;
              st.status = "idle";
            } else {
              st.status = "error";
              st.loadedStaticUrl = null;
              card.classList.add("is-error");
              img.removeAttribute("src");
              img.remove();
            }
          }
          resolve();
        };

        const armTimer = () => {
          clearTimeout(timer);
          const isLast = idx >= candidates.length - 1;
          const ms = isLast ? (hasDirectStatic ? 8000 : 15000) : 4500;
          timer = setTimeout(() => {
            const ok = Boolean(img.complete && img.naturalWidth > 0);
            if (ok) {
              finish(true, false, false);
              return;
            }
            if (idx + 1 < candidates.length && gen === generation && card.isConnected && st.inZone) {
              idx++;
              currentUrl = candidates[idx];
              img.src = currentUrl;
              armTimer();
              return;
            }
            finish(false, false, true);
          }, ms);
        };

        st.cancelStatic = () => finish(false, true, false);

        img.onload = () => finish(true, false, false);
        img.onerror = () => {
          if (idx + 1 < candidates.length && gen === generation && card.isConnected && st.inZone) {
            idx++;
            currentUrl = candidates[idx];
            img.src = currentUrl;
            armTimer();
            return;
          }
          finish(false, false, false);
        };

        armTimer();
        if (img.complete && img.naturalWidth > 0) {
          finish(true, false, false);
        }
      });
    }

    async function processNetworkCard(card, gen) {
      const st = getState(card);
      if (gen !== generation || !card.isConnected || !st.inZone) {
        st.status = "idle";
        card.classList.remove("is-loading");
        return;
      }

      const rawSrc = card.dataset.gifSrc;
      if (!rawSrc) {
        st.status = "idle";
        return;
      }

      const cacheKey = getThumbCacheKey(rawSrc);
      const memHit = getMemThumb(cacheKey);
      if (memHit) {
        attachThumbElement(card, memHit);
        st.status = "loaded";
        recordLoaded(card);
        return;
      }

      const fbHit = getResolvedFallback(cacheKey);
      if (fbHit) {
        attachThumbElement(card, fbHit);
        st.status = "loaded";
        recordLoaded(card);
        return;
      }

      st.status = "loading";
      card.classList.add("is-loading");

      const { candidates, hasDirectStatic } = getStaticPreviewInfo(rawSrc);

      // Fast path for CDN thumbnail URLs and static images (0 IPC overhead)
      if (hasDirectStatic) {
        await loadStaticViaImgTag(card, st, candidates, true, cacheKey, gen);
        return;
      }

      // Raw GIFs (e.g., raw.githubusercontent.com): stream ONLY Frame 1 via background worker (~95% less network)
      if (hasRuntimeMessaging()) {
        const waiterToken = Symbol("thumbWaiter");
        let waiters = activeThumbWaiters.get(cacheKey);
        if (!waiters) {
          waiters = new Set();
          activeThumbWaiters.set(cacheKey, waiters);
        }
        waiters.add(waiterToken);

        let cancelled = false;
        st.cancelStatic = () => {
          cancelled = true;
          const set = activeThumbWaiters.get(cacheKey);
          if (set) {
            set.delete(waiterToken);
            if (set.size === 0) {
              activeThumbWaiters.delete(cacheKey);
              sendRuntimeMsg({ action: "CANCEL_THUMB_FETCH", cacheKey });
            }
          }
        };

        const res = await sendRuntimeMsg({
          action: "FETCH_THUMB_PRIORITY",
          cacheKey,
          rawUrl: candidates[0] || rawSrc
        });

        const set = activeThumbWaiters.get(cacheKey);
        if (set) {
          set.delete(waiterToken);
          if (set.size === 0) activeThumbWaiters.delete(cacheKey);
        }
        st.cancelStatic = null;

        if (cancelled || gen !== generation || !card.isConnected || !st.inZone) {
          if (st.status === "loading") st.status = "idle";
          card.classList.remove("is-loading");
          return;
        }

        if (res?.ok && res.dataUrl) {
          setMemThumb(cacheKey, res.dataUrl);
          attachThumbElement(card, res.dataUrl);
          st.status = "loaded";
          recordLoaded(card);
          return;
        }
      }

      await loadStaticViaImgTag(card, st, candidates, false, cacheKey, gen);
    }

    function pumpQueue() {
      while (activeNetCount < maxConcurrent && pendingQueue.length > 0) {
        let bestIdx = 0;
        if (pendingQueue[0].priority > 0) {
          const p0Idx = pendingQueue.findIndex((item) => item.priority === 0);
          if (p0Idx >= 0) bestIdx = p0Idx;
        }
        const item = pendingQueue.splice(bestIdx, 1)[0];
        if (!item || item.gen !== generation || !item.card.isConnected) continue;
        const st = getState(item.card);
        if (!st.inZone) {
          st.status = "idle";
          item.card.classList.remove("is-loading");
          continue;
        }

        activeNetCount++;
        processNetworkCard(item.card, item.gen).finally(() => {
          activeNetCount = Math.max(0, activeNetCount - 1);
          pumpQueue();
        });
      }
    }

    function flushCacheBatch(myGen) {
      idbBatchTimer = null;
      if (myGen !== generation || idbBatchPending.size === 0) {
        idbBatchPending.clear();
        return;
      }

      const entries = Array.from(idbBatchPending.entries());
      idbBatchPending.clear();
      const keys = entries.map(([k]) => k);

      fetchCachedThumbBatch(keys).then((hits) => {
        if (myGen !== generation) return;
        let queuedAny = false;
        for (const [cacheKey, cards] of entries) {
          const dataUrl = hits.get(cacheKey);
          if (dataUrl) setMemThumb(cacheKey, dataUrl);

          for (const card of cards) {
            if (!card.isConnected) continue;
            const st = getState(card);
            if (!st.inZone) {
              if (st.status === "cache") st.status = "idle";
              continue;
            }
            if (st.status === "loaded" || st.status === "loading" || st.status === "queued") continue;

            if (dataUrl) {
              attachThumbElement(card, dataUrl);
              st.status = "loaded";
              recordLoaded(card);
            } else {
              st.status = "queued";
              pendingQueue.push({
                card,
                gen: myGen,
                priority: st.inViewport ? 0 : 1
              });
              queuedAny = true;
            }
          }
        }
        if (queuedAny) pumpQueue();
      });
    }

    function scheduleCard(card, isVisible) {
      const st = getState(card);
      st.inZone = true;
      if (isVisible) st.inViewport = true;

      if (st.status === "loaded" || st.status === "loading" || st.status === "error") {
        if (st.status === "loaded" && st.inViewport && !isScrolling) {
          attachAnimElement(card);
        }
        return;
      }

      const rawSrc = card.dataset.gifSrc;
      if (!rawSrc) return;

      const cacheKey = getThumbCacheKey(rawSrc);

      const memHit = getMemThumb(cacheKey);
      if (memHit) {
        attachThumbElement(card, memHit);
        st.status = "loaded";
        recordLoaded(card);
        return;
      }

      const fbHit = getResolvedFallback(cacheKey);
      if (fbHit) {
        attachThumbElement(card, fbHit);
        st.status = "loaded";
        recordLoaded(card);
        return;
      }

      if (st.status === "queued") {
        if (isVisible) {
          const qItem = pendingQueue.find((it) => it.card === card);
          if (qItem) qItem.priority = 0;
        }
        return;
      }

      if (st.status === "cache") return;

      st.status = "cache";
      if (!idbBatchPending.has(cacheKey)) {
        idbBatchPending.set(cacheKey, []);
      }
      idbBatchPending.get(cacheKey).push(card);

      if (!idbBatchTimer) {
        const myGen = generation;
        idbBatchTimer = Promise.resolve().then(() => flushCacheBatch(myGen));
      }
    }

    function observeCard(card) {
      if (!card || !card.classList || card.dataset.dvmSentinel) return;
      if (zoneObserver) zoneObserver.observe(card);
      if (viewportObserver) viewportObserver.observe(card);
    }

    function observeAll() {
      if (zoneObserver) {
        zoneObserver.disconnect();
        zoneObserver = null;
      }
      if (viewportObserver) {
        viewportObserver.disconnect();
        viewportObserver = null;
      }
      ensureListeners();
      isScrolling = false;

      const cards = targetGrid.children;
      if (!cards.length) return;

      if ((scrollRoot?.scrollTop || 0) < 32) {
        const cols = getCols();
        const immediateCount = Math.min(cards.length, cols * 6);
        for (let i = 0; i < immediateCount; i++) {
          const c = cards[i];
          if (!c.dataset.dvmSentinel) {
            scheduleCard(c, true);
          }
        }
      }

      zoneObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const card = entry.target;
            if (card.dataset.dvmSentinel) continue;
            const st = getState(card);
            if (entry.isIntersecting) {
              scheduleCard(card, st.inViewport);
            } else {
              st.inZone = false;
              st.inViewport = false;
              removeAnimElement(card);
              if (st.status === "cache" || st.status === "queued" || st.status === "loading") {
                abortCardLoad(card);
              }
            }
          }
        },
        { root: scrollRoot, rootMargin: zoneRootMargin, threshold: 0 }
      );

      viewportObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const card = entry.target;
            if (card.dataset.dvmSentinel) continue;
            const st = getState(card);
            if (entry.isIntersecting) {
              st.inViewport = true;
              if (st.status === "loaded" && !isScrolling) {
                attachAnimElement(card);
              } else {
                scheduleCard(card, true);
              }
            } else {
              st.inViewport = false;
              removeAnimElement(card);
            }
          }
        },
        { root: scrollRoot, rootMargin: "0px", threshold: 0.01 }
      );

      for (const card of cards) {
        if (!card.dataset.dvmSentinel) {
          zoneObserver.observe(card);
          viewportObserver.observe(card);
        }
      }

      scheduleRafSweep();
    }

    function pauseLoading() {
      generation++;
      clearTimeout(scrollIdleTimer);
      if (rafSweepId !== null) {
        cancelAnimationFrame(rafSweepId);
        rafSweepId = null;
      }
      isScrolling = false;
      if (zoneObserver) {
        zoneObserver.disconnect();
        zoneObserver = null;
      }
      if (viewportObserver) {
        viewportObserver.disconnect();
        viewportObserver = null;
      }
      idbBatchPending.clear();
      idbBatchTimer = null;
      pendingQueue.length = 0;
      for (const card of Array.from(targetGrid.children)) {
        if (card.dataset.dvmSentinel) continue;
        const st = getState(card);
        st.inZone = false;
        st.inViewport = false;
        removeAnimElement(card);
        if (st.status === "cache" || st.status === "queued" || st.status === "loading") {
          abortCardLoad(card);
        }
      }
      evictExcessOffscreen(Math.min(maxLoadedDom, 80));
    }

    function releaseAll() {
      generation++;
      clearTimeout(scrollIdleTimer);
      if (rafSweepId !== null) {
        cancelAnimationFrame(rafSweepId);
        rafSweepId = null;
      }
      isScrolling = false;
      if (zoneObserver) {
        zoneObserver.disconnect();
        zoneObserver = null;
      }
      if (viewportObserver) {
        viewportObserver.disconnect();
        viewportObserver = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (listenersAttached) {
        listenersAttached = false;
        if (scrollRoot) {
          scrollRoot.removeEventListener("scroll", onRootScroll);
        }
      }
      idbBatchPending.clear();
      idbBatchTimer = null;
      pendingQueue.length = 0;
      for (const card of Array.from(targetGrid.children)) {
        if (card.dataset.dvmSentinel) continue;
        abortCardLoad(card);
        const st = getState(card);
        st.inZone = false;
        st.inViewport = false;
        st.status = "idle";
        st.loadedStaticUrl = null;
        card.classList.remove("is-loading", "is-error");
        removeAnimElement(card);
        const img = card.querySelector(`img.${thumbClassName}`);
        if (img) {
          img.onload = null;
          img.onerror = null;
          img.removeAttribute("src");
          img.remove();
        }
      }
      loadedOrder.length = 0;
    }

    return { observeAll, observeCard, pauseLoading, releaseAll };
  }

  window.DvmGifStore = {
    KEYS,
    DEFAULTS,
    loadAll,
    savePacks,
    importPacks,
    syncFromUrl,
    saveSyncUrl,
    deletePack,
    renamePack,
    exportPacksJson,
    parseImportedJson,
    setPopupSize,
    setModalSize,
    setPopupCols,
    setModalCols,
    setActivePackId,
    onChange,
    getLightweightPreviewUrl: getStaticPreviewUrl,
    getStaticPreviewUrl,
    getAnimatedPreviewUrl,
    triggerBackgroundPrecache,
    createViewportGifController,
    releaseMemoryThumbs
  };
})();