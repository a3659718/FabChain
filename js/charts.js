/*
 * FabChain charts — small SVG charts for the quarter report and the map.
 *
 * FabCharts.flow(report, product, ctx)   → HTML: a stage-by-stage flow (fab dies → packaging → test → shipped) where
 *                                          each stage is one bar split into continues / waiting / lost, joined by bands.
 * FabCharts.waterfall(report, ctx)       → HTML: revenue, cost groups stepping down, net profit.
 *   ctx = { t, cnt, money }
 */
(function (root) {
  'use strict';

  const C = { go: '#22d3ee', wait: '#fbbf24', loss: '#f43f5e', escape: '#fb7185', up: '#34d399', down: '#f43f5e', net: '#a78bfa', ink: '#cbd5e1', muted: '#7b8aa3', grid: '#1e2b42' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Stages for one product from a resolved quarter report. */
  function flowStages(r, p) {
    const fab = r.stats.fab.out[p];
    const pk = r.stats.packaging[p];
    const ts = r.stats.testing[p];
    const dies = fab.good + fab.bad + fab.cpCaught;
    const okToTest = Math.max(0, pk.processed - pk.newlyBad - pk.wastedOnBad);
    return [
      { key: 'fab', total: dies, segs: [['go', 'sent', fab.good + fab.bad], ['loss', 'cp', fab.cpCaught]] },
      { key: 'pkg', total: pk.load, segs: [['go', 'packaged', pk.processed], ['wait', 'pkgWait', pk.backlog]] },
      { key: 'pkgOut', total: pk.processed, segs: [['go', 'good', okToTest], ['loss', 'pkgBad', pk.newlyBad], ['loss', 'knownBad', pk.wastedOnBad]] },
      { key: 'test', total: ts.load, segs: [['go', 'shipped', ts.passed - ts.escaped], ['escape', 'escaped', ts.escaped], ['loss', 'caught', ts.caught], ['wait', 'testWait', ts.backlog]] }
    ];
  }

  function flow(r, p, ctx) {
    const t = ctx.t;
    const stages = flowStages(r, p);
    const max = Math.max(1, ...stages.map((s) => s.total));
    const W = ctx.w || 560;
    const narrow = W < 450;
    const X0 = narrow ? 0 : 118;
    const TOP = narrow ? 16 : 0;   // narrow: the stage name sits above its bar
    const BW = W - X0 - 8;
    const ROW = narrow ? 64 : 52;
    const BH = 18;
    let svg = '<svg class="flowchart" viewBox="0 0 ' + W + ' ' + (stages.length * ROW + 6 + TOP) + '" role="img" aria-label="' + esc(t('fc.aria')) + '">';
    let prevGo = null;
    stages.forEach((st, i) => {
      const y = 8 + i * ROW + TOP;
      if (narrow) svg += '<text x="0" y="' + (y - 5) + '" class="fc-stage">' + esc(t('fc.st.' + st.key)) + ' <tspan class="fc-num">' + ctx.cnt(st.total) + '</tspan></text>';
      else {
        svg += '<text x="0" y="' + (y + 13) + '" class="fc-stage">' + esc(t('fc.st.' + st.key)) + '</text>';
        svg += '<text x="0" y="' + (y + 27) + '" class="fc-num">' + ctx.cnt(st.total) + '</text>';
      }
      svg += '<rect x="' + X0 + '" y="' + y + '" width="' + BW + '" height="' + BH + '" rx="3" fill="' + C.grid + '" opacity="0.35"/>';
      let x = X0;
      const labels = [];
      st.segs.forEach(([kind, label, v]) => {
        if (v <= 0) return;
        const w = Math.max(2, v / max * BW);
        svg += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + Math.max(1, w - 2).toFixed(1) + '" height="' + BH + '" rx="3" fill="' + C[kind] + '"' +
          (kind === 'escape' ? ' fill-opacity="0.55" stroke="' + C.escape + '" stroke-dasharray="3 2"' : '') + '><title>' + esc(t('fc.seg.' + label) + ': ' + ctx.cnt(v) + ' (' + Math.round(v / Math.max(1, st.total) * 100) + '%)') + '</title></rect>';
        if (kind === 'go' && i < stages.length - 1) prevGo = { x0: x, x1: x + w - 2, y: y + BH };
        labels.push('<tspan fill="' + (kind === 'go' ? C.ink : C[kind]) + '">' + esc(t('fc.seg.' + label)) + ' ' + ctx.cnt(v) + '</tspan>');
        x += w;
      });
      svg += '<text x="' + X0 + '" y="' + (y + BH + 14) + '" class="fc-lbl">' + labels.join('<tspan fill="' + C.muted + '">  ·  </tspan>') + '</text>';
      // band from this stage's continuing part to the start of the next bar
      if (i < stages.length - 1 && prevGo) {
        const ny = 8 + (i + 1) * ROW + TOP;
        const nextW = Math.max(2, stages[i + 1].total / max * BW);
        const a = prevGo;
        const b0 = X0;
        const b1 = X0 + Math.min(nextW, a.x1 - a.x0 + 0.01) ;
        svg += '<path d="M' + a.x0 + ' ' + (a.y + 18) + ' C' + a.x0 + ' ' + (ny - 4) + ' ' + b0 + ' ' + (a.y + 22) + ' ' + b0 + ' ' + ny +
          ' L' + b1 + ' ' + ny + ' C' + b1 + ' ' + (a.y + 22) + ' ' + a.x1 + ' ' + (ny - 4) + ' ' + a.x1 + ' ' + (a.y + 18) + ' Z" fill="' + C.go + '" opacity="0.13"/>';
        prevGo = null;
      }
    });
    svg += '</svg>';
    const legend = '<div class="fc-legend">' + [['go', 'fc.lg.go'], ['wait', 'fc.lg.wait'], ['loss', 'fc.lg.loss'], ['escape', 'fc.lg.escape']]
      .map(([k, key]) => '<span><i style="background:' + C[k] + '"></i>' + esc(t(key)) + '</span>').join('') + '</div>';
    // the biggest leak, in words
    const leaks = [];
    stages.forEach((st) => st.segs.forEach(([kind, label, v]) => { if (kind !== 'go' && v > 0) leaks.push([label, v, st.total]); }));
    leaks.sort((a, b) => b[1] - a[1]);
    const note = leaks.length ? '<p class="fc-note">' + t('fc.biggest', { what: t('fc.seg.' + leaks[0][0]), n: ctx.cnt(leaks[0][1]), pct: Math.round(leaks[0][1] / Math.max(1, leaks[0][2]) * 100) }) + '</p>' : '';
    return svg + legend + note;
  }

  /** Revenue, then cost groups stepping down, then net profit. */
  function waterfall(r, ctx) {
    const t = ctx.t;
    const c = r.costs;
    const groups = [
      ['production', (c.fab || 0) + (c.materials || 0) + (c.design || 0)],
      ['backend', (c.packaging || 0) + (c.testing || 0)],
      ['logistics', c.logistics || 0],
      ['invest', (c.equipment || 0) + (c.rd || 0)],
      ['overhead', (c.opex || 0) + (c.holding || 0) + (c.interest || 0)],
      ['leaks', (c.penalties || 0) + (c.rma || 0) + (c.crisis || 0) + (c.engineers || 0)]
    ].filter((g) => g[1] > 0);
    const bars = [{ key: 'revenue', from: 0, to: r.revenue, kind: 'up' }];
    let level = r.revenue;
    groups.forEach(([k, v]) => { bars.push({ key: k, from: level, to: level - v, kind: 'down' }); level -= v; });
    bars.push({ key: 'net', from: 0, to: r.profit, kind: 'net' });
    const hi = Math.max(0, ...bars.map((b) => Math.max(b.from, b.to)));
    const lo = Math.min(0, ...bars.map((b) => Math.min(b.from, b.to)));
    const W = ctx.w || 560;
    const H = 214;
    const top = 18;
    const bot = 56;
    const sy = (v) => top + (hi - v) / Math.max(1, hi - lo) * (H - top - bot);
    const n = bars.length;
    const slot = (W - 10) / n;
    const bw = Math.min(54, slot * 0.62);
    let svg = '<svg class="waterfall" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('wf.aria')) + '">';
    svg += '<line x1="0" x2="' + W + '" y1="' + sy(0) + '" y2="' + sy(0) + '" stroke="' + C.muted + '" stroke-width="1"/>';
    bars.forEach((b, i) => {
      const x = 5 + i * slot + (slot - bw) / 2;
      const y1 = sy(Math.max(b.from, b.to));
      const y2 = sy(Math.min(b.from, b.to));
      const col = b.kind === 'up' ? C.up : b.kind === 'down' ? C.down : (b.to >= 0 ? C.up : C.down);
      const v = b.kind === 'down' ? -(b.from - b.to) : b.to;
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1.5, y2 - y1).toFixed(1) + '" rx="3" fill="' + col + '"' +
        (b.kind === 'net' ? ' stroke="' + C.ink + '" stroke-width="1"' : '') + '><title>' + esc(t('wf.' + b.key) + ': ' + (v < 0 ? '−' : '') + ctx.money(Math.abs(v))) + '</title></rect>';
      if (i < n - 1 && b.kind !== 'net') {
        const yy = sy(b.to);
        svg += '<line x1="' + (x + bw) + '" x2="' + (x + slot) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + C.muted + '" stroke-dasharray="2 2"/>';
      }
      const vy = v >= 0 ? y1 - 4 : y2 + 11;
      svg += '<text x="' + (x + bw / 2) + '" y="' + vy.toFixed(1) + '" class="wf-val" text-anchor="middle">' + (v < 0 ? '−' : '') + esc(ctx.money(Math.abs(v))) + '</text>';
      svg += '<text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" class="wf-lbl" text-anchor="middle">' + esc(t('wf.' + b.key)) + '</text>';
    });
    svg += '</svg>';
    return svg;
  }

  root.FabCharts = { flow, flowStages, waterfall };
})(typeof self !== 'undefined' ? self : this);
