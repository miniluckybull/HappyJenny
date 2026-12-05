#!/usr/bin/env node
// HappyJenny 静态站点服务器：零依赖、SPA 回退、gzip 缓存、局域网白名单、匿名事件采集。
// 用法: node server.mjs   (环境变量: PORT / HOST / STATIC_ROOT / ALLOW_NET / METRICS_DIR)
import { createServer } from "node:http";
import { readFile, stat, appendFile } from "node:fs/promises";
import { chmodSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const ROOT = resolve(process.env.STATIC_ROOT || join(HERE, "dist"));
const PORT = Number(process.env.PORT || 8095);
const HOST = process.env.HOST || "0.0.0.0";
// ALLOW_NET 设为空字符串可关闭白名单（公网部署时建议改用防火墙 / nginx 控制）。
const ALLOW_NET = (process.env.ALLOW_NET ?? "192.168.0.,127.0.0.1,::1,::ffff:127.0.0.1,::ffff:192.168.0.")
  .split(",").map((s) => s.trim()).filter(Boolean);

// 匿名事件目录：默认放在 server.mjs 同级 var/metrics；部署时由 systemd 指到 release 之外的持久目录。
const METRICS_DIR = resolve(process.env.METRICS_DIR || join(HERE, "var", "metrics"));
const EVENTS = new Set(["pv", "game_click", "game_start", "game_complete", "sponsor_view", "sponsor_click", "share", "game_feedback"]);
const GAMES = new Set(["new-life", "space-adventure", "exam-game", "sound-island", "planet-game"]);
const FEEDBACK_TOPICS = new Set(["gameplay", "controls", "visual-audio", "learning", "new-content"]);
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60_000;
const RETENTION_DAYS = Number(process.env.METRICS_RETENTION_DAYS || 180);
const PRUNE_INTERVAL_MS = 24 * 60 * 60 * 1000;
const rate = new Map();

// 启动及运行期间每日清理超过保留期的原始事件；内部日报由运营流程另行保留。
function pruneOldMetrics() {
  const cutoff = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  let removed = 0;
  try {
    for (const name of readdirSync(METRICS_DIR)) {
      if (!/^\d{4}-\d{2}-\d{2}\.ndjson$/.test(name)) continue;
      const file = join(METRICS_DIR, name);
      try {
        if (statSync(file).mtimeMs < cutoff) { unlinkSync(file); removed += 1; }
      } catch { /* ignore a single file */ }
    }
  } catch { /* metrics dir may not exist yet */ }
  return removed;
}

let metricsReady = true;
let salt = "";
try {
  mkdirSync(METRICS_DIR, { recursive: true, mode: 0o700 });
  try { chmodSync(METRICS_DIR, 0o700); } catch { /* best effort */ }
  const saltFile = join(METRICS_DIR, ".salt");
  try { salt = readFileSync(saltFile, "utf8").trim(); } catch { salt = ""; }
  if (!salt) {
    salt = randomBytes(32).toString("hex");
    writeFileSync(saltFile, salt, { mode: 0o600 });
  }
  const removed = pruneOldMetrics();
  if (removed) console.log(`metrics pruned: ${removed}`);
} catch (error) {
  metricsReady = false;
  console.error(`metrics disabled: ${error.message}`);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".gz": "application/gzip",
  ".bin": "application/octet-stream",
  ".txt": "text/plain; charset=utf-8",
};
const COMPRESSIBLE = new Set([".html", ".js", ".mjs", ".css", ".json", ".webmanifest", ".svg", ".txt", ".wasm"]);

const gzipCache = new Map();
async function loadGzip(path, st) {
  const hit = gzipCache.get(path);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.buf;
  const buf = gzipSync(await readFile(path), { level: 6 });
  gzipCache.set(path, { mtimeMs: st.mtimeMs, size: st.size, buf });
  if (gzipCache.size > 512) gzipCache.delete(gzipCache.keys().next().value);
  return buf;
}

function cacheControl(path) {
  if (path.endsWith(".html") || path.endsWith("/sw.js") || path.endsWith(".webmanifest")) return "no-cache";
  if (path.includes("/assets/")) return "public, max-age=31536000, immutable";
  return "public, max-age=3600";
}

const clean = (value, max = 64) => typeof value === "string"
  ? value.replace(/[^A-Za-z0-9._~:/?#&=+-]/g, "").slice(0, max)
  : "";
const utcDay = () => new Date().toISOString().slice(0, 10);
const visitorHash = (ip) => createHash("sha256").update(`${salt}:${utcDay()}:${ip}`).digest("hex").slice(0, 12);

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded) return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress || "";
}

function allow(hash) {
  const now = Date.now();
  const bucket = rate.get(hash);
  if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
    rate.set(hash, { start: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= RATE_LIMIT;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rate) {
    if (now - bucket.start > RATE_WINDOW_MS * 2) rate.delete(key);
  }
}, RATE_WINDOW_MS).unref();

setInterval(() => {
  if (!metricsReady) return;
  const removed = pruneOldMetrics();
  if (removed) console.log(`metrics pruned: ${removed}`);
}, PRUNE_INTERVAL_MS).unref();

function parseEvent(raw) {
  if (!raw || typeof raw !== "object" || !EVENTS.has(raw.e)) return null;
  const event = {
    e: raw.e,
    p: clean(raw.p, 128) || "/",
    r: clean(raw.r, 64),
    c: clean(raw.c, 32),
  };
  if (GAMES.has(raw.g)) event.g = raw.g;
  if (raw.l !== undefined) {
    const level = Number(raw.l);
    if (Number.isInteger(level) && level >= 0 && level <= 999) event.l = level;
  }
  if (raw.tier !== undefined) event.tier = clean(raw.tier, 16);
  if (raw.ch !== undefined) event.ch = clean(raw.ch, 16);

  if (raw.e === "game_feedback") {
    if (!event.g) return null;
    if (typeof raw.rating !== "number" || !Number.isInteger(raw.rating) || raw.rating < 1 || raw.rating > 5) return null;
    event.rating = raw.rating;

    if (raw.topics !== undefined) {
      if (!Array.isArray(raw.topics) || raw.topics.length > 3) return null;
      if (raw.topics.some((topic) => typeof topic !== "string" || !FEEDBACK_TOPICS.has(topic))) return null;
      const topics = [...new Set(raw.topics)];
      if (topics.length) event.topics = topics;
    }

    if (raw.message !== undefined) {
      if (typeof raw.message !== "string") return null;
      const message = raw.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
      if (message.length > 500) return null;
      if (message) event.message = message;
    }
  }
  return event;
}

function readBody(req, limit = 4096) {
  return new Promise((resolveBody, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) { reject(new Error("body too large")); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function handleEvent(req, res) {
  if (!metricsReady) { res.writeHead(503, { "cache-control": "no-store" }).end(); return; }

  const origin = req.headers.origin;
  if (origin) {
    let sameOrigin = false;
    try { sameOrigin = new URL(origin).host.toLowerCase() === String(req.headers.host || "").toLowerCase(); } catch { /* invalid origin */ }
    if (!sameOrigin) { res.writeHead(403).end(); return; }
  }

  let body;
  try { body = JSON.parse(await readBody(req)); } catch { res.writeHead(400).end(); return; }
  const event = parseEvent(body);
  if (!event) { res.writeHead(400).end(); return; }

  const hash = visitorHash(clientIp(req));
  if (!allow(hash)) { res.writeHead(429, { "retry-after": "60" }).end(); return; }

  const record = { ts: new Date().toISOString(), ...event, u: hash };
  try {
    // In particular, a feedback acknowledgement must mean the suggestion is safely on disk.
    await appendFile(join(METRICS_DIR, `${utcDay()}.ndjson`), `${JSON.stringify(record)}\n`, { mode: 0o600 });
  } catch (error) {
    console.error(`metrics write failed: ${error.message}`);
    res.writeHead(500, { "cache-control": "no-store" }).end();
    return;
  }

  res.writeHead(204, { "cache-control": "no-store" }).end();
}

const server = createServer(async (req, res) => {
  try {
    const remote = req.socket.remoteAddress || "";
    if (ALLOW_NET.length && !ALLOW_NET.some((prefix) => remote.startsWith(prefix))) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }
    let raw;
    try { raw = decodeURIComponent((req.url || "/").split("?")[0]); } catch { res.writeHead(400).end(); return; }

    if (req.method === "POST" && raw === "/api/e") {
      await handleEvent(req, res);
      return;
    }
    if (raw.startsWith("/api/")) {
      res.writeHead(405, { allow: "POST", "content-type": "text/plain; charset=utf-8" }).end("Method Not Allowed");
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }

    if (raw.endsWith("/")) raw += "index.html";
    let file = resolve(ROOT, "." + raw);
    if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
    let st = await stat(file).catch(() => null);
    if (st && st.isDirectory()) { file = join(file, "index.html"); st = await stat(file).catch(() => null); }
    let spaFallback = false;
    if (!st || !st.isFile()) {
      if (!extname(raw)) { file = join(ROOT, "index.html"); st = await stat(file).catch(() => null); spaFallback = true; }
      if (!st || !st.isFile()) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found");
        return;
      }
    }
    const ext = extname(file);
    const headers = {
      "content-type": MIME[ext] || "application/octet-stream",
      "cache-control": spaFallback ? "no-cache" : cacheControl(file),
      vary: "Accept-Encoding",
    };
    let body;
    if (COMPRESSIBLE.has(ext) && st.size > 1024 && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      body = await loadGzip(file, st);
      headers["content-encoding"] = "gzip";
    } else {
      body = await readFile(file);
    }
    headers["content-length"] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`happyjenny serving ${ROOT} at http://${HOST}:${PORT}`);
  if (metricsReady) console.log(`metrics ${METRICS_DIR}`);
});