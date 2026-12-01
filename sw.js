/*
 * FabChain service worker — offline play.
 * Network-first for every same-origin GET, falling back to the cache when offline.
 * Bump CACHE (and the ?v= query in index.html) on each release.
 */
const CACHE = 'fabchain-v21';
const ASSETS = [
  './',
  './index.html',
  './css/style.css?v=21',
  './js/i18n.js?v=21',
  './js/i18n-extra.js?v=21',
  './js/i18n-round3.js?v=21',
  './js/i18n-guide.js?v=21',
  './js/i18n-tour.js?v=21',
  './js/i18n-fab.js?v=21',
  './js/icons.js?v=21',
  './js/art.js?v=21',
  './js/engine.js?v=21',
  './js/fx.js?v=21',
  './js/meta.js?v=21',
  './js/guide.js?v=21',
  './js/terms.js?v=21',
  './js/tour.js?v=21',
  './js/fab3d-inside.js?v=21',
  './js/fab3d.js?v=21',
  './js/ui.js?v=21',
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
