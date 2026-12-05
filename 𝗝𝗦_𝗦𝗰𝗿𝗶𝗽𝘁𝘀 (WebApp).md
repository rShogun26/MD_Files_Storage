> **VS Code Tip:** Press **`Alt + Z`** to toggle Word Wrap off, **`Ctrl + K` → `Ctrl + 5`** to collapse all script blocks, and **`Ctrl + Shift + O`** to jump quickly between headings while browsing.


## 1. Discord Asset Management & Automation Suite

A clean collection of browser console scripts and bookmarklets to extract, refresh, manage, and batch-clean Discord custom emojis, favorite GIFs/WebPs, and GitHub-hosted GIF links.

> **Quick Note on Permanent GIFs:** Files uploaded directly to a Discord channel use signed `cdn.discordapp.com` links (`ex=` / `is=` / `hm=`) that expire after ~24 hours and break if the message/server is deleted. For permanent links, store your `.gif` / `.webp` files in a **Public GitHub repository** and extract their raw URLs with **Tool 6**.

---

### Tool 1: Discord Favorite GIFs to JSON Exporter

Extracts and exports your Discord Favorite GIFs into a clean, standalone JSON file containing only high-resolution `src` URLs. Automatically parses Discord's internal cache / React Fiber / Settings Protobuf, auto-refreshes expiring CDN attachment links via Discord's API, and upgrades compressed `.mp4` previews (Tenor, Giphy, Imgur) to full-quality `.gif` links.

#### How to Use:
1. Open [Discord Web](https://discord.com/app) in your browser and log in.
2. Press `Ctrl + Shift + I` (or `Cmd + Option + I` on macOS) and switch to the **Console** tab.
3. If prompted by Discord, type `allow pasting` and press Enter.
4. Paste the script below and hit Enter. The high-quality `.json` file will download automatically.

#### Script (`discord-fav-gifs-exporter.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * Discord Favorite GIF High-Quality `src` JSON Exporter (v5 - JSON Only)
 * Automatically detects all Favorite GIFs, refreshes expiring Discord CDN links,
 * upgrades .mp4 links to Full-HD .gif links, and exports ONLY the `src` URLs to JSON.
 */
(async function ExportDiscordFavoriteGifSrcsOnly() {
    console.log("%c[GIF JSON Exporter] Extracting Favorite GIFs...", "color:#5865F2;font-weight:bold;font-size:14px;");

    // =========================================================================
    // 1. EXTRACT WEBPACK/RSPACK MODULE CACHE & DISCORD INTERNALS
    // =========================================================================
    function isGifMap(obj) {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
        const keys = Object.keys(obj);
        if (keys.length === 0) return false;
        const first = obj[keys[0]];
        return (
            first &&
            typeof first === "object" &&
            typeof first.src === "string" &&
            (typeof first.width === "number" || typeof first.height === "number") &&
            ("order" in first || "format" in first)
        );
    }

    function getDiscordInternals() {
        let wpRequire = null;
        const chunkGlobal = window.webpackChunkdiscord_app;

        if (Array.isArray(chunkGlobal)) {
            const chunkId = "_dgd_" + Date.now();
            chunkGlobal.push([[chunkId], {}, (req) => { wpRequire = req; }]);
            chunkGlobal.pop();
        }

        let moduleCache = wpRequire?.c || null;
        if (wpRequire && !moduleCache) {
            const probeId = "__dgd_probe_" + Math.random().toString(36).slice(2);
            try {
                Object.defineProperty(Object.prototype, probeId, {
                    configurable: true,
                    get() {
                        delete Object.prototype[probeId];
                        moduleCache = this;
                        return { exports: {} };
                    }
                });
                wpRequire(probeId);
            } catch {} finally {
                delete Object.prototype[probeId];
            }
        }

        let protoStore = null;
        let token = null;
        let restApi = null;
        let foundGifsMap = null;
        const visited = new WeakSet();

        function searchForGifMap(obj, depth = 0) {
            if (!obj || typeof obj !== "object" || depth > 3 || visited.has(obj)) return;
            visited.add(obj);

            if (isGifMap(obj)) {
                if (!foundGifsMap || Object.keys(obj).length > Object.keys(foundGifsMap).length) {
                    foundGifsMap = obj;
                }
                return;
            }
            if (obj.favoriteGifs?.gifs && isGifMap(obj.favoriteGifs.gifs)) {
                foundGifsMap = obj.favoriteGifs.gifs;
                return;
            }
            if (depth < 3) {
                for (const k of Object.keys(obj)) {
                    if (k === "window" || k === "document" || k === "prototype") continue;
                    try {
                        const child = obj[k];
                        if (child && typeof child === "object") searchForGifMap(child, depth + 1);
                    } catch {}
                }
            }
        }

        function inspectCandidate(item) {
            if (!item || (typeof item !== "object" && typeof item !== "function")) return;

            try {
                if ("frecencyWithoutFetchingLatest" in item) {
                    protoStore = item;
                    const gifs = item.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs;
                    if (isGifMap(gifs)) foundGifsMap = gifs;
                }
            } catch {}

            try { searchForGifMap(item, 0); } catch {}

            try {
                if (!token && typeof item.getToken === "function") {
                    const t = item.getToken();
                    if (typeof t === "string" && t.length > 20) token = t;
                }
            } catch {}

            try {
                if (
                    !restApi &&
                    typeof item.get === "function" &&
                    typeof item.post === "function" &&
                    typeof item.put === "function" &&
                    typeof item.patch === "function"
                ) {
                    restApi = item;
                }
            } catch {}
        }

        function inspectModuleExports(exp) {
            if (!exp) return;
            inspectCandidate(exp);
            if (typeof exp === "object" || typeof exp === "function") {
                try {
                    for (const key of Reflect.ownKeys(exp)) {
                        if (key === "length" || key === "prototype" || key === "name" || key === "arguments" || key === "caller") continue;
                        try { inspectCandidate(exp[key]); } catch {}
                    }
                } catch {}
            }
        }

        if (moduleCache) {
            for (const m of Object.values(moduleCache)) {
                if (m?.exports) inspectModuleExports(m.exports);
            }
        }

        if (wpRequire?.m && (!foundGifsMap || !token || !restApi)) {
            for (const modId of Object.keys(wpRequire.m)) {
                try {
                    const fnStr = Function.prototype.toString.call(wpRequire.m[modId]);
                    if (
                        fnStr.includes("frecencyWithoutFetchingLatest") ||
                        fnStr.includes("favoriteGifs") ||
                        fnStr.includes("UserSettingsProtoStore") ||
                        fnStr.includes("settings-proto") ||
                        fnStr.includes("refresh-urls") ||
                        (fnStr.includes("getToken") && fnStr.includes("getId"))
                    ) {
                        inspectModuleExports(wpRequire(modId));
                    }
                } catch {}
            }
        }

        return { protoStore, token, restApi, foundGifsMap };
    }

    // =========================================================================
    // 2. REACT FIBER & PROTOBUF API FALLBACKS
    // =========================================================================
    function extractGifsFromReactFiber() {
        const appMount = document.getElementById("app-mount") || document.body;
        const fiberKey = Object.keys(appMount).find(
            (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactContainer$")
        );
        if (!fiberKey) return null;

        let bestMap = null;
        const stack = [appMount[fiberKey]];
        const seen = new WeakSet();
        let steps = 0;

        function checkValue(val) {
            if (!val || typeof val !== "object") return;
            if (isGifMap(val)) {
                if (!bestMap || Object.keys(val).length > Object.keys(bestMap).length) bestMap = val;
                return;
            }
            if (val.favoriteGifs?.gifs && isGifMap(val.favoriteGifs.gifs)) {
                bestMap = val.favoriteGifs.gifs;
                return;
            }
            if (Array.isArray(val) && val.length > 0 && val[0]?.src && ("order" in val[0] || "format" in val[0])) {
                const converted = {};
                val.forEach((item, idx) => {
                    const key = item.url || item.src;
                    if (key) {
                        converted[key] = {
                            format: item.format ?? 1,
                            src: item.src,
                            width: item.width ?? 0,
                            height: item.height ?? 0,
                            order: item.order ?? idx + 1
                        };
                    }
                });
                if (Object.keys(converted).length > Object.keys(bestMap || {}).length) bestMap = converted;
            }
        }

        while (stack.length > 0 && steps < 40000) {
            const node = stack.pop();
            if (!node || seen.has(node)) continue;
            seen.add(node);
            steps++;

            try {
                const props = node.memoizedProps;
                if (props && typeof props === "object") {
                    checkValue(props);
                    for (const v of Object.values(props)) checkValue(v);
                }
                let state = node.memoizedState, sCount = 0;
                while (state && sCount < 15) {
                    checkValue(state.memoizedState);
                    state = state.next;
                    sCount++;
                }
            } catch {}

            if (node.child) stack.push(node.child);
            if (node.sibling) stack.push(node.sibling);
        }

        return bestMap;
    }

    class ProtoReader {
        constructor(bytes) { this.bytes = bytes; this.pos = 0; this.end = bytes.length; }
        eof() { return this.pos >= this.end; }
        readVarint() {
            let result = 0n, shift = 0n;
            while (this.pos < this.end) {
                const b = this.bytes[this.pos++];
                result |= BigInt(b & 0x7f) << shift;
                if ((b & 0x80) === 0) return Number(result);
                shift += 7n;
            }
            return Number(result);
        }
        readBytes() {
            const len = this.readVarint(), start = this.pos;
            this.pos = Math.min(this.end, this.pos + len);
            return this.bytes.subarray(start, this.pos);
        }
        readString() { return new TextDecoder("utf-8").decode(this.readBytes()); }
        skip(wireType) {
            if (wireType === 0) this.readVarint();
            else if (wireType === 1) this.pos += 8;
            else if (wireType === 2) this.pos += this.readVarint();
            else if (wireType === 5) this.pos += 4;
        }
    }

    function decodeFrecencyProtoBase64(b64String) {
        const binStr = atob(b64String);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

        const gifsMap = {};
        const root = new ProtoReader(bytes);

        function parseFavoriteGif(gifBytes) {
            const r = new ProtoReader(gifBytes);
            const gif = { format: 1, src: "", width: 0, height: 0, order: 0 };
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 0) gif.format = r.readVarint();
                else if (fieldNo === 2 && wireType === 2) gif.src = r.readString();
                else if (fieldNo === 3 && wireType === 0) gif.width = r.readVarint();
                else if (fieldNo === 4 && wireType === 0) gif.height = r.readVarint();
                else if (fieldNo === 5 && wireType === 0) gif.order = r.readVarint();
                else r.skip(wireType);
            }
            return gif;
        }

        function parseMapEntry(entryBytes) {
            const r = new ProtoReader(entryBytes);
            let key = "", value = null;
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 2) key = r.readString();
                else if (fieldNo === 2 && wireType === 2) value = parseFavoriteGif(r.readBytes());
                else r.skip(wireType);
            }
            if (key && value) gifsMap[key] = value;
        }

        function parseFavoriteGifsContainer(containerBytes) {
            const r = new ProtoReader(containerBytes);
            while (!r.eof()) {
                const tag = r.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
                if (fieldNo === 1 && wireType === 2) parseMapEntry(r.readBytes());
                else r.skip(wireType);
            }
        }

        while (!root.eof()) {
            const tag = root.readVarint(), fieldNo = tag >>> 3, wireType = tag & 7;
            if (fieldNo === 2 && wireType === 2) parseFavoriteGifsContainer(root.readBytes());
            else root.skip(wireType);
        }

        return gifsMap;
    }

    // =========================================================================
    // 3. LOCATE FAVORITE GIFS
    // =========================================================================
    const { protoStore, token, restApi, foundGifsMap } = getDiscordInternals();
    let rawGifs = foundGifsMap || protoStore?.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs;

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        rawGifs = extractGifsFromReactFiber();
    }

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        try {
            let settingsB64 = null;
            if (restApi?.get) {
                const res = await restApi.get({ url: "/users/@me/settings-proto/2" });
                settingsB64 = (res?.body || res)?.settings;
            } else if (token) {
                const resp = await fetch("/api/v9/users/@me/settings-proto/2", {
                    headers: { "Authorization": token }
                });
                if (resp.ok) settingsB64 = (await resp.json())?.settings;
            }
            if (settingsB64) rawGifs = decodeFrecencyProtoBase64(settingsB64);
        } catch (err) {
            console.error("[GIF JSON Exporter] Failed to fetch settings-proto/2:", err);
        }
    }

    if (!rawGifs || Object.keys(rawGifs).length === 0) {
        console.error("[GIF JSON Exporter] Could not locate Favorite GIFs.");
        return;
    }

    // =========================================================================
    // 4. HIGH-QUALITY URL CLEANER & MP4 -> GIF URL UPGRADER
    // =========================================================================
    function isDiscordCdnAttachment(url) {
        if (!url) return false;
        try {
            const parsed = new URL(url);
            const host = parsed.hostname.toLowerCase();
            if (host === "cdn.discordapp.com" || host === "media.discordapp.net") {
                const path = parsed.pathname.toLowerCase();
                return path.startsWith("/attachments/") || path.startsWith("/ephemeral-attachments/");
            }
        } catch {}
        return false;
    }

    function getHighQualityGifUrl(url) {
        if (!url) return url;
        try {
            let parsed = new URL(url);
            const host = parsed.hostname.toLowerCase();

            // 1. Unwrap Discord external proxy URLs (images-ext-1.discordapp.net/external/...)
            if (host.endsWith(".discordapp.net") && parsed.pathname.startsWith("/external/")) {
                const match = parsed.pathname.match(/^\/external\/[^/]+\/(https?)\/(.+)$/);
                if (match) parsed = new URL(`${match[1]}://${match[2]}`);
            }

            const currentHost = parsed.hostname.toLowerCase();

            // 2. Clean Discord CDN / Media Attachment URLs for 100% original file quality
            if (currentHost === "cdn.discordapp.com" || currentHost === "media.discordapp.net") {
                parsed.hostname = "cdn.discordapp.com";
                for (const p of ["format", "animated", "width", "height", "quality", "size"]) {
                    parsed.searchParams.delete(p);
                }
                return parsed.toString();
            }

            // 3. Upgrade Tenor MP4/low-res URLs -> Full-HD .GIF (AAAAC)
            if (currentHost.includes("tenor.com")) {
                const cleanPath = parsed.pathname.replace(/^\/m\//, "/");
                const tenorMatch = cleanPath.match(/^\/([A-Za-z0-9_-]+?)AAA[A-Za-z0-9_-]{2}\/([^/]+?)\.(mp4|webm|webp|gif)$/i);
                if (tenorMatch) {
                    parsed.hostname = "media.tenor.com";
                    parsed.pathname = `/${tenorMatch[1]}AAAAC/${tenorMatch[2]}.gif`;
                    parsed.search = "";
                    return parsed.toString();
                }
                if (/\.mp4$/i.test(cleanPath)) {
                    parsed.pathname = cleanPath.replace(/\.mp4$/i, ".gif");
                    parsed.search = "";
                    return parsed.toString();
                }
            }

            // 4. Upgrade Giphy MP4 -> Full-HD .GIF
            if (currentHost.includes("giphy.com")) {
                if (/\/(?:giphy|200w?|100w?|giphy-preview|giphy-downsized[^/]*)\.mp4$/i.test(parsed.pathname)) {
                    parsed.pathname = parsed.pathname.replace(
                        /\/(?:giphy|200w?|100w?|giphy-preview|giphy-downsized[^/]*)\.mp4$/i,
                        "/giphy.gif"
                    );
                    parsed.search = "";
                    return parsed.toString();
                }
                if (/\.mp4$/i.test(parsed.pathname)) {
                    parsed.pathname = parsed.pathname.replace(/\.mp4$/i, ".gif");
                    parsed.search = "";
                    return parsed.toString();
                }
            }

            // 5. Upgrade Imgur .mp4 / .gifv -> .gif
            if (currentHost.includes("imgur.com") && /\.(mp4|gifv)$/i.test(parsed.pathname)) {
                parsed.pathname = parsed.pathname.replace(/\.(mp4|gifv)$/i, ".gif");
                parsed.search = "";
                return parsed.toString();
            }

            return parsed.toString();
        } catch {
            return url;
        }
    }

    function getAttachmentBaseKey(url) {
        try { return new URL(url).pathname; } catch { return url; }
    }

    // =========================================================================
    // 5. AUTO-REFRESH EXPIRING DISCORD CDN URLS
    // =========================================================================
    async function refreshDiscordAttachmentUrls(urls) {
        const refreshedMap = new Map();
        if (!urls.length) return refreshedMap;

        const BATCH_SIZE = 50;
        console.log(`%c[GIF JSON Exporter] Refreshing ${urls.length} expiring Discord CDN links...`, "color:#FEE75C;");

        for (let i = 0; i < urls.length; i += BATCH_SIZE) {
            const batch = urls.slice(i, i + BATCH_SIZE);
            try {
                let resData = null;
                if (restApi?.post) {
                    const res = await restApi.post({
                        url: "/attachments/refresh-urls",
                        body: { attachment_urls: batch }
                    });
                    resData = res?.body || res;
                } else if (token) {
                    const resp = await fetch("/api/v9/attachments/refresh-urls", {
                        method: "POST",
                        headers: { "Authorization": token, "Content-Type": "application/json" },
                        body: JSON.stringify({ attachment_urls: batch })
                    });
                    if (resp.ok) resData = await resp.json();
                }

                if (resData?.refreshed_urls) {
                    for (const item of resData.refreshed_urls) {
                        if (item.original && item.refreshed) {
                            const cleanRefreshed = getHighQualityGifUrl(item.refreshed);
                            refreshedMap.set(item.original, cleanRefreshed);
                            refreshedMap.set(getAttachmentBaseKey(item.original), cleanRefreshed);
                        }
                    }
                }
            } catch (err) {
                console.warn(`[GIF JSON Exporter] Batch refresh warning (${i}-${i + batch.length}):`, err);
            }
        }
        return refreshedMap;
    }

    const urlsToRefreshSet = new Set();
    for (const [key, val] of Object.entries(rawGifs)) {
        const src = val?.src || key;
        if (isDiscordCdnAttachment(src)) urlsToRefreshSet.add(getHighQualityGifUrl(src));
        if (isDiscordCdnAttachment(key)) urlsToRefreshSet.add(getHighQualityGifUrl(key));
    }

    const refreshedUrlsMap = await refreshDiscordAttachmentUrls([...urlsToRefreshSet]);

    // =========================================================================
    // 6. BUILD CLEAN `src`-ONLY LIST & DOWNLOAD .JSON IMMEDIATELY
    // =========================================================================
    const sortedEntries = Object.entries(rawGifs).sort(
        ([, a], [, b]) => (a?.order ?? 999999) - (b?.order ?? 999999)
    );

    const srcList = [];

    for (const [key, val] of sortedEntries) {
        const rawSrc = val?.src || key;
        const isDiscord = isDiscordCdnAttachment(rawSrc) || isDiscordCdnAttachment(key);

        let bestSrc = rawSrc;
        if (isDiscord) {
            let candidateUrl = isDiscordCdnAttachment(rawSrc) ? rawSrc : key;
            if (/\.gif(\?|$)/i.test(key) && /\.mp4(\?|$)/i.test(rawSrc) && isDiscordCdnAttachment(key)) {
                candidateUrl = key;
            }
            const cleanCandidate = getHighQualityGifUrl(candidateUrl);
            bestSrc =
                refreshedUrlsMap.get(cleanCandidate) ||
                refreshedUrlsMap.get(getAttachmentBaseKey(cleanCandidate)) ||
                cleanCandidate;
        } else {
            bestSrc = getHighQualityGifUrl(rawSrc);
            if (/\.mp4(\?|$)/i.test(bestSrc) && /\.gif(\?|$)/i.test(key)) {
                bestSrc = getHighQualityGifUrl(key);
            }
        }

        srcList.push(bestSrc);
    }

    // Trigger JSON download containing ONLY the array of `src` URLs
    const jsonString = JSON.stringify(srcList, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = "discord-favorite-gifs-fresh.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);

    console.log(
        `%c[GIF JSON Exporter] ✓ Exported ${srcList.length} high-quality GIF src URLs to discord-favorite-gifs-fresh.json!`,
        "color:#57F287;font-weight:bold;font-size:14px;"
    );
})();
```

</details>

---

### Tool 2: Server Emoji CDN Extractor & Exporter

Extracts all custom emojis from a server's emoji management screen, sets their resolution to a standard size (`256px`), preserves GIF animations, logs the URLs, copies them to your clipboard, and automatically downloads `emojis.json`.

#### How to Use:
1. Open Discord Web and navigate to **Server Settings** -> **Emoji**.
2. Open DevTools Console (`Ctrl + Shift + I`).
3. Paste the code below and press Enter.

#### Script (`CDN Extractor(Discord_Emojis).js`):
<details>
<summary>Click to expand script</summary>

```javascript
(function exportEmojiUrls() {
    const urls = new Set();

    const formatEmojiUrl = (rawUrl) => {
        try {
            const url = new URL(rawUrl);
            const isAnimated = url.searchParams.get('animated') === 'true' || url.pathname.endsWith('.gif');
            
            if (isAnimated) {
                url.pathname = url.pathname.replace(/\.(webp|png)$/, '.gif');
            } else {
                url.pathname = url.pathname.replace(/\.webp$/, '.png');
            }

            url.search = '?size=256';
            return url.toString();
        } catch (e) {
            return rawUrl;
        }
    };

    // Scope to settings rows first so it doesn't grab random emojis from background chat
    const emojiRows = document.querySelectorAll('[class*="emojiRow"]');
    const containers = emojiRows.length > 0 ? emojiRows : [document];

    containers.forEach(container => {
        // 1. Check standard <img> tags
        container.querySelectorAll('img[src*="/emojis/"]').forEach(img => {
            urls.add(formatEmojiUrl(img.src));
        });

        // 2. Check background-image divs
        container.querySelectorAll('[style*="/emojis/"]').forEach(div => {
            const match = div.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
            if (match && match[1]) {
                urls.add(formatEmojiUrl(match[1]));
            }
        });
    });

    const urlArray = Array.from(urls);

    if (urlArray.length === 0) {
        console.warn("⚠️ No emojis found! Make sure you are inside Server Settings > Emoji.");
        return;
    }

    // Format as a simple JSON array of strings
    const jsonOutput = JSON.stringify(urlArray, null, 2);

    // 1. Print URLs to console & copy to clipboard
    console.log(urlArray.join('\n'));
    if (typeof copy === 'function') copy(jsonOutput);

    // 2. Automatically download the emojis.json file
    const blob = new Blob([jsonOutput], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'emojis.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    console.log(`%c✅ Exported ${urlArray.length} URLs to emojis.json (and copied to clipboard)!`, 'color: #43b581; font-weight: bold;');
})();
```

</details>

---

### Tool 3: Server Emoji Bulk Deletion Tool

Quickly purges all custom emojis from a server you own or manage. Extracts the authentication token from Discord's internal webpack chunk to issue direct REST `DELETE` API requests with automatic rate-limit handling (`HTTP 429`), falling back to simulated UI button clicks if necessary.

#### How to Use:
1. Open Discord Web and navigate to **Server Settings** -> **Emoji** of the server you wish to clear.
2. Open DevTools Console (`Ctrl + Shift + I`).
3. Paste the code below and hit Enter. Confirm the browser dialog prompt.
4. *(Optional)* To abort deletion at any point, paste `window.stopDeleting = true` into the console.

#### Script (`Discord (Delete Emojis_FromCreatedServer).js`):
<details>
<summary>Click to expand script</summary>

```javascript
(async function clearAllServerEmojis() {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    // 1. Get Server ID from the URL
    const guildId = window.location.pathname.split('/')[2];

    // 2. Get Auth Token (to send real DELETE requests to Discord)
    let token = null;
    try {
        window.webpackChunkdiscord_app.push([[Symbol()], {}, req => {
            for (const mod of Object.values(req.c)) {
                const exp = mod?.exports;
                if (!exp) continue;
                for (const key of Reflect.ownKeys(exp)) {
                    try {
                        const val = exp[key];
                        if (val && typeof val.getToken === 'function') {
                            const t = val.getToken();
                            if (typeof t === 'string' && t.length > 20) token = t;
                        }
                    } catch {}
                }
            }
        }]);
        window.webpackChunkdiscord_app.pop();
    } catch {}

    if (!token) {
        try {
            const iframe = document.createElement('iframe');
            document.body.appendChild(iframe);
            token = JSON.parse(iframe.contentWindow.localStorage.token || 'null');
            iframe.remove();
        } catch {}
    }

    // 3. Collect all emojis in this server (ID, Name, and the exact right-side Delete button)
    const emojiMap = new Map();
    const rows = Array.from(document.querySelectorAll('[class*="emojiRow"]')).filter(
        row => !row.parentElement?.closest('[class*="emojiRow"]')
    );

    rows.forEach(row => {
        // Extract Emoji ID from background-image or img src
        let rawUrl = row.querySelector('img[src*="/emojis/"]')?.src || '';
        if (!rawUrl) {
            const bg = row.querySelector('[style*="/emojis/"]')?.style?.backgroundImage || '';
            const m = bg.match(/url\(["']?(.*?)["']?\)/);
            if (m) rawUrl = m[1];
        }

        const idMatch = rawUrl.match(/\/emojis\/(\d+)/);
        if (!idMatch) return;

        const id = idMatch[1];
        const name = row.querySelector('input')?.value || `emoji_${id}`;

        // IMPORTANT: Only select the remove button (never the first button which opens "Edit Emoji")
        const buttons = Array.from(row.querySelectorAll('button, [role="button"]'));
        const deleteBtn =
            row.querySelector('[class*="emojiRemove"]') ||
            (buttons.length > 1 ? buttons[buttons.length - 1] : null);

        if (!emojiMap.has(id)) {
            emojiMap.set(id, { id, name, deleteBtn });
        }
    });

    const emojis = Array.from(emojiMap.values());

    if (emojis.length === 0) {
        console.warn("⚠️ No emojis found! Make sure you are inside Server Settings > Emoji.");
        return;
    }

    if (!confirm(`⚠️ Are you sure you want to permanently delete ALL (${emojis.length}) emojis in this server?`)) {
        console.log("❌ Emoji deletion cancelled.");
        return;
    }

    console.log(
        `%c🗑️ Deleting ${emojis.length} emojis...\n%cTo stop at any time, paste: window.stopDeleting = true`,
        'color: #f04747; font-weight: bold; font-size: 13px;',
        'color: #faa61a;'
    );

    window.stopDeleting = false;
    let deletedCount = 0;

    for (let i = 0; i < emojis.length; i++) {
        if (window.stopDeleting) {
            console.log("🛑 Deletion stopped by user.");
            break;
        }

        const emoji = emojis[i];

        // Method A: Direct Discord API DELETE (fastest & never opens the Edit modal)
        if (token && guildId) {
            const res = await fetch(`https://discord.com/api/v9/guilds/${guildId}/emojis/${emoji.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': token }
            });

            if (res.status === 204 || res.ok) {
                deletedCount++;
                console.log(`🗑️ [${deletedCount}/${emojis.length}] Deleted :${emoji.name}:`);
                await sleep(1500);
            } else if (res.status === 429) {
                const data = await res.json().catch(() => ({}));
                const waitMs = Math.ceil((data.retry_after || 4) * 1000) + 500;
                console.warn(`⏳ Rate limited by Discord! Waiting ${(waitMs / 1000).toFixed(1)}s...`);
                await sleep(waitMs);
                i--; // Retry this exact emoji
            } else {
                console.error(`❌ Failed to delete :${emoji.name}: (HTTP ${res.status})`);
            }
        }
        // Method B: Fallback to clicking ONLY the right-side remove button
        else if (emoji.deleteBtn) {
            emoji.deleteBtn.click();
            deletedCount++;
            console.log(`🗑️ [${deletedCount}/${emojis.length}] Deleted :${emoji.name}:`);
            await sleep(2000);
        }
    }

    console.log(`%c✅ Done! Deleted ${deletedCount}/${emojis.length} emojis.`, 'color: #43b581; font-weight: bold; font-size: 14px;');
})();
```

</details>

---

### Tool 4: Discord Favorite GIFs Batch Deleter (Console Script)

Permanently clears **all** saved/favorite GIFs from your Discord account in a single settings sync (`FrecencyUserSettings`). Safe against Discord's minified builds and wildcard i18n proxies.

#### How to Use:
1. Open [Discord Web](https://discord.com/app) in your browser and log in.
2. Press `Ctrl + Shift + I` (or `Cmd + Option + I` on macOS) and switch to the **Console** tab.
3. If prompted, type `allow pasting` and press Enter.
4. Paste the script below and hit Enter.

#### Script (`discord-delete-all-fav-gifs.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * Discord Favorite GIFs Batch Deleter
 * Clears all saved/favorite GIFs via FrecencyUserSettings.updateAsync.
 */
(async () => {
  const requires = [];
  window.webpackChunkdiscord_app.push([
    [Symbol()],
    {},
    (r) => requires.push(r),
  ]);
  window.webpackChunkdiscord_app.pop();

  const wpRequire = requires.sort(
    (a, b) => Object.keys(b?.c || {}).length - Object.keys(a?.c || {}).length
  )[0];

  if (!wpRequire?.c) {
    console.error("Failed to hook into Discord webpack cache.");
    return;
  }

  const candidates = [];
  const seen = new Set();
  const add = (obj) => {
    if (
      !obj ||
      (typeof obj !== "object" && typeof obj !== "function") ||
      obj === window ||
      obj === document ||
      obj === DOMTokenList.prototype ||
      seen.has(obj)
    ) return;
    seen.add(obj);
    candidates.push(obj);
  };

  const scanExports = (exp) => {
    add(exp);
    if (!exp || typeof exp !== "object") return;
    let keys = [];
    try { keys = Object.keys(exp); } catch { return; }
    for (const k1 of keys) {
      let v1;
      try { v1 = exp[k1]; } catch { continue; }
      add(v1);
      if (v1 && typeof v1 === "object") {
        let keys2 = [];
        try { keys2 = Object.keys(v1); } catch { continue; }
        for (const k2 of keys2) {
          try { add(v1[k2]); } catch {}
        }
      }
    }
  };

  for (const mod of Object.values(wpRequire.c)) {
    scanExports(mod?.exports);
  }

  const findSafe = (fn) =>
    candidates.find((x) => {
      try {
        return x?.__notARealProp123__ === undefined && fn(x);
      } catch {
        return false;
      }
    });

  let FrecencyStore = findSafe(
    (x) =>
      x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings") &&
      typeof x?.updateAsync === "function"
  );

  if (!FrecencyStore && wpRequire.m) {
    for (const [id, factory] of Object.entries(wpRequire.m)) {
      try {
        const src = factory.toString();
        if (
          (src.includes("FrecencyUserSettings") && src.includes("ProtoClass")) ||
          (src.includes("favoriteGifs") && src.includes("updateAsync"))
        ) {
          scanExports(wpRequire(id));
        }
      } catch {}
    }
    FrecencyStore = findSafe(
      (x) =>
        x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings") &&
        typeof x?.updateAsync === "function"
    );
  }

  if (!FrecencyStore) {
    const protoStores = candidates.filter((x) => {
      try {
        return (
          x?.__notARealProp123__ === undefined &&
          typeof x?.updateAsync === "function" &&
          typeof x?.getCurrentValue === "function"
        );
      } catch { return false; }
    });
    for (const s of protoStores) {
      try {
        if (typeof s.loadIfNecessary === "function") await s.loadIfNecessary();
        const val = s.getCurrentValue();
        if (val && (val.favoriteGifs !== undefined || "favoriteGifs" in val)) {
          FrecencyStore = s;
          break;
        }
      } catch {}
    }
  }

  if (!FrecencyStore) {
    console.error("Could not locate Discord's FrecencyUserSettings store.");
    return;
  }

  const delayObj = findSafe(
    (x) => typeof x?.INFREQUENT_USER_ACTION === "number"
  );

  if (typeof FrecencyStore.loadIfNecessary === "function") {
    await FrecencyStore.loadIfNecessary();
  }

  const gifs = FrecencyStore.getCurrentValue()?.favoriteGifs?.gifs || {};
  const count = Object.keys(gifs).length;

  if (count === 0) {
    console.log("No favorite GIFs found to delete.");
    return;
  }

  console.log(`Deleting ${count} favorite GIF(s)...`);
  await FrecencyStore.updateAsync(
    "favoriteGifs",
    (data) => {
      if (!data.gifs) return false;
      for (const key of Object.keys(data.gifs)) {
        delete data.gifs[key];
      }
    },
    delayObj?.INFREQUENT_USER_ACTION
  );

  const remaining = Object.keys(
    FrecencyStore.getCurrentValue()?.favoriteGifs?.gifs || {}
  ).length;
  console.log(`Done! Deleted ${count} favorite(s). Remaining: ${remaining}.`);
})();
```

</details>

---

### Tool 5: Discord Favorite GIFs Batch Deleter (1-Click Bookmarklet)

The zero-console bookmarklet version of **Tool 4**. Permanently clears **all** saved/favorite GIFs on your Discord account with a confirmation prompt before deleting.

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
2. Set the **Name** to `Delete Discord GIFs` and paste the bookmarklet code below into the **URL** field.
3. Open [Discord Web](https://discord.com/app), log in, and click the **Delete Discord GIFs** bookmark.

#### Bookmarklet (`Delete Discord GIFs`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(async()=>{if(!confirm("Delete ALL favorite GIFs on Discord? This cannot be undone."))return;const reqs=[];window.webpackChunkdiscord_app.push([[Symbol()],{},r=>reqs.push(r)]);window.webpackChunkdiscord_app.pop();const wp=reqs.sort((a,b)=>Object.keys(b?.c||{}).length-Object.keys(a?.c||{}).length)[0];if(!wp?.c)return alert("Failed to hook Discord.");const cands=[],seen=new Set(),add=o=>{if(!o||(typeof o!=="object"&&typeof o!=="function")||o===window||o===document||o===DOMTokenList.prototype||seen.has(o))return;seen.add(o);cands.push(o);},scan=e=>{add(e);if(!e||typeof e!=="object")return;let ks=[];try{ks=Object.keys(e);}catch{return;}for(const k of ks){let v;try{v=e[k];}catch{continue;}add(v);if(v&&typeof v==="object"){let ks2=[];try{ks2=Object.keys(v);}catch{continue;}for(const k2 of ks2){try{add(v[k2]);}catch{}}}}};for(const m of Object.values(wp.c))scan(m?.exports);const findSafe=fn=>cands.find(x=>{try{return x?.__notARealProp123__===void 0&&fn(x);}catch{return false;}});let FS=findSafe(x=>x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings")&&typeof x?.updateAsync==="function");if(!FS&&wp.m){for(const[id,fac]of Object.entries(wp.m)){try{const s=fac.toString();if((s.includes("FrecencyUserSettings")&&s.includes("ProtoClass"))||(s.includes("favoriteGifs")&&s.includes("updateAsync")))scan(wp(id));}catch{}}FS=findSafe(x=>x?.ProtoClass?.typeName?.endsWith(".FrecencyUserSettings")&&typeof x?.updateAsync==="function");}if(!FS)return alert("Could not find FrecencyUserSettings.");const delay=findSafe(x=>typeof x?.INFREQUENT_USER_ACTION==="number");if(typeof FS.loadIfNecessary==="function")await FS.loadIfNecessary();const gifs=FS.getCurrentValue()?.favoriteGifs?.gifs||{},count=Object.keys(gifs).length;if(!count)return alert("No favorite GIFs to delete.");await FS.updateAsync("favoriteGifs",d=>{if(!d.gifs)return false;for(const k of Object.keys(d.gifs))delete d.gifs[k];},delay?.INFREQUENT_USER_ACTION);alert(`Done! Deleted ${count} favorite GIF(s).`);})();void 0;
```

</details>

---

### Tool 6: GitHub API Raw GIF Link Grabber

Extracts permanent, non-expiring `raw.githubusercontent.com` URLs for all `.gif`, `.webp`, `.mp4`, and `.webm` files hosted in a **Public GitHub repository** and copies them as a sorted JSON array to your clipboard. *(Tip: keep folder/file names simple with letters, numbers, `-`, and `_`, avoiding `&`, `(`, `)`, `,`, or `#`.)*

#### How to Use:
1. Open your Public GitHub repo's recursive tree JSON in a browser tab:
   `https://api.github.com/repos/YOUR_USERNAME/YOUR_REPO/git/trees/main?recursive=1`
2. Open DevTools Console (`Ctrl + Shift + I`), paste the script below, and press Enter to copy all sorted raw URLs to your clipboard.

#### Script (`github-api-grabber.js`):
<details>
<summary>Click to expand script</summary>

```javascript
/**
 * GitHub API Tree -> Raw Permanent GIF URLs Extractor
 * Run on: https://api.github.com/repos/<USER>/<REPO>/git/trees/main?recursive=1
 */
(() => {
  const parts = location.pathname.split("/");
  const user = parts[2];
  const repo = parts[3];
  const branch = parts[6] || "main";

  const raw = document.querySelector("pre")?.textContent || document.body.innerText;
  const data = JSON.parse(raw.slice(raw.indexOf("{")));

  const urls = (data.tree || [])
    .filter((f) => f.type === "blob" && /\.(gif|webp|mp4|webm)$/i.test(f.path))
    .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }))
    .map(
      (f) =>
        `https://raw.githubusercontent.com/${user}/${repo}/${branch}/` +
        f.path.split("/").map(encodeURIComponent).join("/")
    );

  const formatted = JSON.stringify(urls, null, 2);
  console.log(`Found ${urls.length} link(s):\n` + formatted);
  if (typeof copy === "function") copy(formatted);
  navigator.clipboard?.writeText(formatted).catch(() => {});
  console.log("Copied to clipboard!");
})();
```

</details>

---

## 2. Video & Audio Changer (Media Booster Bookmarklet)

Adds a floating HUD on any webpage to adjust video/audio playback speed (`0.1x`–`16x`) and boost volume up to `1000%` using the Web Audio API (including Shadow DOM & same-origin iframes).

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
2. Set the **Name** to `Media Booster` and paste the bookmarklet code below into the **URL** field.
3. Click the bookmark on any page with video or audio. Type commands like `2` (speed), `1.5 200` (speed + volume %), `v3` (300% volume), or `r` (reset).

#### Bookmarklet (`script.js`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(()=>{try{const%20s=window.__mediaBooster=window.__mediaBooster||{ctx:null,gain:null,hooked:new%20WeakSet(),speed:1,volume:1,observing:false,host:null,syncUI:null};const%20g=(k,d)=>{try{const%20v=parseFloat(localStorage.getItem(k));return%20isNaN(v)?d:v}catch{return%20d}};const%20p=(k,v)=%3E{try{localStorage.setItem(k,String(v))}catch{}};if(!s.init){s.speed=g(%27boostPlaybackSpeed%27,1);s.volume=g(%27boostVolume%27,1);s.init=true}const%20ens=()=%3E{if(!s.ctx&&s.volume%3E1){const%20C=window.AudioContext||window.webkitAudioContext;if(C){s.ctx=new%20C();s.gain=s.ctx.createGain();s.gain.connect(s.ctx.destination)}}if(s.ctx){if(s.ctx.state===%27suspended%27)s.ctx.resume().catch(()=%3E{});if(s.gain)s.gain.gain.value=s.volume}};const%20ok=el=%3E{const%20u=el.currentSrc||el.src;if(!u||u.startsWith(%27blob:%27)||u.startsWith(%27data:%27))return%20true;try{return%20new%20URL(u,location.href).origin===location.origin||Boolean(el.crossOrigin)}catch{return%20false}};const%20app=el=%3E{if(!el||(el.tagName!==%27VIDEO%27&&el.tagName!==%27AUDIO%27))return;if(s.speed%3E0&&Math.abs(el.playbackRate-s.speed)%3E0.01){try{el.playbackRate=s.speed}catch{}}ens();if(s.hooked.has(el)){el.volume=1}else%20if(s.volume%3E1&&s.ctx&&s.gain&&ok(el)){try{const%20src=s.ctx.createMediaElementSource(el);src.connect(s.gain);s.hooked.add(el);el.volume=1}catch{el.volume=Math.min(1,Math.max(0,s.volume))}}else{el.volume=Math.min(1,Math.max(0,s.volume))}};const%20scan=(r=document)=%3E{if(!r)return;r.querySelectorAll(%27video,audio%27).forEach(app);r.querySelectorAll(%27*%27).forEach(el=%3E{if(el.shadowRoot&&el!==s.host)scan(el.shadowRoot);if(el.tagName===%27IFRAME%27){try{if(el.contentDocument)scan(el.contentDocument)}catch{}}})};const%20upd=(sp,vl,txt=true)=%3E{if(sp!==null&&!isNaN(sp)){s.speed=Math.min(16,Math.max(0.0625,Math.round(sp*100)/100));p(%27boostPlaybackSpeed%27,s.speed)}if(vl!==null&&!isNaN(vl)){s.volume=Math.min(10,Math.max(0,Math.round(vl*100)/100));p(%27boostVolume%27,s.volume)}ens();scan();if(s.syncUI)s.syncUI(txt)};const%20parse=raw=%3E{const%20str=raw.trim().toLowerCase();if(!str)return;if(str===%27r%27||str===%27reset%27){upd(1,1,false);return}const%20nv=v=%3Ev%3E10?v/100:v;if(/^[v,/]/.test(str)||(str.endsWith(%27%%27)&&!/\s/.test(str))){const%20v=parseFloat(str.replace(/^[v,/]|%/g,%27%27));if(!isNaN(v)&&v%3E=0)upd(null,nv(v),false);return}const%20pts=str.split(/[\s,\/]+/).filter(Boolean);if(pts.length===1){const%20sp=parseFloat(pts[0]);if(!isNaN(sp)&&sp%3E=0.1&&sp%3C=16)upd(sp,null,false)}else%20if(pts.length%3E=2){const%20sp=parseFloat(pts[0]),vr=parseFloat(pts[1].replace(/%/,%27%27));upd(!isNaN(sp)&&sp%3E=0.1&&sp%3C=16?sp:null,!isNaN(vr)&&vr%3E=0?(pts[1].endsWith(%27%%27)?vr/100:nv(vr)):null,false)}};if(!s.observing){s.observing=true;const%20fn=e=%3E{const%20t=e.composedPath?e.composedPath()[0]:e.target;if(t&&(t.tagName===%27VIDEO%27||t.tagName===%27AUDIO%27))app(t)};[%27play%27,%27loadedmetadata%27,%27ratechange%27].forEach(ev=%3Ewindow.addEventListener(ev,fn,true));[%27click%27,%27keydown%27,%27touchstart%27].forEach(ev=%3Ewindow.addEventListener(ev,()=%3E{if(s.ctx&&s.ctx.state===%27suspended%27)s.ctx.resume().catch(()=%3E{})},{capture:true,passive:true}));const%20obs=new%20MutationObserver(ms=%3E{for(const%20m%20of%20ms)for(const%20n%20of%20m.addedNodes)if(n.nodeType===1&&n!==s.host){if(n.tagName===%27VIDEO%27||n.tagName===%27AUDIO%27)app(n);else%20if(n.querySelectorAll){n.querySelectorAll(%27video,audio%27).forEach(app);if(n.shadowRoot)scan(n.shadowRoot)}}});if(document.documentElement)obs.observe(document.documentElement,{childList:true,subtree:true})}ens();scan();if(s.host&&s.host.isConnected){s.host.remove();s.host=null;return}const%20h=(t,a={},...c)=%3E{const%20e=document.createElement(t);for(const[k,v]of%20Object.entries(a)){if(k===%27className%27)e.className=v;else%20if(k.startsWith(%27on%27)&&typeof%20v===%27function%27)e.addEventListener(k.slice(2).toLowerCase(),v);else%20e.setAttribute(k,v)}for(const%20x%20of%20c)if(x!=null)e.appendChild(typeof%20x===%27string%27?document.createTextNode(x):x);return%20e};const%20host=h(%27div%27,{id:%27__media_booster_hud%27});s.host=host;const%20sh=host.attachShadow({mode:%27open%27});const%20st=h(%27style%27,{},%27:host{all:initial;position:fixed;top:18px;right:18px;z-index:2147483647;font-family:system-ui,-apple-system,sans-serif}.card{width:300px;background:rgba(16,16,22,.95);backdrop-filter:blur(12px);color:#f3f4f6;border:1px%20solid%20rgba(255,255,255,.14);border-radius:12px;padding:14px;box-shadow:0%2012px%2032px%20rgba(0,0,0,.55)}.hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.title{font-weight:700;font-size:13px;color:#fff}.badges{display:flex;gap:6px;align-items:center}.badge{background:rgba(99,102,241,.22);color:#a5b4fc;border:1px%20solid%20rgba(99,102,241,.4);padding:2px%207px;border-radius:6px;font-size:12px;font-weight:700}.close{background:none;border:none;color:#9ca3af;cursor:pointer;font-size:15px;padding:0%204px}.close:hover{color:#fff}.cmd{width:100%;box-sizing:border-box;background:rgba(0,0,0,.45);border:1.5px%20solid%20rgba(99,102,241,.7);color:#fff;border-radius:8px;padding:8px%2010px;font-size:15px;font-weight:600;outline:none;margin-bottom:8px}.cmd:focus{border-color:#818cf8;box-shadow:0%200%200%203px%20rgba(99,102,241,.25)}.hint{font-size:11px;color:#9ca3af;margin-bottom:10px;display:flex;justify-content:space-between}.row{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:6px}.lbl{font-size:11px;color:#9ca3af;font-weight:600;width:42px}.pills{display:flex;gap:4px;flex:1;justify-content:flex-end}.pill{background:rgba(255,255,255,.08);border:1px%20solid%20rgba(255,255,255,.1);color:#d1d5db;border-radius:6px;padding:4px%207px;font-size:11px;font-weight:600;cursor:pointer}.pill:hover{background:rgba(255,255,255,.16);color:#fff}.pill.active{background:#4f46e5;border-color:#6366f1;color:#fff}%27);const%20sb=h('span',{className:'badge'}),vb=h('span',{className:'badge'}),cls=()=%3E{if(s.host){s.host.remove();s.host=null}};const%20inp=h('input',{className:'cmd',type:'text',placeholder:'e.g.%202%20or%201.5%20200%20or%20v3%20or%20r',onInput:e=%3Eparse(e.target.value)});inp.addEventListener('keydown',e=%3E{e.stopPropagation();if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();cls()}else%20if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const%20d=e.key==='ArrowUp'?1:-1;if(e.shiftKey)upd(null,s.volume+d*.25,true);else%20upd(s.speed+d*.25,null,true)}});['keyup','keypress'].forEach(ev=%3Einp.addEventListener(ev,e=%3Ee.stopPropagation()));const%20sps=[1,1.25,1.5,2,3],vps=[1,1.5,2,3,4];const%20sBtns=sps.map(x=%3Eh('button',{className:'pill',onClick:()=%3E{upd(x,null,true);inp.focus()}},%60${x}x%60));const%20vBtns=vps.map(x=%3Eh('button',{className:'pill',onClick:()=%3E{upd(null,x,true);inp.focus()}},%60${x*100}%%60));s.syncUI=txt=%3E{sb.textContent=%60%E2%9A%A1%20${s.speed}x%60;vb.textContent=%60%F0%9F%94%8A%20${Math.round(s.volume*100)}%%60;if(txt)inp.value=%60${s.speed}%20${Math.round(s.volume*100)}%%60;sBtns.forEach((b,i)=%3Eb.classList.toggle('active',Math.abs(s.speed-sps[i])%3C.01));vBtns.forEach((b,i)=%3Eb.classList.toggle('active',Math.abs(s.volume-vps[i])%3C.01))};const%20card=h('div',{className:'card'},h('div',{className:'hdr'},h('div',{className:'title'},'Media%20Booster'),h('div',{className:'badges'},sb,vb,h('button',{className:'close',onClick:cls},'%E2%9C%95'))),inp,h('div',{className:'hint'},h('span',{},'Type%20%222%22,%20%221.5%20200%22,%20%22v3%22,%20%22r%22'),h('span',{},'%E2%86%91%E2%86%93%20Spd%20%E2%80%A2%20%E2%87%A7%E2%86%91%E2%86%93%20Vol')),h('div',{className:'row'},h('span',{className:'lbl'},'Speed'),h('div',{className:'pills'},...sBtns)),h('div',{className:'row'},h('span',{className:'lbl'},'Volume'),h('div',{className:'pills'},...vBtns)));sh.append(st,card);(document.body||document.documentElement).appendChild(host);s.syncUI(true);inp.focus();inp.select()}catch(e){alert('Media%20Booster%20Error:%20'+e.message)}})();
```

</details>

---

## 3. Google Photos — Batch Rotate Selected Photos (Bookmarklet)

Batch-rotates multiple selected photos in Google Photos (`90° Left`, `90° Right`, or `180°`) automatically with an optional Turbo Speed toggle.

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
2. Set the **Name** to `Rotate Photos` and paste the bookmarklet code below into the **URL** field.
3. Open [Google Photos](https://photos.google.com), select the photos you want to rotate, and click the bookmark.

#### Bookmarklet (`script.js`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(function(){const cbs=Array.from(document.querySelectorAll('[role="checkbox"][aria-checked="true"]'));if(!cbs.length){alert("Please select at least one photo first!");return;}const ex=document.getElementById('gp-rot-modal');if(ex)ex.remove();const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.style.cssText=c;if(x)e.textContent=x;return e;};const modal=el('div','position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:999999;display:flex;align-items:center;justify-content:center;font-family:Google Sans,Roboto,Arial,sans-serif;');modal.id='gp-rot-modal';const box=el('div','background:#fff;padding:24px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.3);text-align:center;min-width:300px;');const title=el('h3','margin:0 0 8px;color:#202124;font-size:18px;',`Batch Rotate (${cbs.length} photos)`);const sub=el('p','margin:0 0 14px;color:#5f6368;font-size:14px;','Choose rotation direction:');const lbl=el('label','display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:16px;font-size:14px;color:#202124;cursor:pointer;background:#f1f3f4;padding:8px;border-radius:6px;font-weight:500;');const chk=document.createElement('input');chk.type='checkbox';chk.checked=true;chk.style.cursor='pointer';lbl.append(chk,document.createTextNode('⚡ Turbo Speed (Fastest)'));const btnWrap=el('div','display:flex;flex-direction:column;gap:10px;');[{l:'↺ 90° Left (Counter-Clockwise)',t:1},{l:'↻ 90° Right (Clockwise)',t:3},{l:'⇅ 180° (Upside Down)',t:2}].forEach(o=>{const b=el('button','padding:12px;border:none;border-radius:8px;background:#1a73e8;color:#fff;font-size:15px;font-weight:500;cursor:pointer;',o.l);b.onclick=()=>run(o.t,chk.checked);btnWrap.appendChild(b);});const cancel=el('button','padding:10px;border:1px solid #dadce0;border-radius:8px;background:#fff;color:#5f6368;font-size:14px;cursor:pointer;margin-top:4px;','Cancel');cancel.onclick=()=>modal.remove();btnWrap.appendChild(cancel);box.append(title,sub,lbl,btnWrap);modal.appendChild(box);document.body.appendChild(modal);async function run(times,turbo){const status=el('div','background:#202124;color:#fff;padding:12px 24px;border-radius:30px;font-size:15px;box-shadow:0 4px 12px rgba(0,0,0,0.4);','Preparing...');modal.replaceChildren(status);modal.style.background='transparent';modal.style.pointerEvents='none';modal.style.alignItems='flex-start';modal.style.paddingTop='20px';const sleep=ms=>new Promise(r=>setTimeout(r,ms));const waitUrl=async(has,max=3500)=>{const s=Date.now();while(Date.now()-s<max){if(location.href.includes('/photo/')===has)return;await sleep(15);}};let hrefs=[];cbs.forEach(cb=>{let a=cb.parentElement.querySelector('a');if(a&&a.getAttribute('href'))hrefs.push(a.getAttribute('href'));});let clr=document.querySelector('[aria-label="Clear selection"]');if(clr){clr.click();}else{cbs.forEach(cb=>cb.click());}const s0=Date.now();while(Date.now()-s0<1500){if(!document.querySelector('[role="checkbox"][aria-checked="true"]'))break;await sleep(20);}await sleep(turbo?100:300);for(let i=0;i<hrefs.length;i++){status.textContent=`⚡ Rotating ${i+1} of ${hrefs.length}...`;let link=null;for(let w=0;w<40;w++){link=document.querySelector(`a[href="${hrefs[i]}"]`);if(link&&link.isConnected)break;await sleep(25);}if(!link)continue;const rect=link.getBoundingClientRect();if(rect.top<0||rect.bottom>window.innerHeight){link.scrollIntoView({block:'center'});await sleep(turbo?60:150);}link.click();await waitUrl(true);await sleep(turbo?180:450);for(let r=0;r<times;r++){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'R',code:'KeyR',keyCode:82,which:82,shiftKey:true,bubbles:true}));await sleep(turbo?45:200);}await sleep(turbo?260:600);let bks=Array.from(document.querySelectorAll('[aria-label="Back"], [aria-label="Close"]'));let vis=bks.find(b=>b.offsetParent!==null);if(vis){vis.click();}else{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',keyCode:27,which:27,bubbles:true}));}await waitUrl(false);await sleep(turbo?80:300);}status.style.background='#188038';status.textContent=`✓ Done! Rotated ${hrefs.length} photos.`;await sleep(2000);modal.remove();}})();
```

</details>

---

## 4. Course Helper — iGOT Karmayogi

Automates course progression and provides optional AI-assisted assessment features on iGOT Karmayogi.

#### How to Use:
1. Open the script Gist link below.
2. Click **Raw**, then press `Ctrl + A` -> `Ctrl + C` to copy the entire code.
3. On the iGOT Karmayogi course page, press `F12` or `Ctrl + Shift + I` and switch to the **Console** tab.
4. Paste the script and hit Enter.
5. *(Optional — API/AI Features)*: Follow the in-tool prompts to configure your API key for assessment automation.

#### Script (`iGOTKarmayogi(CourseHelper).js`):
- **Gist Link:** https://gist.github.com/rShogun26/b21e3a3460b531a04e058b3362865c48

---

## 5. SigStick Sticker Pack Downloader (Bookmarklet)

Automatically detects, expands, and downloads an entire sticker pack from **SigStick (`sigstick.com/pack/...`)** in high-resolution, lossless **`.webp`** format packed into a single `.zip` file (excluding site icons and button badges).

#### How to Use:
1. Open the script Gist link below and copy the raw bookmarklet code (`Ctrl + A` -> `Ctrl + C`).
2. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**.
3. Set the **Name** to `SigStick DL` and paste the code into the **URL** field.
4. Browse packs at https://www.sigstick.com/, open any sticker pack (`https://www.sigstick.com/pack/...`), and click the **SigStick DL** bookmark. The `.zip` will download automatically.

#### Script (`SigPack(Stickers)_Downloader.js`):
- **Gist Link:** https://gist.github.com/rShogun26/2dbcd3f0d39e4cc65bd890b8b2ce8173

---

## 6. Google Classroom — Single Class Files Downloader (Bookmarklet)

Scans a Google Classroom **Classwork** or **Stream** page, expands collapsed posts, and lets you select and batch-download all attached PDFs, Docs, Slides, and Sheets.

#### How to Use:
1. Right-click your browser's **Bookmarks Bar** -> **Add Page / Add Bookmark**, name it `gc` (or `Classroom DL`), and paste the bookmarklet code below into the **URL** field.
2. Open your class in Chrome (`classroom.google.com`) and go to the **Classwork** or **Stream** tab.
3. Click the bookmark (on mobile Chrome, tap the address bar, type `gc`, and tap the starred **☆ `gc`** bookmark).
4. *(If posts are collapsed)* Tap **`1. Expand All Posts`** at the top of the popup to load all attached files.
5. Tap **`Select All / None`** or individual rows (`✅` / `⬜`), then tap **`Download Selected`** to download them all at once.

#### Bookmarklet (`Classroom Downloader`):
<details>
<summary>Click to expand bookmarklet</summary>

```javascript
javascript:(function(){var D=document,I=[],au=(location.pathname.match(/\/u\/(\d+)/)||[])[1]||'0';function E(g,t,s,f){var e=D.createElement(g);if(t)e.textContent=t;if(s)e.style.cssText=s;if(f)e.onclick=f;return e}var B=E('div','','position:fixed;inset:0;background:#121212;color:#fff;z-index:2147483647;overflow:auto;padding:16px;font-family:sans-serif;'),L=E('div'),S=E('button','','width:100%;background:#34a853;color:#fff;border:none;padding:14px;border-radius:8px;font-weight:bold;font-size:15px;margin-bottom:12px;');function R(){L.textContent='';var n=0;I.forEach(function(i){if(i.c)n++;var r=E('div','','display:flex;align-items:center;background:#222;border:1px solid '+(i.c?'#34a853':'#444')+';padding:10px;margin-bottom:8px;border-radius:8px;gap:10px;',function(){i.c=!i.c;R()}),a=E('a','⬇','background:#1a73e8;color:#fff;padding:6px 10px;border-radius:6px;text-decoration:none;font-weight:bold;',function(e){e.stopPropagation()});a.href=i.dl;a.target='_blank';r.append(E('span',i.c?'✅':'⬜'),E('span',i.t,'flex:1;font-size:13px;word-break:break-word;'),a);L.append(r)});S.textContent='Download Selected ('+n+')'}function F(){I=[];var s=new Set();D.querySelectorAll('a[href]').forEach(function(a){var u=a.href,m=u.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)||u.match(/[?&]id=([a-zA-Z0-9_-]+)/),d=u.match(/\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/),u2=(u.match(/authuser=(\d+)/)||[])[1]||au,id='',dl='';if(m){id=m[1];dl='https://drive.usercontent.google.com/download?id='+id+'&export=download&authuser='+u2}else if(d){id=d[2];dl='https://docs.google.com/'+d[1]+'/d/'+id+(d[1]==='presentation'?'/export/pdf?':'/export?format=pdf&')+'authuser='+u2}if(id&&!s.has(id)){s.add(id);var t=(a.innerText||a.getAttribute('aria-label')||id).replace(/Attachment:\s*[^:]+:\s*/i,'').replace(/\s+/g,' ').trim();I.push({t:t.slice(0,65)||'File',dl:dl,c:true})}});R()}S.onclick=function(){var q=I.filter(function(i){return i.c});q.forEach(function(i,k){setTimeout(function(){S.textContent='Downloading '+(k+1)+'/'+q.length+'...';if(!window.open(i.dl,'_blank')&&k===1)alert('Allow pop-ups in Chrome to batch download!')},k*1200)})};var T=E('div','','display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;'),A=E('div','','display:flex;gap:8px;margin-bottom:10px;'),bs='flex:1;background:#333;color:#fff;border:1px solid #555;padding:10px;border-radius:6px;font-weight:bold;font-size:12px;';T.append(E('h3','Classroom Downloader','margin:0;'),E('button','Close X','background:#e53935;color:#fff;border:none;padding:8px 12px;border-radius:6px;font-weight:bold;',function(){B.remove()}));A.append(E('button','1. Expand All Posts',bs,function(){D.querySelectorAll('[aria-expanded="false"]').forEach(function(e){e.click()});setTimeout(F,1000)}),E('button','Select All / None',bs,function(){var v=I.every(function(i){return i.c});I.forEach(function(i){i.c=!v});R()}));B.append(T,A,S,L);D.body.append(B);F()})();
```

</details>

---