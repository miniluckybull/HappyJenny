const CACHE = "sound-island-v2";
const CACHE_PREFIX = "sound-island-";
const BASE = self.registration.scope;
const BASE_PATH = new URL(BASE).pathname;
const INDEX_URL = new URL("index.html", BASE).toString();
const CORE_ASSETS = [
  "assets/sound-guide.png",
  "assets/sound-island-map.webp",
  "fonts/Andika-Regular.ttf",
  "fonts/Andika-Bold.ttf",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png"
].map((path) => new URL(path, BASE).toString());

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH) || url.pathname.startsWith(`${BASE_PATH}api/`)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(INDEX_URL, copy));
          return response;
        })
        .catch(() => caches.match(INDEX_URL).then((response) => response || Response.error()))
    );
    return;
  }

  const scopedAsset = ["assets/", "fonts/"].some((folder) => url.pathname.startsWith(`${BASE_PATH}${folder}`));
  if (scopedAsset || /\.(png|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }))
    );
  }
});
