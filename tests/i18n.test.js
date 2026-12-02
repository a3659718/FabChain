/* i18n tests: English and Traditional Chinese have the same keys and the same {placeholders}. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { i18n } = require('./harness');

const S = i18n().FabI18n.STRINGS;
const en = S.en;
const zh = S['zh-TW'];
const holes = (s) => (typeof s === 'string' ? (s.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join(',') : '');

test('every English key has a Chinese translation and vice versa', () => {
  const missingZh = Object.keys(en).filter((k) => !(k in zh));
  const missingEn = Object.keys(zh).filter((k) => !(k in en));
  assert.deepEqual(missingZh, [], 'missing in zh-TW');
  assert.deepEqual(missingEn, [], 'missing in en');
});

test('placeholders match between languages', () => {
  const bad = Object.keys(en).filter((k) => k in zh && holes(en[k]) !== holes(zh[k]));
  assert.deepEqual(bad, []);
});

test('no key is defined in two different string files (a later file would silently overwrite it)', () => {
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, '..', 'js');
  // intentional revisions: a later file updates an earlier text on purpose
  const ALLOW = new Set(['fw.help', 'fw.helpTouch', 'mini.spc.why.beyond', 'mini.spc.why.run', 'mini.spc.why.trend', 'mini.spc.why.ok', 'fw.guide1', 'fw.guide5', 'coach.1']);
  const seen = {};
  const dup = [];
  fs.readdirSync(dir).filter((f) => /^i18n.*\.js$/.test(f)).forEach((f) => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const keys = new Set((src.match(/^\s*'([a-zA-Z0-9_.]+)':/gm) || []).map((m) => m.trim().slice(1, m.trim().indexOf("'", 1))));
    keys.forEach((k) => { if (seen[k] && seen[k] !== f && !ALLOW.has(k)) dup.push(k + ' (' + seen[k] + ', ' + f + ')'); else seen[k] = f; });
  });
  assert.deepEqual(dup, []);
});
