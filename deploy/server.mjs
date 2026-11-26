#!/usr/bin/env node
// HappyJenny 静态站点服务器：零依赖、SPA 回退、gzip 缓存、局域网白名单。
// 用法: node server.mjs   (环境变量: PORT / HOST / STATIC_ROOT / ALLOW_NET)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const ROOT = resolve(process.env.STATIC_ROOT || join(HERE, "dist"));
const PORT = Number(process.env.PORT || 8095);
const HOST = process.env.HOST || "0.0.0.0";
// ALLOW_NET 设为空字符串可关闭白名单（公网部署时建议改用防火墙/ nginx 控制）。
const ALLOW_NET = (process.env.ALLOW_NET ?? "192.168.0.,127.0.0.1,::1,::ffff:127.0.0.1,::ffff:192.168.0.")
  .split(",").map((s) => s.trim()).filter(Boolean);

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

const server = createServer(async (req, res) => {
  try {
    const remote = req.socket.remoteAddress || "";
    if (ALLOW_NET.length && !ALLOW_NET.some((prefix) => remote.startsWith(prefix))) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
    let raw;
    try { raw = decodeURIComponent((req.url || "/").split("?")[0]); } catch { res.writeHead(400).end(); return; }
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
});
