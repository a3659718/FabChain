/*
 * FabChain service worker — offline play.
 * Network-first for every same-origin GET, falling back to the cache when offline.
 * Bump CACHE (and the ?v= query in index.html) on each release.
 */
const CACHE = 'fabchain-v23';
const ASSETS = [
  './',
  './index.html',
  './css/style.css?v=23',
  './js/i18n.js?v=23',
  './js/i18n-extra.js?v=23',
  './js/i18n-round3.js?v=23',
  './js/i18n-guide.js?v=23',
  './js/i18n-tour.js?v=23',
  './js/i18n-fab.js?v=23',
  './js/i18n-learn.js?v=23',
  './js/icons.js?v=23',
  './js/art.js?v=23',
  './js/engine.js?v=23',
  './js/fx.js?v=23',
  './js/meta.js?v=23',
  './js/guide.js?v=23',
  './js/terms.js?v=23',
  './js/tour.js?v=23',
  './js/learn.js?v=23',
  './js/fab3d-inside.js?v=23',
  './js/fab3d.js?v=23',
  './js/ui.js?v=23',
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
