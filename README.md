# FabChain — Global Semiconductor Supply Chain Simulator

**▶ Play now: https://a3659718.github.io/FabChain/**

No sign-up, no download. It runs in any modern browser on desktop, tablet or phone, and can be installed to a
phone's home screen to play offline.

FabChain is a turn-based strategy game about building chips. You are the COO of a vertically integrated chip
company. Over 12 quarters you design AI GPUs and automotive MCUs, buy wafers, photoresist and HBM, install EUV
scanners, run fabs in Taiwan, Korea and the USA, fight for CoWoS packaging capacity, decide how strictly to test,
and ship to customers around the world, while a crisis hits every two quarters.

[中文介紹 ↓](#中文介紹)

![FabChain desktop dashboard: supply chain map, CoWoS bottleneck, inspector and customer orders](docs/screenshots/desktop-overview.png)

---

## Contents
- [Screenshots](#screenshots)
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

## Screenshots

**Quarter plan:** every decision is an exact number, with live hints and the projected P&L.

![Quarter plan cards: design, materials, equipment, fab, testing, logistics and finance](docs/screenshots/desktop-plan.png)

| Equipment showroom | Materials showroom |
|---|---|
| ![EUV scanner illustration in the equipment showroom](docs/screenshots/showroom-euv.png) | ![300 mm wafer with CP bin map in the materials showroom](docs/screenshots/showroom-wafer.png) |

**Quarter report with a crisis event** and its industry background:

![Quarter report announcing a photoresist supply shock](docs/screenshots/crisis-report.png)

**Phone layout (Traditional Chinese):** portrait map, orders and plan, with the End Quarter button always at the bottom.

| Map | Orders | Equipment |
|---|---|---|
| <img src="docs/screenshots/phone-map-zh.png" width="260" alt="Phone: portrait supply chain map"> | <img src="docs/screenshots/phone-orders-zh.png" width="260" alt="Phone: customer orders"> | <img src="docs/screenshots/phone-plan-zh.png" width="260" alt="Phone: equipment card with machine illustrations"> |

**First-person facility walk:** pick a facility (Taiwan fab, Korea / Arizona modules once built, the CoWoS packaging
house or the test house), walk it, read the ⓘ kiosks and cowork with operators for a bonus this quarter.

| Choose a facility | Litho bay under yellow light |
|---|---|
| ![Facility chooser with five sites](docs/screenshots/fab-chooser.png) | ![First-person view of the yellow-lit lithography bay with an EUV scanner, a kiosk and a technician](docs/screenshots/fab3d-litho.png) |

| CMP, implanter and furnaces | Coworking with the equipment engineer |
|---|---|
| ![CMP tools, an ion implanter wheel and furnaces along the aisle](docs/screenshots/fab3d-cmp.png) | ![Clearing a tool alarm with the equipment engineer](docs/screenshots/fab3d-cowork.png) |

| Packaging house: chip-on-wafer bonders | Packaging house: rotating CoWoS model |
|---|---|
| ![Bond heads placing dies onto interposer wafers](docs/screenshots/pkg3d-bonding.png) | ![A rotating CoWoS model with a GPU die and HBM stacks](docs/screenshots/pkg3d-cowos.png) |

| Test house: final test cells | Test house: info kiosk |
|---|---|
| ![ATE testers and handlers sorting chips into pass and fail bins](docs/screenshots/test3d-ft.png) | ![Burn-in kiosk explanation card](docs/screenshots/test3d-kiosk.png) |

**The floor reflects your plan:** an overloaded litho bay with FOUPs queuing and a new EUV being installed; the packaging
house during an HBM shortage with the line-status board; trays queuing at the bonders; the bonding mini-game.

| Overloaded fab, EUV being installed | HBM short, line-status board |
|---|---|
| ![FOUPs queuing in red-marked areas in front of litho tools and a crated EUV under installation](docs/screenshots/live-litho.png) | ![Line-status board showing 140% utilization, events, HBM shortage and installs](docs/screenshots/live-pkg-hbm.png) |

| Trays queuing at the bonders | Bonding alignment mini-game |
|---|---|
| ![Trays waiting in front of chip-on-wafer bonders](docs/screenshots/live-pkg-queue.png) | ![Align the die to the interposer target before it drifts](docs/screenshots/mini-bond.png) |

| Phone: bin sorting at final test | Phone: SPC chart in the Korea fab |
|---|---|
| <img src="docs/screenshots/phone-mini-sort-zh.png" width="260" alt="Phone: sort chips into PASS or FAIL against the datasheet"> | <img src="docs/screenshots/phone-mini-spc-zh.png" width="260" alt="Phone: read an SPC control chart to qualify a tool"> |

**Follow a wafer and look inside the tools:** a guided camera follows a glowing lot through the process in order, and
12 tools open into animated cutaways with labelled parts.

| Follow a wafer: stop 4 of 8, EUV | Inside an EUV scanner |
|---|---|
| ![Guided tour card at the EUV scanner with Look inside, Back, Next stop and End tour](docs/screenshots/follow-euv.png) | ![EUV cutaway: tin droplets and laser, collector, multilayer mirrors, reticle and wafer stage](docs/screenshots/inside-euv.png) |

| Inside a chip-on-wafer bonder | Inside an ion implanter |
|---|---|
| ![Bond head placing an 8-high HBM stack beside the GPU die on the interposer](docs/screenshots/inside-bonding.png) | ![Ion source, analyser magnet, beam and spinning wafer wheel](docs/screenshots/inside-implant.png) |

| Inside a vertical furnace | Inside a wafer prober |
|---|---|
| ![Heater coils, quartz tube, rising wafer boat and process gas](docs/screenshots/inside-furnace.png) | ![Probe card needles over a wafer whose bin map fills in green and red](docs/screenshots/inside-probe.png) |

| Phone: follow a wafer (Traditional Chinese) | Phone: inside a CMP polisher |
|---|---|
| <img src="docs/screenshots/phone-follow-zh.png" width="260" alt="Phone: guided tour at the bonding station"> | <img src="docs/screenshots/phone-inside-cmp-zh.png" width="260" alt="Phone: CMP cutaway with pad, head, slurry and conditioner"> |

| History charts | Phone: D-pad and zones (Traditional Chinese) |
|---|---|
| ![Cash, profit, utilization, yield and reputation charts](docs/screenshots/charts.png) | <img src="docs/screenshots/phone-fab3d-zh.png" width="260" alt="Phone: fab walk with the left-thumb D-pad"> <img src="docs/screenshots/phone-zones-zh.png" width="260" alt="Phone: zones panel to jump between areas"> |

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
- **First-person facility walk (3D):** choose where to go first:
  - **Taiwan GigaFab:** metrology and stocker, etch/deposition cluster tools (robot arms behind glass lids, an OHT hoist
    lowering a FOUP), CMP with spinning platens, a wet bench dipping carriers, vertical furnaces with rising wafer boats,
    an ion implanter with a pulsing beam, and a yellow-lit litho bay whose EUV and DUV count matches what you bought.
    Five operators in bunny suits and four cowork tasks (stage alignment, clearing a tool alarm, carrying a hot-lot FOUP,
    reading a CP bin map) give a bonus this quarter.
  - **Korea / Arizona fab modules:** unlocked once you build advanced-node capacity there (the chooser shows when a
    module under construction will be ready).
  - **Advanced packaging house:** HBM dry cabinets, dicing saws and laser grooving, chip-on-wafer bonders, a reflow
    conveyor, underfill dispensing, a molding press and a rotating CoWoS model.
  - **Test house:** stepping wafer probers, ATE + handlers sorting pass/fail, burn-in ovens, SLT racks and tape & reel.
  - Every site has glowing **ⓘ kiosks** that explain the process and its main vendors, and a **Zones** button to jump
    between areas or change facility.
  - **Cowork in every facility** (each task once per quarter, bonus applies to this quarter's results):

    | Facility | Operator and task | Bonus |
    |---|---|---|
    | Taiwan fab | Mei: stage alignment · Sofia: CP bin map | fab yield +2 / +1.5 pts |
    | Taiwan fab | Joon: clear a tool alarm · Ken: carry a hot-lot FOUP | Taiwan capacity +4% · CoWoS +5% |
    | Packaging | Hana: align a die to the interposer before it drifts, then bond | GPU packaging yield +2 pts |
    | Packaging | Luis: flag HBM dry cabinets above 5% RH | +4% usable HBM kits |
    | Test house | Priya: sort chips PASS/FAIL against the datasheet · Tom: probe-card change in order | tester hours +4% each |
    | Korea / Arizona | Minji / Jake: read an SPC control chart to qualify a tool | that site's yield +2.5 pts |
  - **The floor reflects your plan:** an entrance **line-status board** shows this quarter's utilization, live events,
    HBM stock and equipment being installed. Overloaded sites show lots queuing in red-marked areas in front of the
    bottleneck tools; under-used sites have tools idle on yellow lights; earthquakes shake the floor and trip tools, a
    photoresist shortage idles litho, a substrate crunch stops a bonder, an AI boom piles rush lots, HBM cabinets empty out
    when HBM is short, typhoons and export blocks leave shipments on hold, and newly bought EUV/DUV, CoWoS lines and testers
    appear as crates under installation with the quarter they will be ready.
  - **Follow a wafer ▶** (top bar): the camera follows a glowing lot through the facility in process order, flying from
    tool to tool. Taiwan/Korea/Arizona fab: stocker → wet clean → furnace → EUV → etch → implant → CMP → metrology (one
    loop of the ~80 a 3nm wafer makes). Packaging: receiving → dicing → bonding → reflow → underfill → molding → CoWoS
    module. Test house: probe → final test → burn-in → SLT. Each stop explains the step, with Back / Next / End tour.
  - **Look inside 🔍** (on kiosk cards and tour stops): an animated cutaway of the tool with numbered labels that follow
    the parts as you drag to rotate. 12 tools: EUV (tin droplets, laser, collector, mirrors, reticle, wafer stage), DUV
    immersion (laser, lens column, water layer), plasma etch (RF coil, plasma, ions), CMP (pad, carrier head, slurry,
    conditioner), vertical furnace (heaters, quartz tube, rising boat), ion implanter (source, analyser magnet, beam,
    wafer wheel), wet bench, dicing saw (blade cutting streets), chip-on-wafer bonder (HBM stacks placed on the interposer),
    reflow (bumps melting), wafer prober (bin map filling in) and final test (handler, pogo-pin socket, PASS/FAIL).
  - Keyboard and mouse on desktop; on phones a fixed left-thumb **D-pad** (push to the
    edge to run), drag on the right to look and a Use button.
  - **Phone-friendly extras:** the first visit on a touch screen shows an animated hint for the two thumbs; on narrow
    screens the top-bar buttons move into a **⋯ menu** (follow a wafer, zones, guide, graphics, change facility); every
    card has a **▾ fold** button that keeps only the title and buttons; cutaways zoom with a **two-finger pinch**, the
    scroll wheel or **− / +**; **Graphics: High / Low** (Low is the default on phones: fewer pixels, shorter view distance,
    smoother on older devices). On the plan cards, **press and hold − / +** to repeat and speed up (×1 → ×5 → ×20 steps).
- **Animations:** each quarter replays on the map (wafers, dies, packages and revenue flowing stage by stage), crises hit
  with effects (earthquake shake, a blocked lane snapping red, an AI boom surge), and cash and reputation count up and down.
- **Achievements, a daily challenge, history charts and a post-game analysis** that shows where the money went, which
  stage was the bottleneck each quarter, and what to try next time.
- **No build step:** plain HTML, CSS and JavaScript with no tracking. The only external library is three.js, loaded from
  cdnjs only when you enter the 3D fab.

---

## How to play

### Starting a game
1. Open the game. The **New game** dialog appears. For your first game, choose **Tutorial**: it gives you more
   starting cash, holds the first crisis until Q5 and shows a coach tip every quarter.
2. Use the **中文 / EN** button at the top right to switch language.

### Guided tour
The first time you start a game, a 13-step tour dims the screen and spotlights one area at a time: the scoreboard,
the map and its bottlenecks, orders (it asks you to tick one and moves on when you do), the demand forecast, the plan
cards, wafer starts, the packaging route, the example plan, the projected P&L and the ⋯ menu. Use Next / Back / Skip
or the arrow keys. Replay it any time from **How to play** or **⋯ → Guided tour**. In the Tutorial scenario, each coach
tip has a **Show me** button that spotlights the control it talks about, and the first visit to the 3D fab opens a
short guide to the controls and the four operators.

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
   | Advanced Packaging | GPU packaging technology (CoWoS-S / R / L, SoIC) and HBM stacking method |
   | Testing / OSAT | Strict test or fast sampling, sampling coverage |
   | Logistics | Air or sea for each of the four shipping lanes |
   | Finance | Borrow, repay, sell surplus chips on the spot market |

   **Not sure what to enter?** Tap **💡 Example plan** in the Quarter Plan header. It builds a reasonable plan for your
   current situation and explains every number (for example "CoWoS can package 12,000 GPUs; one wafer gives 60 × 70% ≈ 42
   good dies, so 12,000 ÷ 42 × 1.05 ≈ 301 wafers"). **Apply this example** fills in the whole plan, and you can still change
   anything. Every field also has a **?** button with what it does, how to decide and typical values. Followed blindly for
   30 games, the example plan averages a score of about 1,725 (mostly B, some A); research, 3 nm and better packaging
   routes can beat it.
4. **Check the projection** at the end of the plan (the bottom bar on phones): projected revenue, costs, net profit
   and warnings.
5. Press **End Quarter**. A report shows the results and any new crisis.

### Term tooltips
Technical terms anywhere in the interface (CoWoS, HBM, EUV, CP/FT, RMA, D0, LTA, TSV, chiplet, SoIC, FOUP, AMHS…) have a
dotted underline. Hover over one with a mouse, or tap it on a phone, to see a short explanation; tap anywhere else to
close it. The same explanations are in the glossary (⋯ → Glossary).

<img src="docs/screenshots/tip-phone-zh.png" width="300" alt="Phone: tapping CoWoS shows a short explanation box">

### Other controls
- **⋯ menu:** charts, achievements, records, glossary, copy a challenge link, export or import a save.
- **Walk the fabs** (Fab card or Fab node): choose a facility, then WASD / arrow keys to move (Shift runs), drag or click
  to look, E to interact or read a kiosk, Zones to jump to an area or change facility, Esc to leave. On phones, use the
  D-pad at the bottom left (push to the edge to run), drag on the right to look and tap Use. Each cowork task can be done once
  per quarter, and the Fab card shows every bonus earned this quarter (yield, capacity, CoWoS, packaging yield, HBM, tester
  hours, Korea/Arizona yield).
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
| Node | Defect density D0 | Processing cost / wafer | Chip value | Fab cycle |
|---|---|---|---|---|
| 7 nm | 0.030 | $9,000 | ×0.70 | 1 quarter |
| 5 nm (start) | 0.045 | $13,000 | ×1.00 | 1 quarter |
| 3 nm (R&D) | 0.075 | $17,000 | ×1.50 | **2 quarters** |

### Testing
- **Strict test** catches 99% of defects but takes full tester time.
- **Fast sampling** catches 90% × coverage and saves tester-hours. Escaped defects return the next quarter as RMA
  claims: an AI GPU costs 2× its price, an automotive MCU **15×**, and both hurt reputation.

### Logistics
Four lanes: Materials → Fab (JP/DE → TW), Fab → Packaging (TW → MY), HBM → Packaging (KR → MY) and
OSAT → Customers.
- **Air:** arrives the same quarter at 3× the sea freight rate.
- **Sea:** arrives one quarter later.

### Packaging route
The **Advanced Packaging** card chooses how GPUs are packaged. CoWoS-S with MR-MUF HBM is the default and keeps the
original balance; the other routes trade capacity, yield and cost for chip value.

| Packaging technology | Packages per CoWoS line | Packaging yield | Packaging cost | Chip value | Unlock |
|---|---|---|---|---|---|
| CoWoS-S (silicon interposer) | ×1.00 | — | ×1.00 | — | start |
| CoWoS-R (RDL interposer) | ×1.15 | +2 pts | ×0.80 | −8% | start |
| CoWoS-L (silicon bridges) | ×0.85 | −3 pts | ×1.35 | +25% | R&D $80M, 1 quarter |
| SoIC + CoWoS (3D hybrid bonding) | ×0.70 | −6 pts | ×1.60 | +55% | R&D $120M, 2 quarters |

| HBM stacking | HBM kit price | Packaging yield | Chip value | Unlock |
|---|---|---|---|---|
| MR-MUF (mass reflow) | — | — | — | start |
| TC-NCF (thermo-compression) | −$120 | −1.5 pts | — | start |
| Hybrid-bonded 16-Hi | +$700 | −3 pts | +20% | same hybrid-bonding R&D |

Bot results over 40 seeds (standard scenario, average score): CoWoS-S 1478, CoWoS-R 1502, TC-NCF 1472,
CoWoS-L 1485, SoIC + hybrid HBM 1573. Research that finishes this quarter can be selected in this quarter's plan.

### Market dynamics
- **Demand forecast:** the Orders panel shows the expected order volume for the next two quarters as a range. The error
  is about ±12% for next quarter and ±24% two quarters out, and real demand also moves with a hidden market path, so
  orders can land outside the range. Crises that have not been announced are not in the forecast.
- **Rival foundry:** a competitor starts on 5 nm and ramps 3 nm somewhere between Q5 and Q8. While its node is ahead
  of yours, your GPU demand falls 15% and prices 8%; while you lead, demand rises 12% and prices 6%. Twice after Q5 it
  starts a price war (GPU prices −10%, spot −15% for that quarter). The top bar warns a quarter before its 3 nm ramp.
- **Global EUV queue:** every two EUV scanners you have ordered add a quarter to the next one's lead time (up to +2).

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
| **Daily challenge** | Everyone gets the same seed on the same day (YYYYMMDD), so you can compare scores with friends. |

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
├── js/i18n-extra.js      text for animations, achievements, charts and the fab walk
├── js/i18n-round3.js     text for forecasts, the rival and the EUV queue, plus packaging glossary terms
├── js/fx.js              animations: quarter playback, crisis effects, number tweens, toasts
├── js/meta.js            achievements, daily challenge seed, history charts, post-game analysis
├── js/guide.js           explained example plan for the current quarter
├── js/terms.js           dotted-underline term tooltips (hover on desktop, tap on phones)
├── js/tour.js            spotlight guided tour and the coach's "Show me"
├── js/fab3d.js           first-person 3D facilities (three.js, loaded on demand): fab, packaging, test; operators, kiosks, follow-a-wafer tour
├── js/fab3d-inside.js    animated "look inside" cutaways of 12 tools with labelled parts
├── js/i18n-fab.js        facility, zone and kiosk text (English and Chinese)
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
├── docs/screenshots/     README screenshots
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

**▶ 立即遊玩：https://a3659718.github.io/FabChain/**（免註冊、免下載，電腦、平板、手機都能玩）

### 專案簡介
FabChain 是一款以**半導體供應鏈**為主題的回合制策略遊戲，也是一個純前端網頁專案。

你扮演一家垂直整合晶片公司的營運長，要在 **12 季**內把兩種產品做出來、賣出去：
- **AI GPU**：先進製程、需要 CoWoS 先進封裝與 HBM 記憶體，單價高但最容易塞車。
- **車用 MCU**：28nm 成熟製程、量大價低，對品質要求極嚴，不良品退貨要賠售價的 15 倍。

過程中要採購晶圓、光阻劑與 HBM，購買 EUV／DUV 曝光機，在台灣、韓國、美國設廠，爭取 CoWoS 封裝產能，決定測試嚴格程度與空運／海運，還要處理每兩季一次的危機（AI 算力爆發、CoWoS 產能緊縮、出口管制封鎖航線、廠區微震、光阻劑斷鏈⋯）。

**這個專案的特點**
- **整條供應鏈在一個畫面**：IC 設計 → 材料 → 設備 → 晶圓代工 → 先進封裝 → 測試 → 客戶，畫在世界地圖上，有物流流動動畫。
- **即時試算**：每輸入一個數字，遊戲就先模擬一次本季結果，地圖立刻標出瓶頸（紅色），右下角顯示預估損益。
- **貼近真實產業的取捨**：7／5／3 nm 製程、以缺陷密度 D0 計算的良率與學習曲線、Chiplet、HBM3／HBM3E、海外備援廠、長約與現貨、貸款。
- **邊玩邊學**：每個危機和每個節點都有「產業背景」說明，另有名詞解釋（EUV、CoWoS、HBM、CP、FT、RMA、D0⋯）。
- **精細插圖**：EUV／DUV 曝光機、CoWoS 剖面、ATE 測試機、晶圓廠，以及晶圓 bin map、光阻與塗佈機、HBM 堆疊。
- **中英文介面**、**電腦／平板／手機三種版面**、可**安裝到手機主畫面離線玩**、**自動存檔**。
- **不需要編譯**：純 HTML／CSS／JavaScript、沒有追蹤程式；唯一的外部函式庫是 three.js，只在進入 3D 晶圓廠時才從 cdnjs 載入。

### 畫面導覽
整個遊戲是**單一畫面**，由下面幾個區塊組成。

![遊戲主畫面](docs/screenshots/desktop-overview.png)

| 區塊 | 位置 | 說明 |
|---|---|---|
| **頂部資訊列** | 最上方 | 目前季度（Q1／12）、現金與上季損益、商譽（0–100）、貸款／剩餘信用額度、近四季 ROIC；進行中的危機會以紅色標籤顯示。右側按鈕：**中文／EN** 切換語言、**玩法說明**、**新遊戲**、**⋯ 更多**。 |
| **教練提示** | 資訊列下方 | 只在「新手教學」情境出現，每季給一個提示，可按「隱藏」關掉。 |
| **全球供應鏈地圖** | 左上主區 | 7 個節點分布在美洲、歐洲、東亞、東南亞與全球需求區。每個節點顯示存量與「本季計畫的預估負載」進度條：綠色正常、黃色接近滿載、**紅框＋▲瓶頸**代表塞車。連線上的光點是物流：青色＝空運、藍色虛線＝海運、紫色＝光罩資料、紅色虛線＝航線被封鎖。 |
| **節點檢視** | 右上 | 點地圖上任一節點即可查看細節：產能、良率、排隊量、積壓、最終良品計算式，以及「產業背景」說明。點「設備」或「材料」節點會出現插圖圖鑑。 |
| **客戶訂單** | 右側中間 | 本季新訂單（勾選即簽約，未勾選的季末失效）、進行中與最近完成／違約的訂單。每張單顯示客戶、數量×單價、交期，以及依目前計畫「預估能交多少」。標有「長約 1/3」的是多季分批的長期合約，會整組一起簽。 |
| **本季計畫** | 地圖下方 | 輸入本季所有決策的卡片區（見下表），每個欄位都是精確數字，可直接輸入或按 − ／ +。 |
| **本季損益預估** | 計畫區最後 | 預估營收、生產成本、物流、資本支出、費用、RMA 與罰款、本季淨利、季末現金，加上現金走勢小圖與 ⚠ 警告，最下方是 **結束本季** 按鈕。 |
| **事件紀錄** | 右下 | 每季發生的事：簽約、出貨、交貨、瓶頸、RMA、危機⋯ 依顏色區分（綠＝好事、黃＝警告、紅＝問題）。 |

#### 本季計畫的八張卡片
![本季計畫卡片](docs/screenshots/desktop-plan.png)

| 卡片 | 可以決定的事 |
|---|---|
| **IC 設計／EDA** | GPU 製程世代（7／5／3nm，3nm 需先研發）、單晶片或 Chiplet、啟動研發專案、購買 GPU／MCU 藍圖（光罩）套數。沒有光罩覆蓋量就不能投片。 |
| **材料** | 訂購空白晶圓、光阻劑、HBM 記憶體套件，以及選擇 HBM3 或 HBM3E。每個欄位旁有插圖，點「查看材料 →」可放大觀看。 |
| **設備與建廠** | 購買 EUV、DUV 曝光機、CoWoS 產線、ATE 測試機台，或在韓國、美國新建晶圓廠模組；提示會顯示價格、效果與第幾季上線。點「查看機台 →」進入設備展示間。 |
| **晶圓代工 Fab** | 台灣／韓國／美國各廠的 GPU 投片量、台灣的 MCU 投片量，以及遇到良率危機時「派駐設備工程師搶修」（$40M）。投片量受產能、光罩、晶圓、光阻限制時會以紅字提示。 |
| **測試／OSAT** | 嚴格測試（攔截 99%）或快速抽測（攔截率＝90%×覆蓋率），以及抽測覆蓋率。 |
| **物流** | 四條航線各自選空運（當季到、運費 3 倍）或海運（多一季）：材料→晶圓廠、晶圓廠→封裝、HBM→封裝、OSAT→客戶。航線被封鎖時會強制空運並標紅。 |
| **財務** | 借款、還款（百萬美元）、把多餘的 GPU／MCU 賣到現貨市場。 |
| **先進封裝** | GPU 封裝技術（CoWoS-S／R／L、SoIC）與 HBM 堆疊方式（MR-MUF、TC-NCF、混合鍵合 16 層）。 |

#### 彈出視窗
| 視窗 | 什麼時候出現 |
|---|---|
| **新遊戲** | 第一次開啟或按「新遊戲」時，選擇情境（標準、新手教學、2023 AI 爆發、地緣政治風暴、市場連動），也可輸入種子。 |
| **季度結算** | 每按一次「結束本季」：營收、成本、淨利、現金、成本明細；若有新危機，會附上效果與產業背景。 |
| **設備／材料展示間** | 點任何機台或材料插圖：大圖、說明、目前數量／庫存與價格，可用 ← → 或下方縮圖切換。 |
| **遊戲結束** | 第 12 季結算或破產時：評級（S～D／F）、淨現金、商譽、累計營收、ROIC、戰績排行，以及「複製挑戰連結」。 |
| **⋯ 更多** | 戰績、名詞解釋、複製挑戰連結、匯出／匯入存檔。 |

![季度結算與危機事件](docs/screenshots/crisis-report.png)

| 設備展示間 | 材料展示間 |
|---|---|
| ![EUV 曝光機](docs/screenshots/showroom-euv.png) | ![晶圓與 CP bin map](docs/screenshots/showroom-wafer.png) |

#### 手機版
手機上地圖改成直式排列；最上方有「地圖／訂單／計畫／紀錄」快速跳轉按鈕；**本季淨利與「結束本季」按鈕固定在畫面底部**；所有輸入框與 − ／ + 按鈕都放大方便點按，彈出視窗改為從底部滑出。平板則是地圖在上、訂單與節點檢視左右並排。

| 地圖 | 訂單 | 設備卡片 |
|---|---|---|
| <img src="docs/screenshots/phone-map-zh.png" width="260" alt="手機版地圖"> | <img src="docs/screenshots/phone-orders-zh.png" width="260" alt="手機版訂單"> | <img src="docs/screenshots/phone-plan-zh.png" width="260" alt="手機版設備卡片"> |

### 第一人稱晶圓廠、動畫與成就
- **走進工廠（3D 第一人稱）**：在「晶圓代工」卡片或地圖上的晶圓廠節點，點「走進工廠」，先**選擇要參觀的廠區**：
  - **台灣超大晶圓廠**（依製程分 5 區）：入口的量測機台與倉儲 → 蝕刻／薄膜叢集機台（玻璃上蓋下的機械手臂在轉、天車把 FOUP 垂降到機台上）→ CMP 研磨（研磨盤旋轉、研磨頭來回）與濕式清洗（機械手臂把晶圓依序浸入化學槽）→ 垂直爐管（晶舟升降、管子發光）與離子植入機（離子束閃爍、晶圓轉盤）→ 黃光區。黃光區裡 EUV、DUV 的台數會跟你在遊戲中買的一樣，空位會標示「預留機位」。天花板軌道上的天車（OHT）會一直載著 FOUP 跑。
  - **韓國／亞利桑那晶圓模組**：要先在「設備」卡片於當地建置先進製程產能才會開放；興建中的模組會顯示第幾季完工。
  - **先進封裝廠（CoWoS）**：進料與 HBM 防潮櫃 → 切割機（刀片高速旋轉）與雷射開槽 → CoW 晶片接合機（接合頭把晶粒放上中介層）→ 迴焊爐輸送帶與底部填膠 → 封膠壓機，以及一座會旋轉的 CoWoS 剖面模型。
  - **測試廠（OSAT）**：晶圓針測機（載台一格一格移動）→ ATE 與分類機（把晶片分到良品／不良品區）→ 預燒爐、系統級測試機架、捲帶包裝機。
  - 每個區域都有發光的 **ⓘ 資訊站**，靠近按 E（手機按「互動」）就會說明這台機台在做什麼、主要廠商是誰。上方的 **「區域」** 按鈕可以直接傳送到某個區域，或「換廠區」。
- **和作業員合作**：五位穿無塵衣的作業員會在廠內走動，靠近後按 E（手機按「互動」）就能說話，他們會依你目前的遊戲狀況說不同的話。四個合作任務每季各能做一次，完成後本季就有加成：

  | 作業員 | 任務 | 本季加成 |
  |---|---|---|
  | 黃光技術員 小美 | 晶圓平台校正（抓準時機按「鎖定」） | 晶圓良率 +2 點 |
  | 設備工程師 俊浩 | 排除蝕刻機警報（記住並重複按鈕順序） | 台灣 GPU 產能 +4% |
  | 天車操作員 阿健 | 親手把急件 FOUP 從倉儲搬到機台 | CoWoS 產能 +5% |
  | 良率工程師 蘇菲 | 看 CP bin map 判斷原因（問答） | 晶圓良率 +1.5 點 |

  值班主管 阿俊則會做本季簡報：目前的瓶頸和危機。

  **其他廠區也有合作任務**（每季各一次，加成套用在本季結果）：

  | 廠區 | 作業員 | 任務 | 本季加成 |
  |---|---|---|---|
  | 先進封裝廠 | 接合工程師 花子 | 用方向鍵把晶粒對準中介層標記，趁漂移前按「接合」 | GPU 封裝良率 +2 點 |
  | 先進封裝廠 | 物料技術員 路易 | 找出濕度超過 5% RH 的 HBM 防潮櫃 | 可用 HBM 多 4% |
  | 測試廠 | 測試工程師 普莉雅 | 照規格（Fmax ≥ 2.00 GHz、漏電 ≤ 30 mA）把晶片分成 PASS／FAIL | 測試工時 +4% |
  | 測試廠 | 針測技術員 阿湯 | 依正確順序更換探針卡 | 測試工時 +4% |
  | 韓國／亞利桑那 | 敏智／Jake | 判讀 SPC 管制圖，驗證新機台 | 該廠良率 +2.5 點 |

- **工廠會反映你的經營狀況**：
  - **產線狀態看板**：每個廠區入口都有一塊看板，顯示本季計畫的產能使用率、進行中的事件、HBM 庫存、安裝中的設備，靠近按 E 可看說明。
  - **超載**：使用率超過 100% 時，瓶頸機台前面會出現紅色排隊區，堆滿 FOUP（晶圓廠）或 Tray 盤（封裝／測試廠）。
  - **閒置**：使用率太低時，部分機台亮黃燈、動畫停止，提醒你閒置機台一樣要攤提折舊。
  - **危機畫面**：地震時畫面會搖晃、部分機台亮紅燈；光阻短缺時黃光區大多停機；載板短缺讓接合機停擺；AI 爆發時接合機前堆滿急件；HBM 缺料時防潮櫃幾乎是空的；颱風或出口管制時測試廠門口堆著「出貨暫停」的貨。
  - **新設備安裝**：買了 EUV／DUV、CoWoS 產線或測試機，下一季就會看到木箱、鷹架和施工人員，上面標示第幾季完成。
- **跟著晶圓走 ▶**（上方按鈕）：鏡頭會跟著一批發光的晶圓（或 Tray 盤），依製程順序從一台機台飛到下一台，每一站都有說明，可以「上一站／下一站／結束導覽」：
  - **晶圓廠**（台灣／韓國／亞利桑那）：倉儲 → 濕式清洗 → 爐管 → EUV 微影 → 蝕刻 → 離子植入 → CMP → 量測。這只是一輪，3nm 晶圓要重複約 80 次。
  - **先進封裝廠**：進料 → 切割 → CoW 晶片接合 → 迴焊 → 底部填膠 → 封膠 → CoWoS 模組。
  - **測試廠**：晶圓針測 → 成品測試 → 預燒 → 系統級測試與捲帶包裝。
- **看機台內部 🔍**（資訊站說明卡和導覽每一站都有）：打開機台的剖面動畫，零件上有編號標籤，拖曳旋轉時標籤會跟著零件移動。共 12 台：
  - EUV：錫滴、雷射、集光鏡、反射鏡、光罩、晶圓平台
  - DUV 浸潤式：雷射、透鏡組、水層
  - 電漿蝕刻：射頻線圈、電漿、離子
  - CMP：研磨墊、研磨頭、研磨液、修整器
  - 垂直爐管：加熱線圈、石英管、晶舟升降
  - 離子植入：離子源、分析磁鐵、離子束、晶圓轉盤
  - 濕式清洗、切割機（刀片沿切割道切）、CoW 接合機（HBM 放上中介層）、迴焊（錫球熔化）、晶圓針測（bin map 逐顆變色）、成品測試（壓頭、pogo 針測試座、PASS／FAIL）
- **手機操作優化**：
  - **第一次進場提示**：觸控裝置第一次進入時，會用動畫示範「左手推方向鍵走路、右半邊拖曳轉視角、互動鍵」，點任意處開始。
  - **⋯ 選單**：手機上方只留「⋯」和「離開」，跟著晶圓走、區域、說明、畫質、換廠區都收進 ⋯ 選單，不再擠成兩行。
  - **說明卡可收合**：導覽、資訊站和機台內部的說明卡右上角有 ▾，收合後只留標題和按鈕，畫面看得更多；導覽卡的按鈕也縮成一排三個。
  - **機台內部縮放**：兩指捏合縮放，電腦可用滾輪，也可以按 − ／ ＋。
  - **畫質設定**：「畫質：高／低」，手機預設「低」（像素較少、視距較短，舊手機也比較順），可在 ⋯ 選單或「區域」面板切換。
  - **計畫卡的 − ／ ＋**：按一下加減一格；按住不放會連續加減並越來越快（×1 → ×5 → ×20），例如晶圓訂購量不用點幾百下。
- **操作方式**：電腦用 WASD／方向鍵移動（Shift 跑步）、按住滑鼠拖曳轉視角、E 互動、Esc 離開。**手機／平板**：左下角有固定的**方向鍵（▲▼◀▶ 搖桿）**，用左手拇指推動就能走，推到最外圈會跑步；右半邊螢幕拖曳轉視角；右下「互動」鍵和作業員說話或看資訊站。
- **季末動畫**：按「結束本季」後，地圖會依序播放材料投片、晶圓出廠、封裝、測試到出貨營收，塞車處會標出「排隊中」，可按「略過」。
- **危機特效**：地震時地圖會震動、航線被封鎖時會斷成紅線、AI 算力爆發時客戶端會發光。
- **成就與每日挑戰**：有 13 個成就，例如第一次交貨、邁入 3nm、零缺陷、S 級，解鎖時會跳出通知；「每日挑戰」讓所有人當天玩同一個種子。
- **圖表與賽後分析**：「⋯ → 圖表」可看現金、損益、產能使用率、良率、商譽的走勢。遊戲結束時會顯示錢花到哪裡、每季瓶頸在哪，以及下次可以改進的地方。

| 選擇廠區 | 黃光區（第一人稱） |
|---|---|
| ![選擇廠區](docs/screenshots/fab-chooser.png) | ![黃光區](docs/screenshots/fab3d-litho.png) |

| CMP、離子植入、爐管 | 和設備工程師合作 |
|---|---|
| ![CMP 與離子植入](docs/screenshots/fab3d-cmp.png) | ![排除機台警報](docs/screenshots/fab3d-cowork.png) |

| 封裝廠：CoW 晶片接合 | 封裝廠：CoWoS 旋轉模型 |
|---|---|
| ![晶片接合機](docs/screenshots/pkg3d-bonding.png) | ![CoWoS 模型](docs/screenshots/pkg3d-cowos.png) |

| 測試廠：成品測試 | 測試廠：資訊站說明 |
|---|---|
| ![ATE 與分類機](docs/screenshots/test3d-ft.png) | ![預燒資訊站](docs/screenshots/test3d-kiosk.png) |

| 超載的黃光區與安裝中的 EUV | HBM 缺料與產線狀態看板 |
|---|---|
| ![FOUP 在紅色區域排隊](docs/screenshots/live-litho.png) | ![產線狀態看板](docs/screenshots/live-pkg-hbm.png) |

| 接合機前排隊的 Tray 盤 | 晶片接合對位小遊戲 |
|---|---|
| ![Tray 盤排隊](docs/screenshots/live-pkg-queue.png) | ![接合對位](docs/screenshots/mini-bond.png) |

| 手機：成品測試分 bin | 手機：韓國廠 SPC 管制圖 |
|---|---|
| <img src="docs/screenshots/phone-mini-sort-zh.png" width="260" alt="手機分 bin 小遊戲"> | <img src="docs/screenshots/phone-mini-spc-zh.png" width="260" alt="手機 SPC 管制圖"> |

| 跟著晶圓走：第 4/8 站 EUV | EUV 曝光機內部 |
|---|---|
| ![跟著晶圓走](docs/screenshots/follow-euv.png) | ![EUV 內部](docs/screenshots/inside-euv.png) |

| CoW 接合機內部 | 離子植入機內部 |
|---|---|
| ![接合機內部](docs/screenshots/inside-bonding.png) | ![離子植入機內部](docs/screenshots/inside-implant.png) |

| 垂直爐管內部 | 晶圓針測機內部 |
|---|---|
| ![爐管內部](docs/screenshots/inside-furnace.png) | ![針測機內部](docs/screenshots/inside-probe.png) |

| 手機：跟著晶圓走 | 手機：CMP 研磨機內部 |
|---|---|
| <img src="docs/screenshots/phone-follow-zh.png" width="260" alt="手機跟著晶圓走"> | <img src="docs/screenshots/phone-inside-cmp-zh.png" width="260" alt="手機 CMP 內部"> |

| 手機：第一次進場操作提示 | 手機：⋯ 選單 | 手機：收合的導覽卡 |
|---|---|---|
| <img src="docs/screenshots/phone-coach-zh.png" width="240" alt="手機操作提示"> | <img src="docs/screenshots/phone-menu-zh.png" width="240" alt="手機 ⋯ 選單"> | <img src="docs/screenshots/phone-folded-zh.png" width="240" alt="收合的導覽卡"> |

| 手機：選擇廠區 | 手機：左手方向鍵 | 手機：區域快速移動 |
|---|---|---|
| <img src="docs/screenshots/phone-chooser-zh.png" width="240" alt="手機選擇廠區"> | <img src="docs/screenshots/phone-fab3d-zh.png" width="240" alt="手機方向鍵"> | <img src="docs/screenshots/phone-zones-zh.png" width="240" alt="手機區域面板"> |

| 歷史圖表 |
|---|
| ![歷史圖表](docs/screenshots/charts.png) |

### 導覽教學
- **第一次開始遊戲**時，會自動播放 13 步的導覽：畫面變暗，一次只亮起一個區域並說明。依序介紹計分板、地圖與瓶頸、客戶訂單（會請你**實際勾選一張訂單**，勾好就自動進到下一步）、需求預測、計畫卡片、投片量、封裝路線、範例計畫、損益預估與結束本季、⋯ 選單。可用「下一步／上一步／跳過」或鍵盤方向鍵操作。
- **重看導覽**：「玩法說明」或「⋯ → 導覽教學」。
- **教練提示「指給我看」**：新手教學情境的每則教練提示都有這個按鈕，會把提示提到的欄位或卡片亮起來。第 8～11 季也新增了提示，介紹封裝路線、需求預測與競爭對手、3D 晶圓廠、圖表。
- **晶圓廠第一次進入**時會出現說明：操作方式、四位作業員在哪裡、各自的任務與加成。之後可按上方「說明」再看一次。

<img src="docs/screenshots/tour-phone-zh.png" width="300" alt="手機導覽：亮起客戶訂單並請你勾選一張">

### 名詞小方框說明
介面上出現的專有名詞（CoWoS、HBM、EUV、CP／FT、RMA、D0、長約、TSV、Chiplet、SoIC、FOUP、天車⋯）都有**虛線底線**。電腦把滑鼠移上去、手機點一下，就會跳出小方框，用一兩句話說明這是什麼；點其他地方就會關閉。同樣的說明也收錄在「⋯ → 名詞解釋」。

<img src="docs/screenshots/tip-phone-zh.png" width="300" alt="手機：點 CoWoS 跳出說明小方框">

### 範例計畫與欄位說明
- **💡 範例計畫**：在「本季計畫」標題旁。它會依你**目前的狀況**算出一份合理的計畫，逐張卡片列出每個欄位的建議值與**計算理由**，例如「CoWoS 本季能封裝 12,000 顆；每片晶圓 60 × 70% ≈ 42 顆好 die，所以 12,000 ÷ 42 × 1.05 ≈ 301 片」。按「套用這份範例」會一次填好整份計畫，結束本季前任何數字都還能改。如果範例包含買設備，會註明淨利已扣除多少投資。
- **每個欄位旁的「?」**：點開會說明這個欄位做什麼、怎麼判斷，以及常見的數值。
- **範例有多好**：每季都照範例玩 30 局，平均約 1,725 分（大多 B、部分 A），沒有破產。它不會做研發、3nm 或升級封裝路線，所以懂得用這些的玩家可以打敗它。

<img src="docs/screenshots/phone-example-zh.png" width="300" alt="範例計畫（手機）">

### 怎麼玩
1. 打開網址，在「New game／新遊戲」選 **Tutorial（新手教學）**。右上角「中文／EN」可切換語言。
2. **每一季的流程**：
   1. 在「客戶訂單」勾選要接的單。
   2. 看地圖上哪個節點變紅（瓶頸）。
   3. 在「本季計畫」填入投片、採購、設備、測試、物流與財務。
   4. 確認「本季損益預估」與 ⚠ 警告。
   5. 按「結束本季」。
3. **計分**：12 季後，分數 ＝ 淨現金（百萬美元，現金減貸款）＋ 商譽 × 8。評級 S ≥ 2600、A ≥ 2000、B ≥ 1500、C ≥ 1000，其餘為 D；現金低於 −$300M 即破產（F）。

### 第三輪新增：市場動態
- **製程週期**：3nm 晶圓要在晶圓廠待 **2 季**才出廠（5nm、7nm 是 1 季）。切換到 3nm 要提早規劃，避免中間斷貨；3nm 晶片價值是 5nm 的 1.5 倍。
- **需求預測**：訂單面板最上方顯示未來兩季的預估訂單量範圍（下一季約 ±12%、兩季後約 ±24%）。實際需求會偏離預測，尚未公布的危機也不在預測內，所以要決定要不要多備產能或庫存。
- **競爭晶圓廠**：對手一開始在 5nm，會在第 5～8 季之間量產 3nm。對手製程領先你時，你的 GPU 需求 −15%、價格 −8%；你領先時需求 +12%、價格 +6%。第 5 季後對手還會發動兩次價格戰（當季 GPU 價格 −10%、現貨 −15%）。對手量產 3nm 的前一季，頂部會出現提醒。
- **全球 EUV 排隊**：你每訂兩台 EUV，下一台的交期就多 1 季（最多 +2 季）。
- **封裝名詞**：名詞解釋新增了打線、覆晶、ABF 載板、中介層、TSV、InFO、CoWoS-S／R／L、EMIB、SoIC／Foveros、混合鍵合、MR-MUF／TC-NCF、FOPLP、CPO。

### 封裝路線
「先進封裝」卡片可以選 GPU 的封裝方式。預設是 CoWoS-S 搭配 MR-MUF 的 HBM，數值與原本相同；其他路線是在產能、良率、成本與晶片價值之間取捨：

| 封裝技術 | 每條 CoWoS 產線產出 | 封裝良率 | 封裝成本 | 晶片價值 | 解鎖 |
|---|---|---|---|---|---|
| CoWoS-S（矽中介層） | ×1.00 | — | ×1.00 | — | 一開始就有 |
| CoWoS-R（RDL 中介層） | ×1.15 | +2 點 | ×0.80 | −8% | 一開始就有 |
| CoWoS-L（矽橋） | ×0.85 | −3 點 | ×1.35 | +25% | 研發 $80M、1 季 |
| SoIC + CoWoS（3D 混合鍵合） | ×0.70 | −6 點 | ×1.60 | +55% | 研發 $120M、2 季 |

| HBM 堆疊 | HBM 套件價格 | 封裝良率 | 晶片價值 | 解鎖 |
|---|---|---|---|---|
| MR-MUF（批次回焊） | — | — | — | 一開始就有 |
| TC-NCF（熱壓） | −$120 | −1.5 點 | — | 一開始就有 |
| 混合鍵合 16 層 | +$700 | −3 點 | +20% | 與 SoIC 共用混合鍵合研發 |

電腦策略各玩 40 局的平均分數（標準情境）：CoWoS-S 1478、CoWoS-R 1502、TC-NCF 1472、CoWoS-L 1485、SoIC + 混合鍵合 HBM 1573。研發在本季完成的技術，本季計畫就能選用。

### 新手提示
- **GPU 投片量要配合 CoWoS 產能**，多投的晶圓只會卡在封裝排隊。
- **本季投片、下季出廠**，海運再多一季，材料要提前訂。
- **光罩快用完前就要補**，否則投片會被砍。
- **車用 MCU 不要隨便用快速抽測**，漏網不良品的退貨賠償是售價的 15 倍。
- **設備要提早買**，第 12 季之後才上線的設備等於白花錢。
- **留一點現金應付危機**，派工程師與空運都能救一季。

### 安裝到手機
- **iPhone**：用 Safari 打開網址，點「分享」，再選「加入主畫面」。
- **Android**：用 Chrome 打開網址，選「安裝應用程式」，或從 ⋮ 選單安裝。

### 專案結構（給開發者）
| 檔案 | 用途 |
|---|---|
| `index.html` | 單一畫面主頁 |
| `css/style.css` | 主題與電腦／平板／手機版面 |
| `js/engine.js` | 遊戲規則與計算（固定亂數種子、不碰畫面）；所有平衡數值都在最上方的 `CONFIG` |
| `js/ui.js` | 地圖、輸入卡片、即時試算、彈出視窗、存檔、戰績 |
| `js/i18n.js` | 中英文文字、產業背景、名詞解釋、教學提示 |
| `js/art.js`／`js/icons.js` | 機台與材料插圖／小圖示 |
| `js/fx.js` | 季末播放動畫、危機特效、數字動畫、通知 |
| `js/guide.js` | 本季範例計畫與每個數字的理由 |
| `js/terms.js` | 名詞虛線底線與小方框說明（電腦滑過、手機點擊） |
| `js/tour.js` | 導覽教學（聚光燈逐步說明）與教練的「指給我看」 |
| `js/meta.js` | 成就、每日挑戰、歷史圖表、賽後分析 |
| `js/fab3d.js` | 第一人稱 3D 廠區：晶圓廠、封裝廠、測試廠，作業員合作任務、資訊站與「跟著晶圓走」導覽（進入時才從 cdnjs 載入 three.js） |
| `js/fab3d-inside.js` | 「看機台內部」：12 台機台的剖面動畫與零件標籤 |
| `js/i18n-fab.js` | 廠區、區域與資訊站說明的中英文文字 |
| `js/i18n-extra.js` | 上述新功能的中英文文字 |
| `js/i18n-round3.js` | 第三輪（預測、競爭對手、EUV 排隊）與封裝名詞的中英文文字 |
| `balance.html`＋`js/balance.js` | 平衡測試頁：讓電腦策略玩很多局比較分數 |
| `data/market.json` | 「市場連動」情境的需求與現貨價資料（範例，可換成自己的資料） |
| `manifest.webmanifest`＋`sw.js` | 安裝到主畫面與離線遊玩 |
| `.htaccess` | 架在 Apache 時的壓縮、快取與安全設定 |
| `docs/screenshots/` | README 用的截圖 |

在本機執行：`python -m http.server 8080` 後打開 http://localhost:8080 。推送到 `main` 後約一分鐘，GitHub Pages 上的網站就會更新；改動 CSS／JS 時記得同步調高 `index.html` 的 `?v=` 與 `sw.js` 的 `CACHE` 版本，玩家才會拿到新版。
