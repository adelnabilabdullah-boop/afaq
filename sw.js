/* ===== Afaq Service Worker (v33): Clean Cache + Force Fresh Code + Offline Resilience ===== */
const CACHE_NAME = "afaq-pwa-v33";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./css/afaq-pro.css?v=32",
  "./css/afaq-v31.css?v=32",
  "./css/afaq-refresh.css?v=32",
  "./logo.jpg"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isCode =
    req.mode === "navigate" ||
    req.destination === "script" ||
    req.destination === "style" ||
    req.destination === "document" ||
    /\.(js|css|html)$/i.test(url.pathname);

  // Network-first مع no-cache للملفات البرمجية عشان تجيب آخر تحديث فوراً
  const networkFetch = isCode
    ? fetch(req.url, { cache: "no-cache" })
    : fetch(req);

  event.respondWith(
    networkFetch
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
