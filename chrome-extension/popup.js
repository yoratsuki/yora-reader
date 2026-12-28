const SERVER = "http://127.0.0.1:3456";
const statusEl = document.getElementById("status");
const cropInTabBtn = document.getElementById("cropInTabBtn");
const sendBtn = document.getElementById("sendBtn");
const shortcutsBtn = document.getElementById("shortcutsBtn");
const scCropBadge = document.getElementById("scCropBadge");
const scSendBadge = document.getElementById("scSendBadge");

function loadShortcutBadges() {
  try {
    if (!chrome.commands?.getAll) return;
    chrome.commands.getAll(cmds => {
      if (!Array.isArray(cmds)) return;
      for (const c of cmds) {
        if (c.name === "toggle-in-tab-crop") scCropBadge.textContent = c.shortcut || "Belum diset";
        if (c.name === "send-to-yora-reader") scSendBadge.textContent = c.shortcut || "Belum diset";
      }
    });
  } catch (_) {}
}

async function init() {
  loadShortcutBadges();
  try {
    const ping = await fetch(`${SERVER}/api/ping`);
    if (!ping.ok) throw new Error();
    statusEl.textContent = "Server Yora Reader aktif! Siap crop.";
    statusEl.className = "status ok";
    cropInTabBtn.disabled = false;
    sendBtn.disabled = false;
  } catch (_) {
    statusEl.textContent = "Server belum jalan! Jalankan Yora Reader.vbs dulu ya bro.";
    statusEl.className = "status err";
  }
}

cropInTabBtn.addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["cropper.js"] });
    window.close();
  } catch (err) {
    statusEl.textContent = "Gagal di tab ini: " + (err?.message || "Buka halaman web dulu.");
    statusEl.className = "status err";
  }
});

sendBtn.addEventListener("click", async () => {
  sendBtn.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    chrome.runtime.sendMessage({ type: "START_IMPORT", tabId: tab.id }, () => window.close());
  } catch (err) {
    sendBtn.disabled = false;
    statusEl.textContent = "Gagal: " + (err?.message || "Coba lagi.");
    statusEl.className = "status err";
  }
});

shortcutsBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
  window.close();
});

init();
