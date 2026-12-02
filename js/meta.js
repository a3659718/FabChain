/*
 * FabChain meta — achievements, the daily challenge seed, history charts and the
 * post-game analysis. Reads game state only; never changes game rules.
 */
(function (root) {
  'use strict';

  const ACH_KEY = 'fabchain_achievements_v1';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(ACH_KEY) || '{}'); } catch (e) { return {}; } },
    set(v) { try { localStorage.setItem(ACH_KEY, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- achievements ---------- */
  // check(ctx): ctx = { state, report, over } → true when earned
  const ACHIEVEMENTS = [
    { id: 'firstShip', icon: '📦', check: (c) => c.report && c.report.stats.market.completed > 0 },
    { id: 'n3', icon: '🔬', check: (c) => c.state.gpuNode === 'N3' && c.state.history.length > 0 },
    { id: 'chiplet', icon: '🧩', check: (c) => c.state.gpuArch === 'chiplet' && c.state.history.length > 0 },
    { id: 'cowos', icon: '🏗️', check: (c) => c.state.capacity.cowos > 12000 },
    { id: 'backupFab', icon: '🌏', check: (c) => c.state.sites.KR.adv > 0 || c.state.sites.US.adv > 0 },
    { id: 'steady', icon: '🛡️', check: (c) => {
      if (!c.report) return false;
      const q = c.report.quarter;
      const hit = c.state.activeEvents.concat(c.state._pastEvents || []).some((e) => q >= e.startQuarter && q <= e.endQuarter) ||
        c.state.history.some((h) => h.quarter === q - 1 && h.event);
      return hit && c.report.stats.market.failed === 0 && c.report.stats.market.completed > 0;
    } },
    { id: 'billion', icon: '💰', check: (c) => c.state.cash >= 1e9 },
    { id: 'rep90', icon: '⭐', check: (c) => c.state.reputation >= 90 },
    { id: 'teamPlayer', icon: '🤝', check: (c) => !!c.cowork },
    { id: 'sharpEye', icon: '🔍', check: (c) => (c.patrolFound || 0) >= 3 },
    { id: 'zeroDefect', icon: '✅', check: (c) => c.over && c.state.outcome.reason === 'complete' && c.state.history.every((h) => !h.costs || h.costs.rma === 0) },
    { id: 'noDefault', icon: '📜', check: (c) => c.over && c.state.outcome.reason === 'complete' && c.state.outcome.failed === 0 },
    { id: 'gradeA', icon: '🏅', check: (c) => c.over && (c.state.outcome.grade === 'A' || c.state.outcome.grade === 'S') },
    { id: 'gradeS', icon: '🏆', check: (c) => c.over && c.state.outcome.grade === 'S' }
  ];

  function localDate() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /** Returns the achievements newly unlocked by this context and stores them. */
  function evaluate(ctx) {
    const got = store.get();
    const fresh = [];
    ACHIEVEMENTS.forEach((a) => {
      if (got[a.id]) return;
      let ok = false;
      try { ok = a.check(ctx); } catch (e) { ok = false; }
      if (ok) { got[a.id] = localDate(); fresh.push(a); }
    });
    if (fresh.length) store.set(got);
    return fresh;
  }

  function achievementsHtml(t) {
    const got = store.get();
    const n = Object.keys(got).length;
    return '<p class="muted">' + t('ach.progress', { n, total: ACHIEVEMENTS.length }) + '</p><div class="ach-grid">' +
      ACHIEVEMENTS.map((a) => '<div class="ach ' + (got[a.id] ? 'on' : '') + '"><span class="ach-ico">' + (got[a.id] ? a.icon : '🔒') + '</span>' +
        '<span><b>' + esc(t('ach.' + a.id + '.name')) + '</b><small>' + esc(t('ach.' + a.id + '.desc')) + '</small>' +
        (got[a.id] ? '<small class="good">' + got[a.id] + '</small>' : '') + '</span></div>').join('') + '</div>';
  }

  /* ---------- daily challenge ---------- */
  function dailySeed(d) {
    d = d || new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  /* ---------- charts (hand-rolled SVG) ---------- */
  function lineChart(opts) {
    const W = 520;
    const H = 170;
    const L = 56;
    const R = 10;
    const T = 12;
    const B = 22;
    const n = opts.labels.length;
    const all = [];
    opts.series.forEach((s) => s.values.forEach((v) => { if (v != null && isFinite(v)) all.push(v); }));
    if (opts.ref != null) all.push(opts.ref);
    let lo = Math.min.apply(null, all.concat([opts.min != null ? opts.min : Infinity]));
    let hi = Math.max.apply(null, all.concat([opts.max != null ? opts.max : -Infinity]));
    if (opts.zero) lo = Math.min(lo, 0);
    if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.08;
    hi += pad;
    if (!opts.zero && opts.min == null) lo -= pad;
    // bar charts use slot centres so the outer bars stay inside the plot
    const x = opts.bars
      ? (i) => L + (i + 0.5) * (W - L - R) / Math.max(1, n)
      : (i) => L + (n <= 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1));
    const y = (v) => T + (hi - v) / (hi - lo) * (H - T - B);
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.title) + '">';
    for (let k = 0; k <= 3; k++) {
      const v = lo + (hi - lo) * k / 3;
      s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '"/>' +
        '<text class="axis" x="' + (L - 6) + '" y="' + (y(v) + 3.5).toFixed(1) + '" text-anchor="end">' + esc(opts.fmt(v)) + '</text>';
    }
    if (opts.ref != null) s += '<line class="ref" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(opts.ref).toFixed(1) + '" y2="' + y(opts.ref).toFixed(1) + '"/>';
    if (opts.zero && lo < 0) s += '<line class="ref" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '"/>';
    opts.labels.forEach((lab, i) => {
      if (n > 8 && i % 2 === 1 && i !== n - 1) return;
      s += '<text class="axis" x="' + x(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(lab) + '</text>';
    });
    if (opts.bars) {
      const bw = Math.max(4, (W - L - R) / Math.max(1, n) / (opts.bars.length + 1));
      opts.bars.forEach((b, j) => {
        b.values.forEach((v, i) => {
          const x0 = x(i) - bw * opts.bars.length / 2 + j * bw;
          const y0 = y(Math.max(0, v));
          const h = Math.abs(y(v) - y(0));
          s += '<rect x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + (bw - 1).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.5" style="fill:' + b.color + '"/>';
        });
      });
    }
    opts.series.forEach((ser) => {
      const pts = ser.values.map((v, i) => (v == null ? null : x(i).toFixed(1) + ',' + y(v).toFixed(1))).filter(Boolean);
      s += '<polyline points="' + pts.join(' ') + '" fill="none" style="stroke:' + ser.color + '" stroke-width="2.2" stroke-linejoin="round"' + (ser.dash ? ' stroke-dasharray="5 4"' : '') + '/>';
      const last = ser.values.length - 1;
      if (last >= 0 && ser.values[last] != null) s += '<circle cx="' + x(last).toFixed(1) + '" cy="' + y(ser.values[last]).toFixed(1) + '" r="3.5" style="fill:' + ser.color + '"/>';
    });
    s += '</svg>';
    const legend = opts.series.concat(opts.bars || []).map((ser) => '<span><i style="background:' + ser.color + '"></i>' + esc(ser.name) + '</span>').join('');
    return '<figure class="chart-box"><figcaption><b>' + esc(opts.title) + '</b><span class="legend-row">' + legend + '</span></figcaption>' + s + '</figure>';
  }

  function chartsHtml(state, t, money) {
    const h = state.history;
    if (!h.length) return '<p class="muted">' + t('ch.empty') + '</p>';
    const labels = h.map((x) => 'Q' + x.quarter);
    const M = (v) => money(v);
    const P = (v) => Math.round(v * 100) + '%';
    const met = (f) => h.map((x) => (x.metrics ? f(x.metrics) : null));
    return lineChart({ title: t('ch.cash'), labels, zero: true, fmt: M, series: [
      { name: t('ch.cashLine'), color: 'var(--cyan)', values: h.map((x) => x.cash) },
      { name: t('ch.netCash'), color: 'var(--amber)', dash: true, values: h.map((x) => x.cash - (x.loan || 0)) }
    ] }) +
      lineChart({ title: t('ch.pl'), labels, zero: true, fmt: M, series: [
        { name: t('ch.profit'), color: 'var(--text)', values: h.map((x) => x.profit) }
      ], bars: [
        { name: t('ch.revenue'), color: 'var(--green)', values: h.map((x) => x.revenue) },
        { name: t('ch.cost'), color: 'var(--red)', values: h.map((x) => x.cost) }
      ] }) +
      lineChart({ title: t('ch.util'), labels, min: 0, ref: 1, fmt: P, series: [
        { name: t('ch.fab'), color: 'var(--c-fab)', values: met((m) => m.util.fab) },
        { name: 'CoWoS', color: 'var(--c-packaging)', values: met((m) => m.util.cowos) },
        { name: t('ch.test'), color: 'var(--c-testing)', values: met((m) => m.util.test) }
      ] }) +
      lineChart({ title: t('ch.yield'), labels, fmt: P, series: [
        { name: 'GPU (TW)', color: 'var(--violet)', values: met((m) => m.yieldGpu) },
        { name: 'MCU', color: 'var(--c-market)', values: met((m) => m.yieldMcu) }
      ] }) +
      lineChart({ title: t('ch.rep'), labels, min: 0, max: 100, fmt: (v) => Math.round(v), series: [
        { name: t('ch.rep'), color: 'var(--green)', values: h.map((x) => x.reputation) }
      ] });
  }

  /* ---------- post-game analysis ---------- */
  function analysisHtml(state, t, money) {
    const h = state.history;
    if (!h.length) return '';
    const totals = {};
    let revenue = 0;
    h.forEach((x) => {
      revenue += x.revenue;
      Object.keys(x.costs || {}).forEach((k) => { totals[k] = (totals[k] || 0) + x.costs[k]; });
    });
    const keys = Object.keys(totals).filter((k) => totals[k] > 0).sort((a, b) => totals[b] - totals[a]);
    const max = totals[keys[0]] || 1;
    const LEAKS = ['penalties', 'rma', 'interest', 'holding', 'engineers'];
    let html = '<h3>' + t('an.where') + '</h3><div class="cost-bars">' + keys.map((k) =>
      '<div class="cb' + (LEAKS.indexOf(k) >= 0 ? ' leak' : '') + '"><span>' + esc(t('cost.' + k)) + '</span><i data-w="' + (totals[k] / max * 100).toFixed(1) + '"></i><b>' + money(totals[k]) + '</b></div>'
    ).join('') + '</div>';

    html += '<h3>' + t('an.bottlenecks') + '</h3><div class="bn-line">' + h.map((x) => {
      const b = x.metrics ? x.metrics.bottleneck : null;
      return '<span class="bn ' + (b || 'none') + '" title="Q' + x.quarter + '"><small>Q' + x.quarter + '</small>' + esc(b ? t('an.bn.' + b) : '—') + '</span>';
    }).join('') + '</div>';

    // rule-based insights
    const ins = [];
    const pct = (v) => (revenue > 0 ? v / revenue : 0);
    const count = (k) => h.filter((x) => x.metrics && x.metrics.bottleneck === k).length;
    const avg = (f) => { const v = h.filter((x) => x.metrics).map((x) => f(x.metrics)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
    if (pct(totals.penalties || 0) > 0.05) ins.push(['bad', t('ins.penalties', { v: money(totals.penalties) })]);
    if (pct(totals.rma || 0) > 0.02) ins.push(['bad', t('ins.rma', { v: money(totals.rma) })]);
    if (count('cowos') >= 3) ins.push(['warn', t('ins.cowos', { n: count('cowos') })]);
    if (count('test') >= 3) ins.push(['warn', t('ins.test', { n: count('test') })]);
    if (count('hbm') >= 2) ins.push(['warn', t('ins.hbm', { n: count('hbm') })]);
    if (avg((m) => m.util.fab) < 0.6) ins.push(['warn', t('ins.idle', { v: Math.round(avg((m) => m.util.fab) * 100) + '%' })]);
    if ((totals.interest || 0) > 0) ins.push(['warn', t('ins.interest', { v: money(totals.interest) })]);
    if (pct(totals.logistics || 0) > 0.04) ins.push(['warn', t('ins.freight', { v: money(totals.logistics) })]);
    if (!ins.length) ins.push(['good', t('ins.clean')]);
    html += '<h3>' + t('an.insights') + '</h3><ul class="insights">' + ins.map((i) => '<li class="' + i[0] + '">' + esc(i[1]) + '</li>').join('') + '</ul>';
    return html;
  }

  /** Apply bar widths after insertion (inline styles are set via CSSOM, not markup). */
  function hydrate(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.cost-bars i[data-w]'), (i) => { i.style.width = i.dataset.w + '%'; });
  }

  root.FabMeta = { ACHIEVEMENTS, evaluate, achievementsHtml, dailySeed, chartsHtml, analysisHtml, hydrate };
})(typeof self !== 'undefined' ? self : this);
