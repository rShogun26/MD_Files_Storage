const stateLabel = document.getElementById("state-label");
const timerLabel = document.getElementById("timer-label");
const openBtn = document.getElementById("open-btn");
const recControls = document.getElementById("rec-controls");
const pauseBtn = document.getElementById("pause-btn");
const stopBtn = document.getElementById("stop-btn");
const noteEl = document.getElementById("note");

let discordTabId = null;

function formatTime(secs) {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function applyState(st) {
  if (!st) return;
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

async function refreshState() {
  const tabs = await chrome.tabs.query({ url: "https://discord.com/*" });
  const tab = tabs.find((t) => t.active) || tabs[0];
  if (!tab) {
    discordTabId = null;
    stateLabel.textContent = "Discord Not Open";
    openBtn.disabled = true;
    return;
  }
  discordTabId = tab.id;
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

refreshState();
setInterval(refreshState, 500);