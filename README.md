# FabChain — Global Semiconductor Supply Chain Simulator

**▶ Play now: https://a3659718.github.io/FabChain/**

No sign-up, no download. It runs in any modern browser on desktop, tablet or phone, and can be installed to a
phone's home screen to play offline.

FabChain is a turn-based strategy game about building chips. You are the COO of a vertically integrated chip
company. Over 12 quarters you design AI GPUs and automotive MCUs, buy wafers, photoresist and HBM, install EUV
scanners, run fabs in Taiwan, Korea and the USA, fight for CoWoS packaging capacity, decide how strictly to test,
and ship to customers around the world, while a crisis hits every two quarters.

[中文介紹 ↓](#中文介紹)

---

## Contents
- [Features](#features)
- [How to play](#how-to-play)
- [Game mechanics](#game-mechanics)
- [Scenarios](#scenarios)
- [Crisis events](#crisis-events)
- [Equipment and materials](#equipment-and-materials)
- [Scoring](#scoring)
- [Tips](#tips)
- [Run it yourself](#run-it-yourself)
- [Project structure](#project-structure)
- [Development](#development)

---

## Features
- **The whole chip supply chain on one screen:** Design/EDA → Materials → Equipment → Foundry → Advanced
  packaging (CoWoS) → Testing (CP + FT) → Customers, drawn on a stylized world map with animated material flow.
- **Live planning:** every number you type is simulated immediately. The map highlights bottlenecks in red, and a
  projected P&L shows the quarter's outcome before you commit.
- **Real industry trade-offs:** 7/5/3 nm process nodes, a defect-density yield model, chiplets, HBM3 vs HBM3E,
  air vs sea freight, strict testing vs fast sampling, backup fabs abroad, long-term contracts vs the spot market,
  and loans.
- **Learn while you play:** every crisis and every supply-chain stage comes with a short industry-background note,
  and there is a built-in glossary (EUV, CoWoS, HBM, CP, FT, RMA, D0, LTA, ROIC…).
- **Detailed illustrations:** EUV and DUV scanners, the CoWoS package cross-section, ATE testers, fab modules,
  300 mm wafers with a CP bin map, photoresist and the spin coater, and the HBM stack.
- **English and Traditional Chinese**, switchable at any time.
- **Desktop, tablet and phone layouts**, installable as a PWA, works offline, autosaves.
- **Five scenarios** including a guided tutorial, plus shareable challenge links so friends can play the same seed.
- **No dependencies:** plain HTML, CSS and JavaScript, with no build step and no tracking.

---

## How to play

### Starting a game
1. Open the game. The **New game** dialog appears. For your first game, choose **Tutorial**: it gives you more
   starting cash, holds the first crisis until Q5 and shows a coach tip every quarter.
2. Use the **中文 / EN** button at the top right to switch language.

### Each quarter
1. **Sign orders** in **Customer Orders**. Tick the offers you want; unticked offers expire at the end of the
   quarter. Long-term agreements (LTA) are signed as a group of several deliveries.
2. **Read the map.** Red nodes are bottlenecks. The bars show the load your current plan puts on each stage. Tap a
   node to inspect it.
3. **Fill in the Quarter Plan.** Every field is an exact number, typed or set with − / +:

   | Card | Decisions |
   |---|---|
   | Design / EDA | Process node (7 / 5 / 3 nm), monolithic or chiplet, R&D projects, blueprint (mask) sets |
   | Materials | Raw wafers, photoresist, HBM kits, HBM generation |
   | Equipment & Sites | EUV, DUV, CoWoS lines, ATE testers, new fab modules in Korea / USA |
   | Foundry / Fab | GPU wafer starts per site, MCU wafer starts, dispatch field engineers |
   | Testing / OSAT | Strict test or fast sampling, sampling coverage |
   | Logistics | Air or sea for each of the four shipping lanes |
   | Finance | Borrow, repay, sell surplus chips on the spot market |

4. **Check the projection** at the end of the plan (the bottom bar on phones): projected revenue, costs, net profit
   and warnings.
5. Press **End Quarter**. A report shows the results and any new crisis.

### Other controls
- **⋯ menu:** records, glossary, copy a challenge link, export or import a save.
- Progress is saved automatically in your browser, so you can close the page and continue later.

---

## Game mechanics

### The pipeline
```
Design masks ─┐
Materials ────┼─► Fab (1-quarter cycle) ─► CP wafer sort ─► CoWoS / standard packaging ─► FT + burn-in ─► Customers
Equipment ────┘                                              (needs 1 HBM kit per GPU)
```
Wafers started this quarter come out of the fab **next** quarter. Every wafer start uses one wafer of mask
coverage, one raw wafer and photoresist (2 units for a GPU wafer, 1 for an MCU wafer).

### Yield
**Final good chips = wafer starts × dies per wafer × fab yield × packaging yield × test yield**

- **Fab yield** follows the defect-density model `Y ≈ e^(−die area × D0)`. The big 5 nm GPU die starts near 70%.
  D0 falls every quarter a node is in production (the learning curve), and each EUV scanner lowers it further.
  Chiplets split the die in two, so each half yields much better.
- **Packaging yield** for CoWoS starts near 85% and improves with volume. Chiplets cost 4 points; HBM3E costs 2.
- **CP wafer sort** removes bad dies before packaging. Defects that slip through waste CoWoS slots.

### Process nodes
| Node | Defect density D0 | Processing cost / wafer | Chip value |
|---|---|---|---|
| 7 nm | 0.030 | $9,000 | ×0.70 |
| 5 nm (start) | 0.045 | $13,000 | ×1.00 |
| 3 nm (R&D) | 0.075 | $17,000 | ×1.35 |

### Testing
- **Strict test** catches 99% of defects but takes full tester time.
- **Fast sampling** catches 90% × coverage and saves tester-hours. Escaped defects return the next quarter as RMA
  claims: an AI GPU costs 2× its price, an automotive MCU **15×**, and both hurt reputation.

### Logistics
Four lanes: Materials → Fab (JP/DE → TW), Fab → Packaging (TW → MY), HBM → Packaging (KR → MY) and
OSAT → Customers.
- **Air:** arrives the same quarter at 3× the sea freight rate.
- **Sea:** arrives one quarter later.

### Orders and finance
- **Spot orders:** one-off quantity, price and due quarter. Missing the due quarter costs a penalty (20% of the
  undelivered value for GPUs, 30% for MCUs) plus reputation.
- **Long-term agreements (LTA):** several quarterly deliveries at a fixed price, with a reputation bonus when every
  delivery is completed.
- **Spot market:** sell surplus inventory at a fluctuating market price.
- **Loans:** up to $800M. The interest rate is 2–5% per quarter and drops as reputation rises.
- **Credit line:** cash may go down to −$300M at 4% per quarter. Below that, the company goes bankrupt.
- Reputation (0–100) scales both order volume and the prices customers offer.

---

## Scenarios
| Scenario | Description |
|---|---|
| **Standard** | Random seed; the five main crises each appear once, in random order. |
| **Tutorial** | Fixed seed, $800M starting cash, first crisis in Q5, a coach tip every quarter. |
| **2023 AI Boom** | Fast GPU demand growth and two AI booms. CoWoS and HBM decide everything. |
| **Geopolitical Storm** | Route blocks, a typhoon and an earthquake. Build backup fabs before the TW → MY lane closes. |
| **Market-linked** | Demand and spot prices follow `data/market.json`, which you can replace with your own series. |

---

## Crisis events
A crisis can strike at the end of every second quarter.

| Event | Effect |
|---|---|
| **AI Compute Boom** | GPU demand +200%, prices +25%, your CoWoS allocation −30%, spot GPU price up |
| **CoWoS Capacity Crunch** | Interposer and substrate shortage: CoWoS capacity −40% for 2 quarters |
| **Export Control Route Block** | One lane is closed for 2 quarters: cargo must fly at ×2.5, or tools arrive 2 quarters late. KR/US fabs bypass a TW → MY block. |
| **Fab Micro-Earthquake** | 10% of Taiwan wafers in process are scrapped; Taiwan yield −15 pts, then −6 pts |
| **Photoresist Supply Shock** | Resist price ×3, orders capped at 2,000 units, yield −8 pts |
| **Automotive Inventory Correction** | MCU orders −50%, prices −15% |
| **Typhoon Port Closure** | Cargo at sea is delayed a quarter; new sea shipments take an extra quarter |

Yield crises can be cut short by dispatching field engineers for $40M.

---

## Equipment and materials
| Item | Cost | Effect | Lead time |
|---|---|---|---|
| EUV scanner | $200M | +300 GPU wafers per quarter (Taiwan), lower D0 | 1 quarter |
| DUV scanner | $50M | +1,500 MCU wafers per quarter | 1 quarter |
| CoWoS line | $120M | +6,000 GPU packages per quarter | 2 quarters |
| ATE tester bank | $30M | +3,000 tester-hours per quarter | 1 quarter |
| Korea fab module | $260M | +400 GPU wafers per quarter outside Taiwan, cost ×1.1 | 2 quarters |
| USA fab module | $224M after a 30% subsidy | +400 GPU wafers per quarter outside Taiwan, cost ×1.45 | 2 quarters |
| 3 nm R&D | $150M | Unlocks the 3 nm node | 2 quarters |
| Chiplet R&D | $60M | Unlocks the chiplet architecture | 1 quarter |

Materials: raw wafers $150 each, photoresist $500 per unit, HBM kits $1,200 each (HBM3E adds $600 at packaging and
raises chip value by 20%).

---

## Scoring
**Score = net cash in $M (cash − loans) + reputation × 8**

| Grade | Score |
|---|---|
| S | ≥ 2,600 |
| A | ≥ 2,000 |
| B | ≥ 1,500 |
| C | ≥ 1,000 |
| D | below 1,000 |
| F | bankrupt |

The ROIC over the last four quarters is shown as a secondary measure.

---

## Tips
- **Match GPU wafer starts to CoWoS capacity.** Extra wafers just pile up in the packaging queue.
- **Plan one or two quarters ahead.** Wafers take a quarter in the fab, and sea freight adds another.
- **Reorder masks before they run out.** Without blueprint coverage your wafer starts are cut.
- **Fast sampling is risky for automotive MCUs**, because escaped defects cost 15× the price.
- **Buy equipment early.** Anything that arrives after Q12 is wasted money.
- **Keep some cash for crises.** Engineers and air freight can save a quarter.

---

## Run it yourself
It is a static site, so any web server works.

```bash
git clone https://github.com/a3659718/FabChain.git
cd FabChain
python -m http.server 8080
```
Then open http://localhost:8080. To try it on a phone on the same Wi-Fi, add `--bind 0.0.0.0` and open
`http://<your computer's IP>:8080`. Installing and offline play need HTTPS; the game itself works over plain HTTP.

**GitHub Pages:** this repository is published from `main` / root. Every push to `main` updates the live site
within about a minute.

**Apache:** copy the files into the DocumentRoot, allow `.htaccess` (`AllowOverride FileInfo Indexes Options`),
enable `mod_deflate`, `mod_expires` and `mod_headers`, and serve over HTTPS. The included `.htaccess` sets
compression, caching, MIME types and security headers.

**Challenge links:** append `#c-<scenario>-<seed>`, for example
`https://a3659718.github.io/FabChain/#c-geoStorm-8817`, to start a specific game. `?scenario=…&seed=…` also works.

---

## Project structure
```
├── index.html            single-screen dashboard (desktop / tablet / phone layouts)
├── css/style.css         theme and responsive layout
├── js/engine.js          game rules: deterministic, seeded RNG, no DOM; all balance numbers live in CONFIG
├── js/ui.js              map, controls, live preview, dialogs, saves, records, PWA registration
├── js/i18n.js            English / Traditional Chinese text, industry notes, glossary, tutorial tips
├── js/art.js             detailed SVG illustrations of machines and materials
├── js/icons.js           small line icons for the map and labels
├── js/balance.js         bot strategies for the balance lab
├── balance.html          developer page that plays bots across many seeds
├── data/market.json      sample series for the Market-linked scenario (illustrative, not real data)
├── manifest.webmanifest  PWA manifest
├── sw.js                 service worker (network-first with offline fallback)
├── icons/                app icons
├── tools/build_artifact.py  builds a claude.ai artifact bundle into dist-artifact/
├── .htaccess             Apache compression, caching and security headers
└── .nojekyll             tells GitHub Pages to serve the files as-is
```

---

## Development
- **Balance:** every number (prices, capacities, yields, events, grades) is in `CONFIG` at the top of
  `js/engine.js`. Open `balance.html` to run bot strategies across many seeds and compare score distributions.
- **Releasing changes:** bump the `?v=N` query strings in `index.html` and `CACHE` in `sw.js` together so browsers
  and installed apps pick up the new files.
- **Market data:** each entry in `data/market.json` is one quarter. `gpuDemand` and `mcuDemand` multiply order
  volume, and `gpuSpot` and `mcuSpot` set the spot-price index (1.0 = base price).
- **Not included:** real-time multiplayer and an online leaderboard would need a backend. Today, records are kept
  per device and challenge links let friends compare scores on the same seed.

---

## 中文介紹

**▶ 立即遊玩：https://a3659718.github.io/FabChain/**

FabChain 是一款回合制的半導體供應鏈策略遊戲。你擔任一家垂直整合晶片公司的營運長，在 12 季內設計 AI GPU 與車用 MCU：採購晶圓、光阻劑與 HBM，購買 EUV 曝光機，在台灣、韓國、美國經營晶圓廠，爭取 CoWoS 先進封裝產能，決定測試嚴格程度，再把晶片出貨到全球客戶手上。每兩季還會遇到一次危機事件。

**特色**
- 一個畫面看完整條供應鏈：IC 設計 → 材料 → 設備 → 晶圓代工 → CoWoS 先進封裝 → CP／FT 測試 → 客戶，世界地圖上有物流流動動畫，瓶頸會變紅。
- 每輸入一個數字就即時試算本季損益與瓶頸。
- 真實的產業取捨：7／5／3 nm 製程、缺陷密度良率模型、Chiplet、HBM3 與 HBM3E、空運與海運、嚴格測試與快速抽測、海外備援廠、長約與現貨、貸款。
- 每個危機與節點都附產業背景說明，並內建名詞解釋。
- 機台與材料的精細插圖：EUV、DUV、CoWoS 剖面、ATE 測試機、晶圓廠、晶圓 bin map、光阻與塗佈機、HBM 堆疊。
- 中英文介面可隨時切換（右上角「中文 / EN」）。
- 支援電腦、平板、手機，可加入手機主畫面離線遊玩，進度自動儲存。

**怎麼玩**
1. 打開網址，在「New game」選 **Tutorial（新手教學）**開始。
2. 每一季：在「客戶訂單」勾選要接的單 → 看地圖上的紅色瓶頸 → 在「本季計畫」填入投片、採購、設備、測試、物流與財務 → 確認損益預估 → 按「結束本季」。
3. 12 季後依「淨現金（百萬美元）＋ 商譽 × 8」評分，等級 S～D；現金低於 −$300M 即破產。

**新手提示**
- GPU 投片量要配合 CoWoS 產能。
- 本季投片下季才出廠，海運再多一季，要提前規劃。
- 光罩快用完前就要補。
- 車用 MCU 不要隨便用快速抽測，不良品的退貨賠償是售價的 15 倍。

**安裝到手機**
- iPhone：用 Safari 打開網址，點「分享」，再選「加入主畫面」。
- Android：用 Chrome 打開網址，選「安裝應用程式」。
