/* Learning center tests: SPC rule detection, generated charts, quiz and career content completeness. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const ctx = load(['js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js', 'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js', 'js/learn.js']);
const L = ctx.FabLearn;
const S = ctx.FabI18n.STRINGS;

test('SPC rule detectors on hand-made series', () => {
  const flat = [0.5, -0.4, 0.2, -0.6, 0.3, -0.2, 0.4, -0.5, 0.1, -0.3, 0.6, -0.1];
  assert.deepEqual(L.spc.rules(flat), []);
  assert.deepEqual(L.spc.rules(flat.map((v, i) => (i === 5 ? 3.4 : v))), ['beyond']);
  assert.deepEqual(L.spc.rules([0.2, -0.3, 2.4, 0.1, 2.5, -0.2, 0.3, -0.4, 0.2, -0.1]), ['twoOfThree']);
  assert.deepEqual(L.spc.rules([0.2, -0.3, 1.4, 1.5, 0.4, 1.6, 1.3, -0.4, 0.2, -0.1]), ['fourOfFive']);
  assert.deepEqual(L.spc.rules([-0.3, 0.2, 0.5, 0.3, 0.6, 0.2, 0.7, 0.4, 0.3, -0.5, 0.2]), ['run']);
  assert.deepEqual(L.spc.rules([0.3, -0.2, -1.5, -1.0, -0.5, 0.0, 0.5, 0.9, -0.3, 0.2]), ['trend']);
});

test('generated SPC charts break exactly the intended rule at every level', () => {
  Object.keys(L.spc.LEVELS).forEach((level) => {
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const c = L.spc.make(level);
      const hit = L.spc.rules(c.pts);
      if (c.kind === 'ok') assert.deepEqual(hit, [], level + ' ok chart breaks ' + hit);
      else assert.deepEqual(hit, [c.kind], level + ' ' + c.kind + ' chart breaks ' + hit);
      assert.deepEqual(Array.from(c.options).sort(), Array.from(L.spc.LEVELS[level]).sort());
      seen.add(c.kind);
    }
    assert.equal(seen.size, L.spc.LEVELS[level].length, level + ' should produce every kind');
  });
});

test('every quiz question has a question, four answers and an explanation in both languages', () => {
  ['en', 'zh-TW'].forEach((lang) => {
    L.MODULES.forEach((m) => {
      for (let i = 1; i <= L.POOL; i++) {
        ['q', 'a0', 'a1', 'a2', 'a3', 'why'].forEach((f) => assert.ok(S[lang]['qz.' + m + '.' + i + '.' + f], lang + ' qz.' + m + '.' + i + '.' + f));
        const answers = [0, 1, 2, 3].map((a) => S[lang]['qz.' + m + '.' + i + '.a' + a]);
        assert.equal(new Set(answers).size, 4, lang + ' qz.' + m + '.' + i + ' has duplicate answers');
      }
    });
  });
});

test('every career entry is complete in both languages', () => {
  ['en', 'zh-TW'].forEach((lang) => {
    L.JOBS.forEach((j) => ['name', 'short', 'do', 'skills', 'game', 'q1', 'q2', 'q3'].forEach((f) => assert.ok(S[lang]['job.' + j + '.' + f], lang + ' job.' + j + '.' + f)));
  });
});

test('every SPC kind has a label and an explanation', () => {
  ['en', 'zh-TW'].forEach((lang) => {
    L.spc.LEVELS.advanced.forEach((k) => {
      assert.ok(S[lang]['mini.spc.' + k], lang + ' mini.spc.' + k);
      assert.ok(S[lang]['mini.spc.why.' + k], lang + ' mini.spc.why.' + k);
    });
  });
});
