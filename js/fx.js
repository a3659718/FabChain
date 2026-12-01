/*
 * FabChain FX — presentation-only animations: quarter-end playback on the map,
 * crisis effects, number tweens and toast notifications. No game logic here.
 * Everything is skipped when the viewer prefers reduced motion.
 */
(function (root) {
  'use strict';

  const SVGNS = 'http://www.w3.org/2000/svg';
  const REDUCED = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel) => document.querySelector(sel);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- number tweens ---------- */
  const tweens = new WeakMap();
  /** Animate el.textContent from `from` to `to`, formatting with fmt(value). */
  function tweenNumber(el, from, to, fmt, ms) {
    if (!el) return;
    if (REDUCED || from == null || !isFinite(from) || from === to) { el.textContent = fmt(to); return; }
    const prev = tweens.get(el);
    if (prev) cancelAnimationFrame(prev);
    const start = performance.now();
    const dur = ms || 650;
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) tweens.set(el, requestAnimationFrame(step));
      else { tweens.delete(el); el.classList.remove('fx-up', 'fx-down'); }
    };
    el.classList.add(to >= from ? 'fx-up' : 'fx-down');
    tweens.set(el, requestAnimationFrame(step));
  }

  /* ---------- toasts ---------- */
  function toast(title, text, kind) {
    let host = $('#toasts');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toasts';
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = '<b></b><span></span>';
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = text || '';
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 400); }, 4200);
  }

  /* ---------- map helpers ---------- */
  function nodeAnchor(id) {
    const g = $('#node-' + id);
    if (!g) return null;
    const b = g.getBBox();
    const m = g.transform.baseVal.consolidate();
    const tx = m ? m.matrix.e : 0;
    const ty = m ? m.matrix.f : 0;
    return { x: tx + b.width / 2, y: ty, cy: ty + b.height / 2 };
  }

  function layer() {
    let g = $('#fx-layer');
    if (!g) {
      g = document.createElementNS(SVGNS, 'g');
      g.id = 'fx-layer';
      $('#map').appendChild(g);
    }
    return g;
  }

  /** Floating label that rises and fades above a node. */
  function floatLabel(id, text, cls) {
    const a = nodeAnchor(id);
    if (!a || !text) return;
    const t = document.createElementNS(SVGNS, 'text');
    t.setAttribute('x', a.x);
    t.setAttribute('y', a.y - 8);
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'fx-float ' + (cls || ''));
    t.textContent = text;
    layer().appendChild(t);
    setTimeout(() => t.remove(), 1900);
  }

  /** A burst of bright particles running the whole length of a link path. */
  function burst(linkId, count, cls, dur) {
    const path = $('#link-' + linkId);
    if (!path) return;
    const len = path.getTotalLength();
    const g = layer();
    const start = performance.now();
    const dots = [];
    for (let i = 0; i < count; i++) {
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('r', 5);
      c.setAttribute('class', 'fx-dot ' + (cls || ''));
      g.appendChild(c);
      dots.push({ c, delay: i * (dur / count) * 0.5 });
    }
    const frame = (now) => {
      let alive = false;
      dots.forEach((d) => {
        const k = (now - start - d.delay) / dur;
        if (k < 0) { d.c.setAttribute('opacity', 0); alive = true; return; }
        if (k > 1) { d.c.remove(); return; }
        alive = true;
        const pt = path.getPointAtLength(k * len);
        d.c.setAttribute('cx', pt.x);
        d.c.setAttribute('cy', pt.y);
        d.c.setAttribute('opacity', k < 0.85 ? 1 : (1 - k) / 0.15);
      });
      if (alive) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function flashNode(id, cls, ms) {
    const g = $('#node-' + id);
    if (!g) return;
    g.classList.add(cls);
    setTimeout(() => g.classList.remove(cls), ms || 900);
  }

  function skipControl(label) {
    const panel = $('#sec-map');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ghost small fx-skip';
    b.textContent = label;
    panel.appendChild(b);
    return b;
  }

  /* ---------- quarter playback ---------- */
  /**
   * Replays the quarter on the map: materials → fab → packaging → test → customers.
   * steps: [{ node, link, text, cls }], revenue label on the last step. Resolves when done or skipped.
   */
  async function playQuarter(steps, skipLabel) {
    if (REDUCED || document.hidden || !$('#map')) return;
    const map = $('#sec-map');
    const r = map.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) {
      map.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await sleep(450);
    }
    let skipped = false;
    const btn = skipControl(skipLabel);
    btn.addEventListener('click', () => { skipped = true; });
    map.classList.add('fx-playing');
    for (const s of steps) {
      if (skipped) break;
      flashNode(s.node, 'fx-pulse', 700);
      if (s.link) burst(s.link, 8, s.cls, 650);
      floatLabel(s.node, s.text, s.cls);
      await sleep(560);
    }
    if (!skipped) await sleep(500);
    map.classList.remove('fx-playing');
    btn.remove();
    const l = $('#fx-layer');
    if (l) l.innerHTML = '';
  }

  /* ---------- crisis effects ---------- */
  const CRISIS = {
    earthquake: { map: 'fx-quake', nodes: ['fab'], node: 'fx-alarm' },
    exportBlock: { nodes: [], node: 'fx-alarm' },
    aiBoom: { nodes: ['market', 'packaging'], node: 'fx-boom' },
    cowosCrunch: { nodes: ['packaging'], node: 'fx-alarm' },
    resistShortage: { nodes: ['materials', 'fab'], node: 'fx-alarm' },
    autoCorrection: { nodes: ['market'], node: 'fx-alarm' },
    typhoon: { map: 'fx-storm', nodes: [], node: 'fx-alarm' }
  };
  const LEG_LINK = { l1: 'l1', l2: 'l2', l3: 'l3', l4: 'l4', eq: 'eq' };

  async function crisis(ev, title) {
    if (REDUCED || !ev || !$('#map')) return;
    const c = CRISIS[ev.id] || { nodes: [] };
    const map = $('#map');
    const panel = $('#sec-map');
    const banner = document.createElement('div');
    banner.className = 'fx-banner';
    banner.textContent = '⚠ ' + title;
    panel.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add('in'));
    if (c.map) map.classList.add(c.map);
    c.nodes.forEach((n) => flashNode(n, c.node, 1700));
    if (ev.id === 'exportBlock' && ev.data && LEG_LINK[ev.data.leg]) {
      const p = $('#link-' + LEG_LINK[ev.data.leg]);
      if (p) { p.classList.add('fx-snap'); setTimeout(() => p.classList.remove('fx-snap'), 1700); }
      burst(LEG_LINK[ev.data.leg], 6, 'red', 500);
    }
    if (ev.id === 'aiBoom') { burst('l3', 10, 'gold', 700); burst('l2', 8, 'gold', 700); }
    if (ev.id === 'typhoon') ['l1', 'l2', 'l4'].forEach((l) => burst(l, 5, 'sea', 900));
    await sleep(1700);
    if (c.map) map.classList.remove(c.map);
    banner.classList.remove('in');
    setTimeout(() => banner.remove(), 400);
  }

  root.FabFX = { tweenNumber, toast, playQuarter, crisis, reduced: REDUCED };
})(typeof self !== 'undefined' ? self : this);
