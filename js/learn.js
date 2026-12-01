/*
 * FabChain learning center: facility quizzes, a downloadable certificate, a career guide
 * and SPC chart practice (Western Electric rules, three difficulty levels).
 *
 * FabLearn.open(t, tab?)            → learning center overlay ('careers' | 'quiz' | 'spc' | 'cert')
 * FabLearn.openQuiz(t, module)      → quiz for 'fab' | 'pkg' | 'test'
 * FabLearn.spc.make(level)          → { kind, pts, options } (one rule broken, or none)
 * FabLearn.spc.draw(canvas, pts, level)
 * FabLearn.spc.rules(pts)           → list of rules the points break
 * FabLearn.progress()               → saved quiz results
 */
(function (root) {
  'use strict';

  const STORE = 'fabchain_learn_v1';
  const MODULES = ['fab', 'pkg', 'test'];
  const QUIZ_SIZE = 5;
  const PASS = 4;
  const POOL = 8;
  const JOBS = ['pe', 'ee', 'ye', 'pc', 'scm', 'te', 'pkg', 'qe'];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = b[i]; b[i] = b[j]; b[j] = x; } return b; };

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { quiz: {}, name: '' }; } catch (e) { return { quiz: {}, name: '' }; }
  }
  function save(p) { try { localStorage.setItem(STORE, JSON.stringify(p)); } catch (e) { /* storage unavailable */ } }
  const progress = () => load();
  // local calendar date (not UTC), e.g. 2026-12-02
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const allPassed = (p) => MODULES.every((m) => p.quiz[m] && p.quiz[m].passed);

  /* ================= SPC: Western Electric rules ================= */
  const SPC_LEVELS = {
    basic: ['beyond', 'run', 'ok'],
    standard: ['beyond', 'twoOfThree', 'run', 'trend', 'ok'],
    advanced: ['beyond', 'twoOfThree', 'fourOfFive', 'run', 'trend', 'ok']
  };
  /** Which rules a series breaks (in σ units, centre line = 0). */
  function rules(pts) {
    const out = new Set();
    const n = pts.length;
    if (pts.some((v) => Math.abs(v) > 3)) out.add('beyond');
    for (let i = 0; i + 3 <= n; i++) {
      const w = pts.slice(i, i + 3);
      if (w.filter((v) => v > 2).length >= 2 || w.filter((v) => v < -2).length >= 2) out.add('twoOfThree');
    }
    for (let i = 0; i + 5 <= n; i++) {
      const w = pts.slice(i, i + 5);
      if (w.filter((v) => v > 1).length >= 4 || w.filter((v) => v < -1).length >= 4) out.add('fourOfFive');
    }
    for (let i = 0; i + 8 <= n; i++) {
      const w = pts.slice(i, i + 8);
      if (w.every((v) => v > 0) || w.every((v) => v < 0)) out.add('run');
    }
    for (let i = 0; i + 6 <= n; i++) {
      let up = true;
      let down = true;
      for (let k = i + 1; k < i + 6; k++) { if (!(pts[k] > pts[k - 1])) up = false; if (!(pts[k] < pts[k - 1])) down = false; }
      if (up || down) out.add('trend');
    }
    return Array.from(out);
  }
  const r = (a, b) => a + Math.random() * (b - a);
  function candidate(kind) {
    const N = 16;
    const pts = [];
    for (let i = 0; i < N; i++) pts.push(r(-0.95, 0.95));
    const s = Math.random() < 0.5 ? -1 : 1;
    const at = 5 + Math.floor(Math.random() * 6);
    if (kind === 'beyond') pts[at] = s * r(3.2, 3.7);
    if (kind === 'twoOfThree') { pts[at] = s * r(2.2, 2.8); pts[at + 1] = s * r(-0.3, 0.6); pts[at + 2] = s * r(2.2, 2.8); }
    if (kind === 'fourOfFive') { for (let k = 0; k < 5; k++) pts[at + k - 2] = s * (k === 2 ? r(0.2, 0.7) : r(1.2, 1.8)); }
    if (kind === 'run') { const st = 3 + Math.floor(Math.random() * 4); for (let k = 0; k < 9; k++) pts[st + k] = s * r(0.15, 0.95); }
    if (kind === 'trend') { const st = 4 + Math.floor(Math.random() * 4); for (let k = 0; k < 7; k++) pts[st + k] = s * (-1.6 + k * 0.5 + r(0, 0.12)); }
    return pts;
  }
  /** A chart that breaks exactly the intended rule (or none for 'ok'). */
  function make(level) {
    const kinds = SPC_LEVELS[level] || SPC_LEVELS.basic;
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    for (let tries = 0; tries < 400; tries++) {
      const pts = candidate(kind);
      const hit = rules(pts);
      if ((kind === 'ok' && hit.length === 0) || (hit.length === 1 && hit[0] === kind)) return { kind, pts, options: shuffle(kinds) };
    }
    return make(level);
  }
  function draw(canvas, pts, level) {
    const g = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const Y = (v) => H / 2 - v * (H / 2 - 12) / 3.8;
    g.fillStyle = '#0b1220';
    g.fillRect(0, 0, W, H);
    const zones = level !== 'basic';
    const lines = [[3, '#f87171', 'UCL', [6, 4]], [0, '#34d399', 'CL', []], [-3, '#f87171', 'LCL', [6, 4]]];
    if (zones) lines.push([2, 'rgba(251,191,36,0.55)', '+2σ', [2, 4]], [1, 'rgba(148,163,184,0.45)', '+1σ', [2, 4]], [-1, 'rgba(148,163,184,0.45)', '−1σ', [2, 4]], [-2, 'rgba(251,191,36,0.55)', '−2σ', [2, 4]]);
    lines.forEach((l) => {
      g.strokeStyle = l[1]; g.setLineDash(l[3]); g.lineWidth = 1; g.beginPath(); g.moveTo(34, Y(l[0])); g.lineTo(W - 4, Y(l[0])); g.stroke();
      g.fillStyle = l[1]; g.font = '10px monospace'; g.fillText(l[2], 2, Y(l[0]) + 3);
    });
    g.setLineDash([]);
    const X = (i) => 42 + i * (W - 52) / (pts.length - 1);
    g.strokeStyle = '#a5f3fc'; g.lineWidth = 1.5; g.beginPath();
    pts.forEach((v, i) => { if (i) g.lineTo(X(i), Y(v)); else g.moveTo(X(i), Y(v)); });
    g.stroke();
    pts.forEach((v, i) => { g.fillStyle = Math.abs(v) > 3 ? '#f87171' : '#e2e8f0'; g.beginPath(); g.arc(X(i), Y(v), 3, 0, Math.PI * 2); g.fill(); });
  }
  const spc = { make, draw, rules, LEVELS: SPC_LEVELS };

  /* ================= overlay ================= */
  let box = null;
  function overlay(t) {
    if (box) box.remove();
    box = document.createElement('div');
    box.className = 'learn';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="learn-card"><div class="learn-head"><b class="learn-title"></b><button type="button" class="btn small ghost learn-close">' + esc(t('ln.close')) + '</button></div>' +
      '<div class="learn-tabs" role="tablist"></div><div class="learn-body"></div></div>';
    document.body.appendChild(box);
    box.querySelector('.learn-close').addEventListener('click', close);
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    return box;
  }
  function close() { if (box) { box.remove(); box = null; } }

  function open(t, tab) {
    overlay(t);
    box.querySelector('.learn-title').textContent = t('ln.title');
    const tabs = ['careers', 'quiz', 'spc', 'cert'];
    box.querySelector('.learn-tabs').innerHTML = tabs.map((k) => '<button type="button" class="btn small" role="tab" data-tab="' + k + '">' + esc(t('ln.tab.' + k)) + '</button>').join('');
    const show = (k) => {
      Array.prototype.forEach.call(box.querySelectorAll('[data-tab]'), (b) => { b.classList.toggle('primary', b.dataset.tab === k); b.setAttribute('aria-selected', b.dataset.tab === k ? 'true' : 'false'); });
      if (k === 'careers') careers(t);
      if (k === 'quiz') quizMenu(t);
      if (k === 'spc') spcPractice(t, 'basic');
      if (k === 'cert') certificate(t);
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-tab]'), (b) => b.addEventListener('click', () => show(b.dataset.tab)));
    show(tab || 'careers');
    box.querySelector('.learn-close').focus();
  }
  const body = () => box.querySelector('.learn-body');

  /* ---------- career guide ---------- */
  function careers(t) {
    body().innerHTML = '<p class="muted">' + esc(t('ln.jobsIntro')) + '</p><div class="job-list">' + JOBS.map((j) =>
      '<details class="job"><summary><b>' + esc(t('job.' + j + '.name')) + '</b><span>' + esc(t('job.' + j + '.short')) + '</span></summary>' +
      '<dl><dt>' + esc(t('ln.jobDo')) + '</dt><dd>' + esc(t('job.' + j + '.do')) + '</dd>' +
      '<dt>' + esc(t('ln.jobSkills')) + '</dt><dd>' + esc(t('job.' + j + '.skills')) + '</dd>' +
      '<dt>' + esc(t('ln.jobGame')) + '</dt><dd>' + esc(t('job.' + j + '.game')) + '</dd>' +
      '<dt>' + esc(t('ln.jobQs')) + '</dt><dd><ol>' + [1, 2, 3].map((i) => '<li>' + esc(t('job.' + j + '.q' + i)) + '</li>').join('') + '</ol></dd></dl></details>').join('') +
      '</div><p class="muted small">' + esc(t('ln.jobsNote')) + '</p>';
  }

  /* ---------- quizzes ---------- */
  function quizMenu(t) {
    const p = load();
    body().innerHTML = '<p class="muted">' + esc(t('ln.quizIntro', { n: QUIZ_SIZE, pass: PASS })) + '</p><div class="quiz-mods">' + MODULES.map((m) => {
      const r2 = p.quiz[m];
      return '<button type="button" class="quiz-mod' + (r2 && r2.passed ? ' passed' : '') + '" data-mod="' + m + '"><b>' + esc(t('ln.mod.' + m)) + '</b>' +
        '<span>' + esc(r2 ? t('ln.best', { s: r2.best, n: QUIZ_SIZE }) + (r2.passed ? ' ✓' : '') : t('ln.notYet')) + '</span></button>';
    }).join('') + '</div>';
    Array.prototype.forEach.call(body().querySelectorAll('[data-mod]'), (b) => b.addEventListener('click', () => runQuiz(t, b.dataset.mod)));
  }
  function openQuiz(t, mod) {
    overlay(t);
    box.querySelector('.learn-title').textContent = t('ln.title');
    box.querySelector('.learn-tabs').remove();
    runQuiz(t, mod, true);
    box.querySelector('.learn-close').focus();
  }
  function runQuiz(t, mod, standalone) {
    const ids = shuffle(Array.from({ length: POOL }, (_, i) => i + 1)).slice(0, QUIZ_SIZE);
    let i = 0;
    let score = 0;
    const step = () => {
      if (i >= ids.length) return finish();
      const k = 'qz.' + mod + '.' + ids[i];
      const opts = shuffle([0, 1, 2, 3]);
      body().innerHTML = '<div class="quiz-q"><small class="muted">' + esc(t('ln.mod.' + mod)) + ' · ' + esc(t('ln.qOf', { i: i + 1, n: ids.length })) + '</small>' +
        '<h3>' + esc(t(k + '.q')) + '</h3><div class="quiz-opts">' + opts.map((o) => '<button type="button" class="btn quiz-opt" data-o="' + o + '">' + esc(t(k + '.a' + o)) + '</button>').join('') +
        '</div><p class="quiz-why hidden"></p><div class="quiz-next hidden"><button type="button" class="btn primary">' + esc(i + 1 < ids.length ? t('ln.next') : t('ln.result')) + '</button></div></div>';
      Array.prototype.forEach.call(body().querySelectorAll('.quiz-opt'), (b) => b.addEventListener('click', () => {
        const right = b.dataset.o === '0';
        if (right) score++;
        Array.prototype.forEach.call(body().querySelectorAll('.quiz-opt'), (x) => {
          x.disabled = true;
          if (x.dataset.o === '0') x.classList.add('right');
          else if (x === b) x.classList.add('wrong');
        });
        const why = body().querySelector('.quiz-why');
        why.textContent = (right ? t('ln.right') : t('ln.wrong')) + ' ' + t(k + '.why');
        why.classList.remove('hidden');
        why.classList.toggle('bad', !right);
        const nx = body().querySelector('.quiz-next');
        nx.classList.remove('hidden');
        nx.querySelector('button').addEventListener('click', () => { i++; step(); });
        nx.querySelector('button').focus();
      }));
    };
    const finish = () => {
      const p = load();
      const passed = score >= PASS;
      const prev = p.quiz[mod] || { best: 0, passed: false };
      p.quiz[mod] = { best: Math.max(prev.best, score), passed: prev.passed || passed, date: prev.passed ? prev.date : (passed ? today() : '') };
      save(p);
      const all = allPassed(p);
      body().innerHTML = '<div class="quiz-done ' + (passed ? 'ok' : 'bad') + '"><h3>' + esc(t(passed ? 'ln.passed' : 'ln.failed', { s: score, n: ids.length, pass: PASS })) + '</h3>' +
        '<p>' + esc(all ? t('ln.allPassed') : t('ln.keepGoing', { left: MODULES.filter((m) => !(p.quiz[m] && p.quiz[m].passed)).map((m) => t('ln.mod.' + m)).join(t('ln.sep')) })) + '</p>' +
        '<div class="learn-actions"><button type="button" class="btn ghost" data-a="retry">' + esc(t('ln.retry')) + '</button>' +
        (all ? '<button type="button" class="btn primary" data-a="cert">' + esc(t('ln.getCert')) + '</button>' : '') +
        (!standalone ? '<button type="button" class="btn ghost" data-a="menu">' + esc(t('ln.back')) + '</button>' : '') + '</div></div>';
      const act = (a, fn) => { const b = body().querySelector('[data-a="' + a + '"]'); if (b) b.addEventListener('click', fn); };
      act('retry', () => runQuiz(t, mod, standalone));
      act('menu', () => quizMenu(t));
      act('cert', () => { if (standalone) open(t, 'cert'); else box.querySelector('[data-tab="cert"]').click(); });
    };
    step();
  }

  /* ---------- SPC practice ---------- */
  function spcPractice(t, level) {
    let streak = 0;
    const round = () => {
      const c = make(level);
      body().innerHTML = '<div class="spc-levels">' + Object.keys(SPC_LEVELS).map((l) => '<button type="button" class="btn small' + (l === level ? ' primary' : '') + '" data-lv="' + l + '">' + esc(t('spc.level.' + l)) + '</button>').join('') + '</div>' +
        '<p class="muted small">' + esc(t('spc.levelHelp.' + level)) + '</p>' +
        '<canvas class="mg-chart" width="320" height="170"></canvas><p class="quiz-why hidden"></p>' +
        '<div class="quiz-opts">' + c.options.map((k) => '<button type="button" class="btn quiz-opt" data-k="' + k + '">' + esc(t('mini.spc.' + k)) + '</button>').join('') + '</div>' +
        '<p class="muted small">' + esc(t('spc.streak', { n: streak })) + '</p>';
      draw(body().querySelector('canvas'), c.pts, level);
      Array.prototype.forEach.call(body().querySelectorAll('[data-lv]'), (b) => b.addEventListener('click', () => spcPractice(t, b.dataset.lv)));
      Array.prototype.forEach.call(body().querySelectorAll('.quiz-opt'), (b) => b.addEventListener('click', () => {
        const right = b.dataset.k === c.kind;
        streak = right ? streak + 1 : 0;
        Array.prototype.forEach.call(body().querySelectorAll('.quiz-opt'), (x) => {
          x.disabled = true;
          if (x.dataset.k === c.kind) x.classList.add('right'); else if (x === b) x.classList.add('wrong');
        });
        const why = body().querySelector('.quiz-why');
        why.textContent = (right ? t('ln.right') : t('ln.wrong')) + ' ' + t('mini.spc.why.' + c.kind);
        why.classList.remove('hidden');
        why.classList.toggle('bad', !right);
        const nx = document.createElement('button');
        nx.type = 'button';
        nx.className = 'btn primary';
        nx.textContent = t('ln.nextChart');
        nx.addEventListener('click', round);
        body().querySelector('.quiz-opts').appendChild(nx);
        nx.focus();
      }));
    };
    round();
  }

  /* ---------- certificate ---------- */
  function certificate(t) {
    const p = load();
    const all = allPassed(p);
    body().innerHTML = '<p class="muted">' + esc(t('ln.certIntro', { pass: PASS, n: QUIZ_SIZE })) + '</p><ul class="cert-req">' + MODULES.map((m) => {
      const q = p.quiz[m];
      return '<li class="' + (q && q.passed ? 'ok' : '') + '">' + (q && q.passed ? '✓ ' : '○ ') + esc(t('ln.mod.' + m)) + ' — ' + esc(q ? t('ln.best', { s: q.best, n: QUIZ_SIZE }) : t('ln.notYet')) + '</li>';
    }).join('') + '</ul>' +
      (all ? '<label class="cert-name">' + esc(t('ln.yourName')) + '<input type="text" maxlength="40" autocomplete="name"></label>' +
        '<div class="learn-actions"><button type="button" class="btn primary" data-a="make">' + esc(t('ln.makeCert')) + '</button></div><div class="cert-out"></div>'
        : '<div class="learn-actions"><button type="button" class="btn primary" data-a="quiz">' + esc(t('ln.goQuiz')) + '</button></div>');
    const q = body().querySelector('[data-a="quiz"]');
    if (q) q.addEventListener('click', () => box.querySelector('[data-tab="quiz"]').click());
    const mk = body().querySelector('[data-a="make"]');
    if (!mk) return;
    const input = body().querySelector('.cert-name input');
    input.value = p.name || '';
    mk.addEventListener('click', () => {
      const name = input.value.trim() || t('ln.anon');
      p.name = input.value.trim();
      save(p);
      const c = renderCert(t, name, p);
      const out = body().querySelector('.cert-out');
      out.innerHTML = '';
      const img = document.createElement('img');
      img.alt = t('ln.certTitle');
      img.src = c.toDataURL('image/png');
      out.appendChild(img);
      if (root.FABCHAIN_EMBED) {
        const n = document.createElement('p');
        n.className = 'muted small';
        n.textContent = t('ln.saveHint');
        out.appendChild(n);
      } else {
        const a = document.createElement('a');
        a.className = 'btn primary';
        a.href = img.src;
        a.download = 'fabchain-certificate.png';
        a.textContent = t('ln.download');
        out.appendChild(a);
      }
    });
  }
  function certId(name, date) {
    let h = 2166136261;
    const s = name + '|' + date;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'FC-' + (h >>> 0).toString(36).toUpperCase().padStart(7, '0');
  }
  function renderCert(t, name, p) {
    const W = 1600;
    const H = 1130;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b1726'); bg.addColorStop(1, '#13233a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#22d3ee'; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80);
    g.strokeStyle = 'rgba(34,211,238,0.35)'; g.lineWidth = 2; g.strokeRect(62, 62, W - 124, H - 124);
    // wafer badge
    const cx = W / 2;
    const cy = 230;
    g.fillStyle = '#6d5fb3'; g.beginPath(); g.arc(cx, cy, 90, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, 84, 0, Math.PI * 2); g.clip();
    for (let y = -84; y < 84; y += 16) for (let x = -84; x < 84; x += 16) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? '#f87171' : '#34d399'; g.globalAlpha = 0.75; g.fillRect(cx + x + 1, cy + y + 1, 14, 14); }
    g.restore(); g.globalAlpha = 1;
    g.fillStyle = '#0b1726'; g.beginPath(); g.arc(cx, cy + 90, 7, 0, Math.PI * 2); g.fill();
    g.textAlign = 'center';
    g.fillStyle = '#22d3ee'; g.font = 'bold 30px system-ui, sans-serif'; g.fillText('FabChain', cx, 375);
    g.fillStyle = '#e2e8f0'; g.font = 'bold 64px system-ui, sans-serif'; g.fillText(t('ln.certTitle'), cx, 460);
    g.fillStyle = '#94a3b8'; g.font = '28px system-ui, sans-serif'; g.fillText(t('ln.certPresented'), cx, 530);
    g.fillStyle = '#fde68a'; g.font = 'bold 72px system-ui, sans-serif'; g.fillText(name, cx, 625);
    g.strokeStyle = 'rgba(253,230,138,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 380, 650); g.lineTo(cx + 380, 650); g.stroke();
    g.fillStyle = '#cbd5e1'; g.font = '28px system-ui, sans-serif'; g.fillText(t('ln.certBody'), cx, 715);
    MODULES.forEach((m, i) => {
      const x = cx + (i - 1) * 440;
      g.fillStyle = 'rgba(34,211,238,0.12)'; g.fillRect(x - 190, 770, 380, 120);
      g.strokeStyle = 'rgba(34,211,238,0.6)'; g.strokeRect(x - 190, 770, 380, 120);
      g.fillStyle = '#e2e8f0'; g.font = 'bold 30px system-ui, sans-serif'; g.fillText(t('ln.mod.' + m), x, 820);
      g.fillStyle = '#86efac'; g.font = '26px system-ui, sans-serif'; g.fillText('✓ ' + t('ln.best', { s: p.quiz[m].best, n: QUIZ_SIZE }), x, 862);
    });
    const date = MODULES.map((m) => p.quiz[m].date || '').sort().pop() || today();
    g.fillStyle = '#94a3b8'; g.font = '24px system-ui, sans-serif';
    g.textAlign = 'left'; g.fillText(t('ln.certDate', { d: date }), 110, H - 110);
    g.textAlign = 'right'; g.fillText(certId(name, date) + ' · a3659718.github.io/FabChain', W - 110, H - 110);
    return c;
  }

  root.FabLearn = { open, openQuiz, close, progress, spc, MODULES, JOBS, POOL, QUIZ_SIZE, PASS };
})(typeof self !== 'undefined' ? self : this);
