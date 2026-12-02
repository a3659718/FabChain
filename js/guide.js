/*
 * FabChain guide — builds an explained example plan for the current quarter.
 * Transparent rules of thumb (not an optimizer): each suggestion carries the numbers
 * behind it so players learn how to fill the plan themselves.
 *
 * FabGuide.suggest(state, current) → { d: decisions, notes: [{ card, key, value, why: [i18nKey, params] }] }
 */
(function (root) {
  'use strict';

  function suggest(state, current, fmt) {
    const E = root.FabEngine;
    const C = E.CONFIG;
    const P = C.products;
    const q = state.quarter;
    const T = C.totalQuarters;
    const m = E.getModifiers(state, q);
    const cnt = fmt.cnt;
    const money = fmt.money;
    const pct = (v) => Math.round(v * 100) + '%';
    const d = E.normalizeDecisions(JSON.parse(JSON.stringify(current)));
    E.ONE_SHOT_KEYS.forEach((k) => { d[k] = 0; });
    d.rdProject = 'none';
    const notes = [];
    const note = (card, key, value, whyKey, params) => notes.push({ card, key, value, why: [whyKey, params || {}] });

    const techKey = C.pkgTech[d.pkgTech].unlock && !state.unlocked[C.pkgTech[d.pkgTech].unlock] ? 'cowosS' : d.pkgTech;
    const node = d.gpuNode === 'N3' && !state.unlocked.N3 ? state.gpuNode : d.gpuNode;
    const arch = d.gpuArch === 'chiplet' && !state.unlocked.chiplet ? 'mono' : d.gpuArch;

    /* ---------- GPU starts: fill what CoWoS can package ---------- */
    const cowosCap = Math.floor(state.capacity.cowos * m.cowosFactor * C.pkgTech[techKey].capacity);
    const y = E.gpuYield(state, m, 'TW', node, arch);
    const perWafer = P.gpu.diesPerWafer * y;
    let gpuNeed = Math.round(cowosCap * 1.05 / perWafer);
    const fabCap = E.SITES.reduce((a, s) => a + state.sites[s].adv, 0);
    let left = gpuNeed;
    E.SITES.forEach((s) => {
      const n = Math.min(left, state.sites[s].adv);
      d['gpuStarts' + s] = n;
      left -= n;
    });
    const gpuStarts = gpuNeed - left;
    note('fab', 'gpuStartsTW', cnt(gpuStarts), 'why.gpuStarts', {
      cap: cnt(cowosCap), dpw: P.gpu.diesPerWafer, y: pct(y), per: Math.round(perWafer), n: cnt(gpuStarts), fab: cnt(fabCap),
      cycle: C.nodes[node].cycle
    });

    /* ---------- orders: keep the backlog within ~2 quarters of output ---------- */
    const gpuPerQ = Math.round(cowosCap * E.gpuPkgYield(state, arch, d.hbmGen, techKey, d.hbmStack) * 0.98);
    const yM = E.mcuYield(state, m);
    const mcuPerWafer = P.mcu.diesPerWafer * yM * state.pkgYield.mcu;
    const open = { gpu: 0, mcu: 0 };
    state.orders.filter((o) => o.status === 'active').forEach((o) => { open[o.product] += o.qty - o.delivered; });
    const offers = state.orders.filter((o) => o.status === 'offer').sort((a, b) => b.price - a.price);
    const accept = [];
    const groups = new Set();
    const limit = { gpu: gpuPerQ * 2.2, mcu: state.sites.TW.mature * mcuPerWafer * 2.2 };
    offers.forEach((o) => {
      if (o.group && groups.has(o.group)) { accept.push(o.id); return; }
      const add = o.group ? o.qty * o.tranches : o.qty;
      if (open[o.product] + add <= limit[o.product] && o.dueQuarter > q) {
        open[o.product] += add;
        accept.push(o.id);
        if (o.group) groups.add(o.group);
      }
    });
    d.acceptOrders = accept;
    note('orders', 'orders', accept.length + ' / ' + offers.length, 'why.orders', { gpu: cnt(gpuPerQ), mcu: cnt(Math.round(limit.mcu / 2.2)) });

    /* ---------- MCU starts: cover orders due soon and the forecast ---------- */
    const inv = state.market.inventory;
    const pipeline = (lot) => lot.good + lot.bad;
    const mcuStock = pipeline(inv.mcu) + pipeline(state.testing.queue.mcu) + pipeline(state.packaging.queue.mcu) +
      state.fab.wip.filter((w) => w.product === 'mcu').reduce((a, w) => a + w.wafers * mcuPerWafer, 0);
    const mcuDue = state.orders.filter((o) => o.product === 'mcu' && (o.status === 'active' || accept.indexOf(o.id) >= 0) && o.dueQuarter <= q + 2)
      .reduce((a, o) => a + o.qty - o.delivered, 0);
    const fc = E.forecast(state, q + 1);
    const fcMcu = fc ? fc.mcu.est : 0;
    const mcuTarget = Math.max(mcuDue - mcuStock, 0) + fcMcu * 0.8;
    const mcuWant = Math.max(0, Math.ceil(mcuTarget / mcuPerWafer / 100) * 100);
    const twStarts = Math.min(state.sites.TW.mature, mcuWant);
    d.mcuStarts = twStarts;
    note('fab', 'mcuStarts', cnt(twStarts), 'why.mcuStarts', {
      due: cnt(mcuDue), stock: cnt(Math.round(mcuStock)), fc: cnt(Math.round(fcMcu)), per: cnt(Math.round(mcuPerWafer)), n: cnt(twStarts), cap: cnt(state.sites.TW.mature)
    });
    // the rest goes to the overseas mature fabs, cheapest wafer cost first
    E.MATURE_SITES.slice(1).forEach((k) => { d['mcuStarts' + k] = 0; });
    let mcuLeft = mcuWant - twStarts;
    let mcuStarts = twStarts;
    E.MATURE_SITES.slice(1).filter((k) => state.sites[k] && state.sites[k].mature > 0)
      .sort((a, b) => C.sites[a].costMult - C.sites[b].costMult)
      .forEach((k) => {
        const n = Math.min(mcuLeft, state.sites[k].mature);
        d['mcuStarts' + k] = n;
        mcuLeft -= n;
        mcuStarts += n;
        note('fab', 'mcuStarts' + k, cnt(n), 'why.mcuSpill', { n: cnt(n), cap: cnt(state.sites[k].mature) });
      });

    /* ---------- masks ---------- */
    const gpuCov = state.fab.coverage.gpu[node] || 0;
    const gpuSets = Math.max(0, Math.ceil((gpuStarts * 2 - gpuCov) / P.gpu.blueprintCoverage));
    d.gpuBlueprints = gpuSets;
    note('design', 'gpuBlueprints', String(gpuSets), gpuSets ? 'why.masksBuy' : 'why.masksOk', { have: cnt(gpuCov), starts: cnt(gpuStarts), n: gpuSets, add: cnt(gpuSets * P.gpu.blueprintCoverage) });
    const mcuSets = Math.max(0, Math.ceil((mcuStarts * 2 - state.fab.coverage.mcu) / P.mcu.blueprintCoverage));
    d.mcuBlueprints = mcuSets;
    note('design', 'mcuBlueprints', String(mcuSets), mcuSets ? 'why.masksBuy' : 'why.masksOk', { have: cnt(state.fab.coverage.mcu), starts: cnt(mcuStarts), n: mcuSets, add: cnt(mcuSets * P.mcu.blueprintCoverage) });

    /* ---------- materials for next quarter ---------- */
    const atSea = (kind) => state.transit.filter((x) => x.leg === 'l1').reduce((a, x) => a + x.cargo[kind], 0);
    const wafersUse = gpuStarts + mcuStarts;
    const resistUse = gpuStarts * P.gpu.resistPerWafer + mcuStarts * P.mcu.resistPerWafer;
    const waferLeft = state.fab.rawWafers + atSea('wafer') - wafersUse;
    const resistLeft = state.fab.resist + atSea('resist') - resistUse;
    d.waferOrder = Math.max(0, Math.ceil((wafersUse * 1.05 - waferLeft) / 100) * 100);
    d.resistOrder = Math.min(m.resistMaxOrder, Math.max(0, Math.ceil((resistUse * 1.05 - resistLeft) / 100) * 100));
    // this quarter must be covered by stock already at the fab; otherwise fly the order in
    const shortNow = state.fab.rawWafers < wafersUse || state.fab.resist < resistUse;
    d.legMode.l1 = shortNow ? 'air' : 'sea';
    note('materials', 'waferOrder', cnt(d.waferOrder), 'why.wafers', { use: cnt(wafersUse), left: cnt(Math.max(0, waferLeft)), n: cnt(d.waferOrder) });
    note('materials', 'resistOrder', cnt(d.resistOrder), 'why.resist', { g: cnt(gpuStarts), m: cnt(mcuStarts), use: cnt(resistUse), left: cnt(Math.max(0, resistLeft)), n: cnt(d.resistOrder) });

    const hbmSea = state.transit.filter((x) => x.leg === 'l4').reduce((a, x) => a + x.cargo.hbm, 0);
    // GPUs reaching packaging this quarter: the queue plus wafers finishing in the fab now
    const fabOutNow = state.fab.wip.filter((w) => w.product === 'gpu' && w.doneQuarter <= q).reduce((a, w) => a + w.wafers * perWafer, 0);
    const hbmUseNow = Math.min(cowosCap, Math.round(pipeline(state.packaging.queue.gpu) + fabOutNow));
    const hbmLeft = state.packaging.hbm + hbmSea - hbmUseNow;
    d.hbmOrder = Math.max(0, Math.ceil((cowosCap * 1.1 - hbmLeft) / 500) * 500);
    d.legMode.l4 = state.packaging.hbm >= hbmUseNow ? 'sea' : 'air';
    note('materials', 'hbmOrder', cnt(d.hbmOrder), 'why.hbm', { cap: cnt(cowosCap), have: cnt(state.packaging.hbm), sea: cnt(hbmSea), n: cnt(d.hbmOrder) });

    /* ---------- equipment: only for a real bottleneck with cash to spare ---------- */
    const base = E.previewQuarter(state, d).report;
    const pk = base.stats.packaging.gpu;
    const ts = base.stats.testing;
    const lateCowos = q + E.equipLead(state, 'cowos', m) > T - 2;
    if (pk.backlog > 0 && state.cash > 350e6 && !lateCowos) {
      d.cowos = 1;
      note('equipment', 'cowos', '1', 'why.cowosBuy', { backlog: cnt(pk.backlog), q: q + E.equipLead(state, 'cowos', m) });
    } else {
      note('equipment', 'cowos', '0', 'why.cowosNo', { load: cnt(pk.load), cap: cnt(pk.capacity) });
    }
    if (ts.hoursNeeded > ts.hoursCap && state.cash > 250e6 && q < T - 1) {
      d.tester = 1;
      note('equipment', 'tester', '1', 'why.testerBuy', { need: cnt(Math.round(ts.hoursNeeded)), cap: cnt(ts.hoursCap) });
    }

    /* ---------- packaging, test, logistics, engineers ---------- */
    note('packaging', 'pkgTech', '', 'why.pkg', {});
    d.testMode = 'strict';
    note('testing', 'testMode', '', 'why.test', {});
    d.legMode.l2 = 'air';
    d.legMode.l3 = 'air';
    note('logistics', 'leg_l2', '', 'why.legs', { l1: d.legMode.l1 === 'sea' ? 'sea' : 'air', l4: d.legMode.l4 === 'sea' ? 'sea' : 'air' });
    if (E.hasYieldPenalty(m)) {
      d.dispatchEngineers = 1;
      note('fab', 'dispatchEngineers', '1', 'why.engineersYes', { cost: money(C.engineers.cost) });
    }

    /* ---------- spot sales of surplus inventory ---------- */
    const owed = { gpu: 0, mcu: 0 };
    state.orders.filter((o) => o.status === 'active' || accept.indexOf(o.id) >= 0).forEach((o) => { owed[o.product] += o.qty - o.delivered; });
    d.spotGpu = Math.max(0, Math.floor((pipeline(inv.gpu) - owed.gpu - 2000) / 500) * 500);
    d.spotMcu = Math.max(0, Math.floor((pipeline(inv.mcu) - owed.mcu - 500000) / 10000) * 10000);
    if (d.spotGpu || d.spotMcu) note('finance', 'spotGpu', cnt(d.spotGpu) + ' / ' + cnt(d.spotMcu), 'why.spot', {});

    /* ---------- finance: borrow only to stay above zero ---------- */
    const proj = E.previewQuarter(state, d).report;
    if (proj.cashEnd < 0) {
      d.borrow = Math.min(800, Math.ceil((-proj.cashEnd / 1e6 + 50) / 10) * 10);
      note('finance', 'borrow', '$' + d.borrow + 'M', 'why.borrow', { cash: money(proj.cashEnd) });
    } else {
      note('finance', 'borrow', '0', 'why.noBorrow', { cash: money(proj.cashEnd) });
    }
    const final = E.previewQuarter(state, d).report;
    return { d, notes, projected: { profit: final.profit, cash: final.cashEnd, revenue: final.revenue, capex: final.costs.equipment + final.costs.rd } };
  }

  root.FabGuide = { suggest };
})(typeof self !== 'undefined' ? self : this);
