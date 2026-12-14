// MKYBD service worker: network-first, offline fallback to cache
const CACHE = 'mkybd-v1';
const PRECACHE = [
  './',
  'index.html',
  'app.js',
  'style.css',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'favicon.png',
  'favicon.ico',
  'icon-128.png',
  'keytop01.png',
  'keytop02.png',
  'vendor/fonts.css',
  'vendor/fonts/inter-latin.woff2',
  'vendor/fonts/inter-latin-ext.woff2',
  'vendor/fonts/outfit-latin.woff2',
  'vendor/fonts/outfit-latin-ext.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 外部サーバー (変換 API など) は扱わない
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // ?v= などのクエリを除いたキーで保存・検索する
    const key = url.origin + url.pathname;
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res && res.ok && res.type === 'basic') {
        cache.put(key, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await cache.match(key, { ignoreSearch: true })
        || (req.mode === 'navigate' && (await cache.match(url.origin + url.pathname.replace(/[^/]*$/, '') + 'index.html')));
      if (hit) return hit;
      throw err;
    }
  })());
});
