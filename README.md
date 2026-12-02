# FabChain — Global Semiconductor Supply Chain Simulator

**▶ Play now: https://a3659718.github.io/FabChain/**

No sign-up, no download. It runs in any modern browser on desktop, tablet or phone, and can be installed to a
phone's home screen to play offline.

FabChain is a turn-based strategy game about building chips. You are the COO of a vertically integrated chip
company. Over 12 quarters you design AI GPUs and automotive MCUs, buy wafers, photoresist and HBM, install EUV
scanners, run fabs in Taiwan, Korea and the USA, fight for CoWoS packaging capacity, decide how strictly to test,
and ship to customers around the world, while a crisis hits every two quarters. Then walk into your own fab,
packaging house and test house in first person.

[中文介紹 ↓](#中文介紹)

![FabChain desktop dashboard: supply chain map, CoWoS bottleneck, inspector and customer orders](docs/screenshots/desktop-overview.png)

---

## Contents
- [Screenshots 截圖](#screenshots-截圖)
- [Features](#features)
- [How to play](#how-to-play)
- [The 3D facility walk](#the-3d-facility-walk)
- [Learning center](#learning-center)
- [Game mechanics](#game-mechanics)
- [Scenarios](#scenarios) · [Crisis events](#crisis-events) · [Equipment and materials](#equipment-and-materials) · [Scoring](#scoring) · [Tips](#tips)
- [Run it yourself](#run-it-yourself) · [Tests](#tests) · [Project structure](#project-structure) · [Development](#development)
- [中文介紹](#中文介紹)

---

## Screenshots 截圖

### Dashboard · 主畫面

| Quarter plan · 本季計畫 | Quarter report with a crisis · 季度結算與危機 |
|---|---|
| ![Quarter plan cards with exact numbers, hints and the projected P&L](docs/screenshots/desktop-plan.png) | ![Quarter report announcing a photoresist supply shock](docs/screenshots/crisis-report.png) |

| Equipment showroom · 設備展示間 | Materials showroom · 材料展示間 | History charts · 歷史圖表 |
|---|---|---|
| ![EUV scanner illustration](docs/screenshots/showroom-euv.png) | ![300 mm wafer with a CP bin map](docs/screenshots/showroom-wafer.png) | ![Cash, profit, utilization, yield and reputation charts](docs/screenshots/charts.png) |

### Phone · 手機版

| Map · 地圖 | Orders · 訂單 | Plan · 計畫 | Guided tour · 導覽 | Term tooltip · 名詞說明 | Example plan · 範例計畫 |
|---|---|---|---|---|---|
| <img src="docs/screenshots/phone-map-zh.png" width="150" alt="Portrait supply chain map"> | <img src="docs/screenshots/phone-orders-zh.png" width="150" alt="Customer orders"> | <img src="docs/screenshots/phone-plan-zh.png" width="150" alt="Equipment card with machine illustrations"> | <img src="docs/screenshots/tour-phone-zh.png" width="150" alt="Guided tour spotlighting the orders"> | <img src="docs/screenshots/tip-phone-zh.png" width="150" alt="Tapping CoWoS shows a short explanation"> | <img src="docs/screenshots/phone-example-zh.png" width="150" alt="Explained example plan"> |

### 3D facility walk · 3D 廠區

| Choose a facility · 選擇廠區 | CMP, implant and furnaces · CMP、植入、爐管 |
|---|---|
| ![Facility chooser with seven sites, task progress and a module under construction](docs/screenshots/fab-chooser.png) | ![CMP tools, an ion implanter wheel and furnaces along the aisle](docs/screenshots/fab3d-cmp.png) |

| Overloaded litho bay, EUV being installed · 超載黃光區與安裝中的 EUV | Cowork: clear a tool alarm · 合作任務：排除警報 |
|---|---|
| ![FOUPs queuing in front of litho tools and a crated EUV under installation](docs/screenshots/live-litho.png) | ![Clearing a tool alarm with the equipment engineer](docs/screenshots/fab3d-cowork.png) |

| Packaging: HBM short, line-status board · 封裝廠：HBM 缺料與狀態看板 | Packaging: bonding mini-game · 封裝廠：接合對位小遊戲 |
|---|---|
| ![Line-status board showing 140% utilization, events, HBM shortage and installs](docs/screenshots/live-pkg-hbm.png) | ![Align the die to the interposer target before it drifts](docs/screenshots/mini-bond.png) |

| Packaging: rotating CoWoS model · 封裝廠：CoWoS 模型 | Test house: final test cells · 測試廠：成品測試 |
|---|---|
| ![A rotating CoWoS model with a GPU die and HBM stacks](docs/screenshots/pkg3d-cowos.png) | ![ATE testers and handlers sorting chips into pass and fail bins](docs/screenshots/test3d-ft.png) |

### Photomask shop and HBM memory fab · 光罩廠與 HBM 記憶體廠

| Mask shop: e-beam writers · 光罩廠：電子束寫入 | Mask inspection mini-game · 光罩檢測小遊戲 |
|---|---|
| ![E-beam writers with electron columns over mask plates](docs/screenshots/mask3d-write.png) | ![Die-to-die comparison: tap where the test die differs](docs/screenshots/mini-mask.png) |

| HBM fab: TC stackers · HBM 廠：堆疊機 | Inside an HBM stacker · HBM 堆疊機內部 |
|---|---|
| ![Thermo-compression stackers building 8-high HBM stacks](docs/screenshots/hbm3d-stack.png) | ![Bond head stacking DRAM dies with glowing copper TSVs](docs/screenshots/inside-stack.png) |

| Inside an e-beam writer · 電子束寫入機內部 | Inside a wafer grinder · 晶圓研磨機內部 |
|---|---|
| ![Electron column writing a pattern into resist on a mask blank](docs/screenshots/inside-ebeam.png) | ![Diamond wheel thinning a wafer with coolant](docs/screenshots/inside-thin.png) |

| Phone: HBM stacking · 手機：HBM 堆疊 | Phone: pellicle particles · 手機：護膜微粒 | Phone: TSV test · 手機：TSV 測試 |
|---|---|---|
| <img src="docs/screenshots/phone-mini-stack-zh.png" width="240" alt="Stack 8 sliding dies with good alignment"> | <img src="docs/screenshots/phone-mini-pellicle-zh.png" width="240" alt="Tap particles off the mask before mounting the pellicle"> | <img src="docs/screenshots/phone-mini-tsv-zh.png" width="240" alt="Flag HBM stacks out of TSV spec"> |

### AI data-centre chips · AI 資料中心晶片

| ASIC contracts and BMC orders · ASIC 合約與 BMC 訂單 | Optical I/O route · 光學 I/O 路線 |
|---|---|
| ![Orders panel with a custom ASIC contract (flat price, NRE on signing) and a BMC order during the BMC shortage](docs/screenshots/orders-asic-bmc.png) | ![Packaging card with the optical I/O select: copper, NPO or CPO](docs/screenshots/card-optics.png) |

| Co-packaged optics bench · CPO 組裝台 | Inside a CPO module · CPO 模組內部 |
|---|---|
| ![CPO bench in the packaging house: optical engines around the GPU, fibre spool and a laser head](docs/screenshots/pkg3d-cpo.png) | ![Light pulses leave the GPU through optical engines and fibre ribbons](docs/screenshots/inside-cpo.png) |

| Phone: ASIC and BMC orders · 手機：ASIC 與 BMC 訂單 | Phone: inside CPO · 手機：CPO 內部 |
|---|---|
| <img src="docs/screenshots/phone-orders-asic-zh.png" width="240" alt="ASIC contract and BMC order on a phone"> | <img src="docs/screenshots/phone-inside-cpo-zh.png" width="240" alt="CPO cutaway on a phone"> |

### Follow a wafer and look inside · 跟著晶圓走與看機台內部

| Follow a wafer, stop 4/8 · 跟著晶圓走 第 4/8 站 | Inside an EUV scanner · EUV 曝光機內部 |
|---|---|
| ![Guided tour card at the EUV scanner](docs/screenshots/follow-euv.png) | ![EUV cutaway: tin droplets and laser, collector, mirrors, reticle and wafer stage](docs/screenshots/inside-euv.png) |

| Inside a chip-on-wafer bonder · CoW 接合機內部 | Inside an ion implanter · 離子植入機內部 |
|---|---|
| ![Bond head placing an 8-high HBM stack beside the GPU die](docs/screenshots/inside-bonding.png) | ![Ion source, analyser magnet, beam and spinning wafer wheel](docs/screenshots/inside-implant.png) |

| Inside a vertical furnace · 垂直爐管內部 | Inside a wafer prober · 晶圓針測機內部 |
|---|---|
| ![Heater coils, quartz tube, rising wafer boat and process gas](docs/screenshots/inside-furnace.png) | ![Probe card over a wafer whose bin map fills in green and red](docs/screenshots/inside-probe.png) |

### Learning center · 學習中心

| Career guide · 職務圖鑑 | SPC practice · SPC 練習 |
|---|---|
| ![Career guide with eight roles, skills, where to practise and interview questions](docs/screenshots/learn-careers.png) | ![SPC practice at the standard level with zone lines](docs/screenshots/learn-spc.png) |

| Certificate · 結業證明 | SPC task in the Korea fab (advanced) · 韓國廠 SPC（進階） |
|---|---|
| ![FabChain Semiconductor Fundamentals certificate](docs/screenshots/certificate-zh.png) | ![Advanced SPC chart with Western Electric options](docs/screenshots/spc-advanced.png) |

| Phone: quiz with explanation · 手機：小測驗與解說 | Phone: career guide · 手機：職務圖鑑 |
|---|---|
| <img src="docs/screenshots/learn-quiz-zh.png" width="260" alt="Quiz question with the explanation after a wrong answer"> | <img src="docs/screenshots/learn-careers-zh.png" width="260" alt="Career guide on a phone"> |

### 3D on a phone · 手機上的 3D 廠區

| Two-thumb hint · 操作提示 | ⋯ menu · ⋯ 選單 | Folded card · 收合說明卡 | Inside, pinch to zoom · 機台內部 |
|---|---|---|---|
| <img src="docs/screenshots/phone-coach-zh.png" width="190" alt="First-visit two-thumb hint"> | <img src="docs/screenshots/phone-menu-zh.png" width="190" alt="⋯ menu with follow, zones, guide, graphics and change facility"> | <img src="docs/screenshots/phone-folded-zh.png" width="190" alt="Folded tour card with three buttons"> | <img src="docs/screenshots/phone-inside-cmp-zh.png" width="190" alt="CMP cutaway on a phone"> |

| D-pad · 方向鍵 | Follow a wafer · 跟著晶圓走 | Bin sorting · 分 bin 小遊戲 | SPC chart · SPC 管制圖 |
|---|---|---|---|
| <img src="docs/screenshots/phone-fab3d-zh.png" width="190" alt="Fab walk with the left-thumb D-pad"> | <img src="docs/screenshots/phone-follow-zh.png" width="190" alt="Guided tour at the bonding station"> | <img src="docs/screenshots/phone-mini-sort-zh.png" width="190" alt="Sort chips PASS or FAIL against the datasheet"> | <img src="docs/screenshots/phone-mini-spc-zh.png" width="190" alt="Read an SPC control chart to qualify a tool"> |

---

## Features
- **The whole chip supply chain on one screen:** Design/EDA → Materials → Equipment → Foundry → Advanced
  packaging (CoWoS) → Testing (CP + FT) → Customers, drawn on a stylized world map with animated material flow.
- **Live planning:** every number you type is simulated immediately. The map highlights bottlenecks in red, and a
  projected P&L shows the quarter's outcome before you commit.
- **Real industry trade-offs:** 7/5/3 nm process nodes, a defect-density yield model, chiplets, HBM3 vs HBM3E,
  CoWoS-S/R/L and SoIC packaging routes, air vs sea freight, strict testing vs fast sampling, backup fabs abroad
  (Korea, Arizona) and subsidised mature-node fabs in Kumamoto, Dresden and India, custom ASIC contracts, NPO/CPO
  optical I/O, BMC server chips,
  long-term contracts vs the spot market, a rival foundry, demand forecasts and loans.
- **Learn while you play:** a guided spotlight tour, dotted-underline term tooltips, an explained example plan, a
  "?" on every field, industry notes for every crisis and stage, and a glossary.
- **Learning center:** facility quizzes with explanations, a downloadable "Semiconductor Fundamentals" certificate, a
  career guide that maps game tasks to real jobs with interview questions, and SPC chart practice with the Western
  Electric rules at three levels. [More ↓](#learning-center)
- **3D facility walk:** walk seven facilities in first person (photomask shop, Taiwan fab, Korea/Arizona modules, HBM
  memory fab, CoWoS packaging house, test house); cowork with operators for a bonus; watch the floor react to your plan;
  follow a wafer through the process; open 17 tools into animated cutaways. [More ↓](#the-3d-facility-walk)
- **Detailed illustrations:** EUV and DUV scanners, the CoWoS package cross-section, ATE testers, fab modules,
  300 mm wafers with a CP bin map, photoresist and the spin coater, and the HBM stack.
- **Animations, achievements, a daily challenge, history charts and a post-game analysis.**
- **English and Traditional Chinese**, switchable at any time.
- **Desktop, tablet and phone layouts**, installable as a PWA, works offline, autosaves.
- **Eight scenarios** including a guided tutorial, a Chips Act subsidy race, the 2021 car-chip shortage and the 2024 AI
  server rush, plus
  shareable challenge links so friends can play the same seed.
- **No build step:** plain HTML, CSS and JavaScript with no tracking. The only external library is three.js, loaded from
  cdnjs only when you enter the 3D walk.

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
3. **Fill in the Quarter Plan.** Every field is an exact number, typed or set with − / + (press and hold to repeat,
   speeding up ×1 → ×5 → ×20):

   | Card | Decisions |
   |---|---|
   | Design / EDA | Process node (7 / 5 / 3 nm), monolithic or chiplet, R&D projects, blueprint (mask) sets |
   | Materials | Raw wafers, photoresist, HBM kits, HBM generation |
   | Equipment & Sites | EUV, DUV, CoWoS lines, ATE testers, new fab modules in Korea / USA, mature fabs in Japan / Germany / India, an India OSAT |
   | Foundry / Fab | GPU wafer starts per site, MCU wafer starts, dispatch field engineers |
   | Advanced Packaging | GPU packaging technology (CoWoS-S / R / L, SoIC) and HBM stacking method |
   | Testing / OSAT | Strict test or fast sampling, sampling coverage |
   | Logistics | Air or sea for each of the four shipping lanes |
   | Finance | Borrow, repay, sell surplus chips on the spot market |

4. **Check the projection** at the end of the plan (the bottom bar on phones): projected revenue, costs, net profit
   and warnings.
5. Press **End Quarter**. The quarter replays on the map, then a report shows the results and any new crisis.

### Learning aids
- **Guided tour:** the first game starts a 13-step spotlight tour of the scoreboard, map, orders (it asks you to tick
  one), forecast, plan cards, packaging route, example plan, projection and ⋯ menu. Replay it from **How to play** or
  **⋯ → Guided tour**. In the Tutorial, each coach tip has a **Show me** button that spotlights the control it means.
- **Term tooltips:** technical terms (CoWoS, HBM, EUV, CP/FT, RMA, D0, LTA, TSV, chiplet, SoIC, FOUP, AMHS…) have a
  dotted underline. Hover with a mouse or tap on a phone for a short explanation. The same text is in ⋯ → Glossary.
- **💡 Example plan:** in the Quarter Plan header. It builds a reasonable plan for your current situation and explains
  every number (for example "CoWoS can package 12,000 GPUs; one wafer gives 60 × 70% ≈ 42 good dies, so 12,000 ÷ 42 ×
  1.05 ≈ 301 wafers"). **Apply this example** fills in the plan; you can still change anything. Followed blindly for 30
  games it averages about 1,725 points (mostly B, some A); research, 3 nm and better packaging routes can beat it.
- **? on every field:** what it does, how to decide and typical values.

### Other controls
- **⋯ menu:** guided tour, charts, achievements, records, glossary, copy a challenge link, export or import a save.
- **Walk the fabs:** the link on the Fab card or Fab node opens the [3D facility walk](#the-3d-facility-walk).
- Progress is saved automatically in your browser, so you can close the page and continue later.

---

## The 3D facility walk
Open it from the **Fab card** or the **Fab node** on the map, then choose a facility.

### Facilities
| Facility | What you see |
|---|---|
| **Photomask shop** | OPC compute racks and a layout screen → mask blank cabinet → e-beam writers (electron column rastering over a moving plate) and mask etch → inspection tools (scanning gantry, a defect that blinks) and FIB repair → pellicle mounter and EUV mask-pod stocker. |
| **Taiwan GigaFab** (5 zones) | Metrology and stocker → etch/deposition cluster tools (robot arms behind glass lids, an OHT hoist lowering a FOUP) → CMP (spinning platens) and wet bench (dipping carriers) → vertical furnaces (rising boats) and ion implanter (pulsing beam) → yellow-lit litho bay whose EUV and DUV count matches what you bought. OHT vehicles circle on the ceiling rail. |
| **Korea / Arizona fab modules** | The same process flow with a smaller litho bay. Locked until you build advanced-node capacity there; the chooser shows when a module under construction will be ready. |
| **HBM memory fab** (Korea partner) | DRAM front end (etch tools, EUV) → TSV deep etch and copper fill → wafer grinder (spinning wheel, coolant) and thermo-compression stackers building 8-high stacks → MR-MUF reflow conveyor → HBM test and the shipping dock to CoWoS. |
| **Advanced packaging house** | HBM dry cabinets → dicing saws and laser grooving → chip-on-wafer bonders → reflow conveyor and underfill → molding press, plus a rotating CoWoS model and a co-packaged optics bench (optical engines, fibre spool, laser head). |
| **Test house (OSAT)** | Stepping wafer probers → ATE + handlers sorting pass/fail → burn-in ovens, SLT racks and tape & reel. |

Every site has glowing **ⓘ kiosks** that explain the process and its main vendors, and a **Zones** panel to jump to an
area or change facility.

### Cowork tasks
Each task works once per quarter; the bonus applies to this quarter's results and is listed on the Fab card.

| Facility | Operator | Task | Bonus this quarter |
|---|---|---|---|
| Taiwan fab | Mei, litho technician | Stage alignment (lock the mark inside the window) | fab yield +2 pts |
| Taiwan fab | Joon, equipment engineer | Clear an etch tool alarm (repeat the sequence) | Taiwan GPU capacity +4% |
| Taiwan fab | Ken, AMHS operator | Carry a hot-lot FOUP from the stocker to a tool | CoWoS throughput +5% |
| Taiwan fab | Sofia, yield engineer | Read a CP bin map | fab yield +1.5 pts |
| Packaging | Hana, bonding engineer | Nudge a die onto the interposer target before it drifts, then bond | GPU packaging yield +2 pts |
| Packaging | Luis, materials technician | Flag HBM dry cabinets above 5% RH | +4% usable HBM kits |
| Test house | Priya, test engineer | Sort chips PASS/FAIL against the datasheet | tester hours +4% |
| Test house | Tom, probe technician | Probe-card change in the right order | tester hours +4% |
| Korea / Arizona | Minji / Jake | Read an SPC control chart to qualify a tool (basic, standard or advanced rules) | that site's yield +2.5 pts |
| Mask shop | Nadia, mask inspection engineer | Die-to-die comparison: tap every cell where the test die differs | GPU fab yield +1 pt |
| Mask shop | Hiro, pellicle technician | Tap every particle off the mask, then mount the pellicle | masks last 10% longer (less coverage used per wafer) |
| HBM fab | Seojun, stacking engineer | Drop 8 sliding DRAM dies onto the stack, each within 16 px | +5% HBM kits |
| HBM fab | Yuna, TSV test engineer | Flag stacks over 45 mΩ TSV resistance or 8 °C thermal rise | HBM kits 5% cheaper |

Arjun, the shift lead in Taiwan, briefs you on this quarter's bottleneck and crisis.

### The floor reflects your plan
- A **line-status board** at each entrance shows this quarter's utilization, live events, HBM stock and installs.
- **Overloaded** sites show lots queuing in red-marked areas in front of the bottleneck tools; **under-used** sites have
  tools idle on yellow lights.
- **Crises:** earthquakes shake the floor and trip tools; a photoresist shortage idles litho; a substrate crunch stops a
  bonder; an AI boom piles rush lots; HBM cabinets empty out when HBM is short; typhoons and export blocks leave
  shipments on hold.
- **New equipment** (EUV/DUV, CoWoS lines, testers) appears as crates, scaffolding and a crew, labelled with the
  quarter it will be ready.

### Follow a wafer ▶
The camera follows a glowing lot from tool to tool in process order, with a card at each stop (Look inside / Back /
Next; **Stop tour** in the top bar ends it).
- **Fab:** stocker → wet clean → furnace → EUV → etch → implant → CMP → metrology (one loop of the ~80 a 3 nm wafer makes).
- **Packaging:** receiving → dicing → bonding → reflow → underfill → molding → CoWoS module.
- **Test house:** probe → final test → burn-in → system-level test.
- **Photomask shop:** OPC → blank → e-beam writing → mask etch → inspection → repair → pellicle.
- **HBM memory fab:** DRAM → TSV → thinning → stacking → MR-MUF → HBM test → shipping to CoWoS.

### Look inside 🔍
On kiosk cards and tour stops: an animated cutaway with numbered labels that follow the parts. Drag to rotate; zoom with
a two-finger pinch, the scroll wheel or − / +.

| Tool | Animated parts |
|---|---|
| EUV scanner | tin droplets, CO₂ laser, plasma flash, collector, multilayer mirrors, reticle, wafer stage |
| DUV immersion | ArF laser, reticle, lens column, water layer, stepping stage |
| Plasma etch | RF coil, plasma, ions raining onto the wafer |
| CMP | rotating pad, carrier head, slurry, pad conditioner |
| Vertical furnace | heater coils, quartz tube, rising wafer boat, process gas |
| Ion implanter | ion source, analyser magnet bending the beam, spinning wafer wheel |
| Wet bench | chemical bath, rinse, dryer, dipping cassette with bubbles |
| Dicing saw | diamond blade cutting streets, water spray |
| Chip-on-wafer bonder | bond head placing 8-high HBM stacks beside the GPU on the interposer |
| Reflow | solder bumps melting as the heat zone passes |
| Wafer prober | probe card needles, bin map filling in green and red |
| Final test | handler plunger, pogo-pin socket, load board, PASS/FAIL |
| E-beam mask writer | electron column, beam, mask blank with resist, the pattern lighting up shape by shape |
| Mask inspection | twin optics scanning reference and test dies, a flagged defect |
| HBM stacker | bond head stacking eight DRAM dies, copper TSVs lining up, base logic die |
| Wafer grinder | diamond wheel thinning a spinning wafer, coolant |
| Co-packaged optics | GPU and HBM, four optical engines, fibre ribbons carrying light pulses, external laser source |

### Controls
| | Desktop | Phone / tablet |
|---|---|---|
| Move | WASD / arrow keys, Shift to run | Left-thumb D-pad (push to the edge to run) |
| Look | Click and drag | Drag on the right half |
| Interact / read a kiosk | E | Use button |
| Menus | Follow, Zones, Guide buttons in the top bar | ⋯ menu (follow, zones, guide, graphics, change facility) |
| Leave | Esc or Exit | Exit |

On phones the first visit shows an animated two-thumb hint, every card has a **▾** to fold it down to its title and
buttons, and **Graphics: High / Low** (Low by default on touch screens) trades pixels and view distance for smoothness.

---

## Learning center
Open it from **⋯ → 🎓 Learning center** on the dashboard. Facility quizzes are also offered in the 3D walk (⋯ menu,
Zones panel, and at the end of **Follow a wafer**).

| Tab | What it does |
|---|---|
| **Career guide** | Eight roles: process (PE), equipment (EE), yield (YE), production control (PC), supply chain (SCM), test (TE), packaging and quality (QE) engineers. Each shows what the job is, the skills it needs, where you practise it in FabChain and three common interview questions. |
| **Quizzes** | Front-end fab, advanced packaging, test & quality: 5 questions drawn from 8 per module, options shuffled, an explanation after every answer. Score 4/5 to pass. |
| **SPC practice** | Endless control charts. **Basic:** a point beyond 3σ, eight in a row on one side, in control. **Standard:** adds two of three beyond 2σ and a six-point trend, with 1σ/2σ zone lines. **Advanced:** adds four of five beyond 1σ. Every chart breaks exactly one rule (or none). |
| **Certificate** | Pass all three quizzes to create a "FabChain Semiconductor Fundamentals" certificate with your name, scores, date and an ID, and download it as a PNG. The name stays on your device. |

---

## Game mechanics

### The pipeline
```
Design masks ─┐
Materials ────┼─► Fab (1-quarter cycle) ─► CP wafer sort ─► CoWoS / standard packaging ─► FT + burn-in ─► Customers
Equipment ────┘                                              (needs 1 HBM kit per GPU)
```
Wafers started this quarter come out of the fab **next** quarter (two quarters on 3 nm). Every wafer start uses one
wafer of mask coverage, one raw wafer and photoresist (2 units for a GPU wafer, 1 for an MCU wafer).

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
| 3 nm (R&D) | 0.075 (ramp risk) | $17,000 | ×1.65 | **2 quarters** |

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
The **Advanced Packaging** card chooses how GPUs are packaged. CoWoS-S with MR-MUF HBM is the default; the other routes
trade capacity, yield and cost for chip value.

| Packaging technology | Packages per CoWoS line | Packaging yield | Packaging cost | Chip value | Unlock |
|---|---|---|---|---|---|
| CoWoS-S (silicon interposer) | ×1.00 | — | ×1.00 | — | start |
| CoWoS-R (RDL interposer) | ×1.15 | +2 pts | ×0.80 | −8% | start |
| CoWoS-L (silicon bridges) | ×0.85 | −3 pts | ×1.35 | +35% | R&D $80M, 1 quarter |
| SoIC + CoWoS (3D hybrid bonding) | ×0.70 | −6 pts (ramp risk) | ×1.60 | +80% | R&D $120M, 2 quarters |

| HBM stacking | HBM kit price | Packaging yield | Chip value | Unlock |
|---|---|---|---|---|
| MR-MUF (mass reflow) | — | — | — | start |
| TC-NCF (thermo-compression) | −$120 | −1.5 pts | — | start |
| Hybrid-bonded 16-Hi | +$700 | −3 pts (ramp risk) | +25% | same hybrid-bonding R&D |

Research that finishes this quarter can be selected in this quarter's plan.

### Risk and reward
3 nm and hybrid bonding pay the most but carry **ramp risk**: when the R&D completes, its ramp is drawn as fast (30%),
normal (40%) or slow (30%) and announced in the event log.

| Ramp | 3 nm | Hybrid bonding (SoIC, 16-Hi HBM) |
|---|---|---|
| Fast | starting D0 ×0.8, learns faster | packaging yield +2 pts |
| Normal | as planned | packaging yield −2 pts |
| Slow | starting D0 ×1.7, barely learns | packaging yield −15 pts |

Bot results over 40 seeds (standard scenario):

| Route | Mean score | Spread (sd) | Worst | Best |
|---|---|---|---|---|
| Safe: CoWoS-S / CoWoS-R / TC-NCF | 1483–1515 | 97–156 | 837–1301 | 1799–1845 |
| Medium: NPO optics | 1590 | 109 | 1354 | 1978 |
| Medium: CoWoS-L | 1645 | 93 | 1437 | 1811 |
| High risk: CPO optics | 1706 | 183 | 1387 | 2077 |
| High risk: 3 nm | 1764 | 180 | 1352 | 2129 |
| High risk: SoIC + hybrid HBM | 1744 | 191 | 1310 | 2161 |

The bots never react to a slow ramp; a player who sees one and switches back to the proven option can keep the upside
and cut the downside. The same ordering holds in the AI Boom and Geopolitical Storm scenarios
(`node tools/balance_report.js 40 aiBoom`).

### Overseas mature fabs
MCUs (28 nm) are made in Taiwan at first. Three subsidised mature fabs can be built abroad; they share masks, wafers and
resist with Taiwan, a Taiwan earthquake does not touch them, and their output bypasses a blocked TW → MY lane.

| Site | Price after subsidy | Capacity | Wafer cost | Regional effect |
|---|---|---|---|---|
| Kumamoto, Japan | $120M (40%) | +2,500 MCU wf/Q | ×1.15 | Best yields; Japanese resist makers next door: in a resist shortage the order cap doubles and the price surge halves |
| Dresden, Germany | $125M (50%) | +2,500 MCU wf/Q | ×1.4 | European carmakers order 15% more and pay 5% more; exposed to the European energy shock |
| Dholera, India | $80M (50%) | +3,000 MCU wf/Q | ×0.8 | 3 quarters to build; defect density starts 2.5× and closes 40% of the gap each quarter it runs; exposed to monsoon outages |
| India OSAT | $35M (50%) | +3,000 test h, +6M MCU packages | test hours at half cost | Used first; runs at 50% during a monsoon outage |

Bot results over 40 seeds (grow strategy, with and without one overseas fab, an India OSAT and one more tester):

| Scenario | No overseas fab | + Kumamoto | + Dresden | + India |
|---|---|---|---|---|
| Standard | 1496 | 1461 | 1482 | 1500 |
| Chips Act Race | 1667 | 1689 | 1712 | 1711 |
| 2021 Car-Chip Shortage | 1712 | 1765 | 1781 | 1799 |

With normal MCU demand an overseas fab is insurance that costs a little; when demand grows or subsidies rise it pays.
Test capacity has to grow with it, or MCUs pile up in front of final test.

### AI data-centre chips
| Item | How it works | Trade-off |
|---|---|---|
| **Custom ASIC contract** | A cloud customer (35% chance a quarter from Q2; 75% in AI Server Rush) offers 3 quarterly tranches of its own AI accelerator. It is built on your GPU line, so it needs CoWoS capacity and HBM. | Price is 80% of the GPU base and **flat**: node, packaging and optics premiums do not raise it. The customer pays a design fee (**NRE**, 15% of the contract) on signing, and finishing every tranche gives +3 reputation. |
| **NPO optics** (R&D $50M, 1 quarter) | Optical engines next to the package. | +$300 per package, −1 pt packaging yield, chip value +14%. |
| **CPO optics** (R&D $120M, 2 quarters) | Optical engines inside the package. | +$800 per package, −4 pts yield, chip value +45%, and a **ramp risk** draw: fast +1 pt, normal −2 pts, slow −12 pts yield. |
| **BMC orders** | Every AI server needs a board-management controller made on a mature node. After you deliver GPUs, server makers may order BMCs (about 40 per GPU delivered, 0.2–1M chips) at 1.8× the MCU price. | They come out of your MCU output, so they compete with car-chip orders for 28 nm capacity and test hours. |

Bot results over 40 seeds (grow strategy): accepting ASIC contracts scores about the same as not taking them in the
standard scenario (1494 vs 1496) and a little better in the AI Server Rush (1588 vs 1567), with the smallest spread of
any strategy there (sd 68). Taking ASICs makes sense when CoWoS would otherwise sit idle; on 3 nm or SoIC, regular GPU
orders earn more per package.

### Market dynamics
- **Demand forecast:** the Orders panel shows the expected order volume for the next two quarters as a range (about
  ±12% next quarter, ±24% two quarters out). Real demand also follows a hidden market path, and unannounced crises are
  not in the forecast.
- **Rival foundry:** starts on 5 nm and ramps 3 nm between Q5 and Q8. While it leads, your GPU demand falls 15% and
  prices 8%; while you lead, demand rises 12% and prices 6%. Twice after Q5 it starts a price war (GPU prices −10%, spot
  −15% for that quarter). The top bar warns a quarter before its 3 nm ramp.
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
| **Chips Act Race** | Japan, Germany, India and the US pay 10 more points of a new fab; MCU demand grows 6% a quarter; crises hit Taiwan, Europe and India in turn. |
| **2021 Car-Chip Shortage** | MCU demand grows 12% a quarter at 20% higher prices, then the inventory correction arrives in the last quarters. |
| **2024 AI Server Rush** | GPU demand grows 8% a quarter, custom ASIC contracts arrive almost every quarter, and the BMC shortage hits twice. |
| **Market-linked** | Demand and spot prices follow `data/market.json`, which you can replace with your own series. |
| **Daily challenge** | Everyone gets the same seed on the same day (YYYYMMDD), so you can compare scores with friends. |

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
| **European Energy Price Shock** | Wafer cost in Dresden ×1.5 (Taiwan ×1.05) for 2 quarters (Chips Act Race) |
| **Monsoon Grid Outage** | Indian fab capacity, test hours and packaging at 50% for 1 quarter (Chips Act Race) |
| **BMC Shortage Stalls Servers** | GPU demand −15%; BMC orders ×2 at +50% prices for 2 quarters (AI Server Rush) |

Yield crises can be cut short by dispatching field engineers for $40M.

## Equipment and materials
| Item | Cost | Effect | Lead time |
|---|---|---|---|
| EUV scanner | $200M | +300 GPU wafers per quarter (Taiwan), lower D0 | 1 quarter (+ EUV queue) |
| DUV scanner | $50M | +1,500 MCU wafers per quarter | 1 quarter |
| CoWoS line | $120M | +6,000 GPU packages per quarter | 2 quarters |
| ATE tester bank | $30M | +3,000 tester-hours per quarter | 1 quarter |
| Korea fab module | $260M | +400 GPU wafers per quarter outside Taiwan, cost ×1.1 | 2 quarters |
| USA fab module | $224M after a 30% subsidy | +400 GPU wafers per quarter outside Taiwan, cost ×1.45 | 2 quarters |
| Kumamoto fab (Japan) | $120M after a 40% subsidy | +2,500 MCU wafers per quarter, cost ×1.15 | 2 quarters |
| Dresden fab (Germany) | $125M after a 50% subsidy | +2,500 MCU wafers per quarter, cost ×1.4 | 2 quarters |
| Dholera fab (India) | $80M after a 50% subsidy | +3,000 MCU wafers per quarter, cost ×0.8, yields ramp up | 3 quarters |
| India OSAT plant | $35M after a 50% subsidy | +3,000 tester-hours at half cost, +6M MCU packages per quarter | 2 quarters |
| 3 nm R&D | $150M | Unlocks the 3 nm node | 2 quarters |
| Chiplet R&D | $60M | Unlocks the chiplet architecture | 1 quarter |
| NPO R&D | $50M | Unlocks near-packaged optics | 1 quarter |
| CPO R&D | $120M | Unlocks co-packaged optics (ramp risk) | 2 quarters |

Materials: raw wafers $150 each, photoresist $500 per unit, HBM kits $1,200 each (HBM3E adds $600 at packaging and
raises chip value by 20%).

## Scoring
**Score = net cash in $M (cash − loans) + reputation × 8**

| Grade | S | A | B | C | D | F |
|---|---|---|---|---|---|---|
| Score | ≥ 2,600 | ≥ 2,000 | ≥ 1,500 | ≥ 1,000 | below 1,000 | bankrupt |

The ROIC over the last four quarters is shown as a secondary measure.

## Tips
- **Match GPU wafer starts to CoWoS capacity.** Extra wafers just pile up in the packaging queue.
- **Plan one or two quarters ahead.** Wafers take a quarter in the fab, and sea freight adds another.
- **Reorder masks before they run out.** Without blueprint coverage your wafer starts are cut.
- **Fast sampling is risky for automotive MCUs**, because escaped defects cost 15× the price.
- **Buy equipment early.** Anything that arrives after Q12 is wasted money.
- **Keep some cash for crises.** Engineers and air freight can save a quarter.
- **Walk the floor each quarter.** Cowork bonuses are free, and the status board shows your bottleneck at a glance.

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

## 中文介紹

**▶ 立即遊玩：https://a3659718.github.io/FabChain/**（免註冊、免下載，電腦、平板、手機都能玩）

截圖都整理在上方的 [Screenshots 截圖](#screenshots-截圖)，每張都有中英文標題。

### 專案簡介
FabChain 是一款以**半導體供應鏈**為主題的回合制策略遊戲，也是一個純前端網頁專案。

你扮演一家垂直整合晶片公司的營運長，要在 **12 季**內把兩種產品做出來、賣出去：
- **AI GPU**：先進製程、需要 CoWoS 先進封裝與 HBM 記憶體，單價高但最容易塞車。
- **車用 MCU**：28nm 成熟製程、量大價低，對品質要求極嚴，不良品退貨要賠售價的 15 倍。

過程中要採購晶圓、光阻劑與 HBM，購買 EUV／DUV 曝光機，在台灣、韓國、美國設廠，爭取 CoWoS 封裝產能，決定測試嚴格程度與空運／海運，還要處理每兩季一次的危機（AI 算力爆發、CoWoS 產能緊縮、出口管制封鎖航線、廠區微震、光阻劑斷鏈⋯）。也可以用第一人稱走進自己的晶圓廠、封裝廠與測試廠。

**特點**
- **整條供應鏈在一個畫面**：IC 設計 → 材料 → 設備 → 晶圓代工 → 先進封裝 → 測試 → 客戶，畫在世界地圖上，有物流流動動畫。
- **即時試算**：每輸入一個數字就先模擬一次本季結果，地圖立刻標出瓶頸（紅色），並顯示預估損益。
- **貼近真實產業的取捨**：7／5／3 nm 製程、以缺陷密度 D0 計算的良率與學習曲線、Chiplet、HBM3／HBM3E、CoWoS-S／R／L 與 SoIC 封裝路線、海外備援廠、長約與現貨、競爭對手、需求預測、貸款。
- **邊玩邊學**：導覽教學、名詞小方框、範例計畫、每個欄位的「?」、危機與節點的產業背景、名詞解釋。
- **學習中心**：廠區小測驗（附解說）、可下載的「半導體入門結業證明」、把遊戲任務對應到真實職缺的職務圖鑑（含面試題），以及三種難度的 SPC 管制圖練習（Western Electric 規則）。
- **3D 廠區**：用第一人稱走進 7 個廠區（光罩廠、台灣晶圓廠、韓國／亞利桑那模組、HBM 記憶體廠、先進封裝廠、測試廠），和作業員合作拿加成，工廠會反映你的經營狀況，還能「跟著晶圓走」和「看機台內部」（17 台）。
- **精細插圖、季末動畫、成就、每日挑戰、歷史圖表、賽後分析**。
- **中英文介面**、**電腦／平板／手機三種版面**、可**安裝到手機主畫面離線玩**、**自動存檔**。
- **不需要編譯**：純 HTML／CSS／JavaScript、沒有追蹤程式；唯一的外部函式庫是 three.js，只在進入 3D 廠區時才從 cdnjs 載入。

### 畫面導覽
整個遊戲是**單一畫面**，由下面幾個區塊組成（見最上方的主畫面截圖）。

| 區塊 | 位置 | 說明 |
|---|---|---|
| **頂部資訊列** | 最上方 | 目前季度（Q1／12）、現金與上季損益、商譽（0–100）、貸款／剩餘信用額度、近四季 ROIC；進行中的危機以紅色標籤顯示。右側：**中文／EN**、**玩法說明**、**新遊戲**、**⋯ 更多**。 |
| **教練提示** | 資訊列下方 | 只在「新手教學」情境出現，每季一個提示，附「指給我看」按鈕。 |
| **全球供應鏈地圖** | 左上主區 | 7 個節點，每個顯示存量與「本季計畫的預估負載」：綠色正常、黃色接近滿載、**紅框＋▲瓶頸**代表塞車。連線光點是物流：青色＝空運、藍色虛線＝海運、紫色＝光罩資料、紅色虛線＝航線被封鎖。 |
| **節點檢視** | 右上 | 點任一節點查看產能、良率、排隊量、積壓、良品計算式與「產業背景」。 |
| **客戶訂單** | 右側中間 | 需求預測、本季新訂單（勾選即簽約）、進行中與已完成的訂單；「長約 1/3」是多季分批的長期合約。 |
| **本季計畫** | 地圖下方 | 八張決策卡片（見下表），標題旁有「💡 範例計畫」。 |
| **本季損益預估** | 計畫區最後 | 預估營收、成本、物流、資本支出、RMA 與罰款、淨利、季末現金、現金走勢與 ⚠ 警告，以及 **結束本季** 按鈕。 |
| **事件紀錄** | 右下 | 每季發生的事，綠＝好事、黃＝警告、紅＝問題。 |

**本季計畫的八張卡片**

| 卡片 | 可以決定的事 |
|---|---|
| **IC 設計／EDA** | 製程世代（7／5／3nm，3nm 需先研發）、單晶片或 Chiplet、研發專案、GPU／MCU 藍圖（光罩）套數。沒有光罩覆蓋量就不能投片。 |
| **材料** | 空白晶圓、光阻劑、HBM 套件，以及 HBM3 或 HBM3E。 |
| **設備與建廠** | EUV、DUV、CoWoS 產線、ATE 測試機，或在韓國、美國建廠；提示顯示價格、效果與第幾季上線。 |
| **晶圓代工 Fab** | 各廠 GPU 投片量、MCU 投片量，以及良率危機時派駐工程師（$40M）。 |
| **先進封裝** | GPU 封裝技術（CoWoS-S／R／L、SoIC）與 HBM 堆疊方式（MR-MUF、TC-NCF、混合鍵合 16 層）。 |
| **測試／OSAT** | 嚴格測試（攔截 99%）或快速抽測（攔截率＝90%×覆蓋率）與覆蓋率。 |
| **物流** | 四條航線各選空運（當季到、運費 3 倍）或海運（多一季）。航線被封鎖時會強制空運並標紅。 |
| **財務** | 借款、還款（百萬美元）、把多餘的 GPU／MCU 賣到現貨市場。 |

每個數字欄位都可以直接輸入或按 − ／ +；**按住不放會連續加減並越來越快**（×1 → ×5 → ×20）。

**彈出視窗**

| 視窗 | 什麼時候出現 |
|---|---|
| **新遊戲** | 第一次開啟或按「新遊戲」：選情境（標準、新手教學、2023 AI 爆發、地緣政治風暴、晶片法案競賽、2021 車用晶片荒、2024 AI 伺服器搶貨潮、市場連動），也可輸入種子。 |
| **季度結算** | 每按一次「結束本季」：營收、成本、淨利、現金與明細；有新危機時附上效果與產業背景。 |
| **設備／材料展示間** | 點任何機台或材料插圖：大圖、說明、目前數量與價格。 |
| **遊戲結束** | 第 12 季或破產時：評級、淨現金、商譽、營收、ROIC、賽後分析與「複製挑戰連結」。 |
| **⋯ 更多** | 導覽教學、圖表、成就、戰績、名詞解釋、複製挑戰連結、匯出／匯入存檔。 |

**手機版**：地圖改成直式排列；最上方有「地圖／訂單／計畫／紀錄」快速跳轉；本季淨利與「結束本季」固定在畫面底部；輸入框與按鈕都放大，彈出視窗從底部滑出。平板則是地圖在上、訂單與節點檢視左右並排。

### 怎麼玩
1. 打開網址，在「新遊戲」選 **Tutorial（新手教學）**：起始現金較多、第 5 季才有第一個危機、每季有教練提示。右上角「中文／EN」可切換語言。
2. **每一季的流程**：
   1. 在「客戶訂單」勾選要接的單。
   2. 看地圖上哪個節點變紅（瓶頸）。
   3. 在「本季計畫」填入投片、採購、設備、封裝、測試、物流與財務。
   4. 確認「本季損益預估」與 ⚠ 警告。
   5. 按「結束本季」，地圖會播放本季的流動動畫，再顯示結算。
3. **計分**：12 季後，分數 ＝ 淨現金（百萬美元，現金減貸款）＋ 商譽 × 8。評級 S ≥ 2600、A ≥ 2000、B ≥ 1500、C ≥ 1000，其餘為 D；現金低於 −$300M 即破產（F）。

**學習輔助**
- **導覽教學**：第一次開始遊戲會自動播放 13 步聚光燈導覽，依序介紹計分板、地圖、訂單（會請你實際勾選一張）、需求預測、計畫卡片、封裝路線、範例計畫、損益預估、⋯ 選單。可從「玩法說明」或「⋯ → 導覽教學」重看。新手教學的每則教練提示都有「指給我看」。
- **名詞小方框**：介面上的專有名詞（CoWoS、HBM、EUV、CP／FT、RMA、D0、長約、TSV、Chiplet、SoIC、FOUP、天車⋯）有虛線底線，電腦滑過、手機點一下就會跳出一兩句說明。同樣內容收在「⋯ → 名詞解釋」。
- **💡 範例計畫**：依你目前的狀況算出一份合理的計畫，逐欄列出建議值與計算理由（例如「CoWoS 本季能封裝 12,000 顆；每片晶圓 60 × 70% ≈ 42 顆好 die，所以 12,000 ÷ 42 × 1.05 ≈ 301 片」）。「套用這份範例」會一次填好，之後仍可修改。照範例玩 30 局平均約 1,725 分（大多 B、部分 A）；懂得研發、3nm 與升級封裝路線就能打敗它。
- **欄位旁的「?」**：說明這個欄位做什麼、怎麼判斷、常見數值。

### 3D 廠區
在「晶圓代工」卡片或地圖上的晶圓廠節點點「走進工廠」，先選擇廠區。

**廠區**

| 廠區 | 內容 |
|---|---|
| **光罩廠** | OPC 運算機櫃與佈局螢幕 → 光罩基板櫃 → 電子束寫入機（電子柱在移動的板子上掃描）與光罩蝕刻 → 檢測機（掃描龍門、缺陷會閃爍）與聚焦離子束修補 → 護膜貼合機與 EUV 光罩盒倉儲。 |
| **台灣超大晶圓廠**（5 區） | 入口量測與倉儲 → 蝕刻／薄膜叢集機台（玻璃上蓋下的機械手臂在轉、天車把 FOUP 垂降到機台）→ CMP（研磨盤旋轉）與濕式清洗（晶舟依序浸入化學槽）→ 垂直爐管（晶舟升降）與離子植入（離子束閃爍）→ 黃光區。EUV、DUV 台數跟你買的一樣，空位標示「預留機位」。天花板上的天車一直載著 FOUP 跑。 |
| **韓國／亞利桑那晶圓模組** | 相同的製程流程、較小的黃光區。要先在當地建置先進製程產能才會開放；興建中會顯示第幾季完工。 |
| **HBM 記憶體廠**（韓國合作廠） | DRAM 前段（蝕刻機、EUV）→ TSV 深蝕刻與銅填充 → 晶圓研磨機（砂輪旋轉、冷卻水）與熱壓堆疊機（一層層疊出 8 層）→ MR-MUF 迴焊輸送帶 → HBM 測試與送往 CoWoS 的出貨區。 |
| **先進封裝廠** | HBM 防潮櫃 → 切割機與雷射開槽 → CoW 晶片接合機 → 迴焊爐輸送帶與底部填膠 → 封膠壓機，以及旋轉的 CoWoS 模型和共同封裝光學組裝台（光引擎、光纖捲盤、雷射頭）。 |
| **測試廠（OSAT）** | 晶圓針測機 → ATE 與分類機（分到良品／不良品區）→ 預燒爐、系統級測試機架、捲帶包裝機。 |

每個區域都有發光的 **ⓘ 資訊站**，說明機台在做什麼、主要廠商是誰；「區域」面板可以傳送到某個區域或換廠區。

**合作任務**（每個任務每季一次，加成套用在本季結果，並列在「晶圓代工」卡片上）

| 廠區 | 作業員 | 任務 | 本季加成 |
|---|---|---|---|
| 台灣廠 | 黃光技術員 小美 | 晶圓平台校正（抓準時機按「鎖定」） | 晶圓良率 +2 點 |
| 台灣廠 | 設備工程師 俊浩 | 排除蝕刻機警報（記住並重複順序） | 台灣 GPU 產能 +4% |
| 台灣廠 | 天車操作員 阿健 | 把急件 FOUP 從倉儲搬到機台 | CoWoS 產能 +5% |
| 台灣廠 | 良率工程師 蘇菲 | 判讀 CP bin map | 晶圓良率 +1.5 點 |
| 先進封裝廠 | 接合工程師 花子 | 用方向鍵把晶粒對準中介層標記，趁漂移前接合 | GPU 封裝良率 +2 點 |
| 先進封裝廠 | 物料技術員 路易 | 找出濕度超過 5% RH 的 HBM 防潮櫃 | 可用 HBM 多 4% |
| 測試廠 | 測試工程師 普莉雅 | 照規格（Fmax ≥ 2.00 GHz、漏電 ≤ 30 mA）分 PASS／FAIL | 測試工時 +4% |
| 測試廠 | 針測技術員 阿湯 | 依正確順序更換探針卡 | 測試工時 +4% |
| 韓國／亞利桑那 | 敏智／Jake | 判讀 SPC 管制圖、驗證新機台（可選入門／標準／進階） | 該廠良率 +2.5 點 |
| 光罩廠 | 光罩檢測工程師 娜迪亞 | 比對參考晶粒與測試晶粒，點出所有不一樣的格子 | GPU 晶圓良率 +1 點 |
| 光罩廠 | 護膜技術員 阿浩 | 把落在光罩上的微粒全部點掉，再裝上護膜 | 光罩壽命多 10%（每片晶圓用掉較少覆蓋量） |
| HBM 記憶體廠 | 堆疊工程師 書俊 | 晶粒左右滑動，對準時按「堆疊」，8 層都要在 16 px 內 | HBM 多 5% |
| HBM 記憶體廠 | TSV 測試工程師 有娜 | 標出 TSV 電阻超過 45 mΩ 或溫升超過 8 °C 的堆疊 | HBM 便宜 5% |

台灣廠的值班主管阿俊會簡報本季的瓶頸和危機。

**工廠會反映你的經營狀況**
- **產線狀態看板**：每個廠區入口都有，顯示本季的產能使用率、進行中的事件、HBM 庫存、安裝中的設備。
- **超載**時，瓶頸機台前面會出現紅色排隊區，堆滿 FOUP 或 Tray 盤；**閒置**時，部分機台亮黃燈、動畫停止。
- **危機畫面**：地震時畫面搖晃、機台亮紅燈；光阻短缺時黃光區大多停機；載板短缺讓接合機停擺；AI 爆發時接合機前堆滿急件；HBM 缺料時防潮櫃幾乎全空；颱風或出口管制時測試廠門口堆著「出貨暫停」的貨。
- **新設備安裝**：買了 EUV／DUV、CoWoS 產線或測試機，會看到木箱、鷹架和施工人員，標示第幾季完成。

**跟著晶圓走 ▶**：鏡頭跟著一批發光的晶圓（或 Tray 盤）依製程順序飛到下一台機台，每站有說明卡（看機台內部／上一站／下一站；上方「停止導覽」可結束）。
- **晶圓廠**：倉儲 → 濕式清洗 → 爐管 → EUV → 蝕刻 → 離子植入 → CMP → 量測（這只是一輪，3nm 晶圓要重複約 80 次）。
- **先進封裝廠**：進料 → 切割 → CoW 接合 → 迴焊 → 底部填膠 → 封膠 → CoWoS 模組。
- **測試廠**：晶圓針測 → 成品測試 → 預燒 → 系統級測試。
- **光罩廠**：OPC → 光罩基板 → 電子束寫入 → 光罩蝕刻 → 檢測 → 修補 → 護膜。
- **HBM 記憶體廠**：DRAM → TSV → 薄化 → 堆疊 → MR-MUF → HBM 測試 → 出貨到 CoWoS。

**看機台內部 🔍**：資訊站說明卡和導覽每一站都有。打開機台剖面動畫，零件有編號標籤，拖曳旋轉時標籤跟著零件移動；兩指捏合、滾輪或 − ／ ＋ 可縮放。共 17 台：

| 機台 | 動畫內容 |
|---|---|
| EUV 曝光機 | 錫滴、CO₂ 雷射、電漿閃光、集光鏡、多層膜反射鏡、光罩、晶圓平台 |
| DUV 浸潤式 | ArF 雷射、光罩、透鏡組、水層、步進平台 |
| 電漿蝕刻 | 射頻線圈、電漿、往下打的離子 |
| CMP | 研磨墊、研磨頭、研磨液、修整器 |
| 垂直爐管 | 加熱線圈、石英管、晶舟升降、製程氣體 |
| 離子植入 | 離子源、分析磁鐵讓離子束轉彎、旋轉晶圓盤 |
| 濕式清洗 | 化學槽、純水沖洗、乾燥、晶舟浸泡與氣泡 |
| 切割機 | 鑽石刀片沿切割道切割、噴水 |
| CoW 接合機 | 接合頭把 8 層 HBM 放到中介層上的 GPU 旁 |
| 迴焊 | 加熱區經過時錫球熔化 |
| 晶圓針測 | 探針卡、bin map 逐顆變綠或變紅 |
| 成品測試 | 分類機壓頭、pogo 針測試座、測試板、PASS／FAIL |
| 電子束光罩寫入機 | 電子柱、電子束、塗了光阻的光罩基板，圖形一個個亮起來 |
| 光罩檢測機 | 雙光學系統掃描參考與測試晶粒，標出缺陷 |
| HBM 堆疊機 | 接合頭疊上 8 層 DRAM、銅 TSV 對齊、底層邏輯晶粒 |
| 晶圓研磨機 | 鑽石砂輪把旋轉中的晶圓磨薄、冷卻水 |
| 共同封裝光學 | GPU 與 HBM、四個光引擎、帶著光脈衝的光纖排線、外部雷射光源 |

**操作方式**

| | 電腦 | 手機／平板 |
|---|---|---|
| 移動 | WASD／方向鍵，Shift 跑步 | 左下方向鍵（推到最外圈會跑） |
| 轉視角 | 按住滑鼠拖曳 | 右半邊拖曳 |
| 互動／看資訊站 | E | 「互動」鍵 |
| 選單 | 上方的跟著晶圓走、區域、說明按鈕 | ⋯ 選單（跟著晶圓走、區域、說明、畫質、換廠區） |
| 離開 | Esc 或「離開」 | 「離開」 |

手機第一次進場會用動畫示範兩手操作；每張說明卡右上角的 **▾** 可收合成只剩標題和按鈕；**畫質：高／低**（觸控裝置預設「低」）可換取更順暢的畫面。

### 學習中心
在主畫面「⋯ → 🎓 學習中心」打開。3D 廠區裡也能做小測驗（⋯ 選單、「區域」面板，以及「跟著晶圓走」完成時）。

| 分頁 | 內容 |
|---|---|
| **職務圖鑑** | 8 個職務：製程（PE）、設備（EE）、良率（YE）、生管（PC）、供應鏈／採購（SCM）、測試（TE）、封裝製程、品質（QE）工程師。每個職務都有工作內容、需要的能力、在 FabChain 哪裡練習，以及 3 個面試常見問題。 |
| **小測驗** | 前段晶圓廠、先進封裝、測試與品質三個模組：每次從 8 題中抽 5 題、選項順序打亂、每題都有解說，答對 4 題以上就通過。 |
| **SPC 練習** | 無限出題的管制圖。**入門**：超出 3σ、連續 8 點同側、在管制內。**標準**：新增 3 點中 2 點超過 2σ、連續 6 點趨勢，並畫出 1σ／2σ 區間線。**進階**：再新增 5 點中 4 點超過 1σ。每張圖都剛好違反一條規則（或都沒違反）。 |
| **結業證明** | 三個模組都通過後，輸入名字就能產生「FabChain 半導體入門結業證明」，上面有分數、日期與證書編號，可下載成 PNG。名字只存在你的裝置上。 |

### 遊戲機制重點
- **製程週期**：本季投片、下季出廠；3nm 要 **2 季**。3nm 晶片價值是 5nm 的 1.65 倍，切換前要提早規劃。
- **良率**：最終良品 ＝ 投片 × 每片晶粒數 × 晶圓良率 × 封裝良率 × 測試良率。晶圓良率依 `Y ≈ e^(−晶粒面積 × D0)`，D0 隨量產與 EUV 數量下降；Chiplet 把晶粒切半，良率高很多。
- **需求預測**：訂單面板顯示未來兩季的預估範圍（下一季約 ±12%、兩季後約 ±24%），實際需求會偏離，未公布的危機不在預測內。
- **競爭晶圓廠**：對手會在第 5～8 季量產 3nm。對手領先時你的 GPU 需求 −15%、價格 −8%；你領先時需求 +12%、價格 +6%；第 5 季後還會有兩次價格戰。
- **全球 EUV 排隊**：每訂兩台 EUV，下一台交期多 1 季（最多 +2 季）。
- **封裝路線**：

  | 封裝技術 | 每條 CoWoS 產線產出 | 封裝良率 | 封裝成本 | 晶片價值 | 解鎖 |
  |---|---|---|---|---|---|
  | CoWoS-S（矽中介層） | ×1.00 | — | ×1.00 | — | 一開始就有 |
  | CoWoS-R（RDL 中介層） | ×1.15 | +2 點 | ×0.80 | −8% | 一開始就有 |
  | CoWoS-L（矽橋） | ×0.85 | −3 點 | ×1.35 | +35% | 研發 $80M、1 季 |
  | SoIC + CoWoS（3D 混合鍵合） | ×0.70 | −6 點（有爬坡風險） | ×1.60 | +80% | 研發 $120M、2 季 |

  | HBM 堆疊 | HBM 套件價格 | 封裝良率 | 晶片價值 | 解鎖 |
  |---|---|---|---|---|
  | MR-MUF（批次回焊） | — | — | — | 一開始就有 |
  | TC-NCF（熱壓） | −$120 | −1.5 點 | — | 一開始就有 |
  | 混合鍵合 16 層 | +$700 | −3 點（有爬坡風險） | +25% | 與 SoIC 共用混合鍵合研發 |

- **高風險、高報酬**：3nm 和混合鍵合報酬最高，但有**量產爬坡風險**。研發完成時會抽出爬坡「快（30%）／正常（40%）／慢（30%）」，並寫在事件紀錄：
  - **3nm**：快 → 起始 D0 ×0.8、學習更快；慢 → 起始 D0 ×1.7、幾乎學不動。
  - **混合鍵合**（SoIC、16 層 HBM）：快 → 封裝良率 +2 點；正常 → −2 點；慢 → −15 點。

  電腦策略各玩 40 局（標準情境）：

  | 路線 | 平均分數 | 波動（標準差） | 最差 | 最好 |
  |---|---|---|---|---|
  | 穩健：CoWoS-S／CoWoS-R／TC-NCF | 1483–1515 | 97–156 | 837–1301 | 1799–1845 |
  | 中等：NPO 光學 | 1590 | 109 | 1354 | 1978 |
  | 中等：CoWoS-L | 1645 | 93 | 1437 | 1811 |
  | 高風險：CPO 光學 | 1706 | 183 | 1387 | 2077 |
  | 高風險：3nm | 1764 | 180 | 1352 | 2129 |
  | 高風險：SoIC + 混合鍵合 HBM | 1744 | 191 | 1310 | 2161 |

  電腦策略遇到爬坡慢也不會換回來；懂得在爬坡慢時改回成熟選項的玩家，可以保住好處、降低損失。
- **海外成熟製程廠**：MCU（28nm）一開始只在台灣生產，可以到國外蓋三座有補助的成熟製程廠。它們和台灣共用光罩、晶圓與光阻，台灣地震不受影響，產出也能避開被封鎖的台→馬航線。

  | 廠區 | 補助後價格 | 產能 | 晶圓成本 | 地區效果 |
  |---|---|---|---|---|
  | 日本熊本 | $120M（40%） | MCU +2,500 片/季 | ×1.15 | 良率最好；附近有日本光阻廠，光阻短缺時訂購上限加倍、漲價幅度減半 |
  | 德國德勒斯登 | $125M（50%） | MCU +2,500 片/季 | ×1.4 | 歐洲車廠訂單多 15%、價格高 5%；會遇到歐洲能源衝擊 |
  | 印度多雷拉 | $80M（50%） | MCU +3,000 片/季 | ×0.8 | 要 3 季才蓋好；缺陷密度一開始 2.5 倍，每生產一季縮小 40% 差距；會遇到季風停電 |
  | 印度封測廠（OSAT） | $35M（50%） | 測試 +3,000 小時、MCU 封裝 +600 萬顆 | 測試時數半價 | 優先使用；季風停電時只剩 50% |

  電腦策略各玩 40 局（成長策略，加蓋一座海外廠、印度封測廠和一組測試機）：

  | 情境 | 不蓋海外廠 | ＋熊本 | ＋德勒斯登 | ＋印度 |
  |---|---|---|---|---|
  | 標準 | 1496 | 1461 | 1482 | 1500 |
  | 晶片法案競賽 | 1667 | 1689 | 1712 | 1711 |
  | 2021 車用晶片荒 | 1712 | 1765 | 1781 | 1799 |

  MCU 需求普通時，海外廠像是要付一點保費的保險；需求成長或補助提高時就會賺錢。測試產能要一起擴充，不然 MCU 會卡在成品測試前。
- **新情境**：「晶片法案競賽」各國新廠補助多 10 個百分點、MCU 需求每季成長 6%，危機輪流打在台灣、歐洲（能源價格衝擊）和印度（季風電網中斷）；「2021 車用晶片荒」MCU 需求每季成長 12%、價格高 20%，最後兩季會遇到庫存修正。
- **AI 資料中心晶片**：

  | 項目 | 怎麼運作 | 取捨 |
  |---|---|---|
  | **客製 ASIC 合約** | 雲端客戶（第 2 季起每季 35% 機會；AI 伺服器搶貨潮 75%）提出 3 季分批交貨的自家 AI 加速器。用你的 GPU 產線生產，所以要用 CoWoS 產能和 HBM。 | 價格是 GPU 基本價的 80% 而且**固定**：製程、封裝、光學的溢價都不會加上去。簽約時客戶先付設計費（**NRE**，合約金額 15%），全部交完商譽 +3。 |
  | **NPO 光學**（研發 $50M、1 季） | 光引擎放在封裝旁邊。 | 每顆封裝 +$300、封裝良率 −1 點、晶片價值 +14%。 |
  | **CPO 光學**（研發 $120M、2 季） | 光引擎放進封裝裡。 | 每顆封裝 +$800、良率 −4 點、晶片價值 +45%，並有**爬坡風險**：快 +1 點、正常 −2 點、慢 −12 點良率。 |
  | **BMC 訂單** | 每台 AI 伺服器都要一顆成熟製程的管理晶片。你交出 GPU 後，伺服器廠可能來訂 BMC（約每顆 GPU 40 顆、20 萬～100 萬顆），價格是 MCU 的 1.8 倍。 | 從 MCU 產出出貨，會和車用晶片訂單搶 28nm 產能與測試時數。 |

  電腦策略（成長策略）各玩 40 局：接 ASIC 合約在標準情境和不接差不多（1494 對 1496），在 AI 伺服器搶貨潮稍好（1588 對 1567），而且波動是所有策略中最小（標準差 68）。CoWoS 產能會閒置時接 ASIC 划算；做 3nm 或 SoIC 時，一般 GPU 訂單每顆賺得更多。
- **2024 AI 伺服器搶貨潮**：GPU 需求每季成長 8%，ASIC 合約幾乎每季都有，「BMC 缺貨卡住伺服器」危機會來兩次（GPU 需求 −15%、BMC 訂單 ×2、價格 +50%）。
- 危機、設備價格、情境的完整數字見上方英文的 [Crisis events](#crisis-events)、[Equipment and materials](#equipment-and-materials)、[Scenarios](#scenarios) 表格。

### 新手提示
- **GPU 投片量要配合 CoWoS 產能**，多投的晶圓只會卡在封裝排隊。
- **本季投片、下季出廠**，海運再多一季，材料要提前訂。
- **光罩快用完前就要補**，否則投片會被砍。
- **車用 MCU 不要隨便用快速抽測**，漏網不良品的退貨賠償是售價的 15 倍。
- **設備要提早買**，第 12 季之後才上線的設備等於白花錢。
- **留一點現金應付危機**，派工程師與空運都能救一季。
- **每季進廠區走一圈**：合作任務的加成是免費的，狀態看板也能一眼看出瓶頸。

### 安裝到手機
- **iPhone**：用 Safari 打開網址，點「分享」，再選「加入主畫面」。
- **Android**：用 Chrome 打開網址，選「安裝應用程式」，或從 ⋮ 選單安裝。

### 專案結構（給開發者）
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
| `js/art.js`／`js/icons.js` | 機台與材料插圖／小圖示 |
| `js/i18n*.js` | 中英文文字：`i18n` 主文字與名詞、`i18n-extra` 動畫成就與台灣廠作業員、`i18n-round3` 預測與封裝名詞、`i18n-guide` 範例計畫與欄位說明、`i18n-tour` 導覽、`i18n-fab` 3D 廠區、`i18n-fab2` 光罩廠與 HBM 廠、`i18n-regions` 日本／德國／印度廠區與情境、`i18n-ai` ASIC／光學 I/O／BMC、`i18n-learn` 學習中心 |
| `balance.html`＋`js/balance.js` | 平衡測試頁：讓電腦策略玩很多局比較分數 |
| `data/market.json` | 「市場連動」情境的需求與現貨價資料（範例，可換成自己的資料） |
| `manifest.webmanifest`＋`sw.js` | 安裝到主畫面與離線遊玩 |
| `.htaccess` | 架在 Apache 時的壓縮、快取與安全設定 |
| `docs/screenshots/` | README 用的截圖 |
| `tests/`、`package.json`、`.github/workflows/` | 自動化測試：`npm test`（或 `node --test tests/*.test.js`），每次推送到 GitHub 都會自動跑 |
| `tools/balance_report.js` | 平衡報表：用 Node 讓電腦策略跑很多局 |

在本機執行：`python -m http.server 8080` 後打開 http://localhost:8080 。推送到 `main` 後約一分鐘，GitHub Pages 上的網站就會更新；改動 CSS／JS 時記得同步調高 `index.html` 的 `?v=` 與 `sw.js` 的 `CACHE` 版本，玩家才會拿到新版。
