// Scraper resmi menggunakan MangaDex Public API v5 (mendukung link /title/ DAN /chapter/)
const { smartFetch } = require("../net");

const USER_AGENT = "YoraMangaReader/3.2 (local-personal-app)";
const UUID_RE = "([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})";

function canHandle(url) {
  return new RegExp(`mangadex\\.org\\/(chapter|title)\\/${UUID_RE}`, "i").test(url);
}

function parseUrl(url) {
  const chapterMatch = url.match(new RegExp(`mangadex\\.org\\/chapter\\/${UUID_RE}`, "i"));
  if (chapterMatch) return { type: "chapter", id: chapterMatch[1] };

  const titleMatch = url.match(new RegExp(`mangadex\\.org\\/title\\/${UUID_RE}`, "i"));
  if (titleMatch) return { type: "title", id: titleMatch[1] };

  return null;
}

function pickTitle(titleObj) {
  if (!titleObj) return "Unknown Manga";
  return titleObj.en || titleObj["ja-ro"] || titleObj.id || Object.values(titleObj)[0] || "Unknown Manga";
}

async function fetchTitle(mangaId) {
  const mangaRes = await smartFetch(`https://api.mangadex.org/manga/${mangaId}`, {
    headers: { "User-Agent": USER_AGENT }
  });
  if (!mangaRes.ok) {
    throw new Error(`Gagal mengambil info manga dari MangaDex (HTTP ${mangaRes.status}).`);
  }
  const mangaJson = mangaRes.json();
  const mangaTitle = pickTitle(mangaJson.data?.attributes?.title);

  // Tarik seluruh feed chapter dengan loop offset (bukan cuma 500 pertama)
  const limit = 500;
  const maxTotal = 5000;
  let offset = 0;
  let total = Infinity;
  const allItems = [];

  while (offset < total && offset < maxTotal) {
    const feedUrl =
      `https://api.mangadex.org/manga/${mangaId}/feed?limit=${limit}&offset=${offset}` +
      `&order[volume]=asc&order[chapter]=asc` +
      `&contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica&contentRating[]=pornographic` +
      `&includes[]=scanlation_group`;

    const feedRes = await smartFetch(feedUrl, {
      headers: { "User-Agent": USER_AGENT }
    });
    if (!feedRes.ok) {
      throw new Error(`Gagal mengambil daftar chapter dari MangaDex (HTTP ${feedRes.status}).`);
    }
    const feedJson = feedRes.json();
    const batch = feedJson.data || [];
    allItems.push(...batch);

    if (typeof feedJson.total === "number") {
      total = feedJson.total;
    } else if (batch.length < limit) {
      break;
    }
    if (batch.length === 0) break;
    offset += batch.length;
  }

  const chapters = allItems
    .filter(ch => !ch.attributes?.externalUrl && (ch.attributes?.pages || 0) > 0)
    .map(ch => {
      const attr = ch.attributes || {};
      const groupRel = (ch.relationships || []).find(r => r.type === "scanlation_group");
      const chNum = attr.chapter ? `Ch. ${attr.chapter}` : "One-Shot";
      const chTitle = attr.title ? ` - ${attr.title}` : "";
      return {
        id: ch.id,
        url: `https://mangadex.org/chapter/${ch.id}`,
        chapter: attr.chapter || "",
        volume: attr.volume || "",
        label: `${chNum}${chTitle}`,
        lang: (attr.translatedLanguage || "unknown").toUpperCase(),
        pages: attr.pages || 0,
        group: groupRel?.attributes?.name || ""
      };
    });

  chapters.sort((a, b) => {
    const na = parseFloat(a.chapter);
    const nb = parseFloat(b.chapter);
    if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
    return a.chapter.localeCompare(b.chapter, undefined, { numeric: true });
  });

  return {
    type: "title",
    source: "MangaDex",
    mangaId,
    mangaTitle,
    totalChapters: chapters.length,
    chapters
  };
}

async function fetchChapterById(chapterId) {
  const metaRes = await smartFetch(`https://api.mangadex.org/chapter/${chapterId}?includes[]=manga`, {
    headers: { "User-Agent": USER_AGENT }
  });
  if (!metaRes.ok) {
    throw new Error(`Gagal mengambil info chapter dari MangaDex (HTTP ${metaRes.status}).`);
  }
  const metaJson = metaRes.json();
  const attr = metaJson.data?.attributes || {};
  const mangaRel = (metaJson.data?.relationships || []).find(r => r.type === "manga");
  const mangaTitle = pickTitle(mangaRel?.attributes?.title);
  const chapterNum = attr.chapter ? `Ch. ${attr.chapter}` : "One-Shot";
  const chapterTitle = attr.title ? ` - ${attr.title}` : "";
  const lang = (attr.translatedLanguage || "EN").toUpperCase();

  const pagesRes = await smartFetch(`https://api.mangadex.org/at-home/server/${chapterId}`, {
    headers: { "User-Agent": USER_AGENT }
  });
  if (!pagesRes.ok) {
    throw new Error(`Gagal mengambil daftar halaman dari MangaDex (HTTP ${pagesRes.status}).`);
  }
  const pagesJson = pagesRes.json();
  const baseUrl = pagesJson.baseUrl;
  const hash = pagesJson.chapter?.hash;
  const files = pagesJson.chapter?.data || [];

  if (!baseUrl || !hash || files.length === 0) {
    throw new Error("Chapter ini tidak memiliki gambar di MangaDex (mungkin chapter eksternal/berlisensi).");
  }

  const pages = files.map((filename, idx) => ({
    index: idx + 1,
    filename,
    url: `${baseUrl}/data/${hash}/${filename}`,
    referer: "https://mangadex.org/"
  }));

  return {
    type: "chapter",
    source: "MangaDex",
    chapterId,
    mangaId: mangaRel?.id || null,
    mangaUrl: mangaRel?.id ? `https://mangadex.org/title/${mangaRel.id}` : null,
    lang,
    mangaTitle,
    chapterLabel: `${chapterNum}${chapterTitle}`,
    fullTitle: `${mangaTitle} - ${chapterNum}${chapterTitle}`,
    totalPages: pages.length,
    pages
  };
}

async function resolve(url) {
  const parsed = parseUrl(url);
  if (!parsed) {
    throw new Error("Link MangaDex tidak valid. Gunakan link /title/... atau /chapter/...");
  }
  if (parsed.type === "title") {
    return await fetchTitle(parsed.id);
  }
  return await fetchChapterById(parsed.id);
}

module.exports = {
  name: "MangaDex",
  canHandle,
  resolve
};
