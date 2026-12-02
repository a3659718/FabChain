/*
 * FabChain Balance Lab — headless bot strategies driven through FabEngine.
 * Exposes window.runBalance(seedsPerCell) and renders a summary table.
 */
(function () {
  'use strict';
  const E = window.FabEngine;
  const C = E.CONFIG;

  /** Accept offers while the open backlog stays below `factor` quarters of expected output. */
  function pickOrders(s, gpuPerQ, mcuPerQ, factor, takeAsic) {
    const open = { gpu: 0, mcu: 0 };
    s.orders.filter((o) => o.status === 'active').forEach((o) => { open[o.product] += o.qty - o.delivered; });
    const ids = [];
    const groups = new Set();
    s.orders.filter((o) => o.status === 'offer' && (takeAsic || o.kind !== 'asic')).sort((a, b) => b.price - a.price).forEach((o) => {
      if (o.group && groups.has(o.group)) { ids.push(o.id); return; }
      const cap = (o.product === 'gpu' ? gpuPerQ : mcuPerQ) * factor;
      const need = o.group ? o.qty : o.qty;
      if (open[o.product] + need <= cap) {
        open[o.product] += o.group ? o.qty * o.tranches : o.qty;
        ids.push(o.id);
        if (o.group) groups.add(o.group);
      }
    });
    return ids;
  }

  const STRATEGIES = {
    naive(s) {
      const d = E.suggestedDecisions();
      d.acceptOrders = s.orders.filter((o) => o.status === 'offer').map((o) => o.id);
      if (s.fab.coverage.gpu.N5 < 700) d.gpuBlueprints = 2;
      if (s.fab.coverage.mcu < 4000) d.mcuBlueprints = 2;
      d.waferOrder = 3500; d.resistOrder = 3800; d.hbmOrder = 11000;
      d.legMode = { l1: 'air', l2: 'air', l3: 'air', l4: 'air' };
      return d;
    },
    grow(s, opts) {
      const q = s.quarter;
      const m = E.getModifiers(s, q);
      const d = E.suggestedDecisions();
      d.gpuNode = s.gpuNode;
      d.gpuArch = s.gpuArch;
      if (opts && opts.n3) {
        if (q === 1) d.rdProject = 'n3';
        if (q === 3) d.rdProject = 'chiplet';
        if (s.unlocked.N3) d.gpuNode = 'N3';
        if (s.unlocked.chiplet) d.gpuArch = 'chiplet';
      }
      // packaging route variants
      const pk = opts && opts.pkg;
      if (pk === 'cowosR') d.pkgTech = 'cowosR';
      if (pk === 'tcncf') d.hbmStack = 'tcncf';
      if (pk === 'cowosL') { if (q === 1) d.rdProject = 'cowosL'; if (s.unlocked.cowosL) d.pkgTech = 'cowosL'; }
      if (opts && opts.optics) { if (q === 1) d.rdProject = opts.optics; if (s.unlocked[opts.optics]) d.optics = opts.optics; }
      if (pk === 'soic') { if (q === 1) d.rdProject = 'hybrid'; if (s.unlocked.hybrid) { d.pkgTech = 'soic'; d.hbmStack = 'hybrid'; } }
      const techKey = d.pkgTech && (!E.CONFIG.pkgTech[d.pkgTech].unlock || s.unlocked[E.CONFIG.pkgTech[d.pkgTech].unlock]) ? d.pkgTech : 'cowosS';
      const node = d.gpuNode;
      const cowos = s.capacity.cowos * m.cowosFactor * E.CONFIG.pkgTech[techKey].capacity;
      const y = E.gpuYield(s, m, 'TW', node, d.gpuArch);
      const wafersForCowos = Math.round(cowos * 1.05 / (60 * y));
      let left = wafersForCowos;
      E.SITES.forEach((site) => {
        const n = Math.min(left, s.sites[site].adv);
        d['gpuStarts' + site] = n;
        left -= n;
      });
      const gpuStarts = wafersForCowos - left;
      // mature-node plan: TW first, then any overseas mature fab the strategy built
      let mcuWafers = 2600;
      const mat = opts && opts.mature;
      if (mat) {
        if (q === 1) mat.forEach((k) => { d['fab' + k] = 1; });
        if (q === 2) d.osatIN = 1;
        if (q === 3) d.tester = 1;
        E.MATURE_SITES.slice(1).forEach((k) => { mcuWafers += s.sites[k].mature; });
      }
      d.mcuStarts = Math.min(mcuWafers, s.sites.TW.mature);
      let mLeft = mcuWafers - d.mcuStarts;
      E.MATURE_SITES.slice(1).forEach((k) => { const n = Math.min(mLeft, s.sites[k].mature); d['mcuStarts' + k] = n; mLeft -= n; });
      const gpuPerQ = cowos * 0.85;
      d.acceptOrders = pickOrders(s, gpuPerQ, mcuWafers * 1000, 2.2, opts && opts.asic);
      if (s.fab.coverage.gpu[node] < gpuStarts * 1.5) d.gpuBlueprints = Math.ceil(gpuStarts * 2 / 400);
      if (s.fab.coverage.mcu < Math.max(5000, mcuWafers * 2)) d.mcuBlueprints = Math.max(2, Math.ceil((mcuWafers * 2 - s.fab.coverage.mcu) / 3000));
      d.waferOrder = gpuStarts + mcuWafers + 200;
      d.resistOrder = Math.min(m.resistMaxOrder, gpuStarts * 2 + mcuWafers + 300);
      d.hbmOrder = Math.max(0, Math.round(cowos * 1.1 - s.packaging.hbm + cowos));
      d.legMode = { l1: 'air', l2: 'air', l3: 'air', l4: 'air' };
      if (q === 2 || q === 5) { d.cowos = 1; d.euv = 1; }
      if (q === 4) d.tester = 1;
      if (opts && opts.geo && q === 2) d.fabKR = 1;
      if (E.hasYieldPenalty(m)) d.dispatchEngineers = 1;
      const inv = s.market.inventory;
      const owed = { gpu: 0, mcu: 0 };
      s.orders.filter((o) => o.status === 'active').forEach((o) => { owed[o.product] += o.qty - o.delivered; });
      d.spotGpu = Math.max(0, inv.gpu.good + inv.gpu.bad - owed.gpu - 2000);
      d.spotMcu = Math.max(0, inv.mcu.good + inv.mcu.bad - owed.mcu - 500000);
      return d;
    },
    n3(s) { return STRATEGIES.grow(s, { n3: true }); },
    geo(s) { return STRATEGIES.grow(s, { geo: true }); },
    cowosR(s) { return STRATEGIES.grow(s, { pkg: 'cowosR' }); },
    tcncf(s) { return STRATEGIES.grow(s, { pkg: 'tcncf' }); },
    cowosL(s) { return STRATEGIES.grow(s, { pkg: 'cowosL' }); },
    soic(s) { return STRATEGIES.grow(s, { pkg: 'soic' }); },
    jp(s) { return STRATEGIES.grow(s, { mature: ['JP'] }); },
    de(s) { return STRATEGIES.grow(s, { mature: ['DE'] }); },
    india(s) { return STRATEGIES.grow(s, { mature: ['IN'] }); },
    asic(s) { return STRATEGIES.grow(s, { asic: true }); },
    npo(s) { return STRATEGIES.grow(s, { optics: 'npo' }); },
    cpo(s) { return STRATEGIES.grow(s, { optics: 'cpo' }); }
  };

  function play(scenario, seed, strat) {
    const s = E.newGame({ scenario, seed });
    while (!s.gameOver) E.resolveQuarter(s, STRATEGIES[strat](s));
    return s.outcome;
  }

  function runBalance(n) {
    const rows = [];
    ['standard', 'tutorial', 'aiBoom', 'geoStorm', 'chipsAct', 'autoShortage', 'aiServer'].forEach((scenario) => {
      Object.keys(STRATEGIES).forEach((strat) => {
        const scores = [];
        const grades = {};
        let bankrupt = 0;
        let roic = 0;
        for (let i = 1; i <= n; i++) {
          const seedBase = E.SCENARIOS[scenario].seed || 0;
          const o = play(scenario, seedBase ? seedBase : i * 7919, strat);
          scores.push(o.score);
          grades[o.grade] = (grades[o.grade] || 0) + 1;
          if (o.reason === 'bankrupt') bankrupt++;
          roic += o.roic || 0;
          if (seedBase) break; // fixed-seed scenarios are deterministic
        }
        scores.sort((a, b) => a - b);
        const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
        rows.push({
          scenario, strat, runs: scores.length, mean: Math.round(mean), min: scores[0], median: scores[Math.floor(scores.length / 2)],
          max: scores[scores.length - 1], bankrupt, roic: (roic / scores.length * 100).toFixed(0) + '%',
          grades: ['S', 'A', 'B', 'C', 'D', 'F'].filter((g) => grades[g]).map((g) => g + ':' + grades[g]).join(' ')
        });
      });
    });
    return rows;
  }

  function render(rows) {
    const cols = ['scenario', 'strat', 'runs', 'mean', 'min', 'median', 'max', 'bankrupt', 'roic', 'grades'];
    document.getElementById('out').innerHTML = '<tr>' + cols.map((c) => '<th>' + c + '</th>').join('') + '</tr>' +
      rows.map((r) => '<tr>' + cols.map((c) => '<td>' + r[c] + '</td>').join('') + '</tr>').join('');
  }

  window.runBalance = runBalance;
  window.FabStrategies = STRATEGIES;
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('run').addEventListener('click', () => {
      render(runBalance(Math.max(1, Math.min(500, Number(document.getElementById('seeds').value) || 40))));
    });
  });
  void C;
})();
