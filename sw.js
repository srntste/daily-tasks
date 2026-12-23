// ネットがあれば最新版、なければ前に開いたときの控えを使う
const CACHE = 'yarukoto-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 同じドメインのほかのサイトのキャッシュには触らない
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('yarukoto-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const own = url.origin === location.origin, font = FONTS.includes(url.origin);
  if (!own && !font) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = () => cache.match(e.request, { ignoreSearch: own });
    if (font) { const h = await hit(); if (h) return h; }
    try {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      return (await hit()) || (e.request.mode === 'navigate' && await cache.match('./')) || Response.error();
    }
  })());
});
