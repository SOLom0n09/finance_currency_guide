// Small server that grabs weekly exchange rate snapshots and serves the built React app.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");
const PORT = Number(process.env.PORT) || 3001;
const CODES = ["usd", "uzs", "xau", "kwd", "bhd", "omr", "jod", "gbp", "eur", "jpy", "cny"];
const CACHE_MS = 6 * 60 * 60 * 1000;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

let cache = { at: 0, data: null };
let pending = null;

async function snapshot(date) {
  const urls = [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.json`,
    `https://${date}.currency-api.pages.dev/v1/currencies/usd.json`
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const json = await res.json();
      const usd = json?.usd;
      if (!usd) continue;
      const rates = Object.fromEntries(CODES.map(c => [c, c === "usd" ? 1 : Number(usd[c])]));
      if (!Object.values(rates).every(v => Number.isFinite(v) && v > 0)) continue;
      const day = String(json.date || date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
      return { date: day, rates };
    } catch {
      // try the next mirror or date
    }
  }
  return null;
}

async function loadWeeks() {
  const dates = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.now() - (12 - i) * 7 * 864e5).toISOString().slice(0, 10));
  const weeks = (await Promise.all([...dates, "latest"].map(snapshot))).filter(Boolean);
  const byDate = new Map(weeks.map(w => [w.date, w]));
  const sorted = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length < 2) throw new Error("Rate source unreachable");
  return sorted;
}

async function weekly() {
  if (cache.data && Date.now() - cache.at < CACHE_MS) return cache.data;
  if (!pending) {
    pending = loadWeeks()
      .then(weeks => {
        cache = { at: Date.now(), data: weeks };
        return weeks;
      })
      .finally(() => { pending = null; });
  }
  return pending;
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/rates") {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    try {
      const body = JSON.stringify(await weekly());
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch (e) {
      console.error("Rates failed:", e.message);
      res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" })
        .end("Could not load rates right now.");
    }
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let rel;
  try {
    rel = decodeURIComponent(pathname === "/" ? "index.html" : pathname.slice(1));
  } catch {
    res.writeHead(400).end("Bad path");
    return;
  }

  const file = path.join(DIST, rel);
  try {
    if (!file.startsWith(DIST + path.sep)) throw new Error("outside dist");
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream"
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    if (pathname === "/") {
      res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" })
        .end('The app is not built yet. Run "npm run build" and restart the server.');
    } else {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found.");
    }
  }
});

server.listen(PORT, () => console.log(`Money notebook running at http://localhost:${PORT}`));
