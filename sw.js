/* ===== Afaq Service Worker (v29): Clean Cache + Offline Resilience ===== */
const CACHE_NAME = "afaq-pwa-v34";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./css/afaq-pro.css?v=32",
  "./css/afaq-v31.css?v=32",
  "./css/afaq-refresh.css?v=33",
  "./css/afaq-premium.css?v=33",
  "./css/afaq-final-v34.css?v=34",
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

  // Network-first للملفات البرمجية والـ HTML عشان دايماً تجيب أحدث نسخة، ومع fallback للكاش لو النت فصل
  event.respondWith(
    fetch(req)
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
