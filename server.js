const http = require("http");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const { resolveUrl } = require("./scrapers");
const { smartFetch } = require("./net");

const PORT = 3456;
const PUBLIC_DIR = path.join(__dirname, "public");
const PANELS_DIR = path.join(__dirname, "import_panels");
const DOWNLOADS_DIR = path.join(__dirname, "downloads");
const CACHE_DIR = path.join(__dirname, "cache_import");

fs.mkdirSync(PANELS_DIR, { recursive: true });

// --- Real-time Panel Watcher (fs.watch + SSE, langsung masuk tanpa refresh) ---
const panelSseClients = new Set();
let panelWatchTimer = null;
function broadcastPanelsChanged() {
  for (const res of panelSseClients) {
    try { res.write(`event: panels-changed\ndata: {"ts":${Date.now()}}\n\n`); } catch (_) {}
  }
}
try {
  const pw = fs.watch(PANELS_DIR, { persistent: false }, () => {
    clearTimeout(panelWatchTimer);
    panelWatchTimer = setTimeout(broadcastPanelsChanged, 180);
  });
  pw.on("error", () => {});
} catch (_) {}
fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

// Metadata chapter yang diimpor dari Ekstensi Chrome (gambarnya disimpan di cache_import/)
const importedChapters = new Map();
let importCounter = 0;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml"
};

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, status, data) {
  setCorsHeaders(res);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readRawBody(req, maxBytes = 60 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Ukuran data terlalu besar."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJsonBody(req, maxBytes = 60 * 1024 * 1024) {
  const buf = await readRawBody(req, maxBytes);
  const raw = buf.toString("utf-8");
  return raw ? JSON.parse(raw) : {};
}

function sanitizeFolderName(name) {
  return (name || "chapter")
    .replace(/[<>:"/\\|?*]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100) || "chapter";
}

function listPanels() {
  const files = fs.readdirSync(PANELS_DIR)
    .filter(f => /\.(png|jpe?g|webp)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return files.map(name => ({
    name,
    url: `/panels/${encodeURIComponent(name)}`
  }));
}

function getNextPanelFilename() {
  const files = fs.readdirSync(PANELS_DIR);
  let maxNum = 0;
  for (const f of files) {
    const m = f.match(/^(\d+)\./);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${String(maxNum + 1).padStart(3, "0")}.png`;
}

function openFolderInOS(dirPath) {
  if (process.platform === "win32") {
    exec(`explorer "${dirPath}"`);
  } else if (process.platform === "darwin") {
    exec(`open "${dirPath}"`);
  } else {
    exec(`xdg-open "${dirPath}"`);
  }
}

function extFromContentType(ct) {
  const lower = (ct || "").toLowerCase();
  if (lower.includes("png")) return ".png";
  if (lower.includes("webp")) return ".webp";
  if (lower.includes("gif")) return ".gif";
  return ".jpg";
}

function cleanupOldImports() {
  try {
    const entries = fs.readdirSync(CACHE_DIR);
    for (const e of entries) {
      fs.rmSync(path.join(CACHE_DIR, e), { recursive: true, force: true });
    }
  } catch (_) {}
}

// Bersihkan cache lama saat server mulai
cleanupOldImports();

const server = http.createServer(async (req, res) => {
  try {
    setCorsHeaders(res);
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = reqUrl.pathname;

    // --- API: Ping status server ---
    
    // --- API: Log diagnostik dari ekstensi ---
    if (pathname === "/api/import/log" && req.method === "POST") {
      const body = await readJsonBody(req);
      console.log("[EXT-WARN]", body.error, "| URL:", body.sampleUrl);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === "/api/ping" && req.method === "GET") {
      return sendJson(res, 200, { ok: true, version: "2.1" });
    }

    // --- API: Mulai sesi impor streaming dari Ekstensi Chrome ---
    if (pathname === "/api/import/direct" && req.method === "POST") {
      const body = await readJsonBody(req);
      const rawPages = Array.isArray(body.pages) ? body.pages : [];
      if (rawPages.length === 0) return sendJson(res, 400, { error: "Tidak ada gambar." });
      const id = String(++importCounter);
      const sourceHost = body.sourceUrl ? (() => { try { return new URL(body.sourceUrl).hostname; } catch { return "Chrome"; } })() : "Chrome";
      const pagesMap = new Map();
      rawPages.forEach((p, idx) => {
        pagesMap.set(idx + 1, { index: idx + 1, filename: `${String(idx + 1).padStart(3, "0")}.jpg`, url: p.url, referer: body.sourceUrl || "" });
      });
      importedChapters.set(id, {
        id, type: "chapter", source: `${sourceHost} (Chrome)`, chapterId: `ext-${id}`,
        mangaId: null, mangaUrl: null, sourceUrl: body.sourceUrl || "",
        mangaTitle: body.title || sourceHost, chapterLabel: "", fullTitle: body.title || sourceHost,
        directChrome: true, pagesMap
      });
      return sendJson(res, 200, { ok: true, importId: id, readerUrl: `http://localhost:${PORT}/?import=${id}` });
    }
    if (pathname === "/api/import/start" && req.method === "POST") {
      const body = await readJsonBody(req);
      cleanupOldImports();
      importedChapters.clear();

      const id = String(++importCounter);
      const dir = path.join(CACHE_DIR, id);
      fs.mkdirSync(dir, { recursive: true });

      const sourceHost = body.sourceUrl
        ? (() => { try { return new URL(body.sourceUrl).hostname; } catch { return "Chrome"; } })()
        : "Chrome";

      importedChapters.set(id, {
        id,
        dir,
        type: "chapter",
        source: `${sourceHost} (Chrome)`,
        chapterId: `ext-${id}`,
        mangaId: null,
        mangaUrl: null,
        sourceUrl: body.sourceUrl || "",
        mangaTitle: body.title || sourceHost,
        chapterLabel: "",
        fullTitle: body.title || sourceHost,
        pagesMap: new Map()
      });

      return sendJson(res, 200, {
        ok: true,
        importId: id,
        readerUrl: `http://localhost:${PORT}/?import=${id}`
      });
    }

    // --- API: Unggah 1 halaman gambar biner dari Ekstensi Chrome ---
    if (pathname === "/api/import/page" && req.method === "POST") {
      const id = reqUrl.searchParams.get("id");
      const index = parseInt(reqUrl.searchParams.get("index") || "0", 10);
      const session = importedChapters.get(id);
      if (!session || index < 1) {
        return sendJson(res, 400, { error: "Sesi impor tidak valid." });
      }
      const buf = await readRawBody(req);
      if (buf.length < 100) {
        return sendJson(res, 400, { error: "Gambar kosong." });
      }
      const ext = extFromContentType(req.headers["content-type"]);
      const filename = `${String(index).padStart(4, "0")}${ext}`;
      fs.writeFileSync(path.join(session.dir, filename), buf);
      session.pagesMap.set(index, {
        index,
        filename,
        localPath: path.join(session.dir, filename),
        url: `/imported/${encodeURIComponent(id)}/${encodeURIComponent(filename)}`,
        referer: ""
      });
      return sendJson(res, 200, { ok: true, index, filename });
    }

    // --- API: Ambil chapter hasil impor ekstensi ---
    if (pathname === "/api/imported-chapter" && req.method === "GET") {
      const id = reqUrl.searchParams.get("id");
      const session = importedChapters.get(id);
      if (!session) {
        return sendJson(res, 404, { error: "Data chapter import tidak ditemukan. Klik ekstensi Chrome lagi." });
      }
      const pages = Array.from(session.pagesMap.values())
        .sort((a, b) => a.index - b.index)
        .map((p, i) => ({
          index: i + 1,
          filename: p.filename,
          url: p.url,
          referer: ""
        }));

      return sendJson(res, 200, {
        type: "chapter",
        source: session.source,
        chapterId: session.chapterId,
        mangaId: null,
        mangaUrl: null,
        sourceUrl: session.sourceUrl,
        mangaTitle: session.mangaTitle,
        chapterLabel: "",
        fullTitle: session.fullTitle,
        directChrome: Boolean(session.directChrome),
        totalPages: pages.length,
        pages
      });
    }

    // --- Static: Gambar hasil impor Chrome di cache_import/ ---
    if (pathname.startsWith("/imported/")) {
      const parts = pathname.slice("/imported/".length).split("/");
      if (parts.length === 2) {
        const safeId = path.basename(decodeURIComponent(parts[0]));
        const safeFile = path.basename(decodeURIComponent(parts[1]));
        const filePath = path.join(CACHE_DIR, safeId, safeFile);
        if (fs.existsSync(filePath)) {
          const ext = path.extname(filePath).toLowerCase();
          res.writeHead(200, {
            "Content-Type": MIME_TYPES[ext] || "image/jpeg",
            "Cache-Control": "public, max-age=3600"
          });
          return fs.createReadStream(filePath).pipe(res);
        }
      }
      res.writeHead(404);
      return res.end("Not found");
    }

    // --- API: Buka link judul atau chapter ---
    if (pathname === "/api/chapter" && req.method === "POST") {
      const body = await readJsonBody(req);
      const data = await resolveUrl(body.url);
      return sendJson(res, 200, data);
    }

    // --- API: Proxy gambar untuk MangaDex / web biasa ---
    if (pathname === "/api/proxy-image" && req.method === "GET") {
      const targetUrl = reqUrl.searchParams.get("url");
      const referer = reqUrl.searchParams.get("referer") || "";
      if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
        return sendJson(res, 400, { error: "URL gambar tidak valid." });
      }
      const headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      };
      if (referer) headers["Referer"] = referer;

      const upstream = await smartFetch(targetUrl, { headers });
      if (!upstream.ok) {
        res.writeHead(upstream.status);
        return res.end("Gagal memuat gambar.");
      }
      const contentType = upstream.headers["content-type"] || "image/jpeg";
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600"
      });
      return res.end(upstream.buffer());
    }

    // --- API: Daftar panel ---
    if (pathname === "/api/shutdown" && req.method === "POST") {
      sendJson(res, 200, { ok: true });
      setTimeout(() => {
        try { server.close(() => process.exit(0)); } catch (_) { process.exit(0); }
        setTimeout(() => process.exit(0), 600);
      }, 150);
      return;
    }

    if (pathname === "/api/panel-events" && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-store",
        "Connection": "keep-alive"
      });
      res.write(`event: connected\ndata: {"ok":true}\n\n`);
      panelSseClients.add(res);
      const keepAlive = setInterval(() => {
        try { res.write(": ping\n\n"); } catch (_) {}
      }, 25000);
      req.on("close", () => {
        clearInterval(keepAlive);
        panelSseClients.delete(res);
      });
      return;
    }

    if (pathname === "/api/panels" && req.method === "GET") {
      return sendJson(res, 200, {
        folder: PANELS_DIR,
        panels: listPanels()
      });
    }

    // --- API: Simpan hasil Free Crop ---
    if (pathname === "/api/panels/save" && req.method === "POST") {
      const body = await readJsonBody(req);
      const dataUrl = body.imageData || "";
      const match = dataUrl.match(/^data:image\/png;base64,(.+)$/);
      if (!match) {
        return sendJson(res, 400, { error: "Data gambar PNG tidak valid." });
      }
      const filename = getNextPanelFilename();
      const outPath = path.join(PANELS_DIR, filename);
      fs.writeFileSync(outPath, Buffer.from(match[1], "base64"));
      return sendJson(res, 200, {
        saved: filename,
        url: `/panels/${encodeURIComponent(filename)}`,
        panels: listPanels()
      });
    }

    // --- API: Hapus 1 panel atau semua panel ---
    if (pathname.startsWith("/api/panels/") && req.method === "DELETE") {
      const rawName = decodeURIComponent(pathname.slice("/api/panels/".length));
      if (rawName === "__all__") {
        for (const f of fs.readdirSync(PANELS_DIR)) {
          if (/\.(png|jpe?g|webp)$/i.test(f)) {
            fs.unlinkSync(path.join(PANELS_DIR, f));
          }
        }
        return sendJson(res, 200, { cleared: true, panels: [] });
      }
      const safeName = path.basename(rawName);
      const target = path.join(PANELS_DIR, safeName);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
      return sendJson(res, 200, { deleted: safeName, panels: listPanels() });
    }

    // --- API: Download Full 1 Chapter (langsung salin dari cache jika hasil impor Chrome!) ---
    if (pathname === "/api/download-chapter" && req.method === "POST") {
      const body = await readJsonBody(req);
      const folderName = sanitizeFolderName(body.title || "Chapter");
      const pages = Array.isArray(body.pages) ? body.pages : [];
      if (pages.length === 0) {
        return sendJson(res, 400, { error: "Tidak ada halaman untuk di-download." });
      }
      const destDir = path.join(DOWNLOADS_DIR, folderName);
      fs.mkdirSync(destDir, { recursive: true });

      let savedCount = 0;
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        if (!p.url) continue;

        // Jika gambar sudah ada di cache lokal (/imported/<id>/<file>), langsung salin!
        if (p.url.startsWith("/imported/")) {
          const parts = p.url.slice("/imported/".length).split("/");
          if (parts.length === 2) {
            const srcPath = path.join(CACHE_DIR, path.basename(decodeURIComponent(parts[0])), path.basename(decodeURIComponent(parts[1])));
            if (fs.existsSync(srcPath)) {
              const ext = path.extname(srcPath) || ".jpg";
              fs.copyFileSync(srcPath, path.join(destDir, `${String(i + 1).padStart(3, "0")}${ext}`));
              savedCount++;
            }
          }
          continue;
        }

        if (p.url.startsWith("data:image/")) {
          const m = p.url.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
          if (!m) continue;
          const ext = m[1].toLowerCase() === "jpeg" ? ".jpg" : `.${m[1].toLowerCase()}`;
          fs.writeFileSync(path.join(destDir, `${String(i + 1).padStart(3, "0")}${ext}`), Buffer.from(m[2], "base64"));
          savedCount++;
          continue;
        }

        const headers = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        };
        if (p.referer) headers["Referer"] = p.referer;
        try {
          const r = await smartFetch(p.url, { headers });
          if (!r.ok) continue;
          const ext = path.extname(new URL(p.url).pathname) || ".jpg";
          fs.writeFileSync(path.join(destDir, `${String(i + 1).padStart(3, "0")}${ext}`), r.buffer());
          savedCount++;
        } catch (_) {}
      }

      return sendJson(res, 200, {
        savedCount,
        totalPages: pages.length,
        folder: destDir
      });
    }

    // --- API: Buka folder lokal ---
    if (pathname === "/api/open-folder" && req.method === "POST") {
      const body = await readJsonBody(req);
      const target = body.target === "downloads" ? DOWNLOADS_DIR : PANELS_DIR;
      openFolderInOS(target);
      return sendJson(res, 200, { opened: target });
    }

    // --- Static: Panel tersimpan ---
    if (pathname.startsWith("/panels/")) {
      const safeName = path.basename(decodeURIComponent(pathname.slice("/panels/".length)));
      const filePath = path.join(PANELS_DIR, safeName);
      if (fs.existsSync(filePath)) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        return fs.createReadStream(filePath).pipe(res);
      }
      res.writeHead(404);
      return res.end("Not found");
    }

    // --- Static: UI Public ---
    const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const safeFile = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, "");
    const fullPath = path.join(PUBLIC_DIR, safeFile);
    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      return fs.createReadStream(fullPath).pipe(res);
    }

    res.writeHead(404);
    res.end("Not Found");
  } catch (err) {
    console.error("[ERROR]", err.message, err.cause ? `| CAUSE: ${err.cause.code || err.cause.message}` : "");
    sendJson(res, 500, { error: err.message || "Terjadi kesalahan di server." });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\n  Yora Reader v2.7 aktif di: http://localhost:${PORT}`);
  console.log(`  Folder Import Panel : ${PANELS_DIR}`);
  console.log(`  Folder Download     : ${DOWNLOADS_DIR}\n`);
});
