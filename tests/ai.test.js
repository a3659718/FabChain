/* AI data-centre chips: custom ASIC contracts, NPO/CPO optics, BMC orders, the BMC crunch and the AI Server Rush. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, play } = require('./harness');

const ctx = load(['js/engine.js', 'js/guide.js', 'js/balance.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js',
  'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js', 'js/fab3d-inside.js']);
const E = ctx.FabEngine;
const C = E.CONFIG;
const S = ctx.FabI18n.STRINGS;
const none = () => E.suggestedDecisions();

/** First quarter state (from any seed) that has an ASIC offer waiting. */
function gameWithAsicOffer() {
  for (let seed = 1; seed < 200; seed++) {
    const s = E.newGame({ scenario: 'aiServer', seed });
    for (let q = 0; q < 4; q++) {
      const o = s.orders.find((x) => x.status === 'offer' && x.kind === 'asic');
      if (o) return { s, o };
      E.resolveQuarter(s, none());
    }
  }
  throw new Error('no ASIC offer found');
}

test('ASIC contracts: tranches on the GPU line, design fee paid once on signing', () => {
  const { s, o } = gameWithAsicOffer();
  const group = s.orders.filter((x) => x.group === o.group);
  assert.ok(group.length >= 1 && group.every((x) => x.product === 'gpu' && x.kind === 'asic'));
  assert.ok(group[0].nre > 0 && group.slice(1).every((x) => !x.nre), 'NRE only on the first tranche');
  const ids = group.map((x) => x.id);
  const before = E.cloneState(s);
  const r1 = E.resolveQuarter(before, Object.assign(none(), { acceptOrders: ids }));
  const r0 = E.resolveQuarter(E.cloneState(s), none());
  assert.ok(r1.revenue - r0.revenue >= group[0].nre - 1, 'signing adds the NRE');
  assert.ok(before.log.some((e) => e.key === 'log.nre'));
});

test('ASIC deliveries are priced flat; normal GPU orders get the value uplift', () => {
  const s = E.newGame({ scenario: 'standard', seed: 3 });
  s.orders.forEach((x) => { if (x.status === 'offer') x.status = 'declined'; });
  s.market.inventory.gpu = { good: 2000, bad: 0, vm: 1.5 };
  s.orders.push({ id: 'PO-A', seq: 900, product: 'gpu', kind: 'asic', customer: 'X', qty: 1000, price: 8000, dueQuarter: 3, status: 'active', delivered: 0, revenue: 0, penaltyRate: 0.25, group: null, tranche: 0, tranches: 0 });
  s.orders.push({ id: 'PO-G', seq: 901, product: 'gpu', customer: 'Y', qty: 1000, price: 8000, dueQuarter: 3, status: 'active', delivered: 0, revenue: 0, penaltyRate: 0.2, group: null, tranche: 0, tranches: 0 });
  E.resolveQuarter(s, none());
  const a = s.orders.find((x) => x.id === 'PO-A');
  const g = s.orders.find((x) => x.id === 'PO-G');
  assert.equal(a.revenue, 1000 * 8000);
  assert.ok(g.revenue > a.revenue * 1.05, 'GPU order ' + g.revenue + ' vs ASIC ' + a.revenue);
});

test('optics: locked routes fall back to copper; NPO/CPO add value, cost and yield loss; CPO draws a ramp', () => {
  const s = E.newGame({ scenario: 'standard', seed: 5 });
  E.resolveQuarter(s, Object.assign(none(), { optics: 'cpo' }));
  assert.equal(s.optics, 'none', 'CPO is locked at first');
  const y0 = E.gpuPkgYield(s, 'mono', 'hbm3', 'cowosS', 'mrmuf', 'none');
  assert.ok(E.gpuPkgYield(s, 'mono', 'hbm3', 'cowosS', 'mrmuf', 'npo') < y0);
  assert.ok(C.optics.cpo.vmAdd > C.optics.npo.vmAdd && C.optics.cpo.cost > C.optics.npo.cost);
  const c = play(ctx, 'standard', 7919, 'cpo');
  assert.ok(c.unlocked.cpo && ['fast', 'normal', 'slow'].indexOf(c.ramp.cpo) >= 0);
  assert.equal(c.optics, 'cpo');
  const n = play(ctx, 'standard', 7919, 'npo');
  assert.equal(n.ramp && n.ramp.npo, undefined, 'NPO has no ramp risk');
});

test('BMC orders follow GPU deliveries and double during the BMC crunch', () => {
  const s = E.newGame({ scenario: 'standard', seed: 11 });
  assert.ok(!s.orders.some((o) => o.kind === 'bmc'), 'no GPUs delivered yet, no BMC orders');
  const m0 = E.getModifiers(s, 1);
  s.activeEvents.push({ id: 'bmcCrunch', startQuarter: 1, endQuarter: 2, data: {}, repaired: false });
  const m1 = E.getModifiers(s, 1);
  assert.equal(m1.bmcDemand, m0.bmcDemand * 2);
  assert.ok(m1.gpuDemand < m0.gpuDemand && m1.bmcPrice > m0.bmcPrice);
  const g = play(ctx, 'aiServer', 4242, 'grow');
  const bmc = g.orders.filter((o) => o.kind === 'bmc');
  assert.ok(bmc.length > 0 && bmc.every((o) => o.product === 'mcu' && o.price > C.products.mcu.basePrice));
});

test('AI Server Rush is deterministic and every bot and the example plan finish it', () => {
  assert.equal(play(ctx, 'aiServer', 0, 'asic').outcome.score, play(ctx, 'aiServer', 0, 'asic').outcome.score);
  Object.keys(ctx.FabStrategies).concat(['example']).forEach((st) => {
    const s = play(ctx, 'aiServer', 7919, st);
    assert.ok(Number.isFinite(s.cash) && s.outcome.reason !== 'bankrupt', st);
  });
});

test('text, glossary and the CPO cutaway exist in both languages', () => {
  const keys = ['rd.npo', 'rd.cpo', 'f.optics', 'fh.optics', 'h.optics', 'i.optics', 'log.nre', 'log.opticsSwitch', 'ord.nre', 'ord.asicTip', 'ord.bmcTip',
    'ev.bmcCrunch.name', 'ev.bmcCrunch.desc', 'ev.bmcCrunch.ctx', 'gl.NPO', 'gl.ASIC', 'gl.BMC', 'gl.NRE', 'kiosk.cpo.t', 'kiosk.cpo.d', 'in.cpo.t', 'in.cpo.d'];
  Object.keys(C.optics).forEach((k) => keys.push('optics.' + k, 'opticsd.' + k));
  ['en', 'zh-TW'].forEach((lang) => assert.deepEqual(keys.filter((k) => !S[lang][k]), [], lang));
  assert.ok(ctx.FabInside.has('cpo'));
});

test('saves from before the optics route still load', () => {
  const s = E.newGame({ scenario: 'standard', seed: 9 });
  delete s.optics; delete s.unlocked.npo; delete s.unlocked.cpo; delete s.lastGpuDelivered;
  const old = JSON.parse(JSON.stringify(s));
  E.resolveQuarter(old, none());
  assert.equal(old.optics, 'none');
  assert.equal(old.quarter, 2);
});
