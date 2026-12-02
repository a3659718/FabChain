/* "Why this result" explanations: sensible reasons, every key translated, no unfilled placeholders. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, fmt } = require('./harness');

const ctx = load(['js/engine.js', 'js/guide.js', 'js/balance.js', 'js/explain.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js',
  'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-learn.js']);
const E = ctx.FabEngine;
const X = ctx.FabExplain;
const I = ctx.FabI18n;

test('quarter 1 with no signed orders explains the missing revenue and the pipeline lag', () => {
  const s = E.newGame({ scenario: 'tutorial', seed: 20240101 });
  const r = E.resolveQuarter(s, E.suggestedDecisions());
  const x = X.quarter(r, s, fmt);
  const keys = x.lines.map((l) => l.key);
  assert.ok(keys.indexOf('xp.noOrders') >= 0 || keys.indexOf('xp.noDeliveries') >= 0 || keys.indexOf('xp.revenue') >= 0);
  if (r.opProfit < 0) assert.ok(keys.indexOf('xp.lag') >= 0);
  assert.ok(x.tip && x.tip.key.indexOf('xp.tip.') === 0);
  assert.ok(keys.filter((k) => k.indexOf('xp.cost.') === 0).length <= 2, 'at most two cost lines');
});

test('every explanation across many games is translated and fully filled in both languages', () => {
  const seen = new Set();
  ['standard', 'aiBoom', 'geoStorm', 'aiServer', 'autoShortage'].forEach((scn) => {
    ['naive', 'grow', 'soic', 'example'].forEach((st) => {
      const s = E.newGame({ scenario: scn, seed: 7919 });
      while (!s.gameOver) {
        const d = st === 'example' ? ctx.FabGuide.suggest(s, E.suggestedDecisions(), fmt).d : ctx.FabStrategies[st](s);
        const r = E.resolveQuarter(s, d);
        const x = X.quarter(r, s, fmt);
        x.lines.concat(x.tip ? [x.tip] : []).forEach((l) => {
          seen.add(l.key);
          ['en', 'zh-TW'].forEach((lang) => {
            I.setLang(lang);
            const txt = I.t(l.key, l.params);
            assert.notEqual(txt, l.key, 'missing text ' + l.key + ' (' + lang + ')');
            assert.ok(!/\{\w+\}/.test(txt), 'unfilled placeholder in ' + l.key + ': ' + txt);
          });
        });
      }
    });
  });
  I.setLang('en');
  assert.ok(seen.size >= 10, 'explanations cover many situations: ' + [...seen].join(', '));
});

test('a bottleneck quarter names the bottleneck and suggests a fix', () => {
  const s = E.newGame({ scenario: 'standard', seed: 3 });
  const d = Object.assign(E.suggestedDecisions(), { gpuStartsTW: 800, waferOrder: 0 });
  E.resolveQuarter(s, d);
  const r = E.resolveQuarter(s, Object.assign(E.suggestedDecisions(), { hbmOrder: 0 }));
  const x = X.quarter(r, s, fmt);
  const keys = x.lines.map((l) => l.key);
  assert.ok(keys.some((k) => k.indexOf('xp.bn.') === 0), keys.join(','));
});
