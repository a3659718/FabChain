# FabChain player guide

The full rules and numbers. For screenshots and a quick start see the [README](../README.md); 中文版：[guide.zh-TW.md](guide.zh-TW.md).

- [Features](#features) · [How to play](#how-to-play) · [The 3D facility walk](#the-3d-facility-walk) · [Learning center](#learning-center)
- [Game mechanics](#game-mechanics) · [Scenarios](#scenarios) · [Crisis events](#crisis-events) · [Equipment and materials](#equipment-and-materials) · [Scoring](#scoring) · [Tips](#tips)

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
   | Foundry / Fab | GPU and MCU wafer starts per site (other sites appear once ordered), dispatch field engineers |
   | Advanced Packaging | GPU packaging technology (CoWoS-S / R / L, SoIC), HBM stacking method and optical I/O (copper, NPO, CPO) |
   | Testing / OSAT | Strict test or fast sampling, sampling coverage |
   | Logistics | Air or sea for each of the four shipping lanes |
   | Finance | Borrow, repay, sell surplus chips on the spot market |

4. **Check the projection** at the end of the plan (the bottom bar on phones): projected revenue, costs, net profit
   and warnings.
5. Press **End Quarter**. The quarter replays on the map, then a report shows the results and any new crisis.

### Learning aids
- **Simple mode:** on for your first game (button next to 💡 Example plan). The plan shows only materials and wafer
  starts; masks, equipment, packaging, testing, shipping and spot sales follow the example plan every quarter, with
  mask sets topped up to cover the starts you typed. "See what it chose" opens the example; "Switch to full mode" gives
  you every decision.
- **First-quarter checklist:** in the Tutorial, the coach bar in Q1 lists four steps (tick an order, apply the example
  or change a number, check the projection, end the quarter). Each ticks itself as you do it and has a **Show me**.
- **Why this result:** every quarter report explains the result in plain words: where revenue came from, the two
  biggest costs and what they pay for, how much was investment, whether the early-quarter pipeline lag explains a loss,
  what held output back (CoWoS, HBM, test hours, masks, wafers, resist, capacity), missed orders and returns, plus one
  thing to try next quarter.
- **Guided tour:** the first game starts a 13-step spotlight tour of the scoreboard, map, orders (it asks you to tick
  one), forecast, plan cards, packaging route, example plan, projection and ⋯ menu. Replay it from **How to play** or
  **⋯ → Guided tour**. In the Tutorial, each coach tip has a **Show me** button that spotlights the control it means.
- **Feature tips:** the first time a crisis card, a floor surprise, a ⚖ comparison, a grouped contract or the map's
  stock gauges appear, one short spotlight explains it (one tip at a time, each only once). Your first walk on the
  floor explains the patrol. Switch tips off, or back on to see them all again, with **⋯ → Feature tips**.
- **Term tooltips:** technical terms (CoWoS, HBM, EUV, CP/FT, RMA, D0, LTA, TSV, chiplet, SoIC, FOUP, AMHS…) have a
  dotted underline. Hover with a mouse or tap on a phone for a short explanation. The same text is in ⋯ → Glossary.
- **💡 Example plan:** in the Quarter Plan header. It builds a reasonable plan for your current situation and explains
  every number (for example "CoWoS can package 12,000 GPUs; one wafer gives 60 × 70% ≈ 42 good dies, so 12,000 ÷ 42 ×
  1.05 ≈ 301 wafers"). **Apply this example** fills in the plan; you can still change anything. Followed blindly for 30
  games it averages about 1,725 points (mostly B, some A); research, 3 nm and better packaging routes can beat it.
- **? on every field:** what it does, how to decide and typical values.

### Screen layout
- **Action bar:** projected net profit, the warning count and **End Quarter** float at the bottom on every screen size.
- **Plan tabs:** All · Production (design, materials, fab, packaging, test) · Equipment, logistics and finance. Cards flow
  in columns so short cards leave no gaps.
- **Orders / Log:** on desktop the two share the right column; switch with the tabs in its header (the Orders tab shows
  how many offers are waiting).
- **Map size:** *Smaller map* / *Larger map* in the map header (1181–1559 px wide). From 1560 px the map and the node
  inspector sit beside the plan and orders get the whole right column.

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

### Detailed tools
The EUV scanner, the etch / deposition cluster tools (also used for mask etch, DRAM etch and TSV DRIE) and the CoWoS
chip-on-wafer bonders have detailed models: rounded shells, accent bands, plinths, service doors, pipes and exhaust ducts
to the ceiling, pumps, operator panels on arms, warning labels and E-stops. The EUV has its light source module and a
bellows beam duct; the etch tool has an EFEM, load locks, domed process chambers with RF match boxes and a gas box; the
bonder has a glass hood with a fan-filter unit, a gantry on linear rails with a cable chain, a tray magazine and a wafer
port. The CMP polisher (grooved pads in a splash guard, carrier heads, sweeping conditioner arms, slurry drips, brush cleaner),
vertical furnaces (quartz bell jar, heater rings, boat elevator, exhaust and gas lines), the ion implanter (source in a
high-voltage cage, curved analyser magnet, insulator-ring acceleration column, end-station wheel), the wafer prober (head
plate, probe card, finned test head on a manipulator, cassette loader) and the ATE (mainframe with blinking channel LEDs;
final-test cell with a docked test head, cable bundle, handler trays and glass sides) are detailed too. People wear shaped
hoods with a reflective face shield and mask, a coverall with a zip seam, nitrile gloves and knee boots, and swing their
arms and legs from the shoulder and hip; people carrying something keep their arms forward. Every other tool is detailed as well: the DUV scanner (excimer laser
duct and illuminator), wet bench (glass sash, exhaust ducts, chemical lines), metrology tools, stocker (crane, OHT port),
dicing saws and the laser groover, reflow oven (exhaust stacks, zone displays, conveyor rails), underfill dispenser,
molding press (hydraulic cylinder, light curtains, resin feeder), MR-MUF line, e-beam mask writers (segmented column, HV
cable, pumps), mask inspectors (enclosure with a fan-filter unit), wafer grinder and HBM stackers. Repeated small objects
(ceiling filter units, lobby lights, lockers, suits on racks, air-shower nozzles) are drawn as instanced meshes, so the
detailed fab still renders fewer objects than before. Add `?detail=0` to the address to see the simple block models.

### Floor patrol
Each quarter, every facility hides three things that are out of place: liquid on the floor, a tool idling on a yellow
light, a carrier left on the floor, a cabinet door left open or a dropped glove. Nothing points at them; walk the aisles
and when you face one the prompt says *Something looks off here — inspect*. Each report explains why it matters and adds
+0.3 pts of fab yield this quarter (up to +1.5 pts in all). Progress shows in the top bar (*Patrol 1/3*) and on each
facility card. The spots change every quarter and are the same for everyone on the same seed. Finding all three in
one facility unlocks the 🔍 *Sharp eye* achievement.

### Docks linking the facilities
At the far wall of each facility, hatched bays show what comes in and what goes out, with crates that follow the real
numbers: the fab receives raw wafers and mask sets and ships GPU dies to packaging; the packaging house receives dies
and HBM kits and ships packages to test; the test house ships to customers. Walk up to read the live quantity; an
outbound dock has a button that walks you straight into the next facility. An AGV shuttles crates to the outbound bay.

### Gowning room, wall equipment and staff
Every facility now starts 8 m further back, in a gowning lobby: cross-over benches, bunny-suit racks, lockers, sinks, a
gowning-procedure poster and an info kiosk. You enter the cleanroom through an air shower (its light turns red and the
jets blow while you are inside) and over a sticky mat. Along both walls the free floor is filled automatically with
equipment that fits the facility: chemical and gas cabinets, utility drops, chillers, safety showers, FOUP racks,
monitors and carts in the fabs; ESD workbenches with microscopes, reel racks and tray racks in the back-end facilities.
More staff walk the back aisles carrying FOUPs, tablets or trays, some in vendor or trainee suit colours.

### Graphics
High quality (the default on desktop; toggle with the quality button) adds real-time shadows from the key light and
falling air-flow motes. Every quality level has reflections on metal, glass and the epoxy floor, a T-bar ceiling,
panelled walls with return-air grilles and a contact shadow under every tool. Cutaways reflect the same environment and
sit on a soft pool of light.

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
- **Contracts in one row:** a long-term agreement or ASIC contract is one row with the per-quarter quantity, the total,
  delivery progress (for example "2/3 deliveries done") and the due range. **Show the N deliveries** expands it.
- **⚖ Compare (what if):** every offer has a Compare button. It plays the coming quarters twice on a copy of your game,
  once signing and once declining, up to the offer's last due quarter: this quarter uses your current plan, later
  quarters repeat it without new equipment, loans or offers and sell surplus chips on the spot market, and chips left at
  the end count at the spot price. The table shows this quarter's net profit, revenue, penalties and returns, units
  delivered, unsold chips, reputation, net cash and the score impact side by side, with a one-line verdict and a warning
  when your plan cannot deliver on time. **Sign it** or **Leave it** acts on the answer.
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

### Quarter-report charts
- **Money this quarter:** a waterfall from revenue down through wafers, packaging and test, freight, investment,
  overhead and losses to the net profit. Hover a bar for the exact amount.
- **Where the chips went (GPU / MCU):** four stage bars — fab output, packaging queue, packaged, final test — each split
  into what continues, what waits (a bottleneck) and what is lost, with defects that reach customers dashed. The line
  under it names the biggest leak.

### Map gauges and transit
Materials, packaging, test and customers have a small gauge on the right edge: stock as a share of one quarter's use
(full = two quarters; amber = less than half a quarter, violet = piling up). Ships mark cargo at sea and planes mark this
quarter's air freight on each lane; hover for the unit count.

### Mid-quarter surprises
From Q2 to Q11, about one quarter in three is interrupted halfway through the replay: a litho tool goes down, the HBM
truck is stuck at customs, wafer sort shows a yield dip, a customer asks for a pull-in, or the grid dips. You have 10
seconds to pick one of two answers; if time runs out the cheaper, riskier one is taken. Surprises never show up in the
projection, so you can only plan for them by keeping a little slack.

**Catch it on the floor.** A surprise that is coming this quarter already shows in the 3D facilities: the top bar says
which facility has an issue, the facility card in the chooser has a red *Issue on the floor* badge, and inside the
facility the affected tool has a red beacon, a pulsing ring on the floor and its stack light in alarm (litho tool or grid
dip → Taiwan fab; HBM truck → packaging house; yield dip or customer pull-in → test house). Walk up to it and choose an
answer there: any fix costs half, the beacon turns green, and the quarter ends without the 10-second pop-up.

### Crisis decisions
When a crisis starts, a red card at the top of the Quarter Plan asks how you respond. Pick one before ending the
quarter (doing nothing is the default). Each option is played out on a copy of your game until the crisis ends, with
your current plan, and the card shows the cash you would have by then and about how many points it is worth compared
with doing nothing. Dice rolls (the transshipment check) count at their expected value, so the card never reveals them.

| Crisis | Responses (cost) |
|---|---|
| Fab Micro-Earthquake | Overtime repair crews ($25M, yield loss −70%) · Buy 5,000 GPU dies from a partner fab ($30M) · Absorb the loss |
| Export Control Route Block | Export license ($5M, reopens after one quarter) · Third-country transshipment ($10M, open now, 25% chance of a $40M fine and −5 reputation) · Air charters |
| Photoresist Supply Shock | Spot-market resist ($12M, no cap, half the yield loss) · Second supplier ($6M, price ×1.6, cap 6,000) · Ration |
| CoWoS Capacity Crunch | Prepay to reserve ($25M, keep 85%) · Outsource to an OSAT (keep 90%, +$500 per package) · Live with it |
| AI Compute Boom | Pay to keep CoWoS slots ($40M, keep 95%) · Raise prices (+40% instead of +25%, reputation −4) · Ride the wave |
| Automotive Inventory Correction | Discount to keep volume (orders −20%, prices −25%) · Let orders fall |
| Typhoon Port Closure | Fly in the stuck cargo ($8M) · Wait it out |
| European Energy Price Shock | Hedge power ($10M, Dresden ×1.15) · Pay spot prices |
| Monsoon Grid Outage | Backup generators ($6M, India at 85%) · Wait for the grid |
| BMC Shortage | Rush BMCs (Taiwan 28 nm −20%, GPU demand unharmed, reputation +4) · Stay on plan |

With the bots, every response lands within about ±35 points of doing nothing on average: some usually pay off (keeping
CoWoS slots in an AI boom, outsourcing in a CoWoS crunch), others only when your situation needs them.

### Difficulty
Chosen in the New game dialog and shown in the top bar and in your records.

| | Easy | Normal | Hard |
|---|---|---|---|
| Starting cash | +25% | as the scenario | −10% |
| Demand swings | ×0.6 | ×1 | ×1.4 |
| Crisis strength (yield loss, CoWoS cut, resist price) | ×0.6 | ×1 | ×1.4 |
| Example plan, 30 seeds (standard) | 2056 | 1765 | 1569 |

Normal is exactly the classic game. On Hard, an all-in 3 nm push can go bankrupt.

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
