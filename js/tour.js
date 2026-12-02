/*
 * FabChain guided tour — dims the screen, spotlights one UI area at a time and explains it.
 * Steps can wait for the player to do something (e.g. tick an order) and then advance.
 *
 * FabTour.start(steps, opts)  steps: [{ target: () => Element|null, title, text, waitFor?: () => bool, tryText? }]
 * FabTour.spot(element, title, text)  one-off spotlight (used by the coach's "Show me")
 */
(function (root) {
  'use strict';

  let ui = null;
  let state = null;

  function build(labels) {
    const el = document.createElement('div');
    el.className = 'tour';
    el.innerHTML =
      '<div class="tour-block"></div>' +
      '<div class="tour-spot"></div>' +
      '<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title">' +
      '<div class="tour-step"></div><h3 id="tour-title"></h3><p class="tour-text"></p><p class="tour-try hidden"></p>' +
      '<div class="tour-actions"><button type="button" class="btn ghost small tour-skip"></button>' +
      '<span class="tour-gap"></span><button type="button" class="btn ghost small tour-back"></button>' +
      '<button type="button" class="btn primary small tour-next"></button></div></div>';
    document.body.appendChild(el);
    const q = (s) => el.querySelector(s);
    const parts = {
      el, block: q('.tour-block'), spot: q('.tour-spot'), card: q('.tour-card'), step: q('.tour-step'),
      title: q('#tour-title'), text: q('.tour-text'), tryText: q('.tour-try'), skip: q('.tour-skip'), back: q('.tour-back'), next: q('.tour-next')
    };
    parts.skip.textContent = labels.skip;
    parts.back.textContent = labels.back;
    return parts;
  }

  function rectOf(target) {
    if (!target) return null;
    const r = target.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    const pad = 6;
    return {
      left: Math.max(4, r.left - pad), top: Math.max(4, r.top - pad),
      right: Math.min(innerWidth - 4, r.right + pad), bottom: Math.min(innerHeight - 4, r.bottom + pad)
    };
  }

  /** Dim everything except the spotlight hole; the hole stays clickable for "try it" steps. */
  function paint(rect) {
    if (!ui) return; // the tour ended before a delayed repaint ran
    if (!rect) {
      ui.spot.classList.add('hidden');
      ui.block.style.clipPath = 'none';
    } else {
      ui.spot.classList.remove('hidden');
      Object.assign(ui.spot.style, { left: rect.left + 'px', top: rect.top + 'px', width: (rect.right - rect.left) + 'px', height: (rect.bottom - rect.top) + 'px' });
      const p = (x, y) => x + 'px ' + y + 'px';
      ui.block.style.clipPath = 'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ' +
        [p(rect.left, rect.top), p(rect.right, rect.top), p(rect.right, rect.bottom), p(rect.left, rect.bottom), p(rect.left, rect.top)].join(', ') + ')';
    }
    placeCard(rect);
  }

  function placeCard(rect) {
    const c = ui.card;
    const narrow = innerWidth < 720;
    // phones: bottom sheet; desktop without a target: centred dialog (never both)
    c.classList.toggle('sheet', narrow);
    // a phone sheet moves to the top when the spotlight sits in the lower half (e.g. the bottom bar)
    c.classList.toggle('top', narrow && !!rect && rect.top > innerHeight * 0.5);
    c.classList.toggle('centered', !rect && !narrow);
    if (narrow || !rect) { c.style.left = ''; c.style.top = ''; return; }
    const cw = c.offsetWidth;
    const ch = c.offsetHeight;
    const M = 12;
    let left;
    let top;
    if (rect.bottom + M + ch <= innerHeight - M) top = rect.bottom + M;            // below
    else if (rect.top - M - ch >= M) top = rect.top - ch - M;                     // above
    if (top != null) {
      left = Math.min(Math.max(M, rect.left), innerWidth - cw - M);
    } else {
      // no room above or below (tall target): beside it, else over its top-right corner
      top = Math.min(Math.max(M, rect.top), innerHeight - ch - M);
      if (rect.right + M + cw <= innerWidth - M) left = rect.right + M;
      else if (rect.left - M - cw >= M) left = rect.left - cw - M;
      else left = innerWidth - cw - M;
    }
    c.style.left = Math.max(M, left) + 'px';
    c.style.top = Math.max(M, top) + 'px';
  }

  function show(i) {
    const s = state.steps[i];
    state.index = i;
    clearInterval(state.poll);
    const target = s.target ? s.target() : null;
    if (target && target.scrollIntoView) {
      const r = target.getBoundingClientRect();
      const reserve = innerWidth < 720 ? 0.45 : 0.15;
      const tall = r.height > innerHeight * (1 - reserve) - 70;
      if (r.top < 70 || r.bottom > innerHeight * (1 - reserve)) target.scrollIntoView({ block: innerWidth < 720 || tall ? 'start' : 'center', behavior: 'instant' });
      // keep the target clear of the sticky header and section bar after a "start" scroll
      const r2 = target.getBoundingClientRect();
      if (r2.top < 90 && !tall) root.scrollBy({ top: r2.top - 90, behavior: 'instant' });
    }
    ui.step.textContent = state.labels.step.replace('{n}', i + 1).replace('{total}', state.steps.length);
    ui.title.textContent = s.title;
    ui.text.innerHTML = s.text;
    ui.back.classList.toggle('hidden', i === 0 || state.single);
    ui.skip.classList.toggle('hidden', state.single);
    ui.step.classList.toggle('hidden', state.single);
    const last = i === state.steps.length - 1;
    ui.next.textContent = state.single ? state.labels.gotIt : last ? state.labels.finish : state.labels.next;
    ui.tryText.classList.add('hidden');
    if (s.waitFor && !s.waitFor()) {
      ui.tryText.textContent = s.tryText || '';
      ui.tryText.classList.toggle('hidden', !s.tryText);
      state.poll = setInterval(() => {
        if (s.waitFor()) {
          clearInterval(state.poll);
          ui.tryText.textContent = state.labels.nice;
          ui.tryText.classList.add('done');
          setTimeout(() => { ui.tryText.classList.remove('done'); if (state && state.index === i) go(1); }, 900);
        }
      }, 250);
    }
    requestAnimationFrame(() => paint(rectOf(target)));
    setTimeout(() => { if (state && state.index === i) paint(rectOf(s.target ? s.target() : null)); }, 380);
    ui.next.focus({ preventScroll: true });
  }

  function go(delta) {
    const n = state.index + delta;
    if (n < 0) return;
    if (n >= state.steps.length) { end(true); return; }
    show(n);
  }

  function reflow() {
    if (!state) return;
    const s = state.steps[state.index];
    paint(rectOf(s.target ? s.target() : null));
  }

  function end(completed) {
    if (!state) return;
    clearInterval(state.poll);
    const done = state.onEnd;
    root.removeEventListener('resize', reflow);
    root.removeEventListener('scroll', reflow, true);
    document.removeEventListener('keydown', onKey, true);
    ui.el.remove();
    ui = null;
    state = null;
    document.body.classList.remove('tour-open');
    if (done) done(!!completed);
  }

  function onKey(e) {
    if (!state) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); }
    else if (e.key === 'ArrowRight' && !state.single) go(1);
    else if (e.key === 'ArrowLeft' && !state.single) go(-1);
  }

  function start(steps, opts) {
    if (state) end(false);
    opts = opts || {};
    const labels = opts.labels;
    ui = build(labels);
    state = { steps, index: 0, labels, onEnd: opts.onEnd, single: !!opts.single, poll: 0 };
    document.body.classList.add('tour-open');
    ui.next.addEventListener('click', () => go(1));
    ui.back.addEventListener('click', () => go(-1));
    ui.skip.addEventListener('click', () => end(false));
    root.addEventListener('resize', reflow);
    root.addEventListener('scroll', reflow, true);
    document.addEventListener('keydown', onKey, true);
    show(0);
  }

  function spot(target, title, text, labels) {
    start([{ target: () => target, title, text }], { labels, single: true });
  }

  root.FabTour = { start, spot, end: () => end(false), active: () => !!state };
})(typeof self !== 'undefined' ? self : this);
