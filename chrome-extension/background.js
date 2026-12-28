const SERVER = "http://127.0.0.1:3456";
const SERVER_OFFLINE_MSG = "Server Yora Reader belum jalan! Buka Yora Reader.vbs dulu ya (port 3456).";
const READER_RULE_ID = 9001;
let hdRuleSeq = 0;

async function fetchServerJson(pathname, options = {}) {
  let res;
  try {
    res = await fetch(`${SERVER}${pathname}`, options);
  } catch (err) {
    const isOffline = err?.name === "TypeError" || /failed to fetch/i.test(err?.message || "");
    throw new Error(isOffline ? SERVER_OFFLINE_MSG : (err?.message || "Gagal terhubung ke server lokal."));
  }
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error(`Respon server tidak valid (HTTP ${res.status}).`);
    }
  }
  if (!res.ok) {
    throw new Error(data.error || `Server error (HTTP ${res.status}).`);
  }
  return data;
}

async function setReaderImageRule(sourceUrl) {
  const origin = new URL(sourceUrl).origin + "/";
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [READER_RULE_ID],
    addRules: [
      {
        id: READER_RULE_ID,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [
            { header: "Referer", operation: "set", value: origin },
            { header: "Origin", operation: "remove" }
          ],
          responseHeaders: [
            { header: "Access-Control-Allow-Origin", operation: "set", value: "*" }
          ]
        },
        condition: {
          initiatorDomains: ["localhost", "127.0.0.1"],
          excludedRequestDomains: ["localhost", "127.0.0.1"],
          resourceTypes: ["image", "xmlhttprequest", "other"]
        }
      }
    ]
  });
}

async function fetchImageHdWithReferer(imgUrl, refererUrl) {
  let ruleId = null;
  try {
    const imgHost = new URL(imgUrl).hostname;
    let refererOrigin = "";
    if (refererUrl) {
      try { refererOrigin = new URL(refererUrl).origin + "/"; } catch (_) {}
    }

    if (refererOrigin && imgHost) {
      ruleId = 9100 + (++hdRuleSeq % 800);
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: [ruleId],
        addRules: [
          {
            id: ruleId,
            priority: 2,
            action: {
              type: "modifyHeaders",
              requestHeaders: [
                { header: "Referer", operation: "set", value: refererOrigin },
                { header: "Origin", operation: "remove" }
              ]
            },
            condition: {
              requestDomains: [imgHost],
              resourceTypes: ["xmlhttprequest", "other", "image"]
            }
          }
        ]
      });
    }

    const res = await fetch(imgUrl, { credentials: "include" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Gagal baca blob gambar."));
      reader.readAsDataURL(blob);
    });
  } finally {
    if (ruleId !== null) {
      try {
        await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [ruleId] });
      } catch (_) {}
    }
  }
}

function extractMangaPagesInTab() {
  const BAD_RE = /logo|avatar|icon|favicon|banner|ads?|sponsor|promo|gravatar|emoji|discord|patreon|ko-?fi|paypal|badge|spinner|loading|comment|pixel|tracker|\.svg(\?|$)/i;
  const results = [];
  const seen = new Set();
  const nodes = Array.from(document.querySelectorAll("img, canvas"));
  for (const el of nodes) {
    if (el.closest("header, footer, nav, aside, .comments, #comments, #disqus_thread")) continue;
    if (el.tagName === "CANVAS" && el.width >= 350 && el.height >= 300) {
      try {
        const d = el.toDataURL("image/jpeg", 0.94);
        if (d.length > 5000 && !seen.has(d)) { seen.add(d); results.push({ url: d }); }
      } catch (_) {}
      continue;
    }
    const raw = el.currentSrc || el.getAttribute("data-src") || el.src || "";
    if (!raw || BAD_RE.test(raw) || !/^https?:\/\//i.test(raw) || seen.has(raw)) continue;
    if ((el.naturalWidth >= 380 && el.naturalHeight >= 300) || el.getAttribute("data-src")) {
      seen.add(raw); results.push({ url: raw });
    }
  }
  return { title: document.title || location.hostname, sourceUrl: location.href, pages: results };
}

async function importPayloadToReader(payload) {
  const { title, sourceUrl, pages } = payload;
  await setReaderImageRule(sourceUrl);
  const data = await fetchServerJson("/api/import/direct", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, sourceUrl, pages })
  });
  chrome.tabs.create({ url: data.readerUrl });
}

chrome.commands.onCommand.addListener(async command => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    if (command === "toggle-in-tab-crop") {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["cropper.js"] });
    } else if (command === "send-to-yora-reader") {
      const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractMangaPagesInTab });
      if (result) await importPayloadToReader(result);
    }
  } catch (err) {
    console.error("[Yora Shortcut]", err);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "FETCH_IMAGE_HD") {
    (async () => {
      try {
        const ref = msg.referer || sender.tab?.url || "";
        const dataUrl = await fetchImageHdWithReferer(msg.url, ref);
        sendResponse({ ok: true, dataUrl });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (msg.type === "CAPTURE_TAB") {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" }, dataUrl => {
      if (chrome.runtime.lastError || !dataUrl) {
        sendResponse({ ok: false, error: chrome.runtime.lastError?.message || "Gagal menangkap layar." });
      } else {
        sendResponse({ ok: true, dataUrl });
      }
    });
    return true;
  }

  if (msg.type === "PING_SERVER") {
    fetchServerJson("/api/ping")
      .then(d => sendResponse({ ok: true, version: d.version || "" }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === "UPLOAD_PANEL") {
    fetchServerJson("/api/panels/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageData: msg.imageData })
    })
      .then(d => sendResponse({ ok: true, saved: d.saved, total: d.panels?.length || 0 }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === "DELETE_PANEL") {
    fetchServerJson(`/api/panels/${encodeURIComponent(msg.filename)}`, { method: "DELETE" })
      .then(d => sendResponse({ ok: true, total: d.panels?.length || 0 }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === "START_IMPORT") {
    (async () => {
      try {
        if (msg.payload) {
          await importPayloadToReader(msg.payload);
        } else if (msg.tabId) {
          const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: msg.tabId }, func: extractMangaPagesInTab });
          if (result) await importPayloadToReader(result);
        }
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }
});
