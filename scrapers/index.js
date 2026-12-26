// Router modular untuk situs manga dengan API langsung (MangaDex).
// Untuk situs lain (comix.ws, MangaFire, dll.), gunakan Ekstensi Chrome 'Kirim ke Yora Reader' (Alt+Shift+Y).
const mangadex = require("./mangadex");

const SCRAPERS = [
  mangadex
];

async function resolveUrl(url) {
  const cleanUrl = (url || "").trim();
  if (!cleanUrl) {
    throw new Error("Link manga/chapter masih kosong.");
  }

  const scraper = SCRAPERS.find(s => s.canHandle(cleanUrl));
  if (!scraper) {
    throw new Error(
      "Link ini bukan dari MangaDex. Untuk situs lain (comix.ws, MangaFire, dll.), buka chapternya di Chrome lalu tekan Alt+Shift+Y (Ekstensi Yora Reader)!"
    );
  }

  return await scraper.resolve(cleanUrl);
}

module.exports = { resolveUrl, SCRAPERS };
