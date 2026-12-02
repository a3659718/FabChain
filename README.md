# FabChain — Global Semiconductor Supply Chain Simulator

**▶ Play now · 立即遊玩：https://a3659718.github.io/FabChain/**

No sign-up, no download: it runs in any modern browser on desktop, tablet or phone and installs to a phone's home screen
for offline play. 免註冊、免下載，電腦、平板、手機都能玩，也能安裝到手機主畫面離線玩。

You are the COO of a chip company. Over 12 quarters you sign orders for AI GPUs, custom ASICs, server BMCs and
automotive MCUs; buy wafers, photoresist and HBM; install EUV scanners; run fabs in Taiwan, Korea, the USA, Japan,
Germany and India; fight for CoWoS packaging capacity; choose packaging and optics routes; and ship to customers while a
crisis hits every two quarters. Then walk into your own fabs in first person and look inside the tools.

你是一家晶片公司的營運長，要在 12 季內接下 AI GPU、客製 ASIC、伺服器 BMC 與車用 MCU 的訂單；採購晶圓、光阻與
HBM，買 EUV 曝光機，在台灣、韓國、美國、日本、德國、印度設廠，搶 CoWoS 封裝產能，選擇封裝與光學路線，並撐過每兩季一次的
危機。也可以用第一人稱走進自己的工廠、打開機台看內部。

![FabChain desktop dashboard: supply chain map, CoWoS bottleneck, inspector and customer orders](docs/screenshots/desktop-overview.png)

## Contents · 目錄
- [Quick start · 快速上手](#quick-start--快速上手)
- [What's inside · 內容一覽](#whats-inside--內容一覽)
- [Screenshots · 截圖](#screenshots-截圖)
- **Player guide · 玩家指南：** [English](docs/guide.en.md) · [中文](docs/guide.zh-TW.md) — every rule, number, facility, crisis and scenario
- **Developers · 開發者：** [docs/development.md](docs/development.md) — run locally, tests, project structure

## Quick start · 快速上手
1. Open the game and pick **Tutorial** in the New game dialog; the guided tour starts by itself and a checklist walks you
   through the first quarter. Switch language with **中文 / EN**. 打開遊戲，在「新遊戲」選 **新手教學**：導覽會自動開始，
   教練列的清單會帶你一步步完成第一季；右上角可切換中英文。
2. **Simple mode** is on for your first game: you only choose orders, wafer starts and materials, and everything else
   follows the example plan. Turn it off with the button next to 💡 Example plan when you want every decision.
   第一次玩會開啟 **簡易模式**：你只決定接單、投片和材料，其餘照範例計畫；想自己決定全部時，按「💡 範例計畫」旁的按鈕關閉。
3. Each quarter · 每一季：
   1. Tick the customer orders you want. 勾選要接的訂單。
   2. Look for red (bottleneck) nodes on the map. 看地圖上哪個節點變紅（瓶頸）。
   3. Fill in the Quarter Plan, or press **💡 Example plan** to get one with every number explained.
      填寫本季計畫，或按 **💡 範例計畫** 取得附理由的建議。
   4. Check the projected P&L and press **End Quarter**. 確認損益預估後按「結束本季」。
   5. Read **Why this result** in the quarter report: where the money came from and went, what held output back, and
      one thing to try next. 看季度結算的「為什麼是這個結果」：錢從哪來、花到哪、什麼卡住產出，以及下一季可以試什麼。
4. Score after 12 quarters = net cash ($M) + reputation × 8 (S ≥ 2,600 · A ≥ 2,000 · B ≥ 1,500 · C ≥ 1,000).
   12 季後的分數 ＝ 淨現金（百萬美元）＋ 商譽 × 8。
5. Press **Walk the fabs** on the Fab card to enter the 3D facilities; cowork tasks there give a bonus for the quarter.
   在晶圓代工卡片按「走進工廠」進入 3D 廠區，完成合作任務可拿本季加成。

## What's inside · 內容一覽
| | English | 中文 |
|---|---|---|
| **Supply chain** | Design → materials → equipment → fab → CoWoS packaging → test → customers, simulated live as you type | 設計 → 材料 → 設備 → 晶圓廠 → CoWoS 封裝 → 測試 → 客戶，輸入即試算 |
| **Products** | AI GPUs, custom ASIC contracts (NRE on signing), BMC server chips, automotive MCUs | AI GPU、客製 ASIC 合約（簽約收 NRE）、BMC 伺服器晶片、車用 MCU |
| **Technology choices** | 7/5/3 nm, chiplets, HBM3/3E, CoWoS-S/R/L, SoIC, MR-MUF/TC-NCF/hybrid HBM, NPO/CPO optics | 7/5/3nm、Chiplet、HBM3/3E、CoWoS-S/R/L、SoIC、HBM 堆疊、NPO/CPO 光學 |
| **Sites** | Taiwan, Korea, Arizona (GPU); Kumamoto, Dresden, India (28 nm) and an India OSAT | 台灣、韓國、亞利桑那（GPU）；熊本、德勒斯登、印度（28nm）與印度封測廠 |
| **Scenarios** | Standard, Tutorial, 2023 AI Boom, Geopolitical Storm, Chips Act Race, 2021 Car-Chip Shortage, 2024 AI Server Rush, Market-linked, Daily challenge | 標準、新手教學、2023 AI 爆發、地緣政治風暴、晶片法案競賽、2021 車用晶片荒、2024 AI 伺服器搶貨潮、市場連動、每日挑戰 |
| **Crises** | AI boom, CoWoS crunch, export block, earthquake, resist shock, auto correction, typhoon, EU energy shock, monsoon outage, BMC shortage — each one a decision card with 2–3 responses | AI 爆發、CoWoS 緊縮、出口管制、地震、光阻斷鏈、車用修正、颱風、歐洲能源、季風停電、BMC 缺貨——每個危機都是附 2～3 種應對的抉擇卡 |
| **Difficulty** | Easy, Normal, Hard: starting cash, demand swings and crisis strength | 簡單／一般／困難：起始資金、需求波動與危機強度 |
| **3D facilities** | Photomask shop, Taiwan fab, Korea/US modules, HBM fab, packaging house, test house; 14 cowork mini-games, follow-a-wafer tours, 17 tool cutaways | 光罩廠、台灣晶圓廠、韓國／美國模組、HBM 廠、封裝廠、測試廠；14 個合作小遊戲、跟著晶圓走、17 台機台剖面 |
| **Charts** | Money waterfall and chip-flow chart in every quarter report, stock gauges and ships / planes on the map | 每季結算的資金瀑布圖與晶片流向圖、地圖上的庫存量表與船／飛機 |
| **Learning** | Simple mode, first-quarter checklist, "why this result" in every report, ⚖ sign-or-decline comparison for every offer, guided tour, one-time feature tips, term tooltips, explained example plan, quizzes and a certificate, career guide, SPC practice | 簡易模式、第一季清單、每季結算的「為什麼是這個結果」、每張訂單的「接或不接」比較、導覽、首次功能提示、名詞說明、範例計畫、小測驗與結業證明、職務圖鑑、SPC 練習 |
| **Platform** | Desktop, tablet and phone layouts, PWA offline play, autosave, English and Traditional Chinese, no build step | 電腦／平板／手機版面、可離線、自動存檔、中英文、免編譯 |

## Screenshots · 截圖
<a id="screenshots-截圖"></a>

### First game · 第一次玩

| First-quarter checklist · 第一季清單 | Why this result · 為什麼是這個結果 |
|---|---|
| ![Coach bar with a four-step checklist that ticks itself, and simple mode in the plan](docs/screenshots/q1-checklist.png) | ![Quarter report explaining revenue, the biggest costs, the CoWoS bottleneck and what to try next](docs/screenshots/report-why.png) |

| Phone: checklist · 手機：清單 | Phone: simple mode · 手機：簡易模式 | Phone: why this result · 手機：結算說明 |
|---|---|---|
| <img src="docs/screenshots/phone-q1-zh.png" width="220" alt="First-quarter checklist on a phone"> | <img src="docs/screenshots/phone-simple-zh.png" width="220" alt="Simple mode shows only materials and wafer starts"> | <img src="docs/screenshots/phone-why-zh.png" width="220" alt="Why this result in the quarter report"> |

### Charts and mid-quarter surprises · 圖表與季中突發

| Money this quarter (waterfall) · 本季的錢（瀑布圖） | Where the chips went (flow) · 晶片流向 |
|---|---|
| ![Waterfall from revenue through wafer, packaging, freight, investment and overhead costs to net profit](docs/screenshots/report-waterfall.png) | ![Stage bars from fab dies to packaging, packaged and final test, with losses and waiting chips](docs/screenshots/report-flow.png) |

| Mid-quarter surprise · 季中突發 | Map: stock gauges and ships / planes · 地圖：庫存與在途 |
|---|---|
| ![A voltage dip needs an answer within 10 seconds](docs/screenshots/surprise.png) | ![Stock gauges on the nodes and ship and plane icons on the shipping lanes](docs/screenshots/map-gauges.png) |

| Alarm on the factory floor · 廠內警報 | Handle it early for half price · 提前處理半價 |
|---|---|
| ![A red beacon over a furnace with its stack light in alarm](docs/screenshots/floor-alarm.png) | ![Handling the voltage dip at the tool: backup power at half price](docs/screenshots/floor-alarm-dialog.png) |

| Docks linking the facilities · 廠區之間的進出貨區 | Floor patrol · 巡廠 |
|---|---|
| ![Inbound and outbound docks with crate counts and live quantities](docs/screenshots/floor-docks.png) | ![A cabinet door left open, reported on patrol](docs/screenshots/floor-patrol.png) |

| Phone: chip flow · 手機：晶片流向 |
|---|
| <img src="docs/screenshots/phone-flow-zh.png" width="240" alt="Chip flow chart on a phone"> |

### Crisis decisions and difficulty · 危機抉擇與難度

| Crisis decision card · 危機抉擇卡 | Difficulty in New game · 新遊戲難度 |
|---|---|
| ![Three responses to an export block, each with its cost, cash by the end of the crisis and points versus doing nothing](docs/screenshots/crisis-card.png) | ![New game dialog with Easy, Normal and Hard](docs/screenshots/newgame-difficulty.png) |

| Phone: crisis decision · 手機：危機抉擇 |
|---|
| <img src="docs/screenshots/phone-crisis-zh.png" width="240" alt="Crisis decision card on a phone"> |

### Orders: contracts and what-if · 訂單：合約與比較

| Contracts in one row · 合約合併成一列 | Compare: sign or decline · 比較：接或不接 |
|---|---|
| ![An ASIC contract shown as one row with three deliveries expanded below](docs/screenshots/orders-grouped.png) | ![Side-by-side projection of signing vs declining an ASIC contract up to its last due quarter](docs/screenshots/compare-offer.png) |

| Phone: contracts · 手機：合約 | Phone: compare · 手機：比較 |
|---|---|
| <img src="docs/screenshots/phone-orders-grouped-zh.png" width="240" alt="Grouped contract rows on a phone"> | <img src="docs/screenshots/phone-compare-zh.png" width="240" alt="Sign-or-decline comparison on a phone"> |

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

| New lighting (High quality) · 新光影（高畫質） | Detailed EUV scanner · 精緻版 EUV |
|---|---|
| ![Fab aisle with shadows, a T-bar ceiling, panelled walls and falling air-flow motes](docs/screenshots/fab3d-lighting.png) | ![EUV with rounded shells, accent band, plinth, source module, pipes to the ceiling and a tilted operator panel](docs/screenshots/tool-euv.png) |

| Detailed etch cluster tool · 精緻版蝕刻機 | Detailed CoWoS bonder · 精緻版 CoWoS 接合機 |
|---|---|
| ![Cluster tool with an EFEM, domed process chambers, RF match boxes and gas lines](docs/screenshots/tool-etch.png) | ![Chip-on-wafer bonder with a glass hood, gantry, console, tray magazine and wafer port](docs/screenshots/tool-bonder.png) |

| Detailed ion implanter · 精緻版離子植入機 | Detailed vertical furnaces · 精緻版爐管 |
|---|---|
| ![Implanter with a wafer wheel, insulator column and analyser magnet](docs/screenshots/tool-implant.png) | ![Furnaces with quartz bell jars, heater rings and exhaust ducts](docs/screenshots/tool-furnace.png) |

| Detailed wafer prober · 精緻版晶圓針測機 | Detailed final-test cell (ATE) · 精緻版成品測試站 |
|---|---|
| ![Prober with a head plate, finned test head on a manipulator and a cassette loader](docs/screenshots/tool-prober.png) | ![Final-test cell with a finned test head, cable bundle, handler trays and glass sides](docs/screenshots/tool-ft.png) |

| Molding press · 封膠壓機 | Wet bench · 濕式清洗台 |
|---|---|
| ![Molding press with a hydraulic cylinder, light-curtain posts and utility pipes](docs/screenshots/tool-press.png) | ![Wet bench with a glass sash, exhaust ducts and chemical lines](docs/screenshots/tool-wet.png) |

| E-beam mask writer · 電子束寫入機 | HBM stacker · HBM 堆疊機 |
|---|---|
| ![E-beam writers with segmented columns, HV cables and framed glass](docs/screenshots/tool-ebeam.png) | ![TC stackers in framed enclosures with a fan-filter unit and a die magazine](docs/screenshots/tool-stack.png) |

| Detailed people · 精緻人物 |
|---|
| <img src="docs/screenshots/tool-person.png" width="480" alt="Operator with a reflective face shield, shaped hood, zip seam, nitrile gloves and knee boots"> |

| Gowning room and air shower · 更衣室與風淋室 | Wall equipment and back aisle · 牆邊設備與後方走道 |
|---|---|
| ![Every facility now starts in a gowning lobby: benches, suit racks, lockers, sticky mat and an air shower into the cleanroom](docs/screenshots/fab3d-lobby.png) | ![Monitors, carts, chillers, chemical cabinets and utility drops along the fab wall](docs/screenshots/fab3d-wall.png) |

| Packaging house with shadows · 封裝廠光影 | Inside an EUV scanner with reflections · EUV 內部反射 |
|---|---|
| ![Packaging house with contact shadows, wall grilles and the safety band](docs/screenshots/pkg3d-lighting.png) | ![EUV cutaway with reflective mirrors on a lit grid](docs/screenshots/inside-euv.png) |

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

Plain HTML, CSS and JavaScript with no tracking; three.js is loaded from cdnjs only when you enter the 3D walk.
Run it locally with `python -m http.server 8080`; tests run with `npm test`. See [docs/development.md](docs/development.md).
