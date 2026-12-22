// Helper HTTP/HTTPS dengan DNS-over-HTTPS (Cloudflare 1.1.1.1 & Google DNS) + IPv4-first
// Mengatasi error "fetch failed" di Node.js akibat blokir DNS ISP atau timeout IPv6.
const http = require("http");
const https = require("https");
const dns = require("dns");

if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

const dohCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function isIpAddress(host) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":");
}

function queryDoH(dohUrl, hostname) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      `${dohUrl}?name=${encodeURIComponent(hostname)}&type=A`,
      {
        headers: { Accept: "application/dns-json", "User-Agent": "YoraMangaReader/1.2" },
        timeout: 6000
      },
      res => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`DoH HTTP ${res.statusCode}`));
        }
        const chunks = [];
        res.on("data", c => chunks.push(c));
        res.on("end", () => {
          try {
            const json = JSON.parse(Buffer.concat(chunks).toString("utf-8"));
            const ans = (json.Answer || []).find(a => a.type === 1 && a.data);
            if (ans) return resolve(ans.data);
            reject(new Error("No A record"));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error("DoH timeout"));
    });
    req.on("error", reject);
  });
}

async function resolveIPv4(hostname) {
  if (hostname === "localhost" || isIpAddress(hostname)) {
    return hostname === "localhost" ? "127.0.0.1" : hostname;
  }

  const cached = dohCache.get(hostname);
  if (cached && Date.now() < cached.expires) {
    return cached.ip;
  }

  // 1. Coba Cloudflare DoH (1.1.1.1) — aman dari DNS hijacking ISP
  try {
    const ip = await queryDoH("https://1.1.1.1/dns-query", hostname);
    dohCache.set(hostname, { ip, expires: Date.now() + CACHE_TTL_MS });
    return ip;
  } catch (_) {}

  // 2. Fallback ke Google DoH (8.8.8.8)
  try {
    const ip = await queryDoH("https://dns.google/resolve", hostname);
    dohCache.set(hostname, { ip, expires: Date.now() + CACHE_TTL_MS });
    return ip;
  } catch (_) {}

  // 3. Fallback terakhir: DNS sistem (IPv4)
  return await new Promise((resolve, reject) => {
    dns.lookup(hostname, { family: 4 }, (err, address) => {
      if (err) return reject(err);
      resolve(address);
    });
  });
}

async function smartFetch(targetUrl, options = {}, redirectCount = 0) {
  if (redirectCount > 5) {
    throw new Error("Terlalu banyak redirect saat membuka link.");
  }

  const parsed = new URL(targetUrl);
  const isHttps = parsed.protocol === "https:";
  const lib = isHttps ? https : http;
  const resolvedIp = await resolveIPv4(parsed.hostname);

  return await new Promise((resolve, reject) => {
    const reqOptions = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method: options.method || "GET",
      headers: {
        "User-Agent": "YoraMangaReader/1.2 (local-personal-app)",
        ...(options.headers || {})
      },
      timeout: options.timeout || 20000,
      lookup: (hostname, opts, cb) => {
        if (typeof opts === "function") {
          cb = opts;
          opts = {};
        }
        if (opts && opts.all) {
          return cb(null, [{ address: resolvedIp, family: 4 }]);
        }
        return cb(null, resolvedIp, 4);
      }
    };

    if (isHttps) {
      reqOptions.servername = parsed.hostname;
    }

    const req = lib.request(reqOptions, res => {
      // Tangani redirect (301/302/307/308)
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const nextUrl = new URL(res.headers.location, targetUrl).toString();
        return smartFetch(nextUrl, options, redirectCount + 1).then(resolve, reject);
      }

      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => {
        const buffer = Buffer.concat(chunks);
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          headers: res.headers,
          buffer: () => buffer,
          text: () => buffer.toString("utf-8"),
          json: () => JSON.parse(buffer.toString("utf-8"))
        });
      });
    });

    req.on("timeout", () => {
      req.destroy(new Error(`Koneksi timeout ke ${parsed.hostname}`));
    });
    req.on("error", err => {
      const code = err.code ? ` (${err.code})` : "";
      reject(new Error(`Gagal terhubung ke ${parsed.hostname}${code}: ${err.message}`));
    });

    req.end();
  });
}

module.exports = { smartFetch };
