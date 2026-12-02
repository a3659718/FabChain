/* Quarter-report charts and mid-quarter surprises. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, fmt } = require('./harness');

const ctx = load(['js/engine.js', 'js/guide.js', 'js/balance.js', 'js/charts.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js',
  'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js']);
const E = ctx.FabEngine;
const Ch = ctx.FabCharts;
const I = ctx.FabI18n;
const cfmt = { t: I.t, cnt: fmt.cnt, money: fmt.money };

test('flow stages add up: each stage splits exactly into its parts', () => {
  const s = E.newGame({ scenario: 'standard', seed: 7 });
  for (let q = 0; q < 4; q++) {
    const r = E.resolveQuarter(s, E.suggestedDecisions());
    ['gpu', 'mcu'].forEach((p) => {
      Ch.flowStages(r, p).forEach((st) => {
        const sum = st.segs.reduce((a, x) => a + x[2], 0);
        assert.ok(st.segs.every((x) => x[2] >= 0), p + ' ' + st.key + ' negative segment');
        assert.equal(sum, st.total, p + ' ' + st.key + ' parts ' + sum + ' vs total ' + st.total);
      });
    });
  }
});

test('charts render SVG with no missing text in both languages', () => {
  const s = E.newGame({ scenario: 'standard', seed: 3 });
  E.resolveQuarter(s, E.suggestedDecisions());
  const r = E.resolveQuarter(s, E.suggestedDecisions());
  ['en', 'zh-TW'].forEach((lang) => {
    I.setLang(lang);
    const html = Ch.flow(r, 'gpu', cfmt) + Ch.waterfall(r, cfmt);
    assert.ok(html.indexOf('<svg') >= 0);
    assert.ok(!/\b(fc|wf)\.[a-zA-Z.]+/.test(html.replace(/class="[^"]*"/g, '')), 'untranslated key in ' + lang);
    assert.ok(!/NaN|undefined/.test(html));
  });
  I.setLang('en');
});

test('surprises: seeded, never in projections, the chosen option is paid and logged', () => {
  let s = null;
  let sp = null;
  for (let seed = 1; seed < 100 && !sp; seed++) {
    s = E.newGame({ scenario: 'standard', seed });
    E.resolveQuarter(s, E.suggestedDecisions());
    sp = E.pendingSurprise(s);
  }
  assert.ok(sp, 'some seed has a surprise in Q2');
  assert.deepEqual(E.pendingSurprise(s), sp, 'deterministic');
  const rng = s.rng;
  const pv = E.previewQuarter(s, E.suggestedDecisions()).report;
  assert.equal(pv.surprise, undefined, 'projection hides it');
  assert.equal(s.rng, rng);
  const active = sp.options[0];
  const a = E.cloneState(s);
  const ra = E.resolveQuarter(a, Object.assign(E.suggestedDecisions(), { surpriseChoice: active }));
  assert.equal(ra.surprise.choice, active);
  const cost = E.SURPRISES[sp.id].options[active].cost || 0;
  assert.ok(ra.costs.crisis >= cost);
  const b = E.cloneState(s);
  const rb = E.resolveQuarter(b, E.suggestedDecisions());
  assert.equal(rb.surprise.choice, sp.def, 'no answer = default');
  Object.keys(E.SURPRISES).forEach((id) => {
    ['t', 'd'].concat(Object.keys(E.SURPRISES[id].options)).forEach((k) => ['en', 'zh-TW'].forEach((lang) => assert.ok(I.STRINGS[lang]['sp.' + id + '.' + k], lang + ' sp.' + id + '.' + k)));
  });
});

test('a surprise handled early on the floor costs half and skips nothing else', () => {
  let s = null;
  let sp = null;
  for (let seed = 1; seed < 200; seed++) {
    s = E.newGame({ scenario: 'standard', seed });
    E.resolveQuarter(s, E.suggestedDecisions());
    sp = E.pendingSurprise(s);
    if (sp && E.SURPRISES[sp.id].options[sp.options[0]].cost) break;
  }
  const k = sp.options[0];
  const full = E.resolveQuarter(E.cloneState(s), Object.assign(E.suggestedDecisions(), { surpriseChoice: k }));
  const early = E.resolveQuarter(E.cloneState(s), Object.assign(E.suggestedDecisions(), { surpriseChoice: k, surpriseEarly: true }));
  const cost = E.SURPRISES[sp.id].options[k].cost;
  assert.equal(full.costs.crisis - early.costs.crisis, cost * E.CONFIG.surpriseEarlyCost);
  assert.ok(early.surprise.early && !full.surprise.early);
  assert.ok(E.SURPRISE_FLOOR[sp.id] && E.SURPRISE_FLOOR[sp.id].fac);
  Object.keys(E.SURPRISES).forEach((id) => assert.ok(E.SURPRISE_FLOOR[id], 'floor place for ' + id));
});

test('first-time tips and the patrol achievement have text in both languages', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui.js'), 'utf8');
  const block = src.slice(src.indexOf('const HINTS = ['), src.indexOf('];', src.indexOf('const HINTS = [')));
  const ids = Array.from(block.matchAll(/id: '([a-z0-9]+)'/gi)).map((m) => m[1]);
  assert.ok(ids.length >= 5, 'found the tip list');
  ['en', 'zh-TW'].forEach((lang) => {
    ids.forEach((id) => ['t', 'd'].forEach((k) => assert.ok(I.STRINGS[lang]['hint.' + id + '.' + k], lang + ' hint.' + id + '.' + k)));
    ['hint.once', 'hint.menuOn', 'hint.menuOff', 'hint.patrol3d', 'ach.sharpEye.name', 'ach.sharpEye.desc'].forEach((k) => assert.ok(I.STRINGS[lang][k], lang + ' ' + k));
  });
});
