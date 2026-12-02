/* Crisis decision cards and difficulty levels. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, play } = require('./harness');

const ctx = load(['js/engine.js', 'js/guide.js', 'js/balance.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js',
  'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js']);
const E = ctx.FabEngine;
const S = ctx.FabI18n.STRINGS;

/** A fresh game with `id` starting this quarter (data as the deck would set it). */
function withCrisis(id, extra) {
  const s = E.newGame({ scenario: 'standard', seed: 42 });
  s.activeEvents.push(Object.assign({ id, startQuarter: 1, endQuarter: 1 + E.EVENTS[id].duration - 1, data: id === 'exportBlock' ? { leg: 'l2' } : {}, repaired: false }, extra || {}));
  return s;
}

test('every crisis offers responses, each with a name and a description in both languages', () => {
  Object.keys(E.EVENTS).forEach((id) => {
    const opts = E.CRISIS_CHOICES[id];
    assert.ok(opts && opts.accept, id + ' has choices including accept');
    assert.ok(Object.keys(opts).length >= 2);
    Object.keys(opts).forEach((k) => ['en', 'zh-TW'].forEach((lang) => {
      assert.ok(S[lang]['ch.' + id + '.' + k] && S[lang]['chd.' + id + '.' + k], lang + ' ' + id + '.' + k);
    }));
  });
});

test('a pending crisis takes the chosen response once, pays its cost and changes the effect', () => {
  const a = withCrisis('cowosCrunch');
  const b = withCrisis('cowosCrunch');
  assert.ok(E.pendingCrisis(a));
  const ra = E.resolveQuarter(a, E.suggestedDecisions());
  const rb = E.resolveQuarter(b, Object.assign(E.suggestedDecisions(), { crisisChoice: 'reserve' }));
  assert.equal(a.activeEvents[0].choice, 'accept');
  assert.equal(b.activeEvents[0].choice, 'reserve');
  assert.equal(rb.costs.crisis, E.CRISIS_CHOICES.cowosCrunch.reserve.cost);
  assert.equal(ra.costs.crisis, 0);
  assert.ok(rb.stats.packaging.gpu.capacity > ra.stats.packaging.gpu.capacity);
  assert.equal(E.pendingCrisis(b), null, 'no second choice for the same crisis');
  // an unknown choice falls back to accept
  const c = withCrisis('cowosCrunch');
  E.resolveQuarter(c, Object.assign(E.suggestedDecisions(), { crisisChoice: 'teleport' }));
  assert.equal(c.activeEvents[0].choice, 'accept');
});

test('responses do what their cards say', () => {
  const m = (id, choice, q) => { const s = withCrisis(id, { choice }); return E.getModifiers(s, q || 1); };
  assert.ok(m('earthquake', 'overtime').twYieldPenalty < m('earthquake', 'accept').twYieldPenalty);
  assert.equal(m('exportBlock', 'transship').blockedLegs.length, 0);
  assert.equal(m('exportBlock', 'license', 1).blockedLegs.length, 1);
  assert.equal(m('exportBlock', 'license', 2).blockedLegs.length, 0);
  assert.ok(m('resistShortage', 'altSupplier').resistPriceMult < m('resistShortage', 'accept').resistPriceMult);
  assert.ok(m('aiBoom', 'rush').cowosFactor > m('aiBoom', 'accept').cowosFactor);
  assert.ok(m('autoCorrection', 'discount').mcuDemand > m('autoCorrection', 'accept').mcuDemand);
  assert.ok(m('bmcCrunch', 'rush').gpuDemand > m('bmcCrunch', 'accept').gpuDemand);
  const s = withCrisis('earthquake');
  const before = s.packaging.queue.gpu.good;
  E.resolveQuarter(s, Object.assign(E.suggestedDecisions(), { crisisChoice: 'partner' }));
  assert.ok(s.log.some((e) => e.key === 'log.choice.partner'));
  assert.ok(before >= 0);
});

test('difficulty: normal is the classic game; easy is gentler and hard is harsher', () => {
  const n = E.newGame({ scenario: 'standard', seed: 5 });
  const n2 = E.newGame({ scenario: 'standard', seed: 5, difficulty: 'normal' });
  assert.equal(JSON.stringify(n), JSON.stringify(n2));
  const e = E.newGame({ scenario: 'standard', seed: 5, difficulty: 'easy' });
  const h = E.newGame({ scenario: 'standard', seed: 5, difficulty: 'hard' });
  assert.ok(e.cash > n.cash && h.cash < n.cash);
  [e, n, h].forEach((s) => s.activeEvents.push({ id: 'earthquake', startQuarter: 1, endQuarter: 2, data: {}, repaired: false }));
  const pe = E.getModifiers(e, 1).twYieldPenalty;
  const pn = E.getModifiers(n, 1).twYieldPenalty;
  const ph = E.getModifiers(h, 1).twYieldPenalty;
  assert.ok(pe < pn && pn < ph);
  const g = play(ctx, 'standard', 7919, 'example');
  assert.equal(g.outcome.difficulty, 'normal');
});

test('old saves without difficulty or choices still play', () => {
  const s = E.newGame({ scenario: 'standard', seed: 9 });
  delete s.difficulty;
  const old = JSON.parse(JSON.stringify(s));
  E.resolveQuarter(old, E.suggestedDecisions());
  assert.equal(old.difficulty, 'normal');
});

test('the projection never reveals the transshipment dice roll', () => {
  const s = withCrisis('exportBlock');
  const d = Object.assign(E.suggestedDecisions(), { crisisChoice: 'transship' });
  const rng = s.rng;
  const p = E.previewQuarter(s, d).report;
  assert.equal(s.rng, rng);
  assert.equal(p.costs.crisis, 10e6 + 0.25 * 40e6, 'expected fine, not the real roll');
});

test('crisis outlook plays each response to the end of the crisis without touching the game or rolling dice', () => {
  const s = withCrisis('exportBlock');
  const before = JSON.stringify(s);
  const look = E.crisisOutlook(s, E.suggestedDecisions());
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(Object.keys(look).sort(), Object.keys(E.CRISIS_CHOICES.exportBlock).sort());
  Object.keys(look).forEach((k) => assert.ok(Number.isFinite(look[k].net) && look[k].to === 2));
  assert.equal(E.crisisOutlook(E.newGame({ scenario: 'standard', seed: 1 }), E.suggestedDecisions()), null);
});
