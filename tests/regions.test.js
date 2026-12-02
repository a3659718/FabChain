/* Overseas mature fabs (Kumamoto, Dresden, India), the India OSAT, regional crises and scenarios. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, play } = require('./harness');

const ctx = load(['js/engine.js', 'js/guide.js', 'js/balance.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js',
  'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js']);
const E = ctx.FabEngine;
const C = E.CONFIG;
const S = ctx.FabI18n.STRINGS;

/** A game where the given installs are already done (no waiting for lead times). */
function withSites(sites, scenario) {
  const s = E.newGame({ scenario: scenario || 'standard', seed: 42 });
  sites.forEach((type) => {
    const Q = C.equipment[type];
    if (Q.mature) s.sites[Q.site].mature += Q.mature;
    if (type === 'osatIN') {
      s.capacity.testHours += Q.testHours; s.capacity.testHoursIN += Q.testHours;
      s.capacity.stdPkg += Q.stdPkg; s.capacity.stdPkgIN += Q.stdPkg;
    }
  });
  return s;
}

test('every new site, tool, field, crisis and scenario has text in both languages', () => {
  const keys = [];
  ['JP', 'DE', 'IN'].forEach((k) => keys.push('site.' + k, 'perk.' + k, 'f.mcuStarts' + k, 'fh.mcuStarts' + k));
  ['fabJP', 'fabDE', 'fabIN', 'osatIN'].forEach((k) => keys.push('eq.' + k, 'eqd.' + k, 'f.' + k, 'fh.' + k, 'h.' + k));
  ['euEnergy', 'monsoonGrid'].forEach((k) => keys.push('ev.' + k + '.name', 'ev.' + k + '.desc', 'ev.' + k + '.ctx'));
  Object.keys(E.SCENARIOS).forEach((k) => keys.push('scn.' + k + '.name', 'scn.' + k + '.desc'));
  ['en', 'zh-TW'].forEach((lang) => {
    const missing = keys.filter((k) => !S[lang][k]);
    assert.deepEqual(missing, [], 'missing in ' + lang);
  });
  C.equipmentOrder.forEach((k) => assert.ok(S.en['f.' + k] && S.en['h.' + k], 'equipment field text for ' + k));
});

test('the new scenarios are deterministic and every bot finishes them', () => {
  ['chipsAct', 'autoShortage'].forEach((scn) => {
    const a = play(ctx, scn, 0, 'jp');
    const b = play(ctx, scn, 0, 'jp');
    assert.equal(a.outcome.score, b.outcome.score);
    Object.keys(ctx.FabStrategies).concat(['example']).forEach((st) => {
      const s = play(ctx, scn, 7919, st);
      assert.ok(Number.isFinite(s.cash) && Number.isFinite(s.outcome.score), scn + '/' + st);
    });
  });
});

test('subsidies: the Chips Act scenario pays more of an overseas fab', () => {
  const std = E.newGame({ scenario: 'standard', seed: 1 });
  const race = E.newGame({ scenario: 'chipsAct', seed: 1 });
  assert.equal(E.equipCost(std, 'fabJP'), 200e6 * 0.6);
  assert.equal(E.equipCost(race, 'fabJP'), 200e6 * 0.5);
  assert.equal(E.equipCost(race, 'euv'), C.equipment.euv.cost, 'unsubsidised tools stay at list price');
});

test('Kumamoto softens a resist shortage; Dresden lifts MCU demand and price', () => {
  const ev = { id: 'resistShortage', startQuarter: 1, endQuarter: 2, data: {}, repaired: false };
  const base = withSites([]);
  base.activeEvents.push(ev);
  const jp = withSites(['fabJP']);
  jp.activeEvents.push(Object.assign({}, ev));
  const m0 = E.getModifiers(base, 1);
  const m1 = E.getModifiers(jp, 1);
  assert.equal(m1.resistMaxOrder, m0.resistMaxOrder * 2);
  assert.ok(m1.resistPriceMult < m0.resistPriceMult && m1.resistPriceMult > 1);
  const de = E.getModifiers(withSites(['fabDE']), 1);
  assert.ok(Math.abs(de.mcuDemand - m0.mcuDemand * 1.15) < 1e-9);
  assert.ok(de.mcuPrice > m0.mcuPrice);
});

test('a Taiwan earthquake does not touch MCU yield overseas; India starts low and learns', () => {
  const s = withSites(['fabJP', 'fabIN']);
  s.activeEvents.push({ id: 'earthquake', startQuarter: 1, endQuarter: 2, data: {}, repaired: false });
  const m = E.getModifiers(s, 1);
  assert.ok(E.mcuYield(s, m, 'TW') < E.mcuYield(s, m, 'JP') - 0.1);
  const before = E.mcuYield(s, m, 'IN');
  assert.ok(before < E.mcuYield(s, m, 'JP'));
  const d = Object.assign(E.suggestedDecisions(), { mcuStartsIN: 1000 });
  const ramp0 = s.siteRamp.IN;
  E.resolveQuarter(s, d); // starts wafers in India
  E.resolveQuarter(s, Object.assign(E.suggestedDecisions(), { mcuStartsIN: 1000 })); // first Indian lot comes out
  assert.ok(s.siteRamp.IN < ramp0 && s.siteRamp.IN >= 1);
});

test('India OSAT hours are used first and cost half', () => {
  const run = (sites) => {
    const s = withSites(sites);
    const r = E.resolveQuarter(s, E.suggestedDecisions());
    return r;
  };
  const a = run([]);
  const b = run(['osatIN']);
  assert.equal(a.stats.testing.hoursUsed, b.stats.testing.hoursUsed, 'same work this quarter');
  assert.ok(b.costs.testing < a.costs.testing);
});

test('overseas MCU starts share masks and are capped by that site', () => {
  const s = withSites(['fabDE']);
  const r = E.resolveQuarter(s, Object.assign(E.suggestedDecisions(), { mcuStartsDE: 99999, mcuStartsJP: 500 }));
  assert.equal(r.stats.fab.mcuSites.DE.started <= C.equipment.fabDE.mature, true);
  assert.equal(r.stats.fab.mcuSites.JP.started, 0, 'no Japan fab yet');
  assert.ok(s.fab.wip.some((w) => w.site === 'DE' && w.product === 'mcu'));
});

test('saves from before the mature-node sites still load and play', () => {
  const s = E.newGame({ scenario: 'standard', seed: 9 });
  delete s.sites.JP; delete s.sites.DE; delete s.sites.IN;
  delete s.capacity.testHoursIN; delete s.capacity.stdPkgIN; delete s.siteRamp;
  const old = JSON.parse(JSON.stringify(s));
  E.resolveQuarter(old, E.suggestedDecisions());
  assert.equal(old.quarter, 2);
  assert.equal(old.sites.JP.mature, 0);
});
