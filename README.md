# FabChain: Global Semiconductor Supply Chain Simulator (v2)

A static, dependency-free web game (Vanilla JS + inline SVG) with no build step. It is a PWA, so you can install it
on a phone or tablet and play it offline.

```
fabchain/
├── index.html            single-screen dashboard (desktop / tablet / phone layouts)
├── css/style.css         theme + responsive layout
├── js/i18n.js            zh-TW / English strings, industry notes, glossary, tutorial tips
├── js/icons.js           small line icons (map, labels)
├── js/art.js             detailed machine illustrations (SVG sprite)
├── js/engine.js          pure game logic (deterministic, seeded RNG, no DOM) — balance numbers in CONFIG
├── js/ui.js              map, controls, live preview, modals, save/import/export, records, PWA registration
├── js/balance.js         bot strategies for the balance lab
├── balance.html          developer page: runs bots over many seeds
├── data/market.json      sample series for the "Market-linked" scenario (replace with your own data)
├── manifest.webmanifest  PWA manifest
├── sw.js                 service worker (network-first, offline fallback)
├── icons/                app icons
└── .htaccess             Apache gzip/brotli, caching, MIME types, security headers
```

## Run locally
```
python -m http.server 8080 --directory fabchain
```
Open http://localhost:8080. To try it on a phone on the same Wi-Fi, run
`python -m http.server 8080 --bind 0.0.0.0 --directory fabchain` and open `http://<PC LAN IP>:8080` on the phone
(offline/install needs HTTPS, but the game itself works over plain HTTP).

## Deploy on Apache
1. Copy the folder into the DocumentRoot, e.g. `/var/www/html/fabchain/`.
2. Allow `.htaccess`: `AllowOverride FileInfo Indexes Options` (or `All`); enable `mod_deflate`, `mod_expires`, `mod_headers`.
3. Use HTTPS (e.g. Let's Encrypt). Phones need it for "Add to Home Screen" and offline play.
4. On every release, bump `?v=N` in `index.html` and `CACHE` in `sw.js` together.

Any static host also works (GitHub Pages, Cloudflare Pages, Netlify). Only the `.htaccess` file is Apache-specific.

## Market-linked scenario
`data/market.json` has one entry per quarter: `gpuDemand` and `mcuDemand` multiply order volume, while `gpuSpot` and
`mcuSpot` set the spot-price index (1.0 = base price). The bundled numbers are illustrative only.

## Not included (needs a backend)
Real multiplayer and an online leaderboard. For now, "Copy challenge link" (`?scenario=…&seed=…`) lets friends play
the same seed, and records are kept per device.
