# FabChain for developers · 開發者文件

[README](../README.md) · [Player guide](guide.en.md) · [玩家指南](guide.zh-TW.md)

## Run it yourself
It is a static site, so any web server works.

```bash
git clone https://github.com/a3659718/FabChain.git
cd FabChain
python -m http.server 8080
```
Then open http://localhost:8080. To try it on a phone on the same Wi-Fi, add `--bind 0.0.0.0` and open
`http://<your computer's IP>:8080`. Installing and offline play need HTTPS; the game itself works over plain HTTP.

- **GitHub Pages:** this repository is published from `main` / root. Every push to `main` updates the live site within
  about a minute.
- **Apache:** copy the files into the DocumentRoot, allow `.htaccess` (`AllowOverride FileInfo Indexes Options`), enable
  `mod_deflate`, `mod_expires` and `mod_headers`, and serve over HTTPS. The included `.htaccess` sets compression,
  caching, MIME types and security headers.
- **Challenge links:** append `#c-<scenario>-<seed>`, for example `https://a3659718.github.io/FabChain/#c-geoStorm-8817`,
  to start a specific game. `?scenario=…&seed=…` also works.

## Tests
The engine is deterministic and has no DOM, so it is tested in Node with no dependencies:

```bash
npm test                    # or: node --test tests/*.test.js
node tools/balance_report.js 40 standard   # bot score table for balancing
```
- `tests/engine.test.js`: same seed → same game, preview does not change the state, every strategy finishes every
  scenario, every cowork bonus works and is capped, the example plan never goes bankrupt and averages a B, saving and
  loading mid-game gives the same result, risky routes pay more but swing more, ramp risk only applies to its research.
- `tests/i18n.test.js`: English and Chinese have the same keys and placeholders.
- `tests/learn.test.js`: SPC rule detection, every generated chart breaks exactly one rule, quiz and career content
  complete in both languages.
- `tests/facilities.test.js`: every facility, cowork task, info kiosk and tour stop has text in both languages, and every
  task's bonus exists in the engine within its cap.
- `tests/viz.test.js`: every chip-flow stage splits exactly into its parts, charts render in both languages with no
  missing text, surprises are seeded, hidden from projections, paid and logged, with the default taken when unanswered.
- `tests/crisis.test.js`: every crisis has responses with text, the chosen response is paid once and does what its
  card says, projections never reveal dice rolls, the outlook leaves the game untouched, difficulty levels scale as
  described and Normal equals the classic game.
- `tests/explain.test.js`: "why this result" names the missing revenue, pipeline lag and bottlenecks, and every
  explanation produced across many games is translated with no unfilled placeholders; the sign-or-decline comparison
  runs to the offer's last due quarter and never changes the real game.
- `tests/ai.test.js`: ASIC contracts (tranches, NRE on signing, flat price), NPO/CPO (locked fallback, value and yield,
  CPO ramp draw), BMC orders following GPU deliveries, the BMC crunch, the AI Server Rush, text and the CPO cutaway.
- `tests/regions.test.js`: the overseas mature fabs, India OSAT, regional crises and the two new scenarios: subsidies,
  regional effects, India's yield ramp, cheaper OSAT test hours, older saves still loading, text in both languages.

GitHub Actions (`.github/workflows/test.yml`) runs the tests on every push.

## Project structure
```
├── index.html             single-screen dashboard (desktop / tablet / phone layouts)
├── css/style.css          theme and responsive layout
├── js/engine.js           game rules: deterministic, seeded RNG, no DOM; all balance numbers live in CONFIG
├── js/ui.js               map, plan cards, live preview, dialogs, saves, records, PWA registration
├── js/fx.js               animations: quarter playback, crisis effects, number tweens, toasts
├── js/meta.js             achievements, daily challenge seed, history charts, post-game analysis
├── js/guide.js            explained example plan for the current quarter
├── js/terms.js            dotted-underline term tooltips (hover on desktop, tap on phones)
├── js/tour.js             spotlight guided tour and the coach's "Show me"
├── js/fab3d.js            3D facility walk (three.js, loaded on demand): facilities, operators and cowork tasks,
│                          kiosks, live floor state, follow-a-wafer tour, phone controls
├── js/fab3d-inside.js     animated "look inside" cutaways of 17 tools with labelled parts
├── js/learn.js            learning center: quizzes, certificate, career guide, SPC practice (Western Electric rules)
├── js/charts.js           quarter-report charts: money waterfall and chip-flow stages (SVG)
├── js/explain.js          "why this result" for each quarter report and the sign-or-decline comparison
├── js/art.js              detailed SVG illustrations of machines and materials
├── js/icons.js            small line icons for the map and labels
├── js/i18n.js             English / Traditional Chinese text, industry notes, glossary, tutorial tips
├── js/i18n-extra.js       text for animations, achievements, charts and the Taiwan fab operators
├── js/i18n-round3.js      text for forecasts, the rival and the EUV queue, plus packaging glossary terms
├── js/i18n-guide.js       text for the example plan, field help and extra glossary terms
├── js/i18n-tour.js        text for the guided tour, coach tips and the fab guide
├── js/i18n-fab.js         text for facilities, zones, kiosks, cowork tasks, the tour and the cutaways
├── js/i18n-fab2.js        text for the photomask shop and the HBM memory fab
├── js/i18n-regions.js     text for the Japan / Germany / India sites, their crises and scenarios
├── js/i18n-ai.js          text for ASIC contracts, NPO/CPO optics, BMC orders and the AI Server Rush
├── js/i18n-learn.js       text for quizzes, careers, SPC rules and the certificate
├── js/i18n-simple.js      text for simple mode, the first-quarter checklist and "why this result"
├── js/i18n-crisis.js      text for crisis decision cards and difficulty levels
├── js/i18n-viz.js         text for the report charts, map gauges and mid-quarter surprises
├── js/balance.js          bot strategies for the balance lab
├── balance.html           developer page that plays bots across many seeds
├── data/market.json       sample series for the Market-linked scenario (illustrative, not real data)
├── manifest.webmanifest   PWA manifest
├── sw.js                  service worker (network-first with offline fallback)
├── icons/                 app icons
├── tools/build_artifact.py  builds a claude.ai artifact bundle into dist-artifact/
├── tools/balance_report.js  bot score table across many seeds (Node)
├── tests/                 Node tests (engine, i18n, learning center); package.json has `npm test`
├── .github/workflows/     runs the tests on every push
├── .htaccess              Apache compression, caching and security headers
├── docs/screenshots/      README screenshots
└── .nojekyll              tells GitHub Pages to serve the files as-is
```

## Development
- **Balance:** every number (prices, capacities, yields, events, grades, cowork bonus caps) is in `CONFIG` /
  `COWORK_MAX` in `js/engine.js`. Open `balance.html` to run bot strategies across many seeds and compare scores.
- **Releasing changes:** bump the `?v=N` query strings in `index.html` and `CACHE` in `sw.js` together so browsers
  and installed apps pick up the new files.
- **Market data:** each entry in `data/market.json` is one quarter. `gpuDemand` and `mcuDemand` multiply order
  volume, and `gpuSpot` and `mcuSpot` set the spot-price index (1.0 = base price).
- **Not included:** real-time multiplayer and an online leaderboard would need a backend. Today, records are kept
  per device and challenge links let friends compare scores on the same seed.

---

## 專案結構（中文）
| 檔案 | 用途 |
|---|---|
| `index.html` | 單一畫面主頁 |
| `css/style.css` | 主題與電腦／平板／手機版面 |
| `js/engine.js` | 遊戲規則與計算（固定亂數種子、不碰畫面）；平衡數值在 `CONFIG`、合作加成上限在 `COWORK_MAX` |
| `js/ui.js` | 地圖、計畫卡片、即時試算、彈出視窗、存檔、戰績 |
| `js/fx.js` | 季末播放動畫、危機特效、數字動畫、通知 |
| `js/meta.js` | 成就、每日挑戰、歷史圖表、賽後分析 |
| `js/guide.js` | 本季範例計畫與每個數字的理由 |
| `js/terms.js` | 名詞虛線底線與小方框說明 |
| `js/tour.js` | 導覽教學與教練的「指給我看」 |
| `js/fab3d.js` | 3D 廠區：廠區、作業員與合作任務、資訊站、反映經營狀況、跟著晶圓走、手機操作（進入時才從 cdnjs 載入 three.js） |
| `js/fab3d-inside.js` | 看機台內部：17 台機台的剖面動畫與零件標籤 |
| `js/learn.js` | 學習中心：小測驗、結業證明、職務圖鑑、SPC 練習（Western Electric 規則） |
| `js/explain.js` | 季度結算的「為什麼是這個結果」與訂單「接或不接」比較 |
| `js/art.js`／`js/icons.js` | 機台與材料插圖／小圖示 |
| `js/i18n*.js` | 中英文文字：`i18n` 主文字與名詞、`i18n-extra` 動畫成就與台灣廠作業員、`i18n-round3` 預測與封裝名詞、`i18n-guide` 範例計畫與欄位說明、`i18n-tour` 導覽、`i18n-fab` 3D 廠區、`i18n-fab2` 光罩廠與 HBM 廠、`i18n-regions` 日本／德國／印度廠區與情境、`i18n-ai` ASIC／光學 I/O／BMC、`i18n-simple` 簡易模式與結算說明、`i18n-crisis` 危機抉擇與難度、`i18n-learn` 學習中心 |
| `balance.html`＋`js/balance.js` | 平衡測試頁：讓電腦策略玩很多局比較分數 |
| `data/market.json` | 「市場連動」情境的需求與現貨價資料（範例，可換成自己的資料） |
| `manifest.webmanifest`＋`sw.js` | 安裝到主畫面與離線遊玩 |
| `.htaccess` | 架在 Apache 時的壓縮、快取與安全設定 |
| `docs/` | 玩家指南（中英）、本文件與截圖 |
| `tests/`、`package.json`、`.github/workflows/` | 自動化測試：`npm test`（或 `node --test tests/*.test.js`），每次推送到 GitHub 都會自動跑 |
| `tools/balance_report.js` | 平衡報表：用 Node 讓電腦策略跑很多局 |

在本機執行：`python -m http.server 8080` 後打開 http://localhost:8080 。推送到 `main` 後約一分鐘，GitHub Pages 上的網站就會更新；改動 CSS／JS 時記得同步調高 `index.html` 的 `?v=` 與 `sw.js` 的 `CACHE` 版本，玩家才會拿到新版。
