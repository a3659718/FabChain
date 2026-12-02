/*
 * FabChain engine v2 — pure, deterministic game logic (no DOM access).
 * Browser: window.FabEngine · Node: module.exports
 *
 * Quarter resolution order:
 *   accept offers → finance (borrow/repay) → engineer dispatch → settle RMA → arrivals/installs/R&D
 *   → R&D start → node/architecture switch → design → materials (+HBM) → equipment & fab sites
 *   → fab output (CP sort, learning) → wafer starts per site → packaging (HBM-bound, learning)
 *   → final test → deliveries → spot sales → overdue penalties → holding/opex/interest
 *   → (end phase) spot index, crisis event, new offers
 *
 * Log entries are language-neutral: { quarter, type, key, params }. Params that must be
 * translated are passed as { t: 'i18n.key' } objects; the UI renders them.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FabEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PRODUCTS = ['gpu', 'mcu'];
  const SITES = ['TW', 'KR', 'US'];
  // Mature-node (28nm MCU) sites. TW is the home fab; the others are built later.
  const MATURE_SITES = ['TW', 'JP', 'DE', 'IN'];
  const NODES = ['N7', 'N5', 'N3'];
  const LEG_IDS = ['l1', 'l2', 'l3', 'l4'];

  const CONFIG = {
    version: 2,
    totalQuarters: 12,
    eventEvery: 2,
    startCash: 600e6,
    creditLine: 300e6,
    creditRate: 0.04,
    fixedOpex: 45e6,
    loan: { baseRate: 0.02, repSpread: 0.03, maxBalance: 800e6 },
    gpuDemandGrowth: 0.06,
    nodes: {
      N7: { d0: 0.030, processCost: 9000, valueMult: 0.7, cycle: 1, rank: 0 },
      N5: { d0: 0.045, processCost: 13000, valueMult: 1.0, cycle: 1, rank: 1 },
      N3: { d0: 0.075, processCost: 17000, valueMult: 1.65, cycle: 2, rank: 2 }
    },
    learning: { d0Rate: 0.92, d0FloorRatio: 0.45, pkgYieldGain: 0.015 },
    products: {
      gpu: {
        diesPerWafer: 60, dieArea: 8.0, pkgYield: 0.85, maxPkgYield: 0.96, resistPerWafer: 2,
        cpCostPerWafer: 600, pkgCostPerUnit: 650, testHoursPerUnit: 0.4,
        basePrice: 10000, blueprintCost: 6e6, blueprintCoverage: 400,
        rmaMultiplier: 2, rmaRepDivisor: 400, penaltyRate: 0.2, completeRepGain: 1.5,
        holdingCostPerUnit: 40, freightSea: { l2: 4, l3: 10 },
        demand: { offers: [1, 2], qtyMin: 4000, qtyRange: 8000, qtyRound: 500 }
      },
      mcu: {
        diesPerWafer: 1200, dieArea: 0.1, d0: 1.0, maxYield: 0.97, processCost: 2200,
        pkgYield: 0.99, maxPkgYield: 0.995, resistPerWafer: 1,
        cpCostPerWafer: 150, pkgCostPerUnit: 0.3, testHoursPerUnit: 0.0015,
        basePrice: 9, blueprintCost: 1.5e6, blueprintCoverage: 3000,
        rmaMultiplier: 15, rmaRepDivisor: 8000, penaltyRate: 0.3, completeRepGain: 1.0,
        holdingCostPerUnit: 0.03, freightSea: { l2: 0.004, l3: 0.02 },
        demand: { offers: [1, 2], qtyMin: 800000, qtyRange: 1600000, qtyRound: 10000 }
      }
    },
    arch: {
      mono: { areaFactor: 1, pkgYieldAdj: 0, pkgCostMult: 1 },
      chiplet: { areaFactor: 0.5, pkgYieldAdj: -0.04, pkgCostMult: 1.4 }
    },
    hbm: {
      hbm3: { upcharge: 0, vmAdd: 0, pkgYieldAdj: 0 },
      hbm3e: { upcharge: 600, vmAdd: 0.2, pkgYieldAdj: -0.02 }
    },
    materials: {
      waferPrice: 150, resistPrice: 500, hbmPrice: 1200,
      waferHolding: 2, resistHolding: 3, hbmHolding: 10,
      freightSea: { wafer: 6, resist: 10, hbm: 5 }
    },
    sites: {
      TW: { costMult: 1.0, d0Mult: 1.0, l2Mult: 1.0 },
      KR: { costMult: 1.1, d0Mult: 1.08, l2Mult: 1.3 },
      US: { costMult: 1.45, d0Mult: 1.15, l2Mult: 2.0 },
      // Mature-node sites: d0Mult scales the MCU defect density there
      JP: { costMult: 1.15, d0Mult: 0.9, l2Mult: 1.3 },
      DE: { costMult: 1.4, d0Mult: 1.0, l2Mult: 2.0 },
      // A new ecosystem: defect density starts 2.5× and closes 40% of the gap each producing quarter
      IN: { costMult: 0.8, d0Mult: 1.0, l2Mult: 0.9, rampD0: 2.5, rampRate: 0.6 }
    },
    // Regional perks while you own capacity there
    regions: {
      jp: { resistCapMult: 2, resistSurgeCut: 0.5 },   // Japanese resist makers next door
      de: { mcuDemand: 1.15, mcuPrice: 1.05 },         // European carmakers prefer local supply
      in: { testCostMult: 0.5 }                        // OSAT test hours at half the cost
    },
    equipment: {
      euv: { cost: 200e6, lead: 1, viaLeg: true, site: 'TW', adv: 300, gpuD0Mult: 0.95 },
      duv: { cost: 50e6, lead: 1, viaLeg: true, site: 'TW', mature: 1500, mcuD0Mult: 0.95 },
      cowos: { cost: 120e6, lead: 2, viaLeg: false, cowos: 6000 },
      tester: { cost: 30e6, lead: 1, viaLeg: true, testHours: 3000 },
      fabKR: { cost: 260e6, lead: 2, viaLeg: true, site: 'KR', adv: 400 },
      fabUS: { cost: 320e6, subsidy: 0.3, lead: 2, viaLeg: true, site: 'US', adv: 400 },
      fabJP: { cost: 200e6, subsidy: 0.4, lead: 2, viaLeg: true, site: 'JP', mature: 2500 },
      fabDE: { cost: 250e6, subsidy: 0.5, lead: 2, viaLeg: true, site: 'DE', mature: 2500 },
      fabIN: { cost: 160e6, subsidy: 0.5, lead: 3, viaLeg: true, site: 'IN', mature: 3000 },
      osatIN: { cost: 70e6, subsidy: 0.5, lead: 2, viaLeg: true, testHours: 3000, stdPkg: 6e6, site: 'IN' }
    },
    equipmentOrder: ['euv', 'duv', 'cowos', 'tester', 'fabKR', 'fabUS', 'fabJP', 'fabDE', 'fabIN', 'osatIN'],
    rd: { n3: { cost: 150e6, lead: 2 }, chiplet: { cost: 60e6, lead: 1 }, cowosL: { cost: 80e6, lead: 1 }, hybrid: { cost: 120e6, lead: 2 },
      npo: { cost: 50e6, lead: 1 }, cpo: { cost: 120e6, lead: 2 } },
    rdUnlock: { n3: 'N3', chiplet: 'chiplet', cowosL: 'cowosL', hybrid: 'hybrid', npo: 'npo', cpo: 'cpo' },
    // High-risk R&D: when it completes, the ramp is drawn as fast / normal / slow (weights).
    // 3nm: starting defect density and learning rate. Hybrid bonding: GPU packaging yield.
    rampRisk: {
      n3: { weights: [0.3, 0.4, 0.3], fast: { d0Mult: 0.8, d0Rate: 0.86 }, normal: { d0Mult: 1.0, d0Rate: 0.92 }, slow: { d0Mult: 1.7, d0Rate: 0.99 } },
      hybrid: { weights: [0.3, 0.4, 0.3], fast: { yieldAdj: 0.02 }, normal: { yieldAdj: -0.02 }, slow: { yieldAdj: -0.15 } },
      // co-packaged optics: the GPU packaging yield once optical engines sit inside the package
      cpo: { weights: [0.3, 0.4, 0.3], fast: { yieldAdj: 0.01 }, normal: { yieldAdj: -0.02 }, slow: { yieldAdj: -0.12 } }
    },
    // Optical I/O for AI clusters: near-packaged (next to the package) or co-packaged (inside it).
    // cost is added per GPU package; vmAdd raises chip value; ASIC contracts are priced flat and get no value uplift.
    optics: {
      none: { cost: 0, yieldAdj: 0, vmAdd: 0, unlock: null },
      npo: { cost: 300, yieldAdj: -0.01, vmAdd: 0.14, unlock: 'npo' },
      cpo: { cost: 800, yieldAdj: -0.04, vmAdd: 0.45, unlock: 'cpo' }
    },
    // Custom AI accelerators built for one cloud customer on your GPU line (shares CoWoS and HBM)
    asic: { chance: 0.35, from: 2, priceFactor: 0.8, nre: 0.15, tranches: 3, qtyMin: 2500, qtyRange: 3500, penaltyRate: 0.25, completeBonus: 3 },
    // Server board-management controllers on the mature line: demand follows your GPU deliveries
    bmc: { chance: 0.5, perGpu: 40, qtyMin: 200000, qtyMax: 1000000, priceFactor: 1.8, penaltyRate: 0.3 },
    // GPU packaging technology: units per CoWoS line, yield/cost adjustments and chip value premium
    pkgTech: {
      cowosS: { capacity: 1.0, yieldAdj: 0, costMult: 1.0, vmAdd: 0, unlock: null },
      cowosR: { capacity: 1.15, yieldAdj: 0.02, costMult: 0.8, vmAdd: -0.08, unlock: null },
      cowosL: { capacity: 0.85, yieldAdj: -0.03, costMult: 1.35, vmAdd: 0.35, unlock: 'cowosL' },
      soic: { capacity: 0.7, yieldAdj: -0.06, costMult: 1.6, vmAdd: 0.8, unlock: 'hybrid' }
    },
    // HBM stacking method: price change per kit at packaging, yield and value adjustments
    hbmStack: {
      mrmuf: { priceDelta: 0, yieldAdj: 0, vmAdd: 0, unlock: null },
      tcncf: { priceDelta: -120, yieldAdj: -0.015, vmAdd: 0, unlock: null },
      hybrid: { priceDelta: 700, yieldAdj: -0.03, vmAdd: 0.25, unlock: 'hybrid' }
    },
    engineers: { cost: 40e6 },
    test: { strictCatch: 0.99, strictTime: 1.0, fastMaxCatch: 0.9, fastBaseTime: 0.15, fastSlopeTime: 0.45, costPerHour: 60 },
    logistics: { seaDelay: 1, airMultiplier: 3, blockedAirMultiplier: 2.5, eqBlockDelay: 2 },
    spot: { start: { gpu: 0.85, mcu: 0.85 }, mean: 0.85, vol: 0.16, revert: 0.3, min: 0.4, max: 1.6, rmaRepFactor: 0.5 },
    lta: { chance: 0.4, tranches: 3, qtyFactor: 0.6, priceFactor: 0.97, completeBonus: 3 },
    initial: {
      sites: { TW: { adv: 800, mature: 5000 }, KR: { adv: 0, mature: 0 }, US: { adv: 0, mature: 0 },
        JP: { adv: 0, mature: 0 }, DE: { adv: 0, mature: 0 }, IN: { adv: 0, mature: 0 } },
      cowos: 12000, stdPkg: 8e6, testHours: 10000,
      rawWafers: 5000, resist: 6000, hbm: 13000,
      coverage: { gpu: { N7: 0, N5: 800, N3: 0 }, mcu: 9000 },
      reputation: 60,
      wip: [
        { product: 'gpu', site: 'TW', node: 'N5', arch: 'mono', wafers: 300 },
        { product: 'mcu', site: 'TW', node: 'M28', arch: 'mono', wafers: 3000 }
      ]
    },
    demandNoise: { gpu: 0.5, mcu: 0.4 },
    surpriseEarlyCost: 0.5, // a surprise handled on the factory floor before the quarter ends costs half
    // Difficulty: starting cash, demand swings and how hard crises hit (normal = the classic game)
    difficulty: {
      easy: { cash: 1.25, noise: 0.6, crisis: 0.6 },
      normal: { cash: 1, noise: 1, crisis: 1 },
      hard: { cash: 0.9, noise: 1.4, crisis: 1.4 }
    },
    forecast: { errPerQuarter: 0.12, horizon: 2 },
    rival: { n3From: 5, n3To: 8, behindDemand: 0.85, behindPrice: 0.92, aheadDemand: 1.12, aheadPrice: 1.06,
      priceWars: 2, priceWarFrom: 5, priceWarPrice: 0.9, priceWarSpot: 0.85 },
    euvQueue: { perExtraQuarter: 2, maxExtra: 2 },
    grades: [['S', 2600], ['A', 2000], ['B', 1500], ['C', 1000], ['D', -Infinity]]
  };

  /* Scenario definitions; titles/descriptions/coach tips live in i18n ('scn.<id>.*'). */
  const STANDARD_DECK = ['cowosCrunch', 'exportBlock', 'earthquake', 'resistShortage', 'aiBoom'];
  const SCENARIOS = {
    standard: { seed: null, deck: 'shuffleStandard' },
    tutorial: { seed: 20240101, deck: ['none', 'resistShortage', 'aiBoom', 'earthquake', 'cowosCrunch'], startCash: 800e6, coach: true },
    aiBoom: { seed: 2023, deck: ['aiBoom', 'cowosCrunch', 'aiBoom', 'resistShortage', 'exportBlock:l3'], gpuDemandGrowth: 0.1 },
    geoStorm: { seed: 8817, deck: ['exportBlock:l2', 'typhoon', 'earthquake', 'exportBlock:eq', 'exportBlock:l2'], startCash: 700e6 },
    // Subsidy race: Japan, Germany, India (and the US) pay more of a new fab; MCU demand grows
    chipsAct: { seed: 4401, deck: ['exportBlock:l2', 'euEnergy', 'earthquake', 'monsoonGrid', 'resistShortage'], subsidyBonus: 0.1, mcuDemandGrowth: 0.06 },
    // 2024 AI server rush: custom ASIC contracts every quarter, and the BMC shortage stalls servers twice
    aiServer: { seed: 2024, deck: ['aiBoom', 'bmcCrunch', 'cowosCrunch', 'bmcCrunch', 'exportBlock:l3'], gpuDemandGrowth: 0.08, asicChance: 0.75 },
    // 2021 car-chip shortage: MCU demand and prices soar, then the 2023 correction arrives
    autoShortage: { seed: 2021, deck: ['resistShortage', 'earthquake', 'typhoon', 'exportBlock:l2', 'autoCorrection'],
      mcuDemandGrowth: 0.12, mcuPriceMult: 1.2, gpuDemandGrowth: 0.03 },
    marketLinked: { seed: null, deck: 'shuffleStandard', needsMarketData: true },
    // Same seed for everyone on a given day; the UI passes the YYYYMMDD seed
    daily: { seed: null, deck: 'shuffleStandard' }
  };

  const LIMIT_KEYS = ['capacity', 'blueprints', 'wafers', 'resist'];
  /** Caps on cowork bonuses (absolute yield points, capacity fractions). */
  const COWORK_MAX = { yield: 0.03, capacity: 0.05, cowos: 0.05, pkgYield: 0.02, hbm: 0.04, test: 0.08, yieldKR: 0.025, yieldUS: 0.025,
    maskYield: 0.01, maskLife: 0.1, hbmFab: 0.05, hbmPrice: 0.05, patrol: 0.015 };

  const ASIC_CUSTOMERS = ['Hyperscaler Alpha', 'Cloud Cirrus', 'Social Graph Labs', 'Search Nimbus'];
  const BMC_CUSTOMERS = ['Server ODM Taipei', 'Rack Integrator Co.', 'Cloud Board Works'];
  const CUSTOMERS = {
    gpu: ['Hyperscaler Alpha', 'AI Lab Borealis', 'Cloud Cirrus', 'Sovereign AI Delta', 'Model Forge Inc.'],
    mcu: ['EU Tier-1 Supplier', 'JP Auto OEM', 'US EV Maker', 'KR Tier-1 Supplier', 'Industrial Drives Co.']
  };

  /* ---------- formatting (language-neutral) ---------- */
  function fmtMoney(v) {
    const sign = v < 0 ? '−' : '';
    const a = Math.abs(v);
    if (a >= 1e9) return sign + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return sign + '$' + (a / 1e3).toFixed(1) + 'K';
    if (a > 0 && a < 100) return sign + '$' + a.toFixed(2);
    return sign + '$' + a.toFixed(0);
  }
  function fmtCount(n) {
    const sign = n < 0 ? '−' : '';
    const a = Math.abs(n);
    if (a >= 1e6) return sign + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e4) return sign + (a / 1e3).toFixed(1) + 'K';
    return sign + Math.round(a).toLocaleString('en-US');
  }
  const tr = (key) => ({ t: key });

  /* ---------- seeded RNG (mulberry32; state lives in the game state) ---------- */
  function nextRandom(state) {
    state.rng = (state.rng + 0x6D2B79F5) | 0;
    let t = state.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function randInt(state, lo, hi) { return lo + Math.floor(nextRandom(state) * (hi - lo + 1)); }
  function pick(state, arr) { return arr[Math.floor(nextRandom(state) * arr.length)]; }
  function shuffle(state, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom(state) * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* ---------- utilities ---------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function clampInt(v, lo, hi) {
    let n = Math.floor(Number(v));
    if (!Number.isFinite(n)) n = lo;
    return clamp(n, lo, hi);
  }
  function emptyLot() { return { good: 0, bad: 0, vm: 1 }; }
  function lotTotal(lot) { return lot.good + lot.bad; }
  /** Merge src into dst, keeping a unit-weighted value multiplier. */
  function addLot(dst, src) {
    const a = lotTotal(dst);
    const b = src.good + src.bad;
    if (b <= 0) return;
    dst.vm = (dst.vm * a + (src.vm == null ? 1 : src.vm) * b) / (a + b);
    dst.good += src.good;
    dst.bad += src.bad;
  }
  /** Remove up to n units, keeping the good/bad mix proportional. */
  function takeFromLot(lot, n) {
    const total = lotTotal(lot);
    n = Math.min(Math.max(0, Math.floor(n)), total);
    if (n <= 0) return { good: 0, bad: 0, vm: lot.vm };
    const bad = Math.min(lot.bad, Math.round(lot.bad * n / total));
    const good = Math.min(lot.good, n - bad);
    lot.good -= good;
    lot.bad -= bad;
    if (lotTotal(lot) === 0) { const vm = lot.vm; lot.vm = 1; return { good, bad, vm }; }
    return { good, bad, vm: lot.vm };
  }

  /* ---------- crisis events ---------- */
  const EVENTS = {
    aiBoom: {
      duration: 2,
      apply: (m, ev) => {
        const c = choiceOf(ev);
        m.gpuDemand *= 3; m.gpuPrice *= c === 'priceUp' ? 1.4 : 1.25; m.cowosFactor *= c === 'rush' ? 0.95 : 0.7; m.spotMult.gpu *= 1.3;
      }
    },
    cowosCrunch: {
      duration: 2,
      apply: (m, ev) => {
        const c = choiceOf(ev);
        m.cowosFactor *= c === 'reserve' ? 0.85 : c === 'outsource' ? 0.9 : 0.6;
        if (c === 'outsource') m.gpuPkgExtra += 500;
      }
    },
    exportBlock: {
      duration: 2,
      setup: (state, param) => ({ leg: param || pick(state, ['l1', 'l2', 'l3', 'l4', 'eq']) }),
      apply: (m, ev, q) => {
        const c = choiceOf(ev);
        if (c === 'transship' || (c === 'license' && q > ev.startQuarter)) return;
        m.blockedLegs.push(ev.data.leg);
      }
    },
    earthquake: {
      duration: 2, yieldEvent: true,
      onStart: (state, ev, log) => {
        let scrapped = 0;
        state.fab.wip.forEach((w) => {
          if (w.site !== 'TW') return;
          const s = Math.round(w.wafers * 0.1);
          w.wafers -= s;
          scrapped += s;
        });
        if (scrapped > 0) log('bad', 'log.quakeScrap', { n: fmtCount(scrapped) });
      },
      apply: (m, ev, q) => { if (!ev.repaired) m.twYieldPenalty += (q === ev.startQuarter ? 0.15 : 0.06) * (choiceOf(ev) === 'overtime' ? 0.3 : 1); }
    },
    resistShortage: {
      duration: 2, yieldEvent: true,
      apply: (m, ev) => {
        const c = choiceOf(ev);
        m.resistPriceMult *= c === 'altSupplier' ? 1.6 : 3;
        if (c !== 'spotBuy') m.resistMaxOrder = Math.min(m.resistMaxOrder, c === 'altSupplier' ? 6000 : 2000);
        if (!ev.repaired) m.globalYieldPenalty += c === 'spotBuy' ? 0.04 : 0.08;
      }
    },
    autoCorrection: {
      duration: 2,
      apply: (m, ev) => {
        const d = choiceOf(ev) === 'discount';
        m.mcuDemand *= d ? 0.8 : 0.5; m.mcuPrice *= d ? 0.75 : 0.85; m.spotMult.mcu *= 0.7;
      }
    },
    bmcCrunch: {
      duration: 2,
      apply: (m, ev) => {
        if (choiceOf(ev) === 'rush') m.siteCap.TW = (m.siteCap.TW || 1) * 0.8;
        else m.gpuDemand *= 0.85;
        m.bmcDemand *= 2; m.bmcPrice *= 1.5;
      }
    },
    euEnergy: {
      duration: 2,
      apply: (m, ev) => {
        const h = choiceOf(ev) === 'hedge';
        m.siteCost.DE = (m.siteCost.DE || 1) * (h ? 1.15 : 1.5);
        if (!h) m.siteCost.TW = (m.siteCost.TW || 1) * 1.05;
      }
    },
    monsoonGrid: {
      duration: 1,
      apply: (m, ev) => { m.siteCap.IN = (m.siteCap.IN || 1) * (choiceOf(ev) === 'generators' ? 0.85 : 0.5); }
    },
    typhoon: {
      duration: 1,
      onStart: (state, ev, log) => {
        let delayed = 0;
        state.transit.forEach((t) => { if (t.mode === 'sea') { t.arriveQuarter += 1; delayed++; } });
        if (delayed > 0) log('warn', 'log.typhoonDelay', { n: delayed });
      },
      apply: (m) => { m.seaExtraDelay += 1; }
    }
  };

  /** Older saves predate the mature-node sites: add the missing fields in place. */
  function ensureState(state) {
    MATURE_SITES.forEach((k) => { if (!state.sites[k]) state.sites[k] = { adv: 0, mature: 0 }; });
    if (state.capacity.testHoursIN == null) state.capacity.testHoursIN = 0;
    if (state.capacity.stdPkgIN == null) state.capacity.stdPkgIN = 0;
    if (!state.siteRamp) state.siteRamp = { IN: CONFIG.sites.IN.rampD0 };
    if (state.unlocked.npo == null) { state.unlocked.npo = false; state.unlocked.cpo = false; }
    if (!state.optics) state.optics = 'none';
    if (state.lastGpuDelivered == null) state.lastGpuDelivered = 0;
    if (!state.difficulty) state.difficulty = 'normal';
    return state;
  }

  /** Price of one tool or fab module after subsidies (scenario bonus adds to subsidised items). */
  function equipCost(state, type) {
    const E = CONFIG.equipment[type];
    const scn = SCENARIOS[state.scenarioId] || SCENARIOS.standard;
    const sub = E.subsidy ? Math.min(0.8, E.subsidy + (scn.subsidyBonus || 0)) : 0;
    return E.cost * (1 - sub);
  }

  /**
   * Crisis responses. The player picks one in the first quarter of a crisis; 'accept' (do nothing extra) is the
   * default. cost is paid once on choosing; the event's apply() reads ev.choice; onChoose runs one-time effects.
   */
  const CRISIS_CHOICES = {
    earthquake: {
      overtime: { cost: 25e6 },                       // crews work round the clock: yield loss −70%
      partner: { cost: 30e6, onChoose: (state, ev, log) => {   // buy finished GPU dies from a partner foundry
        const vm = CONFIG.nodes[state.gpuNode].valueMult;
        addLot(state.packaging.queue.gpu, { good: 5000, bad: 0, vm });
        log('info', 'log.choice.partner', { n: fmtCount(5000) });
      } },
      accept: {}
    },
    exportBlock: {
      license: { cost: 5e6 },                        // the route reopens after one quarter
      transship: { cost: 10e6, onChoose: (state, ev, log, pay, preview) => {   // open now, 25% chance of being caught
        // the projection shows the expected fine; the real roll happens only when the quarter is played
        if (preview) { pay(0.25 * 40e6); return; }
        if (nextRandom(state) < 0.25) {
          ev.caught = true;
          pay(40e6);
          state.reputation -= 5;
          log('bad', 'log.choice.caught', { fine: fmtMoney(40e6) });
        }
      } },
      accept: {}
    },
    resistShortage: {
      spotBuy: { cost: 12e6 },                        // no order cap, yield loss halved
      altSupplier: { cost: 6e6 },                    // price ×1.6 instead of ×3, cap 6,000
      accept: {}
    },
    cowosCrunch: {
      reserve: { cost: 25e6 },                        // keep 85% of capacity instead of 60%
      outsource: {},                                  // 90% capacity, +$500 per GPU package at an OSAT
      accept: {}
    },
    aiBoom: {
      rush: { cost: 40e6 },                           // keep 95% of your CoWoS allocation instead of 70%
      priceUp: { onChoose: (state, ev, log) => { state.reputation -= 4; log('warn', 'log.choice.priceUp', {}); } },
      accept: {}
    },
    autoCorrection: {
      discount: {},                                   // orders −20% instead of −50%, prices −25% instead of −15%
      accept: {}
    },
    typhoon: {
      airlift: { cost: 8e6, onChoose: (state, ev, log) => {   // fly the cargo stuck at sea
        let n = 0;
        state.transit.forEach((t) => { if (t.mode === 'sea' && t.arriveQuarter > ev.startQuarter) { t.arriveQuarter = ev.startQuarter; n++; } });
        log('info', 'log.choice.airlift', { n });
      } },
      accept: {}
    },
    euEnergy: { hedge: { cost: 10e6 }, accept: {} },  // Dresden ×1.15 instead of ×1.5
    monsoonGrid: { generators: { cost: 6e6 }, accept: {} },   // India runs at 85% instead of 50%
    bmcCrunch: {
      rush: { onChoose: (state, ev, log) => { state.reputation += 4; log('good', 'log.choice.bmcRush', {}); } },  // Taiwan 28nm −30%, GPU demand unharmed
      accept: {}
    }
  };
  const choiceOf = (ev) => ev.choice || 'accept';

  /**
   * Mid-quarter surprises: while the quarter plays out, something happens that needs an answer within seconds.
   * The first option is the active one, the last is the default when time runs out. Drawn from a separate seeded
   * stream, so they never change the main game's random numbers. apply(m, state, log, pay) runs inside the quarter.
   */
  const SURPRISES = {
    toolDown: {
      options: {
        dispatch: { cost: 6e6 },
        wait: { apply: (m) => { m.siteCap.TW = (m.siteCap.TW || 1) * 0.85; m.gpuCapTW = 0.85; } }
      }
    },
    hbmTruck: {
      options: {
        expedite: { cost: 4e6 },
        wait: { apply: (m) => { m.hbmDelay = 0.2; } }
      }
    },
    cpExcursion: {
      options: {
        hold: { cost: 3e6 },
        ship: { apply: (m) => { m.globalYieldPenalty += 0.03; } }
      }
    },
    pullIn: {
      options: {
        accept: { cost: 3e6, apply: (m, state, log) => { state.reputation += 2; log('good', 'log.sp.pullIn', {}); } },
        decline: { apply: (m, state) => { state.reputation -= 1; } }
      }
    },
    powerDip: {
      options: {
        ups: { cost: 5e6 },
        ride: { apply: (m) => { m.twYieldPenalty += 0.04; } }
      }
    }
  };
  const SURPRISE_IDS = Object.keys(SURPRISES);
  const SURPRISE_FLOOR = {
    toolDown: { fac: 'fabTW', kind: 'euv' }, powerDip: { fac: 'fabTW', kind: 'furnace' }, cpExcursion: { fac: 'test', kind: 'probe' },
    hbmTruck: { fac: 'pkg', kind: 'dry' }, pullIn: { fac: 'test', kind: 'ft' }
  };
  /** The surprise (if any) that will interrupt this quarter: { id, options, def } or null. */
  function pendingSurprise(state) {
    const q = state.quarter;
    if (q < 2 || q >= CONFIG.totalQuarters) return null;
    const r = sideRng((state.seed ^ (q * 0x51ED27)) >>> 0);
    if (r() >= 0.35) return null;
    const id = SURPRISE_IDS[Math.floor(r() * SURPRISE_IDS.length)];
    const options = Object.keys(SURPRISES[id].options);
    return { id, options, def: options[options.length - 1] };
  }

  /** Options for a crisis that is waiting for the player's response this quarter (null if none). */
  function pendingCrisis(state) {
    const ev = state.activeEvents.find((e) => e.startQuarter === state.quarter && e.choice == null && CRISIS_CHOICES[e.id]);
    return ev ? { ev, options: Object.keys(CRISIS_CHOICES[ev.id]) } : null;
  }

  /**
   * Play the rest of a pending crisis once per response on copies of the game: this quarter with `decisions`, later
   * quarters repeating them (one-shot inputs cleared, new offers declined). Dice rolls count at their expected value.
   * Returns { option: { net, rep, firstNet } } where net is the change in cash minus loans by the crisis's last quarter.
   */
  function crisisOutlook(state, decisions) {
    const pc = pendingCrisis(state);
    if (!pc) return null;
    const out = {};
    pc.options.forEach((k) => {
      const s = cloneState(state);
      const first = JSON.parse(JSON.stringify(decisions));
      first.crisisChoice = k;
      const later = JSON.parse(JSON.stringify(first));
      ONE_SHOT_KEYS.forEach((x) => { later[x] = 0; });
      later.acceptOrders = [];
      later.rdProject = 'none';
      const start = s.cash - s.loan;
      const rep0 = s.reputation;
      let firstNet = null;
      while (!s.gameOver && s.quarter <= pc.ev.endQuarter) {
        const r = resolveQuarter(s, firstNet === null ? first : later, { expected: true });
        if (firstNet === null) firstNet = r.profit;
      }
      out[k] = { net: s.cash - s.loan - start, rep: s.reputation - rep0, firstNet: firstNet || 0, to: pc.ev.endQuarter };
    });
    return out;
  }

  function getModifiers(state, q) {
    ensureState(state);
    const scn = SCENARIOS[state.scenarioId] || SCENARIOS.standard;
    const growth = scn.gpuDemandGrowth != null ? scn.gpuDemandGrowth : CONFIG.gpuDemandGrowth;
    const m = {
      cowosFactor: 1, twYieldPenalty: 0, globalYieldPenalty: 0,
      resistPriceMult: 1, resistMaxOrder: 1e12, blockedLegs: [], seaExtraDelay: 0,
      gpuDemand: 1 + growth * (q - 1), gpuPrice: 1,
      mcuDemand: 1 + (scn.mcuDemandGrowth || 0) * (q - 1), mcuPrice: scn.mcuPriceMult || 1,
      spotMult: { gpu: 1, mcu: 1 }, siteCost: {}, siteCap: {}, bmcDemand: 1, bmcPrice: 1, gpuPkgExtra: 0, gpuCapTW: 1, hbmDelay: 0
    };
    const md = state.marketData && state.marketData.quarters && state.marketData.quarters[q - 1];
    if (md) {
      if (md.gpuDemand) m.gpuDemand *= md.gpuDemand;
      if (md.mcuDemand) m.mcuDemand *= md.mcuDemand;
    }
    const dp = state.demandPath && state.demandPath[q - 1];
    if (dp) { m.gpuDemand *= dp.gpu; m.mcuDemand *= dp.mcu; }
    const rv = rivalStatus(state, q);
    if (rv) {
      const R = CONFIG.rival;
      if (rv.gap < 0) { m.gpuDemand *= R.behindDemand; m.gpuPrice *= R.behindPrice; }
      if (rv.gap > 0) { m.gpuDemand *= R.aheadDemand; m.gpuPrice *= R.aheadPrice; }
      if (rv.priceWar) { m.gpuPrice *= R.priceWarPrice; m.spotMult.gpu *= R.priceWarSpot; }
    }
    state.activeEvents.forEach((ev) => {
      if (q >= ev.startQuarter && q <= ev.endQuarter) EVENTS[ev.id].apply(m, ev, q);
    });
    // difficulty: crises hit softer (easy) or harder (hard); normal leaves every number untouched
    const k = (CONFIG.difficulty[state.difficulty] || CONFIG.difficulty.normal).crisis;
    if (k !== 1) {
      m.twYieldPenalty *= k;
      m.globalYieldPenalty *= k;
      if (m.cowosFactor < 1) m.cowosFactor = Math.max(0.1, 1 - (1 - m.cowosFactor) * k);
      if (m.resistPriceMult > 1) m.resistPriceMult = 1 + (m.resistPriceMult - 1) * k;
      if (m.resistMaxOrder < 1e12) m.resistMaxOrder = Math.round(m.resistMaxOrder / k);
    }
    const R = CONFIG.regions;
    if (state.sites.JP.mature > 0) {
      if (m.resistMaxOrder < 1e12) m.resistMaxOrder *= R.jp.resistCapMult;
      if (m.resistPriceMult > 1) m.resistPriceMult = 1 + (m.resistPriceMult - 1) * R.jp.resistSurgeCut;
    }
    if (state.sites.DE.mature > 0) { m.mcuDemand *= R.de.mcuDemand; m.mcuPrice *= R.de.mcuPrice; }
    return m;
  }

  /** Competing foundry: its node, whether it is ahead (-1) / level (0) / behind (+1 = you lead), price war. */
  function rivalStatus(state, q) {
    if (!state.rival) return null;
    const node = q >= state.rival.n3Quarter ? 'N3' : 'N5';
    const gap = CONFIG.nodes[state.gpuNode].rank - CONFIG.nodes[node].rank;
    return { name: state.rival.name, node, gap: gap < 0 ? -1 : gap > 0 ? 1 : 0, priceWar: state.rival.priceWars.indexOf(q) >= 0, n3Quarter: state.rival.n3Quarter };
  }

  /** Separate deterministic stream so market noise does not disturb the main game RNG. */
  function sideRng(seed) {
    let a = (seed ^ 0x9E3779B9) | 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initMarket(state) {
    const r = sideRng(state.seed);
    const nk = (CONFIG.difficulty[state.difficulty] || CONFIG.difficulty.normal).noise;
    const N = { gpu: CONFIG.demandNoise.gpu * nk, mcu: CONFIG.demandNoise.mcu * nk };
    const T = CONFIG.totalQuarters + CONFIG.forecast.horizon;
    state.demandPath = [];
    state.forecastNoise = [];
    for (let i = 0; i < T; i++) {
      state.demandPath.push({ gpu: 1 + (r() - 0.5) * N.gpu, mcu: 1 + (r() - 0.5) * N.mcu });
      state.forecastNoise.push({ gpu: r() - 0.5, mcu: r() - 0.5 });
    }
    const R = CONFIG.rival;
    const wars = [];
    while (wars.length < R.priceWars) {
      const q = R.priceWarFrom + Math.floor(r() * (CONFIG.totalQuarters - R.priceWarFrom + 1));
      if (wars.indexOf(q) < 0) wars.push(q);
    }
    state.rival = { name: 'Rival Foundry', n3Quarter: R.n3From + Math.floor(r() * (R.n3To - R.n3From + 1)), priceWars: wars.sort((a, b) => a - b) };
    state.euvOrdered = 0;
  }

  /**
   * Demand forecast for quarter q as a range of expected order units. Known modifiers (active events,
   * the rival, growth) are included; crises not yet announced are not. The error widens with horizon.
   */
  function forecast(state, q) {
    if (q > CONFIG.totalQuarters) return null;
    const m = getModifiers(state, q);
    const repF = 0.6 + (state.reputation / 100) * 0.8;
    const h = Math.max(1, q - state.quarter);
    const err = CONFIG.forecast.errPerQuarter * h;
    const out = { quarter: q, horizon: h };
    PRODUCTS.forEach((p) => {
      const D = CONFIG.products[p].demand;
      const offers = (D.offers[0] + D.offers[1]) / 2;
      const expected = offers * (D.qtyMin + D.qtyRange / 2) * (p === 'gpu' ? m.gpuDemand : m.mcuDemand) * repF;
      const fn = state.forecastNoise ? state.forecastNoise[q - 1][p] : 0;
      const est = expected * (1 + fn * 2 * err);
      out[p] = { lo: est * (1 - err), hi: est * (1 + err), est };
    });
    return out;
  }

  /** Quarters until a tool ordered now is installed (lead + export block + global EUV queue). */
  function equipLead(state, type, m) {
    const E = CONFIG.equipment[type];
    let d = E.lead + (E.viaLeg && m.blockedLegs.indexOf('eq') >= 0 ? CONFIG.logistics.eqBlockDelay : 0);
    if (type === 'euv') d += Math.min(CONFIG.euvQueue.maxExtra, Math.floor((state.euvOrdered || 0) / CONFIG.euvQueue.perExtraQuarter));
    return d;
  }

  function hasYieldPenalty(m) { return m.twYieldPenalty > 0 || m.globalYieldPenalty > 0; }

  function triggerEvent(state, startQ, log) {
    let entry = state.eventDeck.length ? state.eventDeck.shift() : pick(state, STANDARD_DECK);
    if (entry === 'none') return null;
    const parts = entry.split(':');
    const id = parts[0];
    const def = EVENTS[id];
    const ev = {
      id, startQuarter: startQ, endQuarter: startQ + def.duration - 1,
      data: def.setup ? def.setup(state, parts[1]) : {}, repaired: false
    };
    state.activeEvents.push(ev);
    log('event', 'log.crisis', { name: tr('ev.' + id + '.name'), leg: ev.data.leg ? tr('leg.' + ev.data.leg) : '' });
    if (def.onStart) def.onStart(state, ev, log);
    return ev;
  }

  /* ---------- decisions ---------- */
  function testParams(d) {
    const T = CONFIG.test;
    if (d.testMode === 'fast') {
      const cov = clampInt(d.sampleCoverage, 10, 100) / 100;
      return { mode: 'fast', coverage: cov, catchRate: T.fastMaxCatch * cov, timeFactor: T.fastBaseTime + T.fastSlopeTime * cov };
    }
    return { mode: 'strict', coverage: 1, catchRate: T.strictCatch, timeFactor: T.strictTime };
  }

  function normalizeDecisions(d) {
    d = d || {};
    const lm = d.legMode || {};
    const mode = (v) => (v === 'sea' ? 'sea' : 'air');
    const out = {
      gpuNode: NODES.indexOf(d.gpuNode) >= 0 ? d.gpuNode : 'N5',
      gpuArch: d.gpuArch === 'chiplet' ? 'chiplet' : 'mono',
      rdProject: ['n3', 'chiplet', 'cowosL', 'hybrid', 'npo', 'cpo'].indexOf(d.rdProject) >= 0 ? d.rdProject : 'none',
      optics: ['npo', 'cpo'].indexOf(d.optics) >= 0 ? d.optics : 'none',
      crisisChoice: typeof d.crisisChoice === 'string' ? d.crisisChoice : '',
      surpriseChoice: typeof d.surpriseChoice === 'string' ? d.surpriseChoice : '',
      surpriseEarly: !!d.surpriseEarly,
      pkgTech: ['cowosS', 'cowosR', 'cowosL', 'soic'].indexOf(d.pkgTech) >= 0 ? d.pkgTech : 'cowosS',
      hbmStack: ['mrmuf', 'tcncf', 'hybrid'].indexOf(d.hbmStack) >= 0 ? d.hbmStack : 'mrmuf',
      gpuBlueprints: clampInt(d.gpuBlueprints, 0, 20),
      mcuBlueprints: clampInt(d.mcuBlueprints, 0, 20),
      waferOrder: clampInt(d.waferOrder, 0, 200000),
      resistOrder: clampInt(d.resistOrder, 0, 200000),
      hbmOrder: clampInt(d.hbmOrder, 0, 200000),
      hbmGen: d.hbmGen === 'hbm3e' ? 'hbm3e' : 'hbm3',
      dispatchEngineers: clampInt(d.dispatchEngineers, 0, 1),
      mcuStarts: clampInt(d.mcuStarts, 0, 100000),
      mcuStartsJP: clampInt(d.mcuStartsJP, 0, 100000),
      mcuStartsDE: clampInt(d.mcuStartsDE, 0, 100000),
      mcuStartsIN: clampInt(d.mcuStartsIN, 0, 100000),
      testMode: d.testMode === 'fast' ? 'fast' : 'strict',
      sampleCoverage: clampInt(d.sampleCoverage == null ? 80 : d.sampleCoverage, 10, 100),
      legMode: { l1: mode(lm.l1), l2: mode(lm.l2), l3: mode(lm.l3), l4: mode(lm.l4) },
      borrow: clampInt(d.borrow, 0, 800),
      repay: clampInt(d.repay, 0, 800),
      spotGpu: clampInt(d.spotGpu, 0, 1000000),
      spotMcu: clampInt(d.spotMcu, 0, 100000000),
      acceptOrders: Array.isArray(d.acceptOrders) ? d.acceptOrders.slice() : [],
      // one-quarter bonuses earned by coworking with operators in the first-person fab
      cowork: Object.keys(COWORK_MAX).reduce((o, k) => {
        o[k] = clamp(Number((d.cowork || {})[k]) || 0, 0, COWORK_MAX[k]);
        return o;
      }, {})
    };
    CONFIG.equipmentOrder.forEach((k) => { out[k] = clampInt(d[k], 0, 5); });
    SITES.forEach((s) => { out['gpuStarts' + s] = clampInt(d['gpuStarts' + s], 0, 100000); });
    return out;
  }

  function suggestedDecisions() {
    return normalizeDecisions({
      gpuNode: 'N5', gpuArch: 'mono', rdProject: 'none',
      waferOrder: 3500, resistOrder: 3800, hbmOrder: 11000, hbmGen: 'hbm3',
      gpuStartsTW: 300, mcuStarts: 3000,
      testMode: 'strict', sampleCoverage: 80, legMode: { l1: 'sea', l2: 'air', l3: 'air', l4: 'sea' }
    });
  }

  /** One-shot inputs that reset to 0 after each quarter. */
  const ONE_SHOT_KEYS = ['gpuBlueprints', 'mcuBlueprints', 'dispatchEngineers', 'borrow', 'repay', 'spotGpu', 'spotMcu']
    .concat(CONFIG.equipmentOrder);

  /* ---------- logistics ---------- */
  function legRoute(m, leg, chosen) {
    const L = CONFIG.logistics;
    if (m.blockedLegs.indexOf(leg) >= 0) {
      return { mode: 'air', blocked: true, costMult: L.airMultiplier * L.blockedAirMultiplier, delay: 0 };
    }
    if (chosen === 'sea') return { mode: 'sea', blocked: false, costMult: 1, delay: L.seaDelay + m.seaExtraDelay };
    return { mode: 'air', blocked: false, costMult: L.airMultiplier, delay: 0 };
  }

  function deliverCargo(state, t) {
    const c = t.cargo;
    if (t.leg === 'l1') {
      state.fab.rawWafers += c.wafer;
      state.fab.resist += c.resist;
    } else if (t.leg === 'l4') {
      state.packaging.hbm += c.hbm;
    } else if (t.leg === 'l2') {
      addLot(state.packaging.queue[c.product], c);
    } else if (t.leg === 'l3') {
      addLot(state.market.inventory[c.product], c);
    }
  }

  function ship(state, leg, cargo, route, q) {
    const t = { leg, cargo, mode: route.mode, arriveQuarter: q + route.delay };
    if (route.delay <= 0) deliverCargo(state, t);
    else state.transit.push(t);
  }

  function transitUnits(state, leg) {
    return state.transit.filter((t) => t.leg === leg).reduce((s, t) => {
      const c = t.cargo;
      if (leg === 'l1') return s + c.wafer + c.resist;
      if (leg === 'l4') return s + c.hbm;
      return s + c.good + c.bad;
    }, 0);
  }

  function d0Floor(key) {
    const base = key === 'mcu' ? CONFIG.products.mcu.d0 : CONFIG.nodes[key].d0;
    return base * CONFIG.learning.d0FloorRatio;
  }

  function applyInstall(state, inst, log) {
    const E = CONFIG.equipment[inst.type];
    const n = inst.qty;
    if (E.adv) state.sites[E.site].adv += E.adv * n;
    if (E.mature) state.sites[E.site].mature += E.mature * n;
    if (E.cowos) state.capacity.cowos += E.cowos * n;
    if (E.testHours) state.capacity.testHours += E.testHours * n;
    if (E.stdPkg) state.capacity.stdPkg += E.stdPkg * n;
    if (inst.type === 'osatIN') { state.capacity.testHoursIN += E.testHours * n; state.capacity.stdPkgIN += E.stdPkg * n; }
    if (E.gpuD0Mult) NODES.forEach((k) => { state.d0[k] = Math.max(d0Floor(k), state.d0[k] * Math.pow(E.gpuD0Mult, n)); });
    if (E.mcuD0Mult) state.d0.mcu = Math.max(d0Floor('mcu'), state.d0.mcu * Math.pow(E.mcuD0Mult, n));
    log('good', 'log.installed', { qty: n, equip: tr('eq.' + inst.type) });
  }

  /* ---------- yields ---------- */
  function gpuYield(state, m, site, node, arch) {
    const P = CONFIG.products.gpu;
    const area = P.dieArea * CONFIG.arch[arch || 'mono'].areaFactor;
    const y = Math.exp(-area * state.d0[node] * CONFIG.sites[site].d0Mult);
    const siteBonus = (m.coworkSiteYield && m.coworkSiteYield[site]) || 0;
    return clamp(y - (site === 'TW' ? m.twYieldPenalty : 0) - m.globalYieldPenalty + (m.coworkYield || 0) + siteBonus, 0.05, 0.99);
  }
  function mcuYield(state, m, site) {
    site = site || 'TW';
    const P = CONFIG.products.mcu;
    const ramp = (state.siteRamp && state.siteRamp[site]) || 1;
    const y = Math.min(P.maxYield, Math.exp(-P.dieArea * state.d0.mcu * CONFIG.sites[site].d0Mult * ramp));
    return clamp(y - (site === 'TW' ? m.twYieldPenalty : 0) - m.globalYieldPenalty + (m.coworkYield || 0), 0.05, 0.99);
  }
  function wipYield(state, m, w) {
    return w.product === 'gpu' ? gpuYield(state, m, w.site, w.node, w.arch) : mcuYield(state, m, w.site);
  }
  function gpuPkgYield(state, arch, hbmGen, pkgTech, hbmStack, optics) {
    const tech = CONFIG.pkgTech[pkgTech || 'cowosS'];
    const stack = CONFIG.hbmStack[hbmStack || 'mrmuf'];
    const opt = CONFIG.optics[optics || 'none'];
    const hyb = state.ramp && state.ramp.hybrid && (pkgTech === 'soic' || hbmStack === 'hybrid') ? CONFIG.rampRisk.hybrid[state.ramp.hybrid].yieldAdj : 0;
    const cpo = state.ramp && state.ramp.cpo && optics === 'cpo' ? CONFIG.rampRisk.cpo[state.ramp.cpo].yieldAdj : 0;
    return clamp(state.pkgYield.gpu + CONFIG.arch[arch].pkgYieldAdj + CONFIG.hbm[hbmGen].pkgYieldAdj + tech.yieldAdj + stack.yieldAdj + opt.yieldAdj + hyb + cpo, 0.3, 0.99);
  }
  function loanRate(state) {
    return CONFIG.loan.baseRate + (100 - state.reputation) / 100 * CONFIG.loan.repSpread;
  }
  function spotPrice(state, m, p) {
    return CONFIG.products[p].basePrice * state.spot[p] * m.spotMult[p];
  }

  /* ---------- orders ---------- */
  function pushOrder(state, o) {
    const seq = state.nextOrderSeq++;
    o.seq = seq;
    o.id = 'PO-' + String(seq).padStart(3, '0');
    o.delivered = 0;
    o.revenue = 0;
    o.status = 'offer';
    o.closedQuarter = null;
    state.orders.push(o);
    return o;
  }

  function generateOffers(state) {
    const q = state.quarter;
    const T = CONFIG.totalQuarters;
    const m = getModifiers(state, q);
    const repF = 0.6 + (state.reputation / 100) * 0.8;
    const priceF = 0.92 + (state.reputation / 100) * 0.16;
    const quote = (p, factor) => {
      const P = CONFIG.products[p];
      const priceMult = p === 'gpu' ? m.gpuPrice : m.mcuPrice;
      const raw = P.basePrice * (0.9 + nextRandom(state) * 0.25) * priceMult * priceF * factor;
      return p === 'gpu' ? Math.round(raw / 10) * 10 : Math.round(raw * 100) / 100;
    };
    const qty = (p, factor) => {
      const D = CONFIG.products[p].demand;
      const demandMult = p === 'gpu' ? m.gpuDemand : m.mcuDemand;
      const raw = (D.qtyMin + nextRandom(state) * D.qtyRange) * demandMult * repF * factor;
      return Math.max(D.qtyRound, Math.round(raw / D.qtyRound) * D.qtyRound);
    };
    PRODUCTS.forEach((p) => {
      const D = CONFIG.products[p].demand;
      const n = randInt(state, D.offers[0], D.offers[1]);
      for (let i = 0; i < n; i++) {
        pushOrder(state, {
          product: p, customer: pick(state, CUSTOMERS[p]), qty: qty(p, 1), price: quote(p, 1),
          dueQuarter: Math.min(T, q + randInt(state, 1, 3)), offeredQuarter: q,
          penaltyRate: CONFIG.products[p].penaltyRate, group: null, tranche: 0, tranches: 0
        });
      }
    });
    generateAiOffers(state, m, priceF, repF);
    // Long-term agreement: several tranches at a fixed price
    const L = CONFIG.lta;
    if (q <= T - 2 && nextRandom(state) < L.chance) {
      const p = nextRandom(state) < 0.6 ? 'gpu' : 'mcu';
      const customer = pick(state, CUSTOMERS[p]);
      const price = quote(p, L.priceFactor);
      const trancheQty = qty(p, L.qtyFactor);
      const group = 'LTA-' + q + '-' + p;
      const count = Math.min(L.tranches, T - q);
      for (let k = 1; k <= count; k++) {
        pushOrder(state, {
          product: p, customer, qty: trancheQty, price, dueQuarter: q + k, offeredQuarter: q,
          penaltyRate: CONFIG.products[p].penaltyRate, group, tranche: k, tranches: count
        });
      }
    }
  }

  /** Custom-ASIC contracts and BMC orders (separate random stream per quarter). */
  function generateAiOffers(state, m, priceF, repF) {
    const q = state.quarter;
    const T = CONFIG.totalQuarters;
    const r = sideRng((state.seed ^ (q * 0x2545F491)) >>> 0);
    const scn = SCENARIOS[state.scenarioId] || SCENARIOS.standard;
    const A = CONFIG.asic;
    const chance = scn.asicChance != null ? scn.asicChance : A.chance;
    if (q >= A.from && q <= T - 2 && r() < chance) {
      const customer = ASIC_CUSTOMERS[Math.floor(r() * ASIC_CUSTOMERS.length)];
      const price = Math.round(CONFIG.products.gpu.basePrice * A.priceFactor * (0.95 + r() * 0.1) * priceF / 10) * 10;
      const qty = Math.round((A.qtyMin + r() * A.qtyRange) * repF / 500) * 500;
      const count = Math.min(A.tranches, T - q);
      const group = 'ASIC-' + q;
      for (let k = 1; k <= count; k++) {
        const o = pushOrder(state, {
          product: 'gpu', kind: 'asic', customer, qty, price, dueQuarter: q + k, offeredQuarter: q,
          penaltyRate: A.penaltyRate, group, tranche: k, tranches: count
        });
        // the design fee is paid once, on signing, for the whole contract
        if (k === 1) o.nre = Math.round(qty * count * price * A.nre);
      }
    }
    const B = CONFIG.bmc;
    if (state.lastGpuDelivered > 0 && q < T && r() < Math.min(1, B.chance * m.bmcDemand)) {
      const raw = state.lastGpuDelivered * B.perGpu * m.bmcDemand * (0.8 + r() * 0.4);
      const qty = Math.round(clamp(raw, B.qtyMin, B.qtyMax * m.bmcDemand) / 10000) * 10000;
      const price = Math.round(CONFIG.products.mcu.basePrice * B.priceFactor * m.bmcPrice * (0.9 + r() * 0.25) * priceF * 100) / 100;
      pushOrder(state, {
        product: 'mcu', kind: 'bmc', customer: BMC_CUSTOMERS[Math.floor(r() * BMC_CUSTOMERS.length)], qty, price,
        dueQuarter: Math.min(T, q + 1 + Math.floor(r() * 2)), offeredQuarter: q, penaltyRate: B.penaltyRate, group: null, tranche: 0, tranches: 0
      });
    }
  }

  function settleRma(state, report, log) {
    state.pendingRma.forEach((r) => {
      const P = CONFIG.products[r.product];
      const cost = r.units * r.price * P.rmaMultiplier;
      state.cash -= cost;
      report.costs.rma += cost;
      const hit = Math.min(20, r.units / P.rmaRepDivisor) * (r.spot ? CONFIG.spot.rmaRepFactor : 1);
      state.reputation -= hit;
      log('bad', 'log.rma', {
        customer: r.spot ? tr('ui.spotMarket') : r.customer, units: fmtCount(r.units), product: tr('prod.' + r.product),
        cost: fmtMoney(cost), hit: hit.toFixed(1)
      });
    });
    state.pendingRma = [];
  }

  /* ---------- lifecycle ---------- */
  function newGame(opts) {
    opts = opts || {};
    const scenarioId = SCENARIOS[opts.scenario] ? opts.scenario : 'standard';
    const scn = SCENARIOS[scenarioId];
    let seed = Number(opts.seed) >>> 0;
    if (!seed) seed = scn.seed || ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    const I = CONFIG.initial;
    const difficulty = CONFIG.difficulty[opts.difficulty] ? opts.difficulty : 'normal';
    const state = {
      version: CONFIG.version, scenarioId, seed, rng: seed | 0, quarter: 1, difficulty,
      cash: (scn.startCash || CONFIG.startCash) * CONFIG.difficulty[difficulty].cash, loan: 0, capexTotal: 0,
      reputation: I.reputation, gameOver: false, outcome: null,
      sites: JSON.parse(JSON.stringify(I.sites)),
      capacity: { cowos: I.cowos, stdPkg: I.stdPkg, testHours: I.testHours, testHoursIN: 0, stdPkgIN: 0 },
      siteRamp: { IN: CONFIG.sites.IN.rampD0 },
      d0: { N7: CONFIG.nodes.N7.d0, N5: CONFIG.nodes.N5.d0, N3: CONFIG.nodes.N3.d0, mcu: CONFIG.products.mcu.d0 },
      pkgYield: { gpu: CONFIG.products.gpu.pkgYield, mcu: CONFIG.products.mcu.pkgYield },
      unlocked: { N3: false, chiplet: false, cowosL: false, hybrid: false, npo: false, cpo: false },
      gpuNode: 'N5', gpuArch: 'mono', pkgTech: 'cowosS', hbmStack: 'mrmuf', optics: 'none', lastGpuDelivered: 0,
      fab: {
        rawWafers: I.rawWafers, resist: I.resist,
        coverage: { gpu: Object.assign({}, I.coverage.gpu), mcu: I.coverage.mcu },
        wip: I.wip.map((w) => Object.assign({ doneQuarter: 1 }, w))
      },
      packaging: { hbm: I.hbm, queue: { gpu: emptyLot(), mcu: emptyLot() } },
      testing: { queue: { gpu: emptyLot(), mcu: emptyLot() } },
      market: { inventory: { gpu: emptyLot(), mcu: emptyLot() } },
      spot: Object.assign({}, CONFIG.spot.start),
      marketData: scn.needsMarketData && opts.marketData ? opts.marketData : null,
      transit: [], pendingInstalls: [], pendingRd: [], orders: [], pendingRma: [],
      activeEvents: [], eventDeck: [], log: [], history: [], nextOrderSeq: 1
    };
    if (scn.deck === 'shuffleStandard') state.eventDeck = shuffle(state, STANDARD_DECK);
    else state.eventDeck = scn.deck.slice();
    initMarket(state);
    applyMarketSpot(state, 1);
    state.log.push({ quarter: 1, type: 'info', key: 'log.welcome', params: { seed, scenario: tr('scn.' + scenarioId + '.name') } });
    generateOffers(state);
    return state;
  }

  function applyMarketSpot(state, q) {
    const md = state.marketData && state.marketData.quarters && state.marketData.quarters[q - 1];
    if (!md) return false;
    if (md.gpuSpot) state.spot.gpu = md.gpuSpot;
    if (md.mcuSpot) state.spot.mcu = md.mcuSpot;
    return true;
  }

  function cloneState(state) { return JSON.parse(JSON.stringify(state)); }

  function previewQuarter(state, decisions) {
    const clone = cloneState(state);
    const report = resolveQuarter(clone, decisions, { preview: true });
    return { report, state: clone };
  }

  function roic(state) {
    const last = state.history.slice(-4);
    if (!last.length) return null;
    const op = last.reduce((s, h) => s + h.opProfit, 0) * (4 / last.length);
    const invested = (SCENARIOS[state.scenarioId].startCash || CONFIG.startCash) + state.capexTotal;
    return op / invested;
  }

  function buildOutcome(state, reason) {
    const done = state.orders.filter((o) => o.status === 'done').length;
    const failed = state.orders.filter((o) => o.status === 'failed').length;
    const totalRevenue = state.history.reduce((s, h) => s + h.revenue, 0);
    const netCash = state.cash - state.loan;
    const score = reason === 'bankrupt' ? 0 : Math.round(netCash / 1e6 + state.reputation * 8);
    let grade = 'F';
    if (reason !== 'bankrupt') {
      for (const g of CONFIG.grades) { if (score >= g[1]) { grade = g[0]; break; } }
    }
    return {
      reason, cash: state.cash, loan: state.loan, netCash, reputation: state.reputation, score, grade,
      done, failed, totalRevenue, roic: roic(state), scenarioId: state.scenarioId, seed: state.seed, difficulty: state.difficulty || 'normal'
    };
  }

  /** Utilization, yields and the binding bottleneck of one resolved quarter (for charts and analysis). */
  function quarterMetrics(report) {
    const st = report.stats;
    let started = 0;
    let cap = 0;
    SITES.forEach((k) => { started += st.fab.gpu[k].started; cap += st.fab.gpu[k].capacity; });
    const util = {
      fab: cap > 0 ? started / cap : 0,
      cowos: st.packaging.gpu.capacity > 0 ? st.packaging.gpu.load / st.packaging.gpu.capacity : 0,
      test: st.testing.hoursCap > 0 ? st.testing.hoursNeeded / st.testing.hoursCap : 0
    };
    let bottleneck = null;
    let worst = 1.0001;
    Object.keys(util).forEach((k) => { if (util[k] > worst) { worst = util[k]; bottleneck = k; } });
    if (!bottleneck && st.packaging.gpu.hbmLimited) bottleneck = 'hbm';
    return {
      util, bottleneck, yieldGpu: st.fab.yields.TW, yieldMcu: st.fab.yields.mcu,
      shipped: { gpu: st.testing.gpu.passed, mcu: st.testing.mcu.passed },
      escaped: st.testing.gpu.escaped + st.testing.mcu.escaped,
      completed: st.market.completed, failed: st.market.failed
    };
  }

  /* ---------- the core turn ---------- */
  function resolveQuarter(state, rawDecisions, opts) {
    opts = opts || {};
    if (state.gameOver && !opts.preview) throw new Error('Game is over');
    const C = CONFIG;
    const q = state.quarter;
    ensureState(state);
    const d = normalizeDecisions(rawDecisions);
    const tp = testParams(d);
    const report = {
      quarter: q, cashStart: state.cash, revenue: 0,
      costs: { design: 0, rd: 0, materials: 0, logistics: 0, equipment: 0, fab: 0, packaging: 0, testing: 0, engineers: 0, crisis: 0, rma: 0, penalties: 0, holding: 0, opex: 0, interest: 0 },
      notes: [], stats: {}, flows: { bp: 0, l1: 0, eq: 0, l2: 0, pkg: 0, l3: 0, l4: 0 }, routes: {}, event: null
    };
    const log = (type, key, params) => {
      const e = { quarter: q, type, key, params: params || {} };
      state.log.push(e);
      report.notes.push(e);
    };
    const pay = (cat, amount) => { if (amount > 0) { state.cash -= amount; report.costs[cat] += amount; } };

    // 1. Offers
    const accepted = new Set(d.acceptOrders);
    state.orders.forEach((o) => {
      if (o.status !== 'offer') return;
      if (accepted.has(o.id)) {
        o.status = 'active';
        if (o.nre) {
          state.cash += o.nre;
          report.revenue += o.nre;
          log('good', 'log.nre', { id: o.id, customer: o.customer, nre: fmtMoney(o.nre) });
        }
        log('info', 'log.signed', {
          id: o.id, qty: fmtCount(o.qty), product: tr('prod.' + o.product), customer: o.customer,
          price: fmtMoney(o.price), due: o.dueQuarter
        });
      } else {
        o.status = 'declined';
        o.closedQuarter = q;
      }
    });

    // 2. Finance
    if (d.borrow > 0) {
      const amt = Math.min(d.borrow * 1e6, C.loan.maxBalance - state.loan);
      if (amt > 0) {
        state.loan += amt;
        state.cash += amt;
        log('info', 'log.loanBorrow', { amt: fmtMoney(amt), rate: (loanRate(state) * 100).toFixed(1) });
      }
    }
    if (d.repay > 0) {
      const amt = Math.min(d.repay * 1e6, state.loan, Math.max(0, state.cash));
      if (amt > 0) {
        state.loan -= amt;
        state.cash -= amt;
        log('info', 'log.loanRepay', { amt: fmtMoney(amt) });
      }
    }

    // 3. Field engineers repair yield crises (applies this quarter onward)
    if (d.dispatchEngineers > 0) {
      const live = state.activeEvents.filter((ev) => EVENTS[ev.id].yieldEvent && !ev.repaired && q >= ev.startQuarter && q <= ev.endQuarter);
      if (live.length) {
        pay('engineers', C.engineers.cost);
        live.forEach((ev) => { ev.repaired = true; });
        log('good', 'log.engineers', { cost: fmtMoney(C.engineers.cost) });
      }
    }
    // 3b. Crisis response chosen this quarter (one per new crisis; 'accept' if none chosen)
    const pc = pendingCrisis(state);
    if (pc) {
      const ev = pc.ev;
      const key = pc.options.indexOf(d.crisisChoice) >= 0 ? d.crisisChoice : 'accept';
      const opt = CRISIS_CHOICES[ev.id][key];
      ev.choice = key;
      if (opt.cost) pay('crisis', opt.cost);
      if (key !== 'accept') log('info', 'log.choice', { crisis: tr('ev.' + ev.id + '.name'), choice: tr('ch.' + ev.id + '.' + key), cost: fmtMoney(opt.cost || 0) });
      if (opt.onChoose) opt.onChoose(state, ev, log, (v) => pay('crisis', v), !!(opts.preview || opts.expected));
    }
    const m = getModifiers(state, q);
    // 3c. Mid-quarter surprise (default option when the player did not answer)
    // surprises are unforeseen: projections and outlooks never include them
    const sp = opts.preview || opts.expected ? null : pendingSurprise(state);
    if (sp) {
      const key = sp.options.indexOf(d.surpriseChoice) >= 0 ? d.surpriseChoice : sp.def;
      const opt = SURPRISES[sp.id].options[key];
      const early = d.surpriseEarly && sp.options.indexOf(d.surpriseChoice) >= 0;
      if (opt.cost) pay('crisis', opt.cost * (early ? CONFIG.surpriseEarlyCost : 1));
      if (opt.apply) opt.apply(m, state, log);
      log(key === sp.def ? 'warn' : 'info', early ? 'log.spEarly' : 'log.sp', { what: tr('sp.' + sp.id + '.t'), choice: tr('sp.' + sp.id + '.' + key) });
      report.surprise = { id: sp.id, choice: key, early };
    }
    m.coworkYield = d.cowork.yield + d.cowork.maskYield + d.cowork.patrol;
    m.coworkSiteYield = { KR: d.cowork.yieldKR, US: d.cowork.yieldUS };
    m.cowosFactor *= 1 + d.cowork.cowos;

    // 4. Field returns
    settleRma(state, report, log);

    // 5. Arrivals, installs, R&D completions
    state.transit = state.transit.filter((t) => {
      if (t.arriveQuarter <= q) { deliverCargo(state, t); return false; }
      return true;
    });
    state.pendingInstalls = state.pendingInstalls.filter((inst) => {
      if (inst.readyQuarter <= q) { applyInstall(state, inst, log); return false; }
      return true;
    });
    state.pendingRd = state.pendingRd.filter((r) => {
      if (r.readyQuarter <= q) {
        state.unlocked[C.rdUnlock[r.project]] = true;
        log('good', 'log.rdDone', { project: tr('rd.' + r.project) });
        const risk = C.rampRisk[r.project];
        if (risk) {
          const x = nextRandom(state);
          const w = risk.weights;
          const tier = x < w[0] ? 'fast' : x < w[0] + w[1] ? 'normal' : 'slow';
          state.ramp = state.ramp || {};
          state.ramp[r.project] = tier;
          if (r.project === 'n3') state.d0.N3 *= risk[tier].d0Mult;
          log(tier === 'slow' ? 'bad' : tier === 'fast' ? 'good' : 'info', 'log.ramp.' + tier, { project: tr('rd.' + r.project) });
        }
        return false;
      }
      return true;
    });

    // 6. Start R&D
    if (d.rdProject !== 'none') {
      const key = C.rdUnlock[d.rdProject];
      const busy = state.pendingRd.some((r) => r.project === d.rdProject);
      if (!state.unlocked[key] && !busy) {
        const R = C.rd[d.rdProject];
        pay('rd', R.cost);
        state.pendingRd.push({ project: d.rdProject, readyQuarter: q + R.lead });
        log('info', 'log.rdStarted', { project: tr('rd.' + d.rdProject), cost: fmtMoney(R.cost), q: q + R.lead });
      }
    }

    // 7. Process node & architecture
    const node = (d.gpuNode === 'N3' && !state.unlocked.N3) ? state.gpuNode : d.gpuNode;
    const arch = (d.gpuArch === 'chiplet' && !state.unlocked.chiplet) ? 'mono' : d.gpuArch;
    if (node !== state.gpuNode || arch !== state.gpuArch) {
      log('info', 'log.nodeSwitch', { node: tr('node.' + node), arch: tr('arch.' + arch) });
    }
    state.gpuNode = node;
    state.gpuArch = arch;
    // packaging route (falls back to the defaults while a route is still locked)
    const techKey = C.pkgTech[d.pkgTech].unlock && !state.unlocked[C.pkgTech[d.pkgTech].unlock] ? 'cowosS' : d.pkgTech;
    const stackKey = C.hbmStack[d.hbmStack].unlock && !state.unlocked[C.hbmStack[d.hbmStack].unlock] ? 'mrmuf' : d.hbmStack;
    if (techKey !== (state.pkgTech || 'cowosS') || stackKey !== (state.hbmStack || 'mrmuf')) {
      log('info', 'log.pkgSwitch', { tech: tr('pkgt.' + techKey), stack: tr('hbms.' + stackKey) });
    }
    state.pkgTech = techKey;
    state.hbmStack = stackKey;
    const opticsKey = C.optics[d.optics].unlock && !state.unlocked[C.optics[d.optics].unlock] ? 'none' : d.optics;
    if (opticsKey !== state.optics) log('info', 'log.opticsSwitch', { optics: tr('optics.' + opticsKey) });
    state.optics = opticsKey;
    const optics = C.optics[opticsKey];
    const tech = C.pkgTech[techKey];
    const stack = C.hbmStack[stackKey];

    // 8. Design / EDA blueprints
    if (d.gpuBlueprints > 0) {
      const P = C.products.gpu;
      pay('design', d.gpuBlueprints * P.blueprintCost);
      state.fab.coverage.gpu[node] += d.gpuBlueprints * P.blueprintCoverage;
      log('info', 'log.blueprints', { n: d.gpuBlueprints, product: tr('prod.gpu'), node: tr('node.' + node), cov: fmtCount(d.gpuBlueprints * P.blueprintCoverage) });
    }
    if (d.mcuBlueprints > 0) {
      const P = C.products.mcu;
      pay('design', d.mcuBlueprints * P.blueprintCost);
      state.fab.coverage.mcu += d.mcuBlueprints * P.blueprintCoverage;
      log('info', 'log.blueprints', { n: d.mcuBlueprints, product: tr('prod.mcu'), node: tr('node.M28'), cov: fmtCount(d.mcuBlueprints * P.blueprintCoverage) });
    }

    // 9. Materials (wafers + resist via l1, HBM via l4)
    let resistQty = d.resistOrder;
    if (resistQty > m.resistMaxOrder) {
      log('warn', 'log.resistCapped', { cap: fmtCount(m.resistMaxOrder), ordered: fmtCount(resistQty) });
      resistQty = m.resistMaxOrder;
    }
    const F = C.materials.freightSea;
    const r1 = legRoute(m, 'l1', d.legMode.l1);
    report.routes.l1 = r1;
    if (d.waferOrder > 0 || resistQty > 0) {
      pay('materials', d.waferOrder * C.materials.waferPrice + resistQty * C.materials.resistPrice * m.resistPriceMult);
      pay('logistics', (d.waferOrder * F.wafer + resistQty * F.resist) * r1.costMult);
      ship(state, 'l1', { wafer: d.waferOrder, resist: resistQty }, r1, q);
      report.flows.l1 = d.waferOrder + resistQty;
    }
    const r4 = legRoute(m, 'l4', d.legMode.l4);
    report.routes.l4 = r4;
    if (d.hbmOrder > 0) {
      pay('materials', d.hbmOrder * C.materials.hbmPrice * (1 - d.cowork.hbmPrice));
      pay('logistics', d.hbmOrder * F.hbm * r4.costMult);
      ship(state, 'l4', { hbm: d.hbmOrder }, r4, q);
      report.flows.l4 = d.hbmOrder;
    }

    // 10. Equipment and new fab sites
    const eqBlocked = m.blockedLegs.indexOf('eq') >= 0;
    report.routes.eq = { mode: 'air', blocked: eqBlocked };
    const purchased = {};
    C.equipmentOrder.forEach((type) => {
      const n = d[type];
      purchased[type] = n;
      if (n <= 0) return;
      const E = C.equipment[type];
      const cost = n * equipCost(state, type);
      pay('equipment', cost);
      state.capexTotal += cost;
      const delay = equipLead(state, type, m);
      if (type === 'euv') state.euvOrdered = (state.euvOrdered || 0) + n;
      state.pendingInstalls.push({ type, qty: n, readyQuarter: q + delay });
      if (E.viaLeg) report.flows.eq += n;
      log('info', 'log.equipOrdered', {
        n, equip: tr('eq.' + type), cost: fmtMoney(cost), q: q + delay,
        late: q + delay > C.totalQuarters ? tr('log.tooLate') : ''
      });
    });

    // 11. Fab output → CP wafer sort → ship to packaging (per site)
    const fabOut = {};
    PRODUCTS.forEach((p) => { fabOut[p] = { wafers: 0, dies: 0, good: 0, bad: 0, cpCaught: 0 }; });
    const siteOut = {};
    const producedKeys = new Set();
    state.fab.wip = state.fab.wip.filter((w) => {
      if (w.doneQuarter > q) return true;
      const P = C.products[w.product];
      const y = wipYield(state, m, w);
      const dies = w.wafers * P.diesPerWafer;
      const good = Math.round(dies * y);
      const bad = dies - good;
      const caught = Math.round(bad * tp.catchRate);
      const o = fabOut[w.product];
      o.wafers += w.wafers; o.dies += dies; o.good += good; o.bad += bad - caught; o.cpCaught += caught;
      pay('testing', w.wafers * P.cpCostPerWafer);
      const vm = w.product === 'gpu' ? C.nodes[w.node].valueMult : 1;
      const key = w.product + '|' + w.site;
      if (!siteOut[key]) siteOut[key] = { product: w.product, site: w.site, wafers: 0, good: 0, bad: 0, cp: 0, vmSum: 0 };
      const so = siteOut[key];
      so.wafers += w.wafers; so.good += good; so.bad += bad - caught; so.cp += caught; so.vmSum += vm * (good + bad - caught);
      producedKeys.add(w.product === 'gpu' ? w.node : 'mcu');
      if (C.sites[w.site].rampD0) producedKeys.add('site:' + w.site);
      return false;
    });
    const r2 = legRoute(m, 'l2', d.legMode.l2);
    const r2safe = legRoute({ blockedLegs: [], seaExtraDelay: m.seaExtraDelay }, 'l2', d.legMode.l2);
    report.routes.l2 = r2;
    Object.keys(siteOut).forEach((k) => {
      const so = siteOut[k];
      const units = so.good + so.bad;
      if (units <= 0) return;
      const route = so.site === 'TW' ? r2 : r2safe; // export blocks hit the TW → MY lane
      const P = C.products[so.product];
      pay('logistics', units * P.freightSea.l2 * C.sites[so.site].l2Mult * route.costMult);
      ship(state, 'l2', { product: so.product, good: so.good, bad: so.bad, vm: so.vmSum / units }, route, q);
      report.flows.l2 += units;
      log('info', 'log.fabOut', {
        site: tr('site.' + so.site), wafers: fmtCount(so.wafers), product: tr('prod.' + so.product),
        good: fmtCount(so.good), yield: (so.good / (so.wafers * P.diesPerWafer) * 100).toFixed(0), cp: fmtCount(so.cp)
      });
    });
    // Yield learning: every node that produced this quarter lowers its defect density
    producedKeys.forEach((k) => {
      if (k.indexOf('site:') === 0) {
        const site = k.slice(5);
        state.siteRamp[site] = Math.max(1, 1 + (state.siteRamp[site] - 1) * C.sites[site].rampRate);
        return;
      }
      const tier = k === 'N3' && state.ramp && state.ramp.n3;
      const rate = tier ? C.rampRisk.n3[tier].d0Rate : C.learning.d0Rate;
      state.d0[k] = Math.max(d0Floor(k), state.d0[k] * rate);
    });

    // 12. Wafer starts per site (GPU at TW/KR/US, MCU at TW)
    const matAvail = { wafers: state.fab.rawWafers, resist: state.fab.resist };
    const fabStats = { out: fabOut, materialsAvailable: matAvail, node, arch, gpu: {}, yields: {} };
    const startLot = (product, site, req, capacity, coverageRef) => {
      const P = C.products[product];
      const limits = {
        capacity,
        blueprints: Math.floor(coverageRef.get() / (1 - d.cowork.maskLife)),
        wafers: state.fab.rawWafers,
        resist: Math.floor(state.fab.resist / P.resistPerWafer)
      };
      let n = req;
      let limitedBy = null;
      LIMIT_KEYS.forEach((k) => { if (limits[k] < n) { n = limits[k]; limitedBy = k; } });
      n = Math.max(0, Math.floor(n));
      coverageRef.set(coverageRef.get() - Math.ceil(n * (1 - d.cowork.maskLife)));
      state.fab.rawWafers -= n;
      state.fab.resist -= n * P.resistPerWafer;
      const nodeCost = product === 'gpu' ? C.nodes[node].processCost : P.processCost;
      pay('fab', n * nodeCost * C.sites[site].costMult * (m.siteCost[site] || 1));
      if (n > 0) {
        state.fab.wip.push({ product, site, node: product === 'gpu' ? node : 'M28', arch: product === 'gpu' ? arch : 'mono', wafers: n, doneQuarter: q + (product === 'gpu' ? C.nodes[node].cycle : 1) });
      }
      report.flows.bp += n;
      if (req > n) {
        log('warn', 'log.startsCut', {
          product: tr('prod.' + product), site: tr('site.' + site), n: fmtCount(n), req: fmtCount(req), limit: tr('limit.' + limitedBy)
        });
      }
      return { requested: req, started: n, limits, limitedBy: req > n ? limitedBy : null, capacity };
    };
    const gpuCov = { get: () => state.fab.coverage.gpu[node], set: (v) => { state.fab.coverage.gpu[node] = v; } };
    SITES.forEach((s) => {
      const advCap = Math.floor(state.sites[s].adv * (s === 'TW' ? (1 + d.cowork.capacity) * (m.gpuCapTW || 1) : 1));
      fabStats.gpu[s] = startLot('gpu', s, d['gpuStarts' + s], advCap, gpuCov);
      fabStats.yields[s] = gpuYield(state, m, s, node, arch);
    });
    const mcuCov = { get: () => state.fab.coverage.mcu, set: (v) => { state.fab.coverage.mcu = v; } };
    fabStats.mcu = startLot('mcu', 'TW', d.mcuStarts, Math.floor(state.sites.TW.mature * (m.siteCap.TW || 1)), mcuCov);
    fabStats.yields.mcu = mcuYield(state, m);
    fabStats.mcuSites = {};
    MATURE_SITES.slice(1).forEach((s) => {
      const cap = Math.floor(state.sites[s].mature * (m.siteCap[s] || 1));
      fabStats.mcuSites[s] = startLot('mcu', s, d['mcuStarts' + s], cap, mcuCov);
      fabStats.yields['mcu' + s] = mcuYield(state, m, s);
    });
    report.stats.fab = fabStats;

    // 13. Packaging (GPU needs one HBM kit per unit)
    const pkgStats = {};
    const hbmDef = C.hbm[d.hbmGen];
    if (d.cowork.hbm + d.cowork.hbmFab > 0) state.packaging.hbm += Math.round(state.packaging.hbm * (d.cowork.hbm + d.cowork.hbmFab));
    const hbmHeld = m.hbmDelay ? Math.round(state.packaging.hbm * m.hbmDelay) : 0;
    state.packaging.hbm -= hbmHeld;
    PRODUCTS.forEach((p) => {
      const P = C.products[p];
      const qd = state.packaging.queue[p];
      const load = lotTotal(qd);
      const stdCap = Math.floor(state.capacity.stdPkg - state.capacity.stdPkgIN * (1 - (m.siteCap.IN || 1)));
      let cap = p === 'gpu' ? Math.floor(state.capacity.cowos * m.cowosFactor * tech.capacity) : stdCap;
      let hbmLimited = false;
      if (p === 'gpu' && state.packaging.hbm < Math.min(load, cap)) { cap = state.packaging.hbm; hbmLimited = true; }
      const lot = takeFromLot(qd, cap);
      const n = lot.good + lot.bad;
      const yieldEff = p === 'gpu' ? Math.min(0.995, gpuPkgYield(state, arch, d.hbmGen, techKey, stackKey, opticsKey) + d.cowork.pkgYield) : state.pkgYield.mcu;
      const newlyBad = Math.round(lot.good * (1 - yieldEff));
      let cost = n * P.pkgCostPerUnit;
      let vm = lot.vm;
      if (p === 'gpu') {
        cost *= C.arch[arch].pkgCostMult * tech.costMult;
        cost += n * (hbmDef.upcharge + stack.priceDelta + optics.cost + m.gpuPkgExtra);
        state.packaging.hbm -= n;
        vm += hbmDef.vmAdd + tech.vmAdd + stack.vmAdd + optics.vmAdd;
        if (n > 0) state.pkgYield.gpu = Math.min(P.maxPkgYield, state.pkgYield.gpu + C.learning.pkgYieldGain);
      } else if (n > 0) {
        state.pkgYield.mcu = Math.min(P.maxPkgYield, state.pkgYield.mcu + C.learning.pkgYieldGain / 10);
      }
      pay('packaging', cost);
      addLot(state.testing.queue[p], { good: lot.good - newlyBad, bad: lot.bad + newlyBad, vm });
      report.flows.pkg += n;
      const capShown = p === 'gpu' ? Math.floor(state.capacity.cowos * m.cowosFactor * tech.capacity) : stdCap;
      pkgStats[p] = { load, capacity: capShown, processed: n, backlog: load - n, newlyBad, wastedOnBad: lot.bad, yieldEff, hbmLimited };
      if (hbmLimited && load > n) log('warn', 'log.hbmShort', { n: fmtCount(load - n) });
      else if (load > n) log('warn', 'log.pkgBottleneck', { pkg: tr('pkg.' + p), n: fmtCount(load - n), product: tr('prod.' + p) });
    });
    state.packaging.hbm += hbmHeld; // the late truck arrives after the shift
    pkgStats.hbmStock = state.packaging.hbm;
    pkgStats.tech = techKey;
    pkgStats.stack = stackKey;
    pkgStats.optics = opticsKey;
    report.stats.packaging = pkgStats;

    // 14. Final test (FT + burn-in) → ship to customers
    const r3 = legRoute(m, 'l3', d.legMode.l3);
    report.routes.l3 = r3;
    const inHours = state.capacity.testHoursIN * (m.siteCap.IN || 1);
    const testCap = Math.round((state.capacity.testHours - state.capacity.testHoursIN + inHours) * (1 + d.cowork.test));
    let hoursLeft = testCap;
    let cheapLeft = inHours; // India OSAT hours are used first and cost less
    let hoursNeeded = 0;
    let hoursUsed = 0;
    const testStats = { mode: tp.mode, coverage: tp.coverage, catchRate: tp.catchRate, timeFactor: tp.timeFactor, hoursCap: testCap };
    PRODUCTS.forEach((p) => {
      const P = C.products[p];
      const hpu = P.testHoursPerUnit * tp.timeFactor;
      const qd = state.testing.queue[p];
      const load = lotTotal(qd);
      hoursNeeded += load * hpu;
      const lot = takeFromLot(qd, Math.floor(hoursLeft / hpu + 1e-9));
      const n = lot.good + lot.bad;
      const caught = Math.round(lot.bad * tp.catchRate);
      const escaped = lot.bad - caught;
      const used = n * hpu;
      hoursLeft -= used;
      hoursUsed += used;
      const cheap = Math.min(used, cheapLeft);
      cheapLeft -= cheap;
      pay('testing', (used - cheap + cheap * C.regions.in.testCostMult) * C.test.costPerHour);
      const shipped = lot.good + escaped;
      if (shipped > 0) {
        pay('logistics', shipped * P.freightSea.l3 * r3.costMult);
        ship(state, 'l3', { product: p, good: lot.good, bad: escaped, vm: lot.vm }, r3, q);
        report.flows.l3 += shipped;
      }
      testStats[p] = { load, tested: n, passed: shipped, caught, escaped, backlog: load - n, testYield: n ? shipped / n : 0 };
    });
    testStats.hoursNeeded = hoursNeeded;
    testStats.hoursUsed = hoursUsed;
    report.stats.testing = testStats;
    if (hoursNeeded > testCap + 1e-6) {
      log('warn', 'log.testOverload', { need: fmtCount(Math.round(hoursNeeded)), cap: fmtCount(testCap) });
    }

    // 15. Contract deliveries (earliest due first); revenue scales with node/HBM value
    const delivered = { gpu: 0, mcu: 0 };
    let completed = 0;
    let failed = 0;
    state.orders
      .filter((o) => o.status === 'active')
      .sort((a, b) => a.dueQuarter - b.dueQuarter || a.seq - b.seq)
      .forEach((o) => {
        const lot = takeFromLot(state.market.inventory[o.product], o.qty - o.delivered);
        const n = lot.good + lot.bad;
        if (n <= 0) return;
        o.delivered += n;
        const unit = o.kind === 'asic' ? o.price : o.price * lot.vm; // ASIC contracts are priced flat
        const rev = n * unit;
        o.revenue += rev;
        state.cash += rev;
        report.revenue += rev;
        delivered[o.product] += n;
        if (lot.bad > 0) state.pendingRma.push({ product: o.product, units: lot.bad, price: unit, customer: o.customer, orderId: o.id });
        if (o.delivered >= o.qty) {
          o.status = 'done';
          o.closedQuarter = q;
          completed++;
          state.reputation += C.products[o.product].completeRepGain;
          log('good', 'log.fulfilled', { id: o.id, customer: o.customer, rev: fmtMoney(o.revenue) });
          if (o.group && o.tranche === o.tranches) {
            const all = state.orders.filter((x) => x.group === o.group);
            if (all.every((x) => x.status === 'done')) {
              const bonus = o.kind === 'asic' ? C.asic.completeBonus : C.lta.completeBonus;
              state.reputation += bonus;
              log('good', 'log.ltaDone', { group: o.group, bonus });
            }
          }
        }
      });

    state.lastGpuDelivered = delivered.gpu;

    // 16. Spot market sales
    const spot = { gpu: 0, mcu: 0, revenue: 0 };
    PRODUCTS.forEach((p) => {
      const want = p === 'gpu' ? d.spotGpu : d.spotMcu;
      if (want <= 0) return;
      const lot = takeFromLot(state.market.inventory[p], want);
      const n = lot.good + lot.bad;
      if (n <= 0) return;
      const unit = spotPrice(state, m, p) * lot.vm;
      const rev = n * unit;
      state.cash += rev;
      report.revenue += rev;
      spot[p] = n;
      spot.revenue += rev;
      if (lot.bad > 0) state.pendingRma.push({ product: p, units: lot.bad, price: unit, customer: '', spot: true });
      log('info', 'log.spotSold', { n: fmtCount(n), product: tr('prod.' + p), rev: fmtMoney(rev) });
    });

    // 17. Missed deadlines
    state.orders.forEach((o) => {
      if (o.status !== 'active' || o.dueQuarter > q) return;
      const rem = o.qty - o.delivered;
      const pen = rem * o.price * o.penaltyRate;
      pay('penalties', pen);
      const hit = 3 + 7 * rem / o.qty;
      state.reputation -= hit;
      o.status = 'failed';
      o.closedQuarter = q;
      failed++;
      log('bad', 'log.missed', { id: o.id, due: o.dueQuarter, rem: fmtCount(rem), pen: fmtMoney(pen), hit: hit.toFixed(1) });
    });
    report.stats.market = { delivered, completed, failed, spot, spotPrice: { gpu: spotPrice(state, m, 'gpu'), mcu: spotPrice(state, m, 'mcu') } };

    // 18. Holding, opex, interest
    let hold = state.fab.rawWafers * C.materials.waferHolding + state.fab.resist * C.materials.resistHolding +
      state.packaging.hbm * C.materials.hbmHolding;
    PRODUCTS.forEach((p) => {
      hold += (lotTotal(state.packaging.queue[p]) + lotTotal(state.testing.queue[p]) + lotTotal(state.market.inventory[p])) *
        C.products[p].holdingCostPerUnit;
    });
    pay('holding', hold);
    pay('opex', C.fixedOpex);
    if (state.loan > 0) pay('interest', state.loan * loanRate(state));
    if (state.cash < 0) pay('interest', -state.cash * C.creditRate);
    state.reputation = clamp(state.reputation, 0, 100);

    report.stats.materials = { ordered: { wafers: d.waferOrder, resist: resistQty, hbm: d.hbmOrder }, available: matAvail };
    report.stats.equipment = { purchased, blocked: eqBlocked };
    report.stats.finance = { loan: state.loan, loanRate: loanRate(state) };

    const finish = () => {
      report.totalCost = Object.keys(report.costs).reduce((s, k) => s + report.costs[k], 0);
      report.profit = report.revenue - report.totalCost;
      report.opProfit = report.profit + report.costs.equipment + report.costs.rd;
      report.cashEnd = state.cash;
      return report;
    };
    const record = () => {
      state.history.push({
        quarter: q, cash: state.cash, loan: state.loan, reputation: state.reputation,
        revenue: report.revenue, cost: report.totalCost, profit: report.profit, opProfit: report.opProfit,
        costs: Object.assign({}, report.costs), metrics: quarterMetrics(report),
        event: report.event ? report.event.id : null
      });
    };
    if (opts.preview) return finish();

    // ---------- end phase ----------
    if (state.cash < -C.creditLine) {
      finish();
      record();
      state.gameOver = true;
      state.outcome = buildOutcome(state, 'bankrupt');
      log('bad', 'log.bankrupt', {});
      return report;
    }
    if (q >= C.totalQuarters) {
      if (state.pendingRma.length) {
        log('warn', 'log.warrantyReserve', {});
        settleRma(state, report, log);
        state.reputation = clamp(state.reputation, 0, 100);
      }
      finish();
      record();
      state.gameOver = true;
      state.outcome = buildOutcome(state, 'complete');
      log('event', 'log.finalClosed', { score: state.outcome.score, grade: state.outcome.grade });
      return report;
    }
    finish();
    record();
    state.quarter = q + 1;
    // spot price index: market data if provided, else mean-reverting random walk
    if (!applyMarketSpot(state, state.quarter)) {
      const S = C.spot;
      PRODUCTS.forEach((p) => {
        const shock = (nextRandom(state) - 0.5) * S.vol;
        state.spot[p] = clamp(state.spot[p] + (S.mean - state.spot[p]) * S.revert + shock, S.min, S.max);
      });
    }
    state.activeEvents = state.activeEvents.filter((e) => e.endQuarter >= state.quarter);
    if (q % C.eventEvery === 0) report.event = triggerEvent(state, state.quarter, log);
    generateOffers(state);
    return report;
  }

  return {
    CONFIG, SCENARIOS, COWORK_MAX, ASIC_CUSTOMERS, BMC_CUSTOMERS, PRODUCTS, SITES, MATURE_SITES, NODES, LEG_IDS, EVENTS, ONE_SHOT_KEYS,
    fmtMoney, fmtCount, clampInt,
    newGame, cloneState, suggestedDecisions, normalizeDecisions, testParams,
    getModifiers, rivalStatus, forecast, equipLead, hasYieldPenalty, transitUnits, gpuYield, mcuYield, gpuPkgYield, loanRate, spotPrice, roic,
    previewQuarter, resolveQuarter, equipCost, ensureState, CRISIS_CHOICES, pendingCrisis, crisisOutlook, SURPRISES, SURPRISE_FLOOR, pendingSurprise
  };
});
