if (!window.__gcBridgeReady) {
  window.__gcBridgeReady = true;
  window.addEventListener("message", (ev) => {
    if (ev.source !== window || !ev.data || ev.data.__gcZipReq == null) return;
    const { __gcZipReq: id, url } = ev.data;
    chrome.runtime.sendMessage({ type: "GC_FETCH", url }, (resp) => {
      const err = chrome.runtime.lastError;
      window.postMessage({
        __gcZipRes: id,
        payload: err ? { ok: false, error: err.message } : (resp || { ok: false, error: "No response" })
      }, "*");
    });
  });
}
