/* Engine tests: determinism, preview purity, cowork bonuses and caps, example plan, save/load. Run: node --test tests/ */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { game, play, stats } = require('./harness');

const ctx = game();
const E = ctx.FabEngine;

test('same scenario + seed + decisions gives the same game (determinism)', () => {
  const a = play(ctx, 'standard', 1234, 'grow');
  const b = play(ctx, 'standard', 1234, 'grow');
  assert.equal(a.outcome.score, b.outcome.score);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('different seeds give different games', () => {
  const a = play(ctx, 'standard', 11, 'grow').outcome.score;
  const b = play(ctx, 'standard', 12, 'grow').outcome.score;
  assert.notEqual(a, b);
});

test('previewQuarter does not change the state and matches resolveQuarter', () => {
  const s = E.newGame({ scenario: 'standard', seed: 77 });
  for (let q = 0; q < 4; q++) E.resolveQuarter(s, ctx.FabStrategies.grow(s));
  const d = ctx.FabStrategies.grow(s);
  const before = JSON.stringify(s);
  const p = E.previewQuarter(s, d);
  assert.equal(JSON.stringify(s), before, 'preview must not mutate state');
  const real = E.cloneState(s);
  const r = E.resolveQuarter(real, d);
  assert.equal(Math.round(p.report.profit || 0), Math.round(r.profit || (r.report && r.report.profit) || 0));
  assert.equal(p.report.stats.testing.hoursCap, (r.stats || r.report.stats).testing.hoursCap);
});

test('every strategy finishes every scenario without NaN money', () => {
  ['standard', 'tutorial', 'aiBoom', 'geoStorm'].forEach((sc) => {
    Object.keys(ctx.FabStrategies).forEach((st) => {
      const s = play(ctx, sc, 4242, st);
      assert.ok(s.gameOver, sc + '/' + st + ' did not finish');
      assert.ok(Number.isFinite(s.cash) && Number.isFinite(s.outcome.score), sc + '/' + st + ' has non-finite money');
    });
  });
});

/* ---------- cowork bonuses ---------- */
function previewStats(cowork) {
  const s = E.newGame({ scenario: 'standard', seed: 42 });
  const d = Object.assign(E.suggestedDecisions(), { cowork });
  return E.previewQuarter(s, d).report.stats;
}

test('no cowork equals all-zero cowork (defaults unchanged)', () => {
  const zero = Object.keys(E.COWORK_MAX).reduce((o, k) => { o[k] = 0; return o; }, {});
  assert.equal(JSON.stringify(previewStats({})), JSON.stringify(previewStats(zero)));
});

test('each cowork bonus has an effect', () => {
  const base = previewStats({});
  const M = E.COWORK_MAX;
  assert.ok(previewStats({ test: M.test }).testing.hoursCap > base.testing.hoursCap, 'test hours');
  assert.ok(previewStats({ pkgYield: M.pkgYield }).packaging.gpu.yieldEff > base.packaging.gpu.yieldEff, 'packaging yield');
  assert.ok(previewStats({ hbm: M.hbm }).packaging.hbmStock > base.packaging.hbmStock, 'HBM kits');
  assert.ok(previewStats({ yieldKR: M.yieldKR }).fab.yields.KR > base.fab.yields.KR, 'Korea yield');
  assert.ok(previewStats({ yieldUS: M.yieldUS }).fab.yields.US > base.fab.yields.US, 'Arizona yield');
  assert.ok(previewStats({ yield: M.yield }).fab.yields.TW > base.fab.yields.TW, 'fab yield');
  assert.ok(previewStats({ cowos: M.cowos }).packaging.gpu.capacity > base.packaging.gpu.capacity, 'CoWoS');
  assert.ok(previewStats({ maskYield: M.maskYield }).fab.yields.TW > base.fab.yields.TW, 'mask yield');
  assert.ok(previewStats({ hbmFab: M.hbmFab }).packaging.hbmStock > base.packaging.hbmStock, 'HBM fab supply');
  assert.ok(previewStats({ patrol: M.patrol }).fab.yields.TW > base.fab.yields.TW, 'floor patrol');
  const quarter = (cowork) => { const s = E.newGame({ scenario: 'standard', seed: 42 }); const d = Object.assign(E.suggestedDecisions(), { cowork }); E.resolveQuarter(s, d); return s; };
  const q0 = quarter({});
  assert.ok(quarter({ maskLife: M.maskLife }).fab.coverage.gpu.N5 > q0.fab.coverage.gpu.N5, 'pellicle: masks last longer');
  assert.ok(quarter({ hbmPrice: M.hbmPrice }).cash > q0.cash, 'cheaper HBM leaves more cash');
});

test('cowork bonuses are capped by COWORK_MAX', () => {
  Object.keys(E.COWORK_MAX).forEach((k) => {
    const atCap = previewStats({ [k]: E.COWORK_MAX[k] });
    const over = previewStats({ [k]: 10 });
    assert.equal(JSON.stringify(over), JSON.stringify(atCap), k + ' is not capped');
  });
  assert.equal(JSON.stringify(previewStats({ test: -5 })), JSON.stringify(previewStats({})), 'negative bonus must clamp to 0');
});

/* ---------- example plan ---------- */
test('the example plan never goes bankrupt and averages at least a B', () => {
  const scores = [];
  for (let i = 1; i <= 12; i++) {
    const s = play(ctx, 'standard', i * 7919, 'example');
    assert.notEqual(s.outcome.reason, 'bankrupt', 'seed ' + i * 7919 + ' went bankrupt');
    scores.push(s.outcome.score);
  }
  assert.ok(stats(scores).mean >= 1500, 'example plan mean ' + Math.round(stats(scores).mean));
});

test('the tutorial is winnable with the example plan', () => {
  const s = play(ctx, 'tutorial', 0, 'example');
  assert.ok(['S', 'A', 'B'].indexOf(s.outcome.grade) >= 0, 'tutorial grade ' + s.outcome.grade);
});

/* ---------- save / load ---------- */
test('saving and loading mid-game does not change the result', () => {
  const s = E.newGame({ scenario: 'aiBoom', seed: 9001 });
  for (let q = 0; q < 6; q++) E.resolveQuarter(s, ctx.FabStrategies.grow(s));
  const loaded = JSON.parse(JSON.stringify(s)); // what the UI writes to localStorage
  while (!s.gameOver) E.resolveQuarter(s, ctx.FabStrategies.grow(s));
  while (!loaded.gameOver) E.resolveQuarter(loaded, ctx.FabStrategies.grow(loaded));
  assert.equal(loaded.outcome.score, s.outcome.score);
  assert.equal(JSON.stringify(loaded), JSON.stringify(s));
});

test('invalid decisions are clamped, not trusted', () => {
  const s = E.newGame({ scenario: 'standard', seed: 5 });
  const d = Object.assign(E.suggestedDecisions(), { borrow: 1e9, euv: 99, gpuStartsTW: -50, waferOrder: 'abc' });
  const n = E.normalizeDecisions(d, s);
  assert.ok(n.borrow <= 800 && n.euv <= 5 && n.gpuStartsTW >= 0 && n.waferOrder >= 0);
});

/* ---------- balance: risk and reward ---------- */
test('high-risk routes pay more on average but swing more than the safe route', () => {
  const run = (st) => { const xs = []; for (let i = 1; i <= 16; i++) xs.push(play(ctx, 'standard', i * 7919, st).outcome.score); return stats(xs); };
  const safe = run('grow');
  const n3 = run('n3');
  const soic = run('soic');
  const mid = run('cowosL');
  assert.ok(n3.mean > safe.mean + 150, '3nm should pay off: ' + Math.round(n3.mean) + ' vs ' + Math.round(safe.mean));
  assert.ok(soic.mean > safe.mean + 120, 'SoIC should pay off: ' + Math.round(soic.mean));
  assert.ok(mid.mean > safe.mean && mid.mean < Math.max(n3.mean, soic.mean), 'CoWoS-L sits in the middle');
  assert.ok(n3.sd > safe.sd && soic.sd > safe.sd, 'high-risk routes should vary more');
});

test('ramp risk is drawn only for the research that has it, and only once', () => {
  const s = play(ctx, 'standard', 31337, 'soic');
  assert.ok(s.ramp && ['fast', 'normal', 'slow'].indexOf(s.ramp.hybrid) >= 0);
  assert.equal(s.ramp.n3, undefined);
  const g = play(ctx, 'standard', 31337, 'grow');
  assert.equal(g.ramp, undefined, 'no research, no ramp draw');
});
