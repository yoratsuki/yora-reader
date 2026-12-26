const chapterUrlInput = document.getElementById("chapterUrl");
const loadBtn = document.getElementById("loadBtn");
const widthSlider = document.getElementById("widthSlider");
const widthVal = document.getElementById("widthVal");
const marginSlider = document.getElementById("marginSlider");
const marginVal = document.getElementById("marginVal");
const downloadChapterBtn = document.getElementById("downloadChapterBtn");
const chapterMetaBar = document.getElementById("chapterMetaBar");
const backToChaptersBtn = document.getElementById("backToChaptersBtn");
const prevChapterBtn = document.getElementById("prevChapterBtn");
const nextChapterBtn = document.getElementById("nextChapterBtn");
const bottomNav = document.getElementById("bottomNav");
const bottomPrevBtn = document.getElementById("bottomPrevBtn");
const bottomListBtn = document.getElementById("bottomListBtn");
const bottomNextBtn = document.getElementById("bottomNextBtn");
const chapterTitleText = document.getElementById("chapterTitleText");
const pageCountText = document.getElementById("pageCountText");
const emptyState = document.getElementById("emptyState");
const chapterPicker = document.getElementById("chapterPicker");
const pickerMangaTitle = document.getElementById("pickerMangaTitle");
const pickerStats = document.getElementById("pickerStats");
const langSelect = document.getElementById("langSelect");
const chapterSearchInput = document.getElementById("chapterSearchInput");
const chapterGrid = document.getElementById("chapterGrid");
const chapterPerPageSelect = document.getElementById("chapterPerPageSelect");
const chapterPaginationTop = document.getElementById("chapterPaginationTop");
const chapterPaginationBottom = document.getElementById("chapterPaginationBottom");
let chapterPickerPage = 1;
let chapterPickerPerPage = 20;
const pagesList = document.getElementById("pagesList");
const panelList = document.getElementById("panelList");
const panelCount = document.getElementById("panelCount");
const openFolderBtn = document.getElementById("openFolderBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const toastEl = document.getElementById("toast");

// Modal Preview Panel Terkumpul
const panelPreviewModal = document.getElementById("panelPreviewModal");
const previewPanelImg = document.getElementById("previewPanelImg");
const previewPanelName = document.getElementById("previewPanelName");
const previewPanelDim = document.getElementById("previewPanelDim");
const previewPrevBtn = document.getElementById("previewPrevBtn");
const previewNextBtn = document.getElementById("previewNextBtn");
const previewDeleteBtn = document.getElementById("previewDeleteBtn");
const closePreviewBtn = document.getElementById("closePreviewBtn");
let cachedPanels = [];
let previewPanelIndex = -1;

// Modal Free Crop elements
const cropModal = document.getElementById("cropModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const cropStage = document.getElementById("cropStage");
const cropCanvas = document.getElementById("cropCanvas");
const cropOverlay = document.getElementById("cropOverlay");
const cropRectEl = document.getElementById("cropRect");
const cropSizeBadge = document.getElementById("cropSizeBadge");
const rotSlider = document.getElementById("rotSlider");
const rotVal = document.getElementById("rotVal");
const cropResetBtn = document.getElementById("cropResetBtn");
const cropSaveCloseBtn = document.getElementById("cropSaveCloseBtn");

const readerContainer = document.getElementById("readerContainer");
const tabListEl = document.getElementById("tabList");
const newTabBtn = document.getElementById("newTabBtn");

let currentTitleData = null;
let filteredChapters = [];
let currentChapterIndex = -1;
let currentChapter = null;
let undoStack = [];
let toastTimer = null;

// --- Multi-Tab Manager (v2.8) ---
let tabSeq = 1;
let tabs = [];
let activeTabId = null;

function createTabState(label = "Tab Baru") {
  const host = document.createElement("div");
  host.className = "pages-list";
  host.hidden = true;
  pagesList.parentNode.insertBefore(host, pagesList.nextSibling);
  return {
    id: `T${tabSeq++}`,
    label,
    view: "empty", // "empty" | "picker" | "chapter"
    urlInput: "",
    titleData: null,
    selectedLang: "ALL",
    searchQuery: "",
    filteredChapters: [],
    chapterIndex: -1,
    chapter: null,
    pagesEl: host,
    pickerPage: 1,
    scrollTop: 0,
    loading: false
  };
}

function getTab(id = activeTabId) {
  return tabs.find(t => t.id === id) || null;
}

function shortTabTitle(data) {
  if (!data) return "Tab Baru";
  if (data.type === "title") return `📚 ${data.mangaTitle || "Daftar Chapter"}`;
  const chNum = data.chapterNum != null && data.chapterNum !== "" ? `Ch.${data.chapterNum}` : "";
  const baseTitle = data.fullTitle || data.mangaTitle || "Chapter";
  if (chNum && data.mangaTitle) return `${chNum} — ${data.mangaTitle}`;
  return baseTitle;
}

function saveActiveTabSnapshot() {
  const t = getTab();
  if (!t) return;
  t.urlInput = chapterUrlInput.value;
  t.titleData = currentTitleData;
  t.selectedLang = langSelect.value || "ALL";
  t.searchQuery = chapterSearchInput ? chapterSearchInput.value : "";
  t.filteredChapters = filteredChapters;
  t.chapterIndex = currentChapterIndex;
  t.chapter = currentChapter;
  t.pickerPage = chapterPickerPage;
  t.scrollTop = readerContainer.scrollTop;
}

function renderTabBar() {
  if (!tabListEl) return;
  tabListEl.innerHTML = "";
  for (const t of tabs) {
    const el = document.createElement("div");
    el.className = "reader-tab" + (t.id === activeTabId ? " active" : "");
    el.title = `${t.label}
Klik untuk pindah • Klik tengah (scroll) untuk tutup tab`;

    if (t.loading) {
      const sp = document.createElement("span");
      sp.className = "reader-tab-spin";
      el.appendChild(sp);
    }

    const ttl = document.createElement("span");
    ttl.className = "reader-tab-title";
    ttl.textContent = t.label;
    el.appendChild(ttl);

    if (tabs.length > 1) {
      const cls = document.createElement("button");
      cls.className = "reader-tab-close";
      cls.textContent = "×";
      cls.title = "Tutup tab";
      cls.addEventListener("click", e => {
        e.stopPropagation();
        closeTab(t.id);
      });
      el.appendChild(cls);
    }

    el.addEventListener("mousedown", e => {
      if (e.button === 1) e.preventDefault();
    });
    el.addEventListener("auxclick", e => {
      if (e.button === 1) {
        e.preventDefault();
        closeTab(t.id);
      }
    });
    el.addEventListener("click", () => switchToTab(t.id));
    tabListEl.appendChild(el);
  }
}

function applyTabToDOM(t) {
  if (!t) return;
  currentTitleData = t.titleData;
  filteredChapters = t.filteredChapters || [];
  currentChapterIndex = t.chapterIndex ?? -1;
  currentChapter = t.chapter;
  chapterPickerPage = t.pickerPage || 1;
  if (chapterSearchInput) chapterSearchInput.value = t.searchQuery || "";
  chapterUrlInput.value = t.urlInput || "";

  // Hide original pagesList & all other tab pagesEl
  pagesList.hidden = true;
  for (const item of tabs) {
    if (item.pagesEl) item.pagesEl.hidden = (item.id !== t.id || t.view !== "chapter");
  }

  if (t.view === "chapter" && t.chapter) {
    emptyState.hidden = true;
    chapterPicker.hidden = true;
    chapterMetaBar.hidden = false;
    chapterTitleText.textContent = t.chapter.fullTitle || t.label;
    pageCountText.textContent = `${t.chapter.totalPages} halaman (${t.chapter.source})`;
    downloadChapterBtn.disabled = false;
    if (t.titleData) {
      syncLangDropdownFromTab(t);
    }
    updateNavButtons();
  } else if (t.view === "picker" && t.titleData) {
    emptyState.hidden = true;
    chapterMetaBar.hidden = true;
    bottomNav.hidden = true;
    downloadChapterBtn.disabled = true;
    chapterPicker.hidden = false;
    syncLangDropdownFromTab(t);
    renderChapterList();
  } else {
    emptyState.hidden = false;
    chapterPicker.hidden = true;
    chapterMetaBar.hidden = true;
    bottomNav.hidden = true;
    downloadChapterBtn.disabled = true;
  }

  requestAnimationFrame(() => {
    readerContainer.scrollTop = t.scrollTop || 0;
  });
  renderTabBar();
}

function syncLangDropdownFromTab(t) {
  if (!t.titleData) return;
  const langs = [...new Set(t.titleData.chapters.map(c => c.lang))].sort();
  langSelect.innerHTML = `<option value="ALL">Semua (${t.titleData.chapters.length})</option>`;
  for (const l of langs) {
    const count = t.titleData.chapters.filter(c => c.lang === l).length;
    const opt = document.createElement("option");
    opt.value = l;
    opt.textContent = `${l} (${count})`;
    langSelect.appendChild(opt);
  }
  langSelect.value = (t.selectedLang && (t.selectedLang === "ALL" || langs.includes(t.selectedLang))) ? t.selectedLang : "ALL";
}

function switchToTab(tabId) {
  if (tabId === activeTabId) return;
  saveActiveTabSnapshot();
  activeTabId = tabId;
  applyTabToDOM(getTab(tabId));
}

function addNewTab(activate = true, label = "Tab Baru") {
  if (activate) saveActiveTabSnapshot();
  const t = createTabState(label);
  tabs.push(t);
  if (activate) {
    activeTabId = t.id;
    applyTabToDOM(t);
  } else {
    renderTabBar();
  }
  return t;
}

function closeTab(tabId) {
  if (tabs.length <= 1) {
    // Reset tab terakhir jadi kosong
    const only = tabs[0];
    only.label = "Tab Baru";
    only.view = "empty";
    only.urlInput = "";
    only.titleData = null;
    only.filteredChapters = [];
    only.chapterIndex = -1;
    only.chapter = null;
    only.scrollTop = 0;
    only.pagesEl.innerHTML = "";
    applyTabToDOM(only);
    return;
  }
  const idx = tabs.findIndex(t => t.id === tabId);
  if (idx === -1) return;
  const [removed] = tabs.splice(idx, 1);
  if (removed.pagesEl) removed.pagesEl.remove();
  if (activeTabId === tabId) {
    const next = tabs[Math.min(idx, tabs.length - 1)];
    activeTabId = next.id;
    applyTabToDOM(next);
  } else {
    renderTabBar();
  }
}

if (newTabBtn) {
  newTabBtn.addEventListener("click", () => {
    addNewTab(true, "Tab Baru");
    chapterUrlInput.focus();
  });
}

function openChapterInNewTab(ch, titleDataSnapshot, selectedLangSnapshot, filteredSnapshot, idx) {
  saveActiveTabSnapshot();
  const t = addNewTab(false, ch.label || "Memuat...");
  t.titleData = titleDataSnapshot;
  t.selectedLang = selectedLangSnapshot || "ALL";
  t.filteredChapters = filteredSnapshot ? [...filteredSnapshot] : [];
  t.chapterIndex = idx;
  t.urlInput = ch.url;
  showToast(`Membuka ${ch.label || "chapter"} di tab baru...`, "success");
  openUrlInTab(t, ch.url, true);
}

// Inisialisasi tab pertama
(function initFirstTab() {
  const first = createTabState("Tab Baru");
  tabs.push(first);
  activeTabId = first.id;
  pagesList.hidden = true;
  renderTabBar();
})();

// Crop modal state
let activeCropImg = null;
let displayW = 0;
let displayH = 0;
let cropBox = { x: 0, y: 0, w: 0, h: 0 };
let cropRotation = 0;

function showToast(msg, type = "success") {
  toastEl.textContent = msg;
  toastEl.className = `toast ${type}`;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

// --- Pengaturan Lebar & Margin ---
function applyLayoutSettings() {
  const w = widthSlider.value;
  const m = marginSlider.value;
  document.documentElement.style.setProperty("--page-width", `${w}%`);
  document.documentElement.style.setProperty("--page-margin", `${m}px`);
  widthVal.textContent = `${w}%`;
  marginVal.textContent = `${m}px`;
  localStorage.setItem("yora_reader_width", w);
  localStorage.setItem("yora_reader_margin", m);
}

const savedWidth = localStorage.getItem("yora_reader_width");
const savedMargin = localStorage.getItem("yora_reader_margin");
if (savedWidth) widthSlider.value = savedWidth;
if (savedMargin) marginSlider.value = savedMargin;
applyLayoutSettings();

widthSlider.addEventListener("input", applyLayoutSettings);
marginSlider.addEventListener("input", applyLayoutSettings);

// --- Sidebar Panel ---
async function refreshPanels(scrollToBottom = false) {
  try {
    const res = await fetch("/api/panels");
    const data = await res.json();
    renderPanels(data.panels || [], scrollToBottom);
  } catch (err) {
    console.error(err);
  }
}

function renderPanels(panels, scrollToBottom = false) {
  cachedPanels = panels;
  panelCount.textContent = `${panels.length} panel`;
  panelList.innerHTML = "";
  const ts = Date.now();
  panels.forEach((p, idx) => {
    const card = document.createElement("div");
    card.className = "panel-card";
    card.innerHTML = `
      <img src="${p.url}?t=${ts}" alt="${p.name}" loading="lazy" title="Klik untuk preview besar" />
      <div class="panel-card-footer">
        <span>${p.name}</span>
        <button class="panel-delete-btn" title="Hapus panel ini">&times;</button>
      </div>
    `;
    card.querySelector("img").addEventListener("click", () => openPanelPreview(idx));
    card.querySelector(".panel-delete-btn").addEventListener("click", async () => {
      await deletePanel(p.name);
    });
    panelList.appendChild(card);
  });
  if (scrollToBottom) {
    panelList.scrollTop = panelList.scrollHeight;
  }
  if (panelPreviewModal && !panelPreviewModal.hidden) {
    if (cachedPanels.length === 0) {
      closePanelPreview();
    } else {
      previewPanelIndex = Math.min(previewPanelIndex, cachedPanels.length - 1);
      showPanelPreviewAt(previewPanelIndex);
    }
  }
}

function showPanelPreviewAt(idx) {
  if (idx < 0 || idx >= cachedPanels.length) return;
  previewPanelIndex = idx;
  const p = cachedPanels[idx];
  previewPanelName.textContent = `${p.name} (${idx + 1}/${cachedPanels.length})`;
  previewPanelDim.textContent = "Memuat...";
  previewPanelImg.onload = () => {
    previewPanelDim.textContent = `${previewPanelImg.naturalWidth} × ${previewPanelImg.naturalHeight} px`;
  };
  previewPanelImg.src = `${p.url}?t=${Date.now()}`;
  previewPrevBtn.disabled = idx <= 0;
  previewNextBtn.disabled = idx >= cachedPanels.length - 1;
}

function openPanelPreview(idx) {
  if (!panelPreviewModal || idx < 0 || idx >= cachedPanels.length) return;
  panelPreviewModal.hidden = false;
  showPanelPreviewAt(idx);
}

function closePanelPreview() {
  if (!panelPreviewModal) return;
  panelPreviewModal.hidden = true;
  previewPanelIndex = -1;
}

if (closePreviewBtn) closePreviewBtn.addEventListener("click", closePanelPreview);
if (panelPreviewModal) {
  panelPreviewModal.addEventListener("mousedown", e => {
    if (e.target === panelPreviewModal) closePanelPreview();
  });
}
if (previewPrevBtn) previewPrevBtn.addEventListener("click", () => showPanelPreviewAt(previewPanelIndex - 1));
if (previewNextBtn) previewNextBtn.addEventListener("click", () => showPanelPreviewAt(previewPanelIndex + 1));
if (previewDeleteBtn) {
  previewDeleteBtn.addEventListener("click", async () => {
    const p = cachedPanels[previewPanelIndex];
    if (p) await deletePanel(p.name);
  });
}

async function deletePanel(name) {
  const res = await fetch(`/api/panels/${encodeURIComponent(name)}`, { method: "DELETE" });
  const data = await res.json();
  renderPanels(data.panels || []);
  showToast(`Dihapus: ${name}`, "success");
}

clearAllBtn.addEventListener("click", async () => {
  if (!confirm("Hapus SEMUA panel di folder import_panels?")) return;
  const res = await fetch("/api/panels/__all__", { method: "DELETE" });
  const data = await res.json();
  undoStack = [];
  renderPanels(data.panels || []);
  showToast("Semua panel berhasil dibersihkan!", "success");
});

openFolderBtn.addEventListener("click", async () => {
  await fetch("/api/open-folder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target: "panels" })
  });
});

// --- Daftar Chapter & Navigasi Prev / Next ---
function populateTitleData(titleData, preferredLang = null) {
  currentTitleData = titleData;
  const langs = [...new Set(titleData.chapters.map(c => c.lang))].sort();
  langSelect.innerHTML = `<option value="ALL">Semua (${titleData.chapters.length})</option>`;
  for (const l of langs) {
    const count = titleData.chapters.filter(c => c.lang === l).length;
    const opt = document.createElement("option");
    opt.value = l;
    opt.textContent = `${l} (${count})`;
    langSelect.appendChild(opt);
  }
  if (preferredLang && langs.includes(preferredLang)) {
    langSelect.value = preferredLang;
  } else if (langs.includes("EN")) {
    langSelect.value = "EN";
  } else if (langs.includes("ID")) {
    langSelect.value = "ID";
  }
  applyFilteredChapters();
}

function applyFilteredChapters() {
  if (!currentTitleData) return;
  const selectedLang = langSelect.value;
  const rawQuery = chapterSearchInput ? chapterSearchInput.value.trim().toLowerCase() : "";
  const numOnly = /^\d+(\.\d+)?$/.test(rawQuery);
  filteredChapters = currentTitleData.chapters.filter(ch => {
    if (selectedLang !== "ALL" && ch.lang !== selectedLang) return false;
    if (!rawQuery) return true;
    const chStr = String(ch.chapter || "").toLowerCase();
    const lblStr = String(ch.label || "").toLowerCase();
    const grpStr = String(ch.group || "").toLowerCase();
    if (numOnly) {
      return chStr === rawQuery || chStr.startsWith(rawQuery + ".") || chStr.includes(rawQuery) || lblStr.includes(rawQuery);
    }
    return lblStr.includes(rawQuery) || chStr.includes(rawQuery) || grpStr.includes(rawQuery);
  });
  if (currentChapter) {
    currentChapterIndex = filteredChapters.findIndex(c => c.id === currentChapter.chapterId);
  }
  renderChapterList();
  updateNavButtons();
}

function showChapterPickerView() {
  if (!currentTitleData) return;
  const t = getTab();
  if (t) {
    t.view = "picker";
    t.label = `📚 ${currentTitleData.mangaTitle || "Daftar Chapter"}`;
    t.titleData = currentTitleData;
    t.selectedLang = langSelect.value || "ALL";
    t.filteredChapters = filteredChapters;
    t.scrollTop = 0;
    if (t.pagesEl) t.pagesEl.hidden = true;
  }
  emptyState.hidden = true;
  chapterMetaBar.hidden = true;
  bottomNav.hidden = true;
  downloadChapterBtn.disabled = true;
  chapterPicker.hidden = false;
  renderChapterList();
  renderTabBar();
  readerContainer.scrollTop = 0;
}

function renderPaginationBar(container, totalPages, startIdx, endIdx, totalItems) {
  if (!container) return;
  if (totalPages <= 1) {
    container.hidden = true;
    container.innerHTML = "";
    return;
  }
  container.hidden = false;
  container.innerHTML = "";

  const info = document.createElement("span");
  info.className = "pg-info";
  info.textContent = `Menampilkan ${startIdx + 1}–${endIdx} dari ${totalItems}`;
  container.appendChild(info);

  const btnGroup = document.createElement("div");
  btnGroup.className = "pg-buttons";

  const makeBtn = (label, pageTarget, opts = {}) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pg-btn" + (opts.active ? " active" : "");
    b.textContent = label;
    if (opts.title) b.title = opts.title;
    if (opts.disabled) b.disabled = true;
    else {
      b.addEventListener("click", () => {
        chapterPickerPage = pageTarget;
        renderChapterList();
        readerContainer.scrollTop = 0;
      });
    }
    return b;
  };

  btnGroup.appendChild(makeBtn("◀", Math.max(1, chapterPickerPage - 1), { disabled: chapterPickerPage <= 1, title: "Halaman sebelumnya" }));

  // Bangun daftar nomor halaman dengan ellipsis rapi (misal 1 ... 4 5 6 ... 26)
  const pagesToShow = new Set([1, totalPages]);
  for (let p = Math.max(1, chapterPickerPage - 2); p <= Math.min(totalPages, chapterPickerPage + 2); p++) {
    pagesToShow.add(p);
  }
  const sortedPages = Array.from(pagesToShow).sort((a, b) => a - b);
  let lastP = 0;
  for (const p of sortedPages) {
    if (lastP && p - lastP > 1) {
      const dots = document.createElement("span");
      dots.className = "pg-dots";
      dots.textContent = "…";
      btnGroup.appendChild(dots);
    }
    const rStart = (p - 1) * chapterPickerPerPage + 1;
    const rEnd = Math.min(totalItems, p * chapterPickerPerPage);
    btnGroup.appendChild(
      makeBtn(String(p), p, {
        active: p === chapterPickerPage,
        title: `Page ${p} (chapter ke-${rStart} sampai ${rEnd})`
      })
    );
    lastP = p;
  }

  btnGroup.appendChild(makeBtn("▶", Math.min(totalPages, chapterPickerPage + 1), { disabled: chapterPickerPage >= totalPages, title: "Halaman berikutnya" }));
  container.appendChild(btnGroup);
}

function renderChapterList() {
  if (!currentTitleData) return;
  pickerMangaTitle.textContent = currentTitleData.mangaTitle;
  pickerStats.textContent = `${filteredChapters.length} chapter tersedia (${currentTitleData.source})`;
  chapterGrid.innerHTML = "";

  if (filteredChapters.length === 0) {
    chapterGrid.innerHTML = `<p class="sub">Tidak ada chapter yang cocok dengan filter ini.</p>`;
    if (chapterPaginationTop) chapterPaginationTop.hidden = true;
    if (chapterPaginationBottom) chapterPaginationBottom.hidden = true;
    return;
  }

  const perPage = chapterPickerPerPage > 0 ? chapterPickerPerPage : filteredChapters.length;
  const totalPages = Math.max(1, Math.ceil(filteredChapters.length / perPage));
  if (chapterPickerPage > totalPages) chapterPickerPage = totalPages;
  if (chapterPickerPage < 1) chapterPickerPage = 1;

  const startIdx = (chapterPickerPage - 1) * perPage;
  const endIdx = Math.min(filteredChapters.length, startIdx + perPage);

  renderPaginationBar(chapterPaginationTop, totalPages, startIdx, endIdx, filteredChapters.length);
  renderPaginationBar(chapterPaginationBottom, totalPages, startIdx, endIdx, filteredChapters.length);

  for (let idx = startIdx; idx < endIdx; idx++) {
    const ch = filteredChapters[idx];
    const btn = document.createElement("button");
    btn.className = "chapter-item";
    if (currentChapter && ch.id === currentChapter.chapterId) {
      btn.classList.add("active-chapter");
    }
    btn.innerHTML = `
      <div>
        <div class="chapter-item-title">${ch.label}</div>
        <div class="chapter-item-sub">${ch.group || "Scanlation"}</div>
      </div>
      <div class="chapter-item-meta">
        <span class="lang-pill">${ch.lang}</span>
        <span class="badge">${ch.pages} hal</span>
      </div>
    `;
    btn.title = "Klik kiri: buka di sini • Klik tombol scroll (tengah) / Ctrl+Klik: buka di Tab Baru";
    btn.addEventListener("mousedown", e => {
      if (e.button === 1) e.preventDefault();
    });
    btn.addEventListener("auxclick", e => {
      if (e.button === 1) {
        e.preventDefault();
        openChapterInNewTab(ch, currentTitleData, langSelect.value, filteredChapters, idx);
      }
    });
    btn.addEventListener("click", e => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        openChapterInNewTab(ch, currentTitleData, langSelect.value, filteredChapters, idx);
        return;
      }
      currentChapterIndex = idx;
      openUrl(ch.url, true);
    });
    chapterGrid.appendChild(btn);
  }
}

langSelect.addEventListener("change", () => {
  chapterPickerPage = 1;
  applyFilteredChapters();
});

if (chapterSearchInput) {
  chapterSearchInput.addEventListener("input", () => {
    chapterPickerPage = 1;
    applyFilteredChapters();
  });
  chapterSearchInput.addEventListener("keydown", e => {
    if (e.key === "Escape" && chapterSearchInput.value) {
      e.preventDefault();
      chapterSearchInput.value = "";
      chapterPickerPage = 1;
      applyFilteredChapters();
    }
  });
}

if (chapterPerPageSelect) {
  chapterPerPageSelect.addEventListener("change", () => {
    chapterPickerPerPage = parseInt(chapterPerPageSelect.value, 10) || 0;
    chapterPickerPage = 1;
    renderChapterList();
  });
}

function goPrevChapter() {
  if (currentChapterIndex > 0) {
    currentChapterIndex--;
    openUrl(filteredChapters[currentChapterIndex].url, true);
  }
}

function goNextChapter() {
  if (currentChapterIndex >= 0 && currentChapterIndex < filteredChapters.length - 1) {
    currentChapterIndex++;
    openUrl(filteredChapters[currentChapterIndex].url, true);
  }
}

backToChaptersBtn.addEventListener("click", showChapterPickerView);
bottomListBtn.addEventListener("click", showChapterPickerView);
function bindNavBtn(btn, dir) {
  btn.addEventListener("mousedown", e => { if (e.button === 1) e.preventDefault(); });
  btn.addEventListener("auxclick", e => {
    if (e.button !== 1) return;
    e.preventDefault();
    const nextIdx = currentChapterIndex + dir;
    if (nextIdx >= 0 && nextIdx < filteredChapters.length) {
      openChapterInNewTab(filteredChapters[nextIdx], currentTitleData, langSelect.value, filteredChapters, nextIdx);
    }
  });
  btn.addEventListener("click", e => {
    const nextIdx = currentChapterIndex + dir;
    if ((e.ctrlKey || e.metaKey) && nextIdx >= 0 && nextIdx < filteredChapters.length) {
      e.preventDefault();
      openChapterInNewTab(filteredChapters[nextIdx], currentTitleData, langSelect.value, filteredChapters, nextIdx);
      return;
    }
    if (dir < 0) goPrevChapter(); else goNextChapter();
  });
}
bindNavBtn(prevChapterBtn, -1);
bindNavBtn(bottomPrevBtn, -1);
bindNavBtn(nextChapterBtn, 1);
bindNavBtn(bottomNextBtn, 1);

function updateNavButtons() {
  const hasList = Boolean(currentTitleData && filteredChapters.length > 0);
  backToChaptersBtn.hidden = !hasList;
  prevChapterBtn.hidden = !hasList;
  nextChapterBtn.hidden = !hasList;
  bottomNav.hidden = !(currentChapter && hasList);

  if (hasList) {
    const canPrev = currentChapterIndex > 0;
    const canNext = currentChapterIndex >= 0 && currentChapterIndex < filteredChapters.length - 1;
    prevChapterBtn.disabled = !canPrev;
    bottomPrevBtn.disabled = !canPrev;
    nextChapterBtn.disabled = !canNext;
    bottomNextBtn.disabled = !canNext;
  }
}

// Otomatis tarik daftar chapter di background jika user langsung paste link /chapter/...
async function fetchTitleInBackground(mangaUrl, chapterId, lang) {
  try {
    const res = await fetch("/api/chapter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: mangaUrl })
    });
    const data = await res.json();
    if (res.ok && data.type === "title") {
      populateTitleData(data, lang);
      currentChapterIndex = filteredChapters.findIndex(c => c.id === chapterId);
      updateNavButtons();
    }
  } catch (_) {}
}

// --- Muat URL (/title/ atau /chapter/) ---
function buildPagesIntoContainer(container, data) {
  container.innerHTML = "";
  for (const page of data.pages) {
    const wrapper = document.createElement("div");
    wrapper.className = "page-wrapper";

    const img = document.createElement("img");
    if (data.directChrome) {
      img.crossOrigin = "anonymous";
      img.src = page.url;
    } else {
      img.src = (page.url.startsWith("data:") || page.url.startsWith("/"))
        ? page.url
        : `/api/proxy-image?url=${encodeURIComponent(page.url)}&referer=${encodeURIComponent(page.referer || "")}`;
    }
    img.alt = `Halaman ${page.index}`;
    img.loading = "lazy";

    const numTag = document.createElement("span");
    numTag.className = "page-num-tag";
    numTag.textContent = page.index;

    const hintBadge = document.createElement("span");
    hintBadge.className = "crop-hint-badge";
    hintBadge.textContent = "✂️ Klik untuk Crop";

    wrapper.appendChild(img);
    wrapper.appendChild(numTag);
    wrapper.appendChild(hintBadge);

    wrapper.addEventListener("click", () => {
      if (!img.complete || img.naturalWidth === 0) {
        showToast("Tunggu gambar selesai dimuat dulu...", "error");
        return;
      }
      openCropModal(img);
    });

    container.appendChild(wrapper);
  }
}

async function openUrl(url, fromPicker = false) {
  const t = getTab();
  return openUrlInTab(t, url, fromPicker);
}

async function openUrlInTab(targetTab, url, fromPicker = false) {
  const cleanUrl = (url || "").trim();
  if (!cleanUrl) {
    showToast("Paste link manga atau chapter dulu, bro.", "error");
    return;
  }
  if (!targetTab) return;

  const isActive = () => targetTab.id === activeTabId;
  targetTab.loading = true;
  targetTab.urlInput = cleanUrl;
  renderTabBar();

  if (isActive()) {
    loadBtn.disabled = true;
    loadBtn.textContent = "Memuat...";
    downloadChapterBtn.disabled = true;
  }

  try {
    const res = await fetch("/api/chapter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: cleanUrl })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal memuat link.");

    if (data.type === "title") {
      targetTab.chapter = null;
      targetTab.chapterIndex = -1;
      targetTab.titleData = data;
      targetTab.view = "picker";
      targetTab.label = shortTabTitle(data);
      targetTab.pickerPage = 1;
      targetTab.searchQuery = "";
      targetTab.scrollTop = 0;
      if (isActive()) {
        currentChapter = null;
        currentChapterIndex = -1;
        chapterPickerPage = 1;
        if (chapterSearchInput) chapterSearchInput.value = "";
        populateTitleData(data);
        showChapterPickerView();
      } else {
        targetTab.filteredChapters = data.chapters || [];
      }
      showToast(`Ditemukan ${data.totalChapters} chapter!`, "success");
      return;
    }

    targetTab.chapter = data;
    targetTab.view = "chapter";
    targetTab.label = shortTabTitle(data);
    targetTab.scrollTop = 0;
    buildPagesIntoContainer(targetTab.pagesEl, data);

    if (fromPicker && targetTab.titleData) {
      targetTab.chapterIndex = (targetTab.filteredChapters || []).findIndex(c => c.id === data.chapterId);
    } else if (data.mangaUrl) {
      if (!targetTab.titleData || targetTab.titleData.mangaId !== data.mangaId) {
        targetTab.titleData = null;
        targetTab.filteredChapters = [];
        targetTab.chapterIndex = -1;
        if (isActive()) fetchTitleInBackground(data.mangaUrl, data.chapterId, data.lang);
      } else {
        targetTab.chapterIndex = (targetTab.filteredChapters || []).findIndex(c => c.id === data.chapterId);
      }
    }

    if (isActive()) {
      applyTabToDOM(targetTab);
    } else {
      renderTabBar();
    }
    showToast(`Berhasil muat ${data.totalPages} halaman (${targetTab.label})!`, "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    targetTab.loading = false;
    renderTabBar();
    if (isActive()) {
      loadBtn.disabled = false;
      loadBtn.textContent = "Buka";
    }
  }
}

loadBtn.addEventListener("click", () => openUrl(chapterUrlInput.value));
chapterUrlInput.addEventListener("keydown", e => {
  if (e.key === "Enter") openUrl(chapterUrlInput.value);
});

// === POPUP FREE CROP (ALA CAPCUT) ===
function fitCropCanvas(preserveBoxRatio = false) {
  if (!activeCropImg) return;
  const prevW = displayW || 1;
  const prevH = displayH || 1;
  const ratioBox = preserveBoxRatio ? {
    x: cropBox.x / prevW,
    y: cropBox.y / prevH,
    w: cropBox.w / prevW,
    h: cropBox.h / prevH
  } : null;

  const pad = 40;
  const stageRect = cropStage.getBoundingClientRect();
  const maxW = Math.max(200, stageRect.width - pad);
  const maxH = Math.max(200, stageRect.height - pad);
  const scale = Math.min(maxW / activeCropImg.naturalWidth, maxH / activeCropImg.naturalHeight, 1);

  displayW = Math.max(120, Math.round(activeCropImg.naturalWidth * scale));
  displayH = Math.max(120, Math.round(activeCropImg.naturalHeight * scale));

  cropCanvas.width = displayW;
  cropCanvas.height = displayH;
  cropCanvas.style.width = `${displayW}px`;
  cropCanvas.style.height = `${displayH}px`;

  if (ratioBox) {
    cropBox = {
      x: Math.round(ratioBox.x * displayW),
      y: Math.round(ratioBox.y * displayH),
      w: Math.max(20, Math.round(ratioBox.w * displayW)),
      h: Math.max(20, Math.round(ratioBox.h * displayH))
    };
  } else {
    cropBox = {
      x: Math.round(displayW * 0.1),
      y: Math.round(displayH * 0.1),
      w: Math.round(displayW * 0.8),
      h: Math.round(displayH * 0.8)
    };
  }

  drawModalCanvas();
  syncCropRectUI();
}

function selectFullCropBox() {
  if (!activeCropImg || displayW <= 0 || displayH <= 0) return;
  cropBox = { x: 0, y: 0, w: displayW, h: displayH };
  syncCropRectUI();
}

cropOverlay.addEventListener("dblclick", e => {
  e.preventDefault();
  selectFullCropBox();
});

window.addEventListener("resize", () => {
  if (!cropModal.hidden && activeCropImg) fitCropCanvas(true);
});

function openCropModal(img) {
  activeCropImg = img;
  cropRotation = 0;
  rotSlider.value = "0";
  rotVal.textContent = "0°";
  cropModal.hidden = false;
  fitCropCanvas(false);
}

function closeCropModal() {
  cropModal.hidden = true;
  activeCropImg = null;
}

function drawModalCanvas() {
  if (!activeCropImg) return;
  const ctx = cropCanvas.getContext("2d");
  ctx.clearRect(0, 0, displayW, displayH);
  ctx.save();
  ctx.translate(displayW / 2, displayH / 2);
  ctx.rotate((cropRotation * Math.PI) / 180);
  ctx.drawImage(activeCropImg, -displayW / 2, -displayH / 2, displayW, displayH);
  ctx.restore();
}

function syncCropRectUI() {
  cropRectEl.style.left = `${cropBox.x}px`;
  cropRectEl.style.top = `${cropBox.y}px`;
  cropRectEl.style.width = `${cropBox.w}px`;
  cropRectEl.style.height = `${cropBox.h}px`;

  if (activeCropImg && displayW > 0) {
    const scale = activeCropImg.naturalWidth / displayW;
    const rw = Math.round(cropBox.w * scale);
    const rh = Math.round(cropBox.h * scale);
    cropSizeBadge.textContent = `${rw} × ${rh} px`;
  }
}

rotSlider.addEventListener("input", () => {
  cropRotation = parseFloat(rotSlider.value);
  rotVal.textContent = `${cropRotation}°`;
  drawModalCanvas();
});

cropResetBtn.addEventListener("click", () => {
  cropRotation = 0;
  rotSlider.value = "0";
  rotVal.textContent = "0°";
  cropBox = { x: 0, y: 0, w: displayW, h: displayH };
  drawModalCanvas();
  syncCropRectUI();
});

closeModalBtn.addEventListener("click", closeCropModal);
cropModal.addEventListener("mousedown", e => {
  if (e.target === cropModal) closeCropModal();
});

// Interaksi tarik 8 handle, geser kotak, atau gambar kotak baru
cropOverlay.addEventListener("mousedown", e => {
  if (e.button !== 0 || !activeCropImg) return;
  e.preventDefault();

  const overlayRect = cropOverlay.getBoundingClientRect();
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const startBox = { ...cropBox };
  const handle = e.target.dataset?.handle || null;
  const isMove = !handle && e.target === cropRectEl;
  const isNew = !handle && !isMove;

  const newOriginX = Math.max(0, Math.min(e.clientX - overlayRect.left, displayW));
  const newOriginY = Math.max(0, Math.min(e.clientY - overlayRect.top, displayH));

  const MIN_SIZE = 20;

  const onMove = mv => {
    const dx = mv.clientX - startMouseX;
    const dy = mv.clientY - startMouseY;

    if (isNew) {
      const curX = Math.max(0, Math.min(mv.clientX - overlayRect.left, displayW));
      const curY = Math.max(0, Math.min(mv.clientY - overlayRect.top, displayH));
      cropBox.x = Math.min(newOriginX, curX);
      cropBox.y = Math.min(newOriginY, curY);
      cropBox.w = Math.max(MIN_SIZE, Math.abs(curX - newOriginX));
      cropBox.h = Math.max(MIN_SIZE, Math.abs(curY - newOriginY));
      if (cropBox.x + cropBox.w > displayW) cropBox.w = displayW - cropBox.x;
      if (cropBox.y + cropBox.h > displayH) cropBox.h = displayH - cropBox.y;
    } else if (isMove) {
      cropBox.x = Math.max(0, Math.min(startBox.x + dx, displayW - startBox.w));
      cropBox.y = Math.max(0, Math.min(startBox.y + dy, displayH - startBox.h));
    } else if (handle) {
      let left = startBox.x;
      let top = startBox.y;
      let right = startBox.x + startBox.w;
      let bottom = startBox.y + startBox.h;

      if (handle.includes("w")) left = Math.max(0, Math.min(startBox.x + dx, right - MIN_SIZE));
      if (handle.includes("e")) right = Math.min(displayW, Math.max(startBox.x + startBox.w + dx, left + MIN_SIZE));
      if (handle.includes("n")) top = Math.max(0, Math.min(startBox.y + dy, bottom - MIN_SIZE));
      if (handle.includes("s")) bottom = Math.min(displayH, Math.max(startBox.y + startBox.h + dy, top + MIN_SIZE));

      cropBox = { x: left, y: top, w: right - left, h: bottom - top };
    }

    syncCropRectUI();
  };

  const onUp = () => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
  };

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
});

async function saveCurrentCrop(closeAfter = false) {
  if (!activeCropImg || cropBox.w < 5 || cropBox.h < 5) return;

  const natW = activeCropImg.naturalWidth;
  const natH = activeCropImg.naturalHeight;
  const scaleX = natW / displayW;
  const scaleY = natH / displayH;

  // Render full-res (dengan rotasi bila ada)
  const fullCanvas = document.createElement("canvas");
  fullCanvas.width = natW;
  fullCanvas.height = natH;
  const fctx = fullCanvas.getContext("2d");
  fctx.translate(natW / 2, natH / 2);
  fctx.rotate((cropRotation * Math.PI) / 180);
  fctx.drawImage(activeCropImg, -natW / 2, -natH / 2, natW, natH);

  const sx = Math.round(cropBox.x * scaleX);
  const sy = Math.round(cropBox.y * scaleY);
  const sw = Math.max(1, Math.round(cropBox.w * scaleX));
  const sh = Math.max(1, Math.round(cropBox.h * scaleY));

  const outCanvas = document.createElement("canvas");
  outCanvas.width = sw;
  outCanvas.height = sh;
  outCanvas.getContext("2d").drawImage(fullCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  cropSaveCloseBtn.disabled = true;
  try {
    const imageData = outCanvas.toDataURL("image/png");
    const res = await fetch("/api/panels/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageData })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menyimpan panel.");
    undoStack.push(data.saved);
    renderPanels(data.panels || [], true);
    showToast(`Tersimpan: ${data.saved} (${sw}×${sh}px)`, "success");
    if (closeAfter) closeCropModal();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    cropSaveCloseBtn.disabled = false;
  }
}

cropSaveCloseBtn.addEventListener("click", () => saveCurrentCrop(true));

// --- Download Full 1 Chapter ---
downloadChapterBtn.addEventListener("click", async () => {
  if (!currentChapter) return;
  downloadChapterBtn.disabled = true;
  downloadChapterBtn.textContent = "⏳ Mendownload...";
  try {
    const res = await fetch("/api/download-chapter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: currentChapter.fullTitle,
        pages: currentChapter.pages
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal download chapter.");
    showToast(`Berhasil download ${data.savedCount}/${data.totalPages} halaman!`, "success");
    await fetch("/api/open-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: "downloads" })
    });
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    downloadChapterBtn.disabled = false;
    downloadChapterBtn.textContent = "⬇️ Download 1 Chapter";
  }
});

// --- Shortcut Keyboard ---
window.addEventListener("keydown", async e => {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (!cropModal.hidden) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeCropModal();
    } else if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      selectFullCropBox();
    } else if (e.key.toLowerCase() === "v" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      saveCurrentCrop(true);
    }
    return;
  }

  if (panelPreviewModal && !panelPreviewModal.hidden) {
    if (e.key === "Escape") {
      e.preventDefault();
      closePanelPreview();
    } else if (e.key === "ArrowLeft" && previewPanelIndex > 0) {
      e.preventDefault();
      showPanelPreviewAt(previewPanelIndex - 1);
    } else if (e.key === "ArrowRight" && previewPanelIndex < cachedPanels.length - 1) {
      e.preventDefault();
      showPanelPreviewAt(previewPanelIndex + 1);
    }
    return;
  }

  if (!e.ctrlKey && !e.metaKey && !e.altKey && currentChapter && currentTitleData && filteredChapters.length > 0) {
    if (e.key === "ArrowLeft" && currentChapterIndex > 0) {
      e.preventDefault();
      goPrevChapter();
      return;
    }
    if (e.key === "ArrowRight" && currentChapterIndex >= 0 && currentChapterIndex < filteredChapters.length - 1) {
      e.preventDefault();
      goNextChapter();
      return;
    }
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    if (undoStack.length === 0) return;
    e.preventDefault();
    const lastFile = undoStack.pop();
    await deletePanel(lastFile);
    showToast(`Undo: ${lastFile} dihapus`, "success");
  }
});

refreshPanels();


// --- Auto-load jika dibuka dari Ekstensi Chrome (?import=ID) ---
async function checkExtensionImport() {
  const params = new URLSearchParams(window.location.search);
  const importId = params.get("import");
  if (!importId) return;

  try {
    const res = await fetch(`/api/imported-chapter?id=${encodeURIComponent(importId)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal memuat chapter dari Chrome.");

    currentTitleData = null;
    filteredChapters = [];
    currentChapterIndex = -1;
    currentChapter = data;
    if (data.sourceUrl) chapterUrlInput.value = data.sourceUrl;

    const t = getTab();
    if (t) {
      t.chapter = data;
      t.view = "chapter";
      t.label = shortTabTitle(data);
      t.scrollTop = 0;
      buildPagesIntoContainer(t.pagesEl, data);
      applyTabToDOM(t);
    }
    showToast(`Berhasil impor ${data.totalPages} halaman dari Chrome!`, "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

checkExtensionImport();


// --- Real-time Auto-Sync Panel dari Extension / Folder (tanpa perlu refresh!) ---
(function initPanelEventsSSE() {
  if (typeof EventSource === "undefined") return;
  try {
    const es = new EventSource("/api/panel-events");
    es.addEventListener("panels-changed", () => {
      refreshPanels();
    });
    es.onerror = () => {};
  } catch (_) {}
})();

window.addEventListener("focus", () => {
  refreshPanels();
});

// --- Matikan Server Bersih (untuk Mode Silent Launcher tanpa CMD) ---
const shutdownServerBtn = document.getElementById("shutdownServerBtn");
if (shutdownServerBtn) {
  shutdownServerBtn.addEventListener("click", async () => {
    try { await fetch("/api/shutdown", { method: "POST" }); } catch (_) {}
    document.body.innerHTML = `<div style="height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#111215;color:#e8eaed;font-family:sans-serif;text-align:center;padding:24px"><div style="font-size:32px">⏻</div><h2 style="font-size:18px;font-weight:700">Yora Reader dimatikan dengan aman</h2><p style="font-size:13px;color:#9aa0ab">Server background sudah berhenti. Kamu boleh menutup jendela ini.</p></div>`;
    setTimeout(() => { try { window.close(); } catch (_) {} }, 350);
  });
}
