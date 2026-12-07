chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url || !tab.url.startsWith("https://classroom.google.com/")) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["bridge.js"],
      world: "ISOLATED"
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["downloader.js"],
      world: "MAIN"
    });
  } catch (err) {
    console.error("[Classroom Downloader]", err);
  }
});

function bytesToBase64(bytes) {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function parseContentDisposition(cd) {
  if (!cd) return "";
  const utf8 = cd.match(/filename\*=UTF-8\x27\x27([^;\r\n]+)/i);
  if (utf8) {
    try { return decodeURIComponent(utf8[1].trim()); } catch {}
  }
  const plain = cd.match(/filename="?([^";\r\n]+)"?/i);
  return plain ? plain[1].trim() : "";
}

async function fetchFileBytes(url) {
  let res = await fetch(url, { credentials: "include", redirect: "follow" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  let ct = (res.headers.get("content-type") || "").toLowerCase();
  let cd = res.headers.get("content-disposition") || "";

  // Handle Google Drive large-file virus-scan HTML interstitial if encountered
  if (ct.includes("text/html") && !cd) {
    const html = await res.text();
    const formMatch = html.match(/action="([^"]+download[^"]*)"/i);
    if (formMatch) {
      const actionUrl = new URL(formMatch[1].replace(/&amp;/g, "&"), res.url);
      for (const m of html.matchAll(/<input[^>]+type="hidden"[^>]+name="([^"]+)"[^>]+value="([^"]*)"/gi)) {
        actionUrl.searchParams.set(m[1], m[2]);
      }
      res = await fetch(actionUrl.toString(), { credentials: "include", redirect: "follow" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      ct = (res.headers.get("content-type") || "").toLowerCase();
      cd = res.headers.get("content-disposition") || "";
    } else {
      throw new Error("Received HTML instead of file");
    }
  }

  const buf = new Uint8Array(await res.arrayBuffer());
  if (!buf.length) throw new Error("Empty file");
  return {
    ok: true,
    b64: bytesToBase64(buf),
    cdName: parseContentDisposition(cd),
    ct
  };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "GC_FETCH" || !msg.url) return;
  fetchFileBytes(msg.url)
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: String(err && err.message || err) }));
  return true;
});
