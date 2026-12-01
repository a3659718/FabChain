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
