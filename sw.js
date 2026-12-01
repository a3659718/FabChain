/*
 * FabChain service worker — offline play.
 * Network-first for every same-origin GET, falling back to the cache when offline.
 * Bump CACHE (and the ?v= query in index.html) on each release.
 */
const CACHE = 'fabchain-v11';
const ASSETS = [
  './',
  './index.html',
  './css/style.css?v=11',
  './js/i18n.js?v=11',
  './js/i18n-extra.js?v=11',
  './js/i18n-round3.js?v=11',
  './js/icons.js?v=11',
  './js/art.js?v=11',
  './js/engine.js?v=11',
  './js/fx.js?v=11',
  './js/meta.js?v=11',
  './js/fab3d.js?v=11',
  './js/ui.js?v=11',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/market.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Network-first so a redeploy is picked up immediately; the cache is the offline fallback.
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }))
  );
});
