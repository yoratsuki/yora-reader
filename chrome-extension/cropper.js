(() => {
  if (window.__yoraCropperMounted) {
    if (typeof window.__yoraToggleCropActive === "function") {
      window.__yoraToggleCropActive();
    }
    return;
  }
  window.__yoraCropperMounted = true;

  const style = document.createElement("style");
  style.textContent = `
    #yora-bar {
      position: fixed; right: 16px; bottom: 16px; width: 178px;
      background: rgba(11, 19, 43, 0.94); color: #e8f1fb; border: 1px solid #1e3a5f;
      border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 6px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 12px;
      z-index: 2147483647; box-shadow: 0 8px 24px rgba(0,0,0,0.55);
      box-sizing: border-box;
    }
    #yora-bar * { box-sizing: border-box; }
    #yb-handle {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      cursor: grab; user-select: none; padding-bottom: 4px;
      border-bottom: 1px solid rgba(56,189,248,0.18);
    }
    #yb-handle:active { cursor: grabbing; }
    #yb-title {
      font-weight: 700; color: #38BDF8; font-size: 11.5px;
      display: flex; align-items: center; gap: 4px; white-space: nowrap;
    }
    #yb-grip { opacity: 0.6; letter-spacing: -1px; font-size: 11px; }
    #yora-bar button {
      border: 1px solid #264065; background: #16233d; color: #e8f1fb; padding: 6px 8px;
      border-radius: 6px; font-size: 11.5px; font-weight: 600; cursor: pointer;
      width: 100%; line-height: 1.2; text-align: center;
    }
    #yora-bar button:hover:not(:disabled) { filter: brightness(1.1); }
    #yora-bar button:disabled { opacity: 0.6; cursor: wait; }
    #yora-bar button.primary { background: #162848; border-color: rgba(56,189,248,0.55); color: #e0f2fe; }
    #yora-bar button.cyan { background: #38BDF8; border-color: #38BDF8; color: #0B132B; font-weight: 700; }
    #yora-bar button.danger {
      width: auto; padding: 2px 6px; font-size: 13px; line-height: 1;
      background: transparent; border-color: rgba(239,68,68,0.45); color: #fca5a5;
    }
    #yb-count {
      font-size: 10.5px; color: #94a3b8; text-align: center; line-height: 1.3;
    }
    #yora-overlay {
      position: fixed; inset: 0; z-index: 2147483646; cursor: default;
      user-select: none; display: none;
    }
    #yora-box {
      position: absolute; border: 2px solid #ffffff;
      box-shadow: 0 0 0 9999px rgba(0,0,0,0.62); cursor: move;
    }
    #yora-box.yora-saved-pulse {
      border-color: #38BDF8;
    }
    #yora-saved-badge {
      position: absolute; top: 8px; right: 8px;
      background: rgba(11, 19, 43, 0.92); color: #38BDF8;
      border: 1px solid #38BDF8; border-radius: 6px;
      padding: 3px 8px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 11px; font-weight: 700; line-height: 1.2; white-space: nowrap;
      pointer-events: none; opacity: 0;
      transition: opacity 0.16s ease;
    }
    #yora-saved-badge.show {
      opacity: 1;
    }
    #yora-box .yh { position: absolute; left: 0; right: 0; top: 50%; border-top: 1px dashed rgba(255,255,255,0.45); pointer-events: none; }
    #yora-box .yv { position: absolute; top: 0; bottom: 0; left: 50%; border-left: 1px dashed rgba(255,255,255,0.45); pointer-events: none; }
    #yora-box .h { position: absolute; background: #fff; border-radius: 999px; box-shadow: 0 1px 4px rgba(0,0,0,0.6); }
    #yora-box .h.nw, #yora-box .h.ne, #yora-box .h.sw, #yora-box .h.se { width: 12px; height: 12px; }
    #yora-box .h.n, #yora-box .h.s { width: 34px; height: 8px; left: 50%; transform: translateX(-50%); cursor: ns-resize; }
    #yora-box .h.e, #yora-box .h.w { width: 8px; height: 34px; top: 50%; transform: translateY(-50%); cursor: ew-resize; }
    #yora-box .h.nw { top: -6px; left: -6px; cursor: nwse-resize; }
    #yora-box .h.ne { top: -6px; right: -6px; cursor: nesw-resize; }
    #yora-box .h.sw { bottom: -6px; left: -6px; cursor: nesw-resize; }
    #yora-box .h.se { bottom: -6px; right: -6px; cursor: nwse-resize; }
    #yora-box .h.n { top: -4px; } #yora-box .h.s { bottom: -4px; }
    #yora-box .h.e { right: -4px; } #yora-box .h.w { left: -4px; }
    #yora-toast {
      position: fixed; top: 18px; left: 50%; transform: translateX(-50%);
      background: #14161b; color: #34d399; border: 1px solid #10b981;
      padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600;
      z-index: 2147483647; display: none; font-family: sans-serif;
      max-width: min(92vw, 520px); text-align: center;
    }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "yora-overlay";
  overlay.innerHTML = `
    <div id="yora-box">
      <div class="yh"></div><div class="yv"></div>
      <div id="yora-saved-badge"></div>
      <div class="h nw" data-h="nw"></div><div class="h n" data-h="n"></div><div class="h ne" data-h="ne"></div>
      <div class="h e" data-h="e"></div><div class="h se" data-h="se"></div><div class="h s" data-h="s"></div>
      <div class="h sw" data-h="sw"></div><div class="h w" data-h="w"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const bar = document.createElement("div");
  bar.id = "yora-bar";
  bar.innerHTML = `
    <div id="yb-handle" title="Geser toolbar ke mana saja">
      <span id="yb-title"><span id="yb-grip">⋮⋮</span>✂️ Yora Crop</span>
      <button id="yb-exit" class="danger" title="Tutup Yora Crop">&times;</button>
    </div>
    <button id="yb-toggle" class="primary">Pilih Area (C)</button>
    <button id="yb-save" class="cyan" style="display:none">Simpan Panel (V)</button>
    <span id="yb-count">C: Crop &bull; V: Simpan &bull; ^Z: Undo</span>
  `;
  document.body.appendChild(bar);

  const toast = document.createElement("div");
  toast.id = "yora-toast";
  document.body.appendChild(toast);

  const boxEl = overlay.querySelector("#yora-box");
  const savedBadgeEl = overlay.querySelector("#yora-saved-badge");
  const barHandle = bar.querySelector("#yb-handle");
  const toggleBtn = bar.querySelector("#yb-toggle");
  const saveBtn = bar.querySelector("#yb-save");
  const countEl = bar.querySelector("#yb-count");
  const exitBtn = bar.querySelector("#yb-exit");

  // Posisi toolbar draggable (default pojok kanan bawah agar tidak menutupi handle bawah crop)
  function applyBarPos(left, top) {
    const r = bar.getBoundingClientRect();
    const maxL = Math.max(8, window.innerWidth - r.width - 8);
    const maxT = Math.max(8, window.innerHeight - r.height - 8);
    const cl = Math.max(8, Math.min(Math.round(left), maxL));
    const ct = Math.max(8, Math.min(Math.round(top), maxT));
    bar.style.left = `${cl}px`;
    bar.style.top = `${ct}px`;
    bar.style.right = "auto";
    bar.style.bottom = "auto";
    return { left: cl, top: ct };
  }

  function clampBarToViewport() {
    if (bar.style.left && bar.style.left !== "auto") {
      applyBarPos(parseFloat(bar.style.left), parseFloat(bar.style.top));
    }
  }

  try {
    const savedBar = JSON.parse(localStorage.getItem("yora_bar_pos") || "null");
    if (savedBar && Number.isFinite(savedBar.left) && Number.isFinite(savedBar.top)) {
      applyBarPos(savedBar.left, savedBar.top);
    }
  } catch (_) {}

  barHandle.addEventListener("mousedown", e => {
    if (e.button !== 0 || e.target.closest("button")) return;
    e.preventDefault();
    const r = bar.getBoundingClientRect();
    const ox = e.clientX - r.left;
    const oy = e.clientY - r.top;
    let lastPos = { left: r.left, top: r.top };

    const onMove = mv => {
      lastPos = applyBarPos(mv.clientX - ox, mv.clientY - oy);
    };
    const onUp = () => {
      try { localStorage.setItem("yora_bar_pos", JSON.stringify(lastPos)); } catch (_) {}
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });
  window.addEventListener("resize", clampBarToViewport);

  const MIN_BOX = 48;
  let active = false;
  let isSaving = false;
  let undoStack = [];
  let box = { x: 0, y: 0, w: 0, h: 0 };
  let toastTimer = null;
  let savedFxTimer = null;
  let savedBadgeTimer = null;

  try {
    const saved = JSON.parse(localStorage.getItem("yora_last_crop_box") || "null");
    if (saved && saved.w >= MIN_BOX && saved.h >= MIN_BOX) box = saved;
  } catch (_) {}

  function rememberBox() {
    try { localStorage.setItem("yora_last_crop_box", JSON.stringify(box)); } catch (_) {}
  }

  function showToast(msg, isErr = false) {
    toast.textContent = msg;
    toast.style.color = isErr ? "#f87171" : "#34d399";
    toast.style.borderColor = isErr ? "#ef4444" : "#10b981";
    toast.style.display = "block";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.display = "none"; }, isErr ? 3600 : 2200);
  }

  function sendBgMessage(payload) {
    return new Promise(resolve => {
      try {
        chrome.runtime.sendMessage(payload, res => {
          if (chrome.runtime.lastError) {
            const msg = chrome.runtime.lastError.message || "";
            resolve({
              ok: false,
              error: /context invalidated/i.test(msg)
                ? "Ekstensi baru di-reload. Refresh tab ini dulu ya!"
                : msg
            });
            return;
          }
          resolve(res);
        });
      } catch (err) {
        const msg = err?.message || "";
        resolve({
          ok: false,
          error: /context invalidated/i.test(msg)
            ? "Ekstensi baru di-reload. Refresh tab ini dulu ya!"
            : (msg || "Gagal berkomunikasi dengan ekstensi.")
        });
      }
    });
  }

  function playSavedEffect(filename) {
    savedBadgeEl.textContent = `✓ ${filename}`;
    boxEl.classList.add("yora-saved-pulse");
    savedBadgeEl.classList.add("show");
    clearTimeout(savedFxTimer);
    clearTimeout(savedBadgeTimer);
    savedFxTimer = setTimeout(() => {
      boxEl.classList.remove("yora-saved-pulse");
    }, 320);
    savedBadgeTimer = setTimeout(() => {
      savedBadgeEl.classList.remove("show");
    }, 1050);
  }

  function syncBox() {
    boxEl.style.left = `${box.x}px`;
    boxEl.style.top = `${box.y}px`;
    boxEl.style.width = `${box.w}px`;
    boxEl.style.height = `${box.h}px`;
  }

  function setActive(on) {
    active = on;
    overlay.style.display = on ? "block" : "none";
    saveBtn.style.display = on ? "block" : "none";
    toggleBtn.textContent = on ? "Lanjut Scroll (C)" : "Pilih Area (C)";
    clampBarToViewport();
    if (on) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (box.w < MIN_BOX || box.h < MIN_BOX) {
        box = { x: Math.round(vw * 0.25), y: Math.round(vh * 0.15), w: Math.round(vw * 0.5), h: Math.round(vh * 0.65) };
      } else {
        box.w = Math.min(Math.max(box.w, MIN_BOX), vw);
        box.h = Math.min(Math.max(box.h, MIN_BOX), vh);
        box.x = Math.max(0, Math.min(box.x, vw - box.w));
        box.y = Math.max(0, Math.min(box.y, vh - box.h));
      }
      syncBox();
    }
  }
  window.__yoraToggleCropActive = () => setActive(!active);

  overlay.addEventListener("mousedown", e => {
    if (e.button !== 0) return;
    const h = e.target.dataset?.h || null;
    const isMove = !h && e.target === boxEl;
    // Abaikan klik/drag di luar area crop supaya kotak tidak rusak/hilang kalau kepencet
    if (!h && !isMove) return;

    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    const sb = { ...box };

    const onMove = mv => {
      const dx = mv.clientX - sx, dy = mv.clientY - sy;
      const vw = window.innerWidth, vh = window.innerHeight;
      if (isMove) {
        box.x = Math.max(0, Math.min(sb.x + dx, vw - sb.w));
        box.y = Math.max(0, Math.min(sb.y + dy, vh - sb.h));
      } else {
        let l = sb.x, t = sb.y, r = sb.x + sb.w, b = sb.y + sb.h;
        if (h.includes("w")) l = Math.max(0, Math.min(sb.x + dx, r - MIN_BOX));
        if (h.includes("e")) r = Math.min(vw, Math.max(sb.x + sb.w + dx, l + MIN_BOX));
        if (h.includes("n")) t = Math.max(0, Math.min(sb.y + dy, b - MIN_BOX));
        if (h.includes("s")) b = Math.min(vh, Math.max(sb.y + sb.h + dy, t + MIN_BOX));
        box = { x: l, y: t, w: r - l, h: b - t };
      }
      syncBox();
    };
    const onUp = () => {
      rememberBox();
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });

  // === Native HD Source Cropper v2.11 (Referer bypass + Canvas support + Multi-Image Stitch) ===
  const hdImgCache = new Map();

  function findIntersectingSourcesForBox(b) {
    const bArea = b.w * b.h;
    if (bArea <= 0) return [];
    const hits = [];
    let coveredArea = 0;

    for (const el of document.querySelectorAll("img, canvas")) {
      if (el.closest("#yora-overlay, #yora-bar, #yora-toast")) continue;
      const isCanvas = el.tagName === "CANVAS";
      const srcW = isCanvas ? el.width : el.naturalWidth;
      const srcH = isCanvas ? el.height : el.naturalHeight;
      if ((!isCanvas && !el.complete) || srcW < 150 || srcH < 150) continue;

      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) continue;

      const ix1 = Math.max(b.x, r.left);
      const iy1 = Math.max(b.y, r.top);
      const ix2 = Math.min(b.x + b.w, r.right);
      const iy2 = Math.min(b.y + b.h, r.bottom);
      if (ix2 <= ix1 || iy2 <= iy1) continue;

      const overlap = (ix2 - ix1) * (iy2 - iy1);
      coveredArea += overlap;
      hits.push({ el, isCanvas, rect: r, srcW, srcH, ix1, iy1, ix2, iy2 });
    }

    if (hits.length === 0 || coveredArea / bArea < 0.5) return [];
    return hits;
  }

  async function resolveHdDrawable(hit) {
    if (hit.isCanvas) {
      // Uji apakah canvas tidak tainted sebelum dipakai langsung
      try {
        const test = document.createElement("canvas");
        test.width = 1; test.height = 1;
        test.getContext("2d").drawImage(hit.el, 0, 0, 1, 1);
        test.toDataURL();
        return { drawable: hit.el, srcW: hit.el.width, srcH: hit.el.height };
      } catch (_) {
        return null;
      }
    }

    const src = hit.el.currentSrc || hit.el.src;
    if (!src) return null;

    // Jika same-origin atau data:/blob:, coba langsung tanpa round-trip background
    if (src.startsWith("data:") || src.startsWith("blob:")) {
      return { drawable: hit.el, srcW: hit.el.naturalWidth, srcH: hit.el.naturalHeight };
    }
    try {
      if (new URL(src, location.href).origin === location.origin) {
        const test = document.createElement("canvas");
        test.width = 1; test.height = 1;
        test.getContext("2d").drawImage(hit.el, 0, 0, 1, 1);
        test.toDataURL();
        return { drawable: hit.el, srcW: hit.el.naturalWidth, srcH: hit.el.naturalHeight };
      }
    } catch (_) {}

    let hdImg = hdImgCache.get(src);
    if (!hdImg) {
      const res = await sendBgMessage({ type: "FETCH_IMAGE_HD", url: src, referer: location.href });
      if (!res || !res.ok || !res.dataUrl) return null;
      hdImg = new Image();
      hdImg.src = res.dataUrl;
      const loaded = await new Promise(r => {
        hdImg.onload = () => r(true);
        hdImg.onerror = () => r(false);
      });
      if (!loaded || !hdImg.naturalWidth) return null;
      if (hdImgCache.size > 16) hdImgCache.clear();
      hdImgCache.set(src, hdImg);
    }
    return { drawable: hdImg, srcW: hdImg.naturalWidth, srcH: hdImg.naturalHeight };
  }

  async function tryNativeHdCrop(b) {
    const hits = findIntersectingSourcesForBox(b);
    if (!hits.length) return null;

    const resolved = await Promise.all(hits.map(async h => {
      const d = await resolveHdDrawable(h);
      return d ? { ...h, ...d } : null;
    }));
    const valid = resolved.filter(Boolean);
    if (!valid.length) return null;

    // Gunakan skala resolusi asli tertinggi dari gambar yang kena kotak crop
    let targetScaleX = 1;
    let targetScaleY = 1;
    for (const v of valid) {
      targetScaleX = Math.max(targetScaleX, v.srcW / v.rect.width);
      targetScaleY = Math.max(targetScaleY, v.srcH / v.rect.height);
    }

    // Batasi ukuran maksimum agar browser tetap aman & ringan
    const MAX_DIM = 6000;
    let outW = Math.max(1, Math.round(b.w * targetScaleX));
    let outH = Math.max(1, Math.round(b.h * targetScaleY));
    if (outW > MAX_DIM || outH > MAX_DIM) {
      const clamp = Math.min(MAX_DIM / outW, MAX_DIM / outH);
      targetScaleX *= clamp;
      targetScaleY *= clamp;
      outW = Math.max(1, Math.round(b.w * targetScaleX));
      outH = Math.max(1, Math.round(b.h * targetScaleY));
    }

    const c = document.createElement("canvas");
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    for (const v of valid) {
      const scaleX = v.srcW / v.rect.width;
      const scaleY = v.srcH / v.rect.height;
      const sx = Math.max(0, (v.ix1 - v.rect.left) * scaleX);
      const sy = Math.max(0, (v.iy1 - v.rect.top) * scaleY);
      const sw = Math.min(v.srcW - sx, (v.ix2 - v.ix1) * scaleX);
      const sh = Math.min(v.srcH - sy, (v.iy2 - v.iy1) * scaleY);
      if (sw <= 0 || sh <= 0) continue;

      const dx = (v.ix1 - b.x) * targetScaleX;
      const dy = (v.iy1 - b.y) * targetScaleY;
      const dw = (v.ix2 - v.ix1) * targetScaleX;
      const dh = (v.iy2 - v.iy1) * targetScaleY;
      ctx.drawImage(v.drawable, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    return {
      imageData: c.toDataURL("image/png"),
      sw: outW,
      sh: outH,
      isHd: true,
      stitched: valid.length > 1
    };
  }

  async function saveCrop() {
    if (!active || isSaving || box.w < 10 || box.h < 10) return;
    isSaving = true;
    saveBtn.disabled = true;
    rememberBox();

    try {
      let result = null;
      try {
        result = await tryNativeHdCrop(box);
      } catch (_) {
        result = null;
      }

      if (!result) {
        overlay.style.display = "none";
        bar.style.display = "none";
        toast.style.display = "none";
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

        const cap = await sendBgMessage({ type: "CAPTURE_TAB" });
        bar.style.display = "flex";
        overlay.style.display = "block";

        if (!cap || !cap.ok) {
          showToast(cap?.error || "Gagal menangkap layar.", true);
          return;
        }

        const img = new Image();
        img.src = cap.dataUrl;
        await new Promise(r => { img.onload = r; });

        const dpr = img.naturalWidth / window.innerWidth;
        const sx = Math.round(box.x * dpr);
        const sy = Math.round(box.y * dpr);
        const sw = Math.max(1, Math.round(box.w * dpr));
        const sh = Math.max(1, Math.round(box.h * dpr));

        const c = document.createElement("canvas");
        c.width = sw; c.height = sh;
        c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        result = { imageData: c.toDataURL("image/png"), sw, sh, isHd: false, stitched: false };
      }

      const up = await sendBgMessage({ type: "UPLOAD_PANEL", imageData: result.imageData });
      if (up && up.ok) {
        undoStack.push(up.saved);
        countEl.textContent = `${up.total} panel tersimpan`;
        const tag = result.isHd ? (result.stitched ? "HD Stitch" : "HD Asli") : "Layar";
        playSavedEffect(up.saved);
        showToast(`Tersimpan (${tag}): ${up.saved} (${result.sw}×${result.sh}px)`);
      } else {
        showToast(up?.error || "Gagal menyimpan ke server lokal.", true);
      }
    } finally {
      isSaving = false;
      saveBtn.disabled = false;
    }
  }

  toggleBtn.addEventListener("click", () => setActive(!active));
  saveBtn.addEventListener("click", saveCrop);
  exitBtn.addEventListener("click", () => {
    clearTimeout(toastTimer);
    clearTimeout(savedFxTimer);
    clearTimeout(savedBadgeTimer);
    overlay.remove(); bar.remove(); toast.remove(); style.remove();
    window.__yoraCropperMounted = false;
    window.__yoraToggleCropActive = null;
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", clampBarToViewport);
  });

  async function onKey(e) {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      setActive(!active);
    } else if (active && (((e.key.toLowerCase() === "v") && !e.ctrlKey && !e.metaKey) || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      saveCrop();
    } else if (active && e.key === "Escape") {
      e.preventDefault();
      setActive(false);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && undoStack.length > 0) {
      e.preventDefault();
      const last = undoStack[undoStack.length - 1];
      const del = await sendBgMessage({ type: "DELETE_PANEL", filename: last });
      if (del && del.ok) {
        undoStack.pop();
        countEl.textContent = `${del.total} panel tersimpan`;
        showToast(`Undo: ${last} dihapus`);
      } else {
        showToast(del?.error || "Gagal undo panel di server lokal.", true);
      }
    }
  }
  window.addEventListener("keydown", onKey);
  setActive(true);
  sendBgMessage({ type: "PING_SERVER" }).then(res => {
    if (!res || !res.ok) {
      showToast(res?.error || "Server Yora Reader belum jalan! Buka Yora Reader.vbs dulu ya (port 3456).", true);
    }
  });
})();
