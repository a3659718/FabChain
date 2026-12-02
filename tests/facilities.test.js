/* 3D facility content tests: every facility, task, kiosk and tour stop has text, and every bonus exists in the engine. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./harness');

const ctx = load(['js/engine.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js', 'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js', 'js/fab3d.js']);
const W = ctx.FabWalk;
const E = ctx.FabEngine;
const S = ctx.FabI18n.STRINGS;
const LANGS = ['en', 'zh-TW'];
const has = (k) => LANGS.forEach((l) => assert.ok(S[l][k], l + ' is missing ' + k));

test('every facility has a name, location, description, zones line and welcome', () => {
  W.FACILITIES.forEach((f) => ['name', 'loc', 'desc', 'zones', 'welcome', 'sign'].forEach((k) => has('fac.' + f + '.' + k)));
});

test('every cowork task has a bonus the engine knows and bonus text', () => {
  W.TASKS.forEach((task) => {
    const b = W.BONUS[task];
    assert.ok(b, 'no bonus for ' + task);
    assert.ok(b[0] in E.COWORK_MAX, 'engine has no cap for ' + b[0]);
    assert.ok(b[1] <= E.COWORK_MAX[b[0]], task + ' bonus exceeds the cap');
    has('fw.bonus.' + b[0]);
    has('cw.' + b[0]);
  });
});

test('every tour stop has kiosk text and a step explanation', () => {
  Object.keys(W.FLOW).forEach((group) => {
    W.FLOW[group].forEach((id) => { has('kiosk.' + id + '.t'); has('kiosk.' + id + '.d'); has('flow.' + id); });
    has('flow.done.' + group);
  });
});
