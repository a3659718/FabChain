/*
 * Balance report (Node): plays every bot strategy and the example plan across many seeds.
 * Usage: node tools/balance_report.js [seeds=40] [scenario=standard]
 */
'use strict';
const { game, play, stats } = require('../tests/harness');

const n = Number(process.argv[2]) || 40;
const scenario = process.argv[3] || 'standard';
const ctx = game();
const strats = Object.keys(ctx.FabStrategies).concat(['example']);
console.log('scenario=' + scenario + ' seeds=' + n);
console.log('strategy'.padEnd(10) + 'mean'.padStart(7) + 'sd'.padStart(7) + 'min'.padStart(7) + 'max'.padStart(7) + '  bankrupt  grades');
strats.forEach((st) => {
  const scores = [];
  const grades = {};
  let bankrupt = 0;
  for (let i = 1; i <= n; i++) {
    const s = play(ctx, scenario, i * 7919, st);
    scores.push(s.outcome.score);
    grades[s.outcome.grade] = (grades[s.outcome.grade] || 0) + 1;
    if (s.outcome.reason === 'bankrupt') bankrupt++;
  }
  const r = stats(scores);
  console.log(st.padEnd(10) + String(Math.round(r.mean)).padStart(7) + String(Math.round(r.sd)).padStart(7) + String(r.min).padStart(7) +
    String(r.max).padStart(7) + String(bankrupt).padStart(10) + '  ' + ['S', 'A', 'B', 'C', 'D', 'F'].filter((g) => grades[g]).map((g) => g + ':' + grades[g]).join(' '));
});
