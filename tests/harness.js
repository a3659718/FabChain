/*
 * Test harness: loads the browser scripts (engine, guide, balance bots, i18n) into one
 * sandbox so tests can drive the game exactly like the UI does, without a browser.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function load(files) {
  const ctx = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, Error, Infinity, NaN, isFinite, parseInt, parseFloat };
  ctx.self = ctx;
  ctx.window = ctx;
  // balance.js wires a button on DOMContentLoaded; give it a harmless stub
  ctx.document = { addEventListener() {}, getElementById() { return null; } };
  vm.createContext(ctx);
  files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return ctx;
}

const game = () => load(['js/engine.js', 'js/guide.js', 'js/balance.js']);
const i18n = () => load(['js/i18n.js', 'js/i18n-extra.js', 'js/i18n-round3.js', 'js/i18n-guide.js', 'js/i18n-tour.js', 'js/i18n-fab.js', 'js/i18n-fab2.js', 'js/i18n-regions.js', 'js/i18n-ai.js', 'js/i18n-simple.js', 'js/i18n-crisis.js', 'js/i18n-viz.js', 'js/i18n-learn.js']);

const fmt = { cnt: (n) => String(Math.round(n)), money: (n) => '$' + Math.round(n / 1e6) + 'M' };

/** Play a whole game with a bot strategy (or 'example' = the in-game example plan every quarter). */
function play(ctx, scenario, seed, strat, hook) {
  const E = ctx.FabEngine;
  const s = E.newGame({ scenario, seed });
  while (!s.gameOver) {
    const d = strat === 'example' ? ctx.FabGuide.suggest(s, E.suggestedDecisions(), fmt).d : ctx.FabStrategies[strat](s);
    if (hook) hook(s, d);
    E.resolveQuarter(s, d);
  }
  return s;
}

function stats(xs) {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) * (b - mean), 0) / xs.length);
  return { mean, sd, min: Math.min.apply(null, xs), max: Math.max.apply(null, xs) };
}

module.exports = { load, game, i18n, play, stats, fmt, ROOT };
