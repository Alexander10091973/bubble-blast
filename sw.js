// Macht das Spiel offline spielbar. Mit Netz kommt immer die neueste Fassung, ohne Netz die gespeicherte.
const CACHE = 'bubble-crush';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  ...['main', 'game', 'level', 'physics', 'enemies', 'boss', 'powers', 'bubbles', 'bot', 'input', 'art', 'audio', 'music', 'install', 'online', 'save', 'bossart'].map((f) => `src/${f}.js`),
  'fonts/lilita-one.woff2', 'fonts/nunito-600.woff2', 'fonts/nunito-800.woff2', 'icons/icon-192.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /\.apk$|package\.json$/.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
