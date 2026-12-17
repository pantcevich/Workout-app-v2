const CACHE_NAME = 'workout-pwa-cache-v2.116';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './sw.js',
  './assets/%D0%BA%D0%B0%D1%80%D1%82%D0%B0%20%D0%B7%D0%B0%D0%BC%D0%B5%D1%80%D0%BE%D0%B2%20%D0%BC.webp',
  './assets/%D0%BA%D0%B0%D1%80%D1%82%D0%B0%20%D0%B7%D0%B0%D0%BC%D0%B5%D1%80%D0%BE%D0%B2%20%D0%B6.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => cached);
    })
  );
});
