/*
 * FabChain facility walk — first-person 3D tours built with three.js (loaded on demand from cdnjs).
 *
 * Facilities: the Taiwan fab (with operators and cowork tasks), Korea / US fab modules (when built),
 * the advanced packaging house (CoWoS) and the test house (OSAT). Each facility has zones the player
 * can teleport to and info kiosks that explain the process. Tools are animated (CMP pads, wet-bench
 * robots, furnace boats, implanter beams, cluster-tool arms, OHT hoists, dicing blades, bond heads,
 * reflow conveyors, probers, handlers, burn-in racks, tape-and-reel).
 *
 * FabWalk.open({ t, context, done, onBonus, onClose })
 *   context: { quarter, euv, duv, yieldCrisis, crisisName, bottleneck, tip, sites: { KR, US } }
 *   done:    cowork task ids already completed this quarter
 */
(function (root) {
  'use strict';

  const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  let threePromise = null;

  function loadThree() {
    if (root.THREE) return Promise.resolve(root.THREE);
    if (!threePromise) {
      threePromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = THREE_URL;
        s.crossOrigin = 'anonymous';
        s.onload = () => (root.THREE ? resolve(root.THREE) : reject(new Error('three.js missing')));
        s.onerror = () => { threePromise = null; reject(new Error('three.js failed to load')); };
        document.head.appendChild(s);
      });
    }
    return threePromise;
  }

  // cowork tasks offered in each facility (each works once per quarter)
  const TASKS_BY_FAC = {
    fabTW: ['align', 'alarm', 'foup', 'binmap'], fabKR: ['qualKR'], fabUS: ['qualUS'], pkg: ['bond', 'hbm'], test: ['sort', 'probe'],
    mask: ['maskDefect', 'pellicle'], hbm: ['tsvStack', 'tsvCheck']
  };
  const TASKS = Object.keys(TASKS_BY_FAC).reduce((a, k) => a.concat(TASKS_BY_FAC[k]), []);
  const BONUS = {
    align: ['yield', 0.02], alarm: ['capacity', 0.04], foup: ['cowos', 0.05], binmap: ['yield', 0.015],
    bond: ['pkgYield', 0.02], hbm: ['hbm', 0.04], sort: ['test', 0.04], probe: ['test', 0.04],
    qualKR: ['yieldKR', 0.025], qualUS: ['yieldUS', 0.025],
    maskDefect: ['maskYield', 0.01], pellicle: ['maskLife', 0.1], tsvStack: ['hbmFab', 0.05], tsvCheck: ['hbmPrice', 0.05]
  };
  const PCT1 = ['yield', 'pkgYield', 'yieldKR', 'yieldUS', 'maskYield']; // shown as points with one decimal
  // follow-a-wafer: the order a lot visits the tools (front end is re-entrant: it loops back up the aisle)
  const FLOW = {
    fab: ['amhs', 'wet', 'furnace', 'euv', 'etch', 'implant', 'cmp', 'metro'],
    pkg: ['receive', 'dicing', 'bonding', 'reflow', 'underfill', 'molding', 'cowos'],
    test: ['probe', 'ft', 'burnin', 'slt'],
    mask: ['opc', 'blank', 'ebeam', 'maskEtch', 'inspect', 'repair', 'pellicle'],
    hbm: ['dram', 'tsv', 'thin', 'stack', 'mrmuf', 'hbmTest', 'hbmShip']
  };
  const FACILITIES = ['mask', 'fabTW', 'fabKR', 'fabUS', 'hbm', 'pkg', 'test'];
  // quiz module for each facility in the learning center
  const QUIZ_OF = { fabTW: 'fab', fabKR: 'fab', fabUS: 'fab', mask: 'fab', pkg: 'pkg', hbm: 'pkg', test: 'test' };
  // touch controls for phones/tablets and any narrow window
  const touchUi = () => ('ontouchstart' in root) || navigator.maxTouchPoints > 0 || (root.matchMedia && root.matchMedia('(pointer: coarse)').matches) || root.innerWidth < 900;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ================= entry: facility chooser ================= */
  function open(opts) {
    const ui = buildOverlay(opts.t);
    showChooser(ui, opts);
  }

  const PATROL_N = 3;
  /** Which facility feeds which: inbound and outbound links, with the live quantity key and its unit. */
  const LINKS = {
    mask: { in: [], out: [['fabTW', 'maskCov', 'wafers']] },
    fabTW: { in: [['mask', 'maskCov', 'wafers'], ['supplier', 'wafers', 'blank']], out: [['pkg', 'fabOut', 'dies']] },
    fabKR: { in: [['supplier', 'wafers', 'blank']], out: [['pkg', 'fabOut', 'dies']] },
    fabUS: { in: [['supplier', 'wafers', 'blank']], out: [['pkg', 'fabOut', 'dies']] },
    hbm: { in: [], out: [['pkg', 'hbm', 'kits']] },
    pkg: { in: [['fabTW', 'pkgIn', 'dies'], ['hbm', 'hbm', 'kits']], out: [['test', 'pkgOut', 'pkgs']] },
    test: { in: [['pkg', 'testIn', 'pkgs']], out: [['customers', 'shipped', 'chips']] }
  };

  function facilityLocked(fac, ctx) {
    if (fac === 'fabKR') return !(ctx.sites && ctx.sites.KR);
    if (fac === 'fabUS') return !(ctx.sites && ctx.sites.US);
    return false;
  }

  function showChooser(ui, opts) {
    const t = opts.t;
    ui.chooser.classList.remove('hidden');
    ui.loading.classList.add('hidden');
    ui.title.textContent = t('fw.choose');
    ui.tasks.classList.add('hidden');
    ui.zonesBtn.classList.add('hidden');
    ui.follow.classList.add('hidden');
    ui.more.classList.add('hidden');
    ui.menu.classList.add('hidden');
    ui.guide.classList.add('hidden');
    ui.exit.textContent = t('fw.exit');
    const doneList = opts.done || [];
    const installs = opts.context.installs || [];
    ui.chooser.innerHTML = '<p class="fw-choose-hint">' + escapeHtml(t('fw.chooseHint')) + '</p><div class="fw-fac-grid">' +
      FACILITIES.map((f) => {
        const locked = facilityLocked(f, opts.context);
        const list = TASKS_BY_FAC[f];
        const nDone = list.filter((k) => doneList.indexOf(k) >= 0).length;
        const build = installs.find((i) => i.type === f);
        const lockText = build ? t('fw.building', { q: build.ready }) : t('fw.lockedSite');
        const sp = opts.context.surprise;
        const alarm = sp && sp.fac === f && !locked ? '<span class="fw-fac-alarm' + (sp.handled ? ' done' : '') + '">' +
          escapeHtml(sp.handled ? t('sp.badgeDone') : t('sp.badge')) + '</span>' : '';
        return '<button type="button" class="fw-fac' + (locked ? ' locked' : '') + '" data-fac="' + f + '"' + (locked ? ' disabled' : '') + '>' +
          '<span class="fw-fac-top"><b>' + escapeHtml(t('fac.' + f + '.name')) + '</b><small>' + escapeHtml(t('fac.' + f + '.loc')) + '</small></span>' +
          '<span class="fw-fac-desc">' + escapeHtml(t('fac.' + f + '.desc')) + '</span>' +
          '<span class="fw-fac-zones">' + escapeHtml(locked ? lockText : t('fac.' + f + '.zones')) + '</span>' +
          alarm + (locked ? '' : '<span class="fw-fac-patrol">' + escapeHtml(t('pt.card', { n: doneList.filter((k) => k.indexOf('patrol:' + f + ':') === 0).length, total: PATROL_N })) + '</span>') +
          (locked ? '' : '<span class="fw-fac-tasks' + (nDone === list.length ? ' all' : '') + '">' + escapeHtml(t('fw.facTasks', { n: nDone, total: list.length })) + '</span>') +
          '</button>';
      }).join('') + '</div>';
    Array.prototype.forEach.call(ui.chooser.querySelectorAll('.fw-fac'), (b) => {
      b.addEventListener('click', () => enter(ui, opts, b.dataset.fac));
    });
    const onExit = () => { ui.el.remove(); document.body.classList.remove('fw-open'); if (opts.onClose) opts.onClose(Array.from(opts.done || [])); };
    ui.exit.onclick = onExit;
    const first = ui.chooser.querySelector('.fw-fac:not(.locked)');
    if (first) first.focus({ preventScroll: true });
    if (opts.autoEnter && !facilityLocked(opts.autoEnter, opts.context)) enter(ui, Object.assign({}, opts, { autoEnter: null }), opts.autoEnter);
  }

  function enter(ui, opts, fac) {
    ui.chooser.classList.add('hidden');
    ui.loading.classList.remove('hidden');
    ui.loading.textContent = opts.t('fw.loading');
    let loaded = false;
    loadThree().then((THREE) => { loaded = true; start(THREE, ui, opts, fac); }).catch((err) => {
      // a failure after three.js loaded is a bug in building the scene, not the connection
      if (loaded && root.console) root.console.error(err);
      ui.loading.textContent = opts.t(loaded ? 'fw.buildFail' : 'fw.loadFail');
      ui.loading.classList.add('bad');
    });
  }

  /* ================= DOM overlay ================= */
  function buildOverlay(t) {
    const el = document.createElement('div');
    el.id = 'fabwalk';
    el.className = 'fabwalk';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', t('fw.titleShort'));
    el.innerHTML =
      '<canvas class="fw-canvas"></canvas>' +
      '<div class="fw-top"><b class="fw-title"></b><span class="fw-tasks"></span>' +
      '<button type="button" class="btn small fw-follow"></button><button type="button" class="btn small fw-zones-btn"></button><button type="button" class="btn small fw-q"></button>' +
      '<button type="button" class="btn small fw-more" aria-haspopup="true">⋯</button><button type="button" class="btn small fw-exit"></button></div>' +
      '<div class="fw-menu hidden" role="menu"></div>' +
      '<div class="fw-chooser hidden"></div>' +
      '<div class="fw-labels hidden"></div>' +
      '<div class="fw-inside hidden"><button type="button" class="fw-fold" aria-expanded="true">▾</button><div class="fw-who"></div><p class="fw-in-text"></p><ol class="fw-in-legend"></ol><small class="fw-in-hint"></small><div class="fw-actions"></div></div>' +
      '<div class="fw-zones hidden"></div>' +
      '<div class="fw-loading hidden"></div>' +
      '<div class="fw-cross hidden" aria-hidden="true"></div>' +
      '<div class="fw-prompt hidden"></div>' +
      '<div class="fw-toast hidden"></div>' +
      '<div class="fw-dialog hidden"><button type="button" class="fw-fold" aria-expanded="true">▾</button><div class="fw-who"></div><p class="fw-line"></p><div class="fw-mini"></div><div class="fw-actions"></div></div>' +
      '<div class="fw-help hidden"></div>' +
      '<div class="fw-joy hidden" aria-hidden="true"><span class="ar up">▲</span><span class="ar down">▼</span><span class="ar left">◀</span><span class="ar right">▶</span><div class="fw-knob"></div></div>' +
      '<button type="button" class="fw-use hidden"></button>' +
      '<div class="fw-coach hidden"></div>';
    document.body.appendChild(el);
    document.body.classList.add('fw-open');
    const q = (s) => el.querySelector(s);
    return {
      el, canvas: q('.fw-canvas'), title: q('.fw-title'), tasks: q('.fw-tasks'), exit: q('.fw-exit'), guide: q('.fw-q'),
      zonesBtn: q('.fw-zones-btn'), follow: q('.fw-follow'), labels: q('.fw-labels'), inside: q('.fw-inside'), zones: q('.fw-zones'), chooser: q('.fw-chooser'), loading: q('.fw-loading'), cross: q('.fw-cross'),
      prompt: q('.fw-prompt'), toast: q('.fw-toast'), dialog: q('.fw-dialog'), who: q('.fw-dialog .fw-who'), line: q('.fw-line'),
      more: q('.fw-more'), menu: q('.fw-menu'), coach: q('.fw-coach'),
      mini: q('.fw-mini'), actions: q('.fw-dialog .fw-actions'), help: q('.fw-help'), joy: q('.fw-joy'), knob: q('.fw-knob'), use: q('.fw-use')
    };
  }

  /* ================= canvas textures ================= */
  function canvasTex(THREE, w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }
  function signTex(THREE, text, bg, fg) {
    return canvasTex(THREE, 512, 96, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = fg; g.font = 'bold 42px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    });
  }

  /* ================= the 3D world ================= */
  function start(THREE, ui, opts, fac) {
    const t = opts.t;
    const ctx = opts.context;
    const done = new Set(opts.done || []);
    const isFab = fac.indexOf('fab') === 0;
    const facTasks = TASKS_BY_FAC[fac] || [];
    const isTW = fac === 'fabTW';
    const util = ctx.util || {};
    const events = ctx.events || [];
    const inTaiwan = fac === 'fabTW' || fac === 'pkg' || fac === 'test' || fac === 'mask';
    ui.loading.classList.add('hidden');
    ui.cross.classList.remove('hidden');
    ui.help.classList.remove('hidden');
    ui.zonesBtn.classList.remove('hidden');
    ui.guide.classList.toggle('hidden', !isTW);
    ui.tasks.classList.remove('hidden');
    ui.title.textContent = t('fac.' + fac + '.name') + ' · Q' + ctx.quarter;
    ui.exit.textContent = t('fw.exit');
    ui.zonesBtn.textContent = t('fw.zones');
    ui.follow.classList.remove('hidden');
    ui.more.classList.remove('hidden');
    ui.more.setAttribute('aria-label', t('fw.more'));
    ui.follow.textContent = t('fw.follow');
    ui.guide.textContent = t('fw.guideBtn');
    ui.use.textContent = t('fw.use');
    const touch = touchUi();
    ui.help.textContent = touch ? t('fw.helpTouch') : t('fw.help');

    // graphics quality: 'low' renders fewer pixels and a shorter view distance (default on phones/tablets)
    const QUALITY_KEY = 'fabchain_fab_quality';
    let quality = touch ? 'low' : 'high';
    try { quality = localStorage.getItem(QUALITY_KEY) || quality; } catch (e) { /* storage unavailable */ }
    const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: quality === 'high' });
    const pixelRatio = () => (quality === 'low' ? Math.min(1, root.devicePixelRatio || 1) * 0.85 : Math.min(root.devicePixelRatio || 1, touch ? 1.75 : 2));
    renderer.setPixelRatio(pixelRatio());
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc4cfdb);
    scene.fog = new THREE.Fog(0xc4cfdb, 12, 46);
    const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
    camera.rotation.order = 'YXZ';
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a7686, 0.6));
    const sun = new THREE.DirectionalLight(0xfff8ee, 0.6);
    sun.position.set(4, 10, 6);
    scene.add(sun);
    scene.add(sun.target);

    /* ---------- environment reflections: a tiny cleanroom (light panels over grey walls) baked once ---------- */
    let envTex = null;
    try {
      const pm = new THREE.PMREMGenerator(renderer);
      const es = new THREE.Scene();
      es.add(new THREE.Mesh(new THREE.BoxGeometry(24, 8, 24), new THREE.MeshBasicMaterial({ color: 0x5a6472, side: THREE.BackSide })));
      const panel = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.9, 1.85) });
      for (let x = -8; x <= 8; x += 4) for (let z = -8; z <= 8; z += 4) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), panel);
        pl.rotation.x = Math.PI / 2;
        pl.position.set(x, 3.9, z);
        es.add(pl);
      }
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0x4a5462 }));
      fl.rotation.x = -Math.PI / 2;
      fl.position.y = -3.9;
      es.add(fl);
      envTex = pm.fromScene(es, 0.04).texture;
      pm.dispose();
    } catch (e) { envTex = null; }

    const M = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, extra || {}));
    const MAT = {
      white: M(0xe9eef4), white2: M(0xd3dbe5), grey: M(0x8b97a8), dark: M(0x2a3446),
      metal: M(0xb8c2cf, { metalness: 0.85, roughness: 0.25, envMap: envTex, envMapIntensity: 0.8 }),
      orange: M(0xf97316), blue: M(0x3b82f6), glass: M(0x1b3150, { roughness: 0.12, metalness: 0.3, emissive: 0x0a1a33, envMap: envTex, envMapIntensity: 0.9 }),
      clearGlass: M(0xbfe3ff, { transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.3, envMap: envTex, envMapIntensity: 1.2 }),
      purple: M(0x2a1040, { emissive: 0xb026ff, emissiveIntensity: 0.9 }), foup: M(0xcfd6df, { roughness: 0.35 }),
      floorLine: M(0xfacc15, { emissive: 0x3a2f00 }), cyanGlow: M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 0.8, transparent: true, opacity: 0.55 }),
      pad: M(0x3b4252, { roughness: 0.9 }), wafer: M(0x6d5fb3, { metalness: 0.7, roughness: 0.25, emissive: 0x1a1240 }),
      green: M(0x1f6b49), hbm: M(0x2647a6), die: M(0x1e293b, { metalness: 0.4, roughness: 0.3 })
    };
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
    const cyl = (r, h, mat, seg, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 20), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
    /**
     * Many copies of one shape drawn in a single call. items: [[x, y, z, ry?, rx?, rz?], ...] in world space
     * (or in `parent`'s space). Returns the InstancedMesh.
     */
    function instances(geo, mat, items, parent) {
      const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
      const o = new THREE.Object3D();
      items.forEach((it, i) => {
        o.position.set(it[0], it[1], it[2]);
        o.rotation.set(it[4] || 0, it[3] || 0, it[5] || 0);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      });
      im.count = items.length;
      im.instanceMatrix.needsUpdate = true;
      (parent || scene).add(im);
      return im;
    }
    const updaters = [];
    const tools = [];
    // tool animation that stops while the tool is idle (low utilization, crisis)
    const anim = (g, fn) => updaters.push((dt, time) => { if (!g.userData.idle) fn(dt, time); });
    const interactables = [];
    const colliders = [];
    const npcs = [];
    const zones = [];
    const kioskPos = {};

    /* ---------- live tool screens (one shared canvas texture) ---------- */
    const scrCanvas = document.createElement('canvas');
    scrCanvas.width = 256;
    scrCanvas.height = 128;
    const scrTex = new THREE.CanvasTexture(scrCanvas);
    const screenMat = new THREE.MeshBasicMaterial({ map: scrTex });
    let scrTimer = 0;
    const drawScreen = (time) => {
      const g = scrCanvas.getContext('2d');
      g.fillStyle = '#04121b'; g.fillRect(0, 0, 256, 128);
      g.strokeStyle = 'rgba(34,211,238,0.18)'; g.lineWidth = 1;
      for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
      g.strokeStyle = '#34d399'; g.lineWidth = 3; g.beginPath();
      for (let x = 0; x <= 256; x += 4) {
        const y = 64 + Math.sin(x * 0.06 + time * 3) * 22 + Math.sin(x * 0.17 + time * 5) * 8;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#22d3ee'; g.font = 'bold 18px monospace'; g.fillText('RUN ' + (98 + Math.round(Math.sin(time) * 1.5)) + '%', 10, 22);
      scrTex.needsUpdate = true;
    };
    drawScreen(0);
    updaters.push((dt, time) => { scrTimer += dt; if (scrTimer > (quality === 'low' ? 0.6 : 0.2)) { scrTimer = 0; drawScreen(time); } });
    const screen = (parent, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat); m.position.set(x, y, z); parent.add(m); return m; };

    const addCollider = (obj, pad) => {
      obj.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(obj);
      colliders.push({ x0: b.min.x - (pad || 0), x1: b.max.x + (pad || 0), z0: b.min.z - (pad || 0), z1: b.max.z + (pad || 0) });
    };

    /* ---------- room ---------- */
    const ROOMS = {
      fab: { x0: -13.5, x1: 13.5, z0: -44, z1: 14, h: 4.3, yellowBelow: -28.5 },
      pkg: { x0: -12, x1: 12, z0: -30, z1: 14, h: 4.3, yellowBelow: -999 },
      test: { x0: -12, x1: 12, z0: -26, z1: 14, h: 4.3, yellowBelow: -999 },
      mask: { x0: -12, x1: 12, z0: -24, z1: 14, h: 4.3, yellowBelow: -999 },
      hbm: { x0: -12, x1: 12, z0: -30, z1: 14, h: 4.3, yellowBelow: -999 }
    };
    const ROOM = ROOMS[isFab ? 'fab' : fac];
    const LOBBY_Z = 6; // the cleanroom wall; the gowning lobby runs from here to ROOM.z1
    const floorTex = canvasTex(THREE, 256, 256, (g, w, h) => {
      g.fillStyle = '#b7c1cd'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#94a0b0'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
      g.fillStyle = '#a2adbb';
      for (let y = 20; y < h; y += 22) for (let x = 20; x < w; x += 22) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
    });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set((ROOM.x1 - ROOM.x0) / 0.6, (ROOM.z1 - ROOM.z0) / 0.6);
    // perforated raised-floor tiles with a soft epoxy sheen
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.05, envMap: envTex, envMapIntensity: 0.35 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, (ROOM.z0 + ROOM.z1) / 2);
    floor.receiveShadow = true;
    scene.add(floor);
    // ceiling: a dark T-bar grid that the fan-filter units sit in
    const ceilTex = canvasTex(THREE, 128, 128, (g, w, h) => {
      g.fillStyle = '#cdd5df'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#a3aebb'; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
      g.fillStyle = '#b9c3cf'; for (let y = 16; y < h; y += 16) for (let x = 16; x < w; x += 16) g.fillRect(x - 1, y - 1, 2, 2);
    });
    ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping;
    ceilTex.repeat.set((ROOM.x1 - ROOM.x0) / 1.2, (ROOM.z1 - ROOM.z0) / 1.2);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.9 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, ROOM.h + 0.002, (ROOM.z0 + ROOM.z1) / 2);
    scene.add(ceil);
    // contact shadow: a soft dark ellipse under every placed tool so nothing floats
    const blobTex = canvasTex(THREE, 64, 64, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(15,22,34,0.75)'); gr.addColorStop(0.55, 'rgba(15,22,34,0.4)'); gr.addColorStop(1, 'rgba(20,28,40,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
    [-3.3, 3.3].forEach((x) => scene.add(box(0.12, 0.01, ROOM.z1 - ROOM.z0 - 1, MAT.floorLine, x, 0.006, (ROOM.z0 + ROOM.z1) / 2)));
    // walls: cleanroom panels with seams, a return-air grille along the floor and a cyan safety band
    const wallTexFor = (len) => {
      const tx = canvasTex(THREE, 256, 256, (g, w, h) => {
        g.fillStyle = '#e2e8ef'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#c3ccd8'; g.fillRect(0, 0, 3, h);
        g.fillStyle = '#9aa6b5'; g.fillRect(0, h - 30, w, 30);
        g.fillStyle = '#7f8b9b'; for (let x = 6; x < w; x += 10) g.fillRect(x, h - 26, 5, 22);
        g.fillStyle = '#5fb8cf'; g.fillRect(0, h * 0.52, w, 5);
      });
      tx.wrapS = THREE.RepeatWrapping;
      tx.repeat.set(len / 1.2, 1);
      return M(0xffffff, { map: tx, roughness: 0.6 });
    };
    const zc = (ROOM.z0 + ROOM.z1) / 2;
    const zl = ROOM.z1 - ROOM.z0;
    const wx = ROOM.x1 - ROOM.x0;
    scene.add(box(wx, ROOM.h, 0.2, wallTexFor(wx), 0, ROOM.h / 2, ROOM.z0));
    scene.add(box(wx, ROOM.h, 0.2, wallTexFor(wx), 0, ROOM.h / 2, ROOM.z1));
    scene.add(box(0.2, ROOM.h, zl, wallTexFor(zl), ROOM.x0, ROOM.h / 2, zc));
    scene.add(box(0.2, ROOM.h, zl, wallTexFor(zl), ROOM.x1, ROOM.h / 2, zc));
    const ffuWhite = M(0xf4f7fb, { emissive: 0xeef3fa, emissiveIntensity: 0.4 });
    const ffuYellow = M(0xffd86b, { emissive: 0xffbf3a, emissiveIntensity: 0.55 });
    {
      const ffuGeo = new THREE.BoxGeometry(1.9, 0.04, 1.6);
      const white = [];
      const yellow = [];
      for (let z = ROOM.z0 + 1; z < LOBBY_Z; z += 2) {
        for (let x = ROOM.x0 + 1.5; x < ROOM.x1; x += 2.4) (z < ROOM.yellowBelow ? yellow : white).push([x, ROOM.h - 0.02, z]);
      }
      instances(ffuGeo, ffuWhite, white);
      if (yellow.length) instances(ffuGeo, ffuYellow, yellow);
    }

    function sign(text, x, z, ry, bg, fg) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), new THREE.MeshBasicMaterial({ map: signTex(THREE, text, bg || '#0f172a', fg || '#e2e8f0') }));
      m.position.set(x, 3.25, z);
      m.rotation.y = ry || 0;
      scene.add(m);
    }
    function stackLight(parent, x, y, z, st) {
      const g = new THREE.Group();
      g.add(cyl(0.02, 0.5, MAT.metal, 8, 0, 0.25, 0));
      const mk = (c, yy) => { const m = cyl(0.06, 0.1, M(c, { emissive: c, emissiveIntensity: 0.15 }), 12, 0, yy, 0); g.add(m); return m; };
      const lights = { red: mk(0xef4444, 0.56), yellow: mk(0xfacc15, 0.67), green: mk(0x22c55e, 0.78) };
      g.position.set(x, y, z);
      parent.add(g);
      const setState = (s) => {
        lights.red.material.emissiveIntensity = s === 'alarm' ? 1.4 : 0.1;
        lights.yellow.material.emissiveIntensity = s === 'idle' ? 1.2 : 0.1;
        lights.green.material.emissiveIntensity = s === 'run' ? 1.2 : 0.1;
      };
      setState(st);
      parent.userData.sl = { setState, red: lights.red };
      return { setState, red: lights.red };
    }
    function loadPorts(g, n, w, z, foups) {
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * (w / n);
        g.add(box(0.5, 0.9, 0.45, MAT.white2, x, 0.45, z));
        if (foups[i]) { g.add(box(0.42, 0.36, 0.38, MAT.foup, x, 1.08, z)); g.add(box(0.36, 0.04, 0.02, MAT.grey, x, 1.27, z)); }
      }
    }
    function tag(parent, text, x, y, z, w) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 1.2, 0.22), new THREE.MeshBasicMaterial({ map: signTex(THREE, text, '#1e293b', '#e2e8f0') }));
      m.position.set(x, y, z);
      parent.add(m);
    }
    function place(g, x, z, side, kind) {
      g.position.set(x, 0, z);
      g.rotation.y = side === 'left' ? Math.PI / 2 : side === 'right' ? -Math.PI / 2 : 0;
      scene.add(g);
      addCollider(g, 0.05);
      tools.push({ g, kind: kind || 'other', side });
      const bb = new THREE.Box3().setFromObject(g);
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(bb.max.x - bb.min.x + 0.7, bb.max.z - bb.min.z + 0.7), blobMat);
      blob.rotation.x = -Math.PI / 2;
      blob.position.set((bb.min.x + bb.max.x) / 2, 0.006, (bb.min.z + bb.max.z) / 2);
      blob.renderOrder = -1;
      scene.add(blob);
      return g;
    }
    function reserved(x, z, w, d) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: signTex(THREE, t('fw.reserved'), '#e7ecf2', '#94a3b8'), transparent: true, opacity: 0.85 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.01, z);
      scene.add(m);
    }
    // info kiosk: pedestal with a glowing "i" screen; E / Use opens the explanation
    const kioskTex = canvasTex(THREE, 128, 128, (g) => {
      g.fillStyle = '#0b2a3a'; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#22d3ee'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 48, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e0f2fe'; g.font = 'bold 72px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('i', 64, 68);
    });
    const kioskMat = new THREE.MeshBasicMaterial({ map: kioskTex });
    function kiosk(id, x, z, ry) {
      kioskPos[id] = { x, z };
      const g = new THREE.Group();
      g.add(box(0.32, 1.05, 0.32, MAT.dark, 0, 0.52, 0));
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), kioskMat);
      s.position.set(0, 1.25, 0.05);
      s.rotation.x = -0.25;
      g.add(s);
      const ring = cyl(0.3, 0.02, MAT.cyanGlow, 24, 0, 0.012, 0);
      g.add(ring);
      g.position.set(x, 0, z);
      g.rotation.y = ry || 0;
      scene.add(g);
      addCollider(g, 0.02);
      updaters.push((dt, time) => { ring.material.opacity = 0.35 + Math.sin(time * 3 + x) * 0.2; });
      interactables.push({
        x, z, r: 1.7,
        label: () => t('fw.kiosk', { name: t('kiosk.' + id + '.t') }),
        act: () => infoCard(id)
      });
    }

    function pendingInstall(type) {
      const list = (ctx.installs || []).filter((i) => i.type === type);
      if (!list.length) return null;
      return { qty: list.reduce((a, i) => a + i.qty, 0), ready: Math.min.apply(null, list.map((i) => i.ready)) };
    }
    // crate, scaffold and a crew where newly bought equipment is being installed
    function installSite(x, z, side, what, ready) {
      const g = new THREE.Group();
      const wood = M(0xc8a165, { roughness: 0.9 });
      g.add(box(2.0, 1.5, 1.8, wood, 0, 0.75, -0.2));
      [[-1.2, -1.2], [1.2, -1.2], [-1.2, 0.9], [1.2, 0.9]].forEach((q) => g.add(box(0.06, 2.6, 0.06, MAT.orange, q[0], 1.3, q[1])));
      g.add(box(2.46, 0.06, 0.06, MAT.orange, 0, 2.6, -1.2));
      g.add(box(2.46, 0.06, 0.06, MAT.orange, 0, 2.6, 0.9));
      g.add(box(2.3, 1.6, 2.0, MAT.clearGlass, 0, 0.8, -0.2));
      const ph = Math.random() * 6;
      const beacon = cyl(0.08, 0.12, M(0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 1 }), 12, 1.2, 2.72, 0.9);
      g.add(beacon);
      tag(g, t('fw.installing', { what, q: ready }), 0, 2.15, 1.0, 2.2);
      updaters.push((dt, time) => { beacon.material.emissiveIntensity = Math.sin(time * 6 + ph) > 0 ? 1.4 : 0.1; });
      place(g, x, z, side, 'install');
      const wx = x + (x < 0 ? 2.1 : -2.1);
      addNpc({ id: null, accent: 0xf59e0b, path: [[wx, z + 0.7], [wx, z - 0.7]] });
    }
    function frontOf(tool) {
      const b = new THREE.Box3().setFromObject(tool.g);
      const left = tool.side === 'left';
      return { x: left ? b.max.x + 0.32 : b.min.x - 0.32, z: (b.min.z + b.max.z) / 2 };
    }
    // a waiting queue in front of an overloaded tool: FOUPs in the fab, trays in packaging/test
    function queueAt(tool, n, kind) {
      const f = frontOf(tool);
      for (let i = 0; i < n; i++) {
        const col = i % 3;
        const lvl = Math.floor(i / 3);
        const m = kind === 'foup'
          ? box(0.42, 0.36, 0.38, M(0xfca5a5, { emissive: 0x7f1d1d, emissiveIntensity: 0.25 }), f.x, 0.18 + lvl * 0.37, f.z - 0.5 + col * 0.5)
          : box(0.4, 0.08, 0.34, MAT.green, f.x, 0.04 + lvl * 0.09, f.z - 0.5 + col * 0.5);
        scene.add(m);
      }
      const mark = box(0.5, 0.01, 1.6, M(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.5, transparent: true, opacity: 0.45 }), f.x, 0.006, f.z);
      scene.add(mark);
    }
    function setIdle(tool, how) {
      tool.g.userData.idle = true;
      if (tool.g.userData.sl) tool.g.userData.sl.setState(how || 'idle');
    }
    const UTIL_KEY = { fabTW: 'fab', fabKR: 'fabKR', fabUS: 'fabUS', pkg: 'cowos', test: 'test', mask: 'mask', hbm: 'hbm' };
    const LOAD_KINDS = {
      fab: { work: ['euv', 'duv', 'etch', 'cmp', 'furnace', 'implant', 'wet'], queue: ['euv', 'duv', 'etch'], item: 'foup' },
      pkg: { work: ['bond', 'saw', 'reflow', 'uf', 'mold', 'laser'], queue: ['bond', 'saw'], item: 'tray' },
      test: { work: ['probe', 'ft', 'burnin'], queue: ['ft', 'probe'], item: 'tray' },
      mask: { work: ['ebeam', 'maskEtch', 'inspect', 'repair'], queue: ['ebeam', 'inspect'], item: 'tray' },
      hbm: { work: ['dram', 'tsv', 'thin', 'stackBond', 'mrmuf'], queue: ['stackBond', 'thin'], item: 'tray' }
    };
    function loadLevel(u) {
      if (u == null || !isFinite(u)) return 'na';
      if (u > 1.02) return 'over';
      if (u < 0.35) return 'low';
      if (u < 0.7) return 'mid';
      return 'ok';
    }
    const uNow = util[UTIL_KEY[fac]];
    const level = loadLevel(uNow);
    let shake = 0;

    /** Make the floor match the plan: idle tools, queues at the bottleneck, crisis effects. */
    function applyState() {
      const L = LOAD_KINDS[isFab ? 'fab' : fac];
      const work = tools.filter((x) => L.work.indexOf(x.kind) >= 0 && !(alarmTool && x.g === alarmTool.g));
      if (level === 'low' || level === 'mid') {
        const every = level === 'low' ? 2 : 3;
        work.forEach((x, i) => { if (i % every === 1) setIdle(x); });
      }
      if (level === 'over') {
        const n = Math.max(2, Math.min(6, Math.round((uNow - 1) * 12) + 2));
        tools.filter((x) => L.queue.indexOf(x.kind) >= 0).forEach((x) => queueAt(x, n, L.item));
      }
      if (inTaiwan && events.indexOf('earthquake') >= 0) {
        work.filter((x, i) => i % 4 === 0).forEach((x) => setIdle(x, 'alarm'));
        updaters.push((dt, time) => { shake = (time % 7) < 1.1 ? 0.035 : 0; });
        sign(t('fw.signQuake'), 0, isFab ? -8.4 : -5.2, 0, '#ef4444', '#ffffff');
      }
      if (isFab && events.indexOf('resistShortage') >= 0) {
        tools.filter((x) => x.kind === 'euv' || x.kind === 'duv').forEach((x, i) => { if (i > 0) setIdle(x); });
        sign(t('fw.signResist'), 0, -33.6, 0, '#b45309', '#fff7ed');
      }
      if (fac === 'pkg') {
        if (events.indexOf('cowosCrunch') >= 0) {
          const b = tools.find((x) => x.kind === 'bond');
          if (b) setIdle(b, 'alarm');
          sign(t('fw.signCrunch'), 0, -11.4, 0, '#ef4444', '#ffffff');
        }
        if (events.indexOf('aiBoom') >= 0) {
          tools.filter((x) => x.kind === 'bond').forEach((x) => queueAt(x, 3, 'tray'));
          sign(t('fw.signBoom'), 0, -4.8, 0, '#7c3aed', '#f5f3ff');
        }
        if (ctx.hbmShort) sign(t('fw.signHbmShort'), 4.6, 2.5, -Math.PI / 2, '#ef4444', '#ffffff');
      }
    }

    // line-status board at the entrance: explains what the floor is showing
    function statusLines() {
      const lines = [];
      const pct = uNow != null && isFinite(uNow) ? Math.round(uNow * 100) + '%' : '—';
      const col = { over: '#f87171', low: '#fbbf24', mid: '#fde68a', ok: '#34d399', na: '#94a3b8' }[level];
      lines.push({ text: t('st.util', { v: pct }) + ' · ' + t('st.' + level), color: col });
      const evNames = (ctx.eventNames || []).filter(Boolean);
      lines.push({ text: evNames.length ? t('st.events', { list: evNames.join(', ') }) : t('st.noEvents'), color: evNames.length ? '#f87171' : '#94a3b8' });
      if (fac === 'mask') lines.push({ text: t('st.maskCov', { v: ctx.maskCov == null ? '—' : Math.round(ctx.maskCov).toLocaleString() }), color: uNow > 1 ? '#f87171' : '#a5f3fc' });
      if (fac === 'pkg' || fac === 'hbm') lines.push({ text: ctx.hbmShort ? t('st.hbmShort') : t('st.hbmOk', { v: Math.round(Math.min(1, ctx.hbmFill == null ? 1 : ctx.hbmFill) * 100) }), color: ctx.hbmShort ? '#f87171' : '#a5f3fc' });
      const inst = (ctx.installs || []).filter((i) => (isFab && fac === 'fabTW' && (i.type === 'euv' || i.type === 'duv')) || (fac === 'pkg' && i.type === 'cowos') || (fac === 'test' && i.type === 'tester'));
      lines.push({ text: inst.length ? t('st.installs', { list: inst.map((i) => i.qty + '× ' + t('st.eq.' + i.type) + ' (Q' + i.ready + ')').join(', ') }) : t('st.noInstalls'), color: '#e2e8f0' });
      return lines;
    }
    function statusBoard(x, z, ry) {
      const lines = statusLines();
      const tex = canvasTex(THREE, 768, 420, (g, w, h) => {
        g.fillStyle = '#0b1726'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#22d3ee'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
        g.fillStyle = '#22d3ee'; g.font = 'bold 40px system-ui, sans-serif'; g.fillText(t('st.title', { q: ctx.quarter }), 28, 62);
        g.font = '30px system-ui, sans-serif';
        lines.forEach((l, i) => {
          g.fillStyle = l.color;
          let txt = l.text;
          while (g.measureText(txt).width > w - 56 && txt.length > 4) txt = txt.slice(0, -2);
          if (txt !== l.text) txt += '…';
          g.fillText(txt, 28, 132 + i * 72);
        });
      });
      const grp = new THREE.Group();
      grp.add(box(0.08, 1.4, 0.08, MAT.metal, -0.7, 0.7, -0.05));
      grp.add(box(0.08, 1.4, 0.08, MAT.metal, 0.7, 0.7, -0.05));
      grp.add(box(1.72, 0.98, 0.06, MAT.dark, 0, 1.75, -0.04));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.9), new THREE.MeshBasicMaterial({ map: tex }));
      face.position.set(0, 1.75, 0);
      grp.add(face);
      grp.position.set(x, 0, z);
      grp.rotation.y = ry;
      scene.add(grp);
      addCollider(grp, 0.02);
      interactables.push({ x, z, r: 2.0, label: () => t('fw.readStatus'), act: () => statusCard(lines) });
    }

    /* ---------- detailed shapes: rounded shells, pipes, grilles ---------- */
    // detailed tool models are the default; localStorage 'fabchain_fab_detail' = '0' (or ?detail=0) shows the simple ones
    let DETAIL = true;
    try { DETAIL = !(localStorage.getItem('fabchain_fab_detail') === '0' || /[?&]detail=0/.test(location.search)); } catch (e) { DETAIL = true; }
    /** Box with rounded vertical edges and a soft bevel (an extruded rounded rectangle). */
    function rbox(w, h, d, r, mat, x, y, z) {
      const sh = new THREE.Shape();
      const hw = w / 2 - r;
      const hd = d / 2 - r;
      sh.moveTo(-hw, -d / 2);
      sh.lineTo(hw, -d / 2); sh.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd);
      sh.lineTo(w / 2, hd); sh.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
      sh.lineTo(-hw, d / 2); sh.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd);
      sh.lineTo(-w / 2, -hd); sh.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
      const bev = Math.min(0.04, r * 0.5);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: h - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, bev, 0);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, (y || 0) - h / 2, z || 0);
      return m;
    }
    /** A pipe between two points. */
    function pipe(a, b, r, mat) {
      const v = new THREE.Vector3().subVectors(b, a);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 10), mat);
      m.position.copy(a).addScaledVector(v, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
      return m;
    }
    const grilleTex = canvasTex(THREE, 64, 64, (g, w, h) => {
      g.fillStyle = '#c9d2dc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#6f7b8a'; for (let y = 4; y < h; y += 8) g.fillRect(4, y, w - 8, 3);
    });
    const DM = {
      shell: M(0xeef2f6, { roughness: 0.35, metalness: 0.05 }),
      shell2: M(0xd9e0e8, { roughness: 0.4 }),
      accent: M(0x0ea5b7, { roughness: 0.35, metalness: 0.2 }),
      grille: M(0xffffff, { map: grilleTex, roughness: 0.6 }),
      steel: M(0xaab4c0, { metalness: 0.9, roughness: 0.28, envMap: envTex, envMapIntensity: 0.9 }),
      pipeY: M(0xe5b922, { roughness: 0.4 }), pipeB: M(0x3d7be0, { roughness: 0.4 }), pipeG: M(0x3aa36b, { roughness: 0.4 }),
      bellows: M(0x9aa5b2, { metalness: 0.6, roughness: 0.35 }),
      warn: M(0xf5c518, { roughness: 0.5 }), handle: M(0x475569, { metalness: 0.5, roughness: 0.3 }),
      seam: M(0xb6c0cc), panelFrame: M(0x334155, { roughness: 0.4 })
    };

    /**
     * Detail a block-built tool in place: large white/grey boxes become rounded shells, big glass boxes get a steel
     * frame, and the main body gets a plinth, an accent band, a front grille, door seams with handles, utility pipes
     * at the back up to the ceiling and a warning label. o.pipes = number of pipes (default 3).
     */
    function refine(g, o) {
      if (!DETAIL) return g;
      o = o || {};
      let base = null;
      g.children.slice().forEach((m) => {
        if (!m.isMesh || !m.geometry || m.geometry.type !== 'BoxGeometry') return;
        const P = m.geometry.parameters;
        const x = m.position.x;
        const y = m.position.y;
        const z = m.position.z;
        if ((m.material === MAT.white || m.material === MAT.white2 || m.material === MAT.grey) && P.width >= 0.9 && P.depth >= 0.9 && P.height >= 0.5) {
          const r = rbox(P.width, P.height, P.depth, Math.min(0.14, P.width * 0.07, P.depth * 0.07), m.material === MAT.white ? DM.shell : DM.shell2, x, y, z);
          g.remove(m);
          g.add(r);
          if (!base || P.width * P.depth > base.w * base.d) base = { w: P.width, d: P.depth, h: P.height, x, y, z };
        } else if (m.material === MAT.clearGlass && P.width >= 0.8 && P.height >= 0.4 && P.depth >= 0.8) {
          const hw = P.width / 2;
          const hd = P.depth / 2;
          const hh = P.height / 2;
          [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].forEach(([a, b]) => g.add(box(0.05, P.height, 0.05, DM.steel, x + a, y, z + b)));
          [-hh, hh].forEach((c) => {
            g.add(box(P.width, 0.04, 0.05, DM.steel, x, y + c, z - hd));
            g.add(box(P.width, 0.04, 0.05, DM.steel, x, y + c, z + hd));
            g.add(box(0.05, 0.04, P.depth, DM.steel, x - hw, y + c, z));
            g.add(box(0.05, 0.04, P.depth, DM.steel, x + hw, y + c, z));
          });
        }
      });
      if (!base) return g;
      const bottom = base.y - base.h / 2;
      const top = base.y + base.h / 2;
      const front = base.z + base.d / 2 + 0.012;
      if (bottom < 0.05) g.add(box(base.w + 0.12, 0.08, base.d + 0.12, MAT.dark, base.x, 0.04, base.z));
      g.add(box(base.w + 0.02, 0.07, base.d + 0.02, DM.accent, base.x, Math.min(top - 0.06, 1.0), base.z));
      g.add(box(base.w * 0.5, Math.min(0.28, base.h * 0.3), 0.02, DM.grille, base.x - base.w * 0.15, bottom + 0.22, front));
      g.add(box(Math.min(0.32, base.w * 0.2), 0.16, 0.01, DM.warn, base.x - base.w / 2 + 0.3, Math.min(top - 0.25, 1.6), front));
      const sideX = base.x + base.w / 2 + 0.011;
      [-0.25, 0.25].forEach((k) => {
        g.add(box(0.015, Math.min(0.8, base.h * 0.7), 0.015, DM.seam, sideX, bottom + Math.min(0.8, base.h * 0.7) / 2 + 0.1, base.z + k * base.d));
        g.add(box(0.03, 0.16, 0.04, DM.handle, sideX + 0.01, bottom + 0.55, base.z + k * base.d + 0.18));
      });
      const n = o.pipes == null ? 3 : o.pipes;
      const mats = [DM.pipeB, DM.steel, DM.pipeY, DM.pipeG];
      for (let i = 0; i < n; i++) {
        const px = base.x - base.w / 2 + 0.2 + i * 0.14;
        g.add(pipe(new THREE.Vector3(px, top, base.z - base.d / 2 + 0.15), new THREE.Vector3(px, ROOM.h, base.z - base.d / 2 + 0.15), 0.035, mats[i % mats.length]));
      }
      return g;
    }

    /* EUV scanner, detailed: main body on a plinth, source module behind, beam duct, pipes and pumps, wafer handler in front */
    function euvToolDetailed() {
      const g = new THREE.Group();
      // seismic plinth
      g.add(box(3.4, 0.08, 5.6, MAT.dark, 0, 0.04, -0.6));
      // main body: two stacked rounded shells with a teal accent band and service-door seams
      g.add(rbox(3.1, 1.25, 3.7, 0.22, DM.shell, 0, 0.72, 0.1));
      g.add(rbox(3.12, 0.12, 3.72, 0.22, DM.accent, 0, 1.4, 0.1));
      g.add(rbox(2.9, 1.0, 3.4, 0.2, DM.shell, 0, 1.97, 0.05));
      [-0.95, 0.05, 1.05].forEach((zz) => {
        g.add(box(0.02, 1.1, 0.02, DM.seam, 1.56, 0.75, zz));
        g.add(box(0.03, 0.22, 0.05, DM.handle, 1.58, 0.85, zz + 0.4));
      });
      g.add(box(0.02, 0.55, 2.2, DM.grille, 1.565, 0.55, -0.35));
      // reticle stage dome on top
      g.add(rbox(1.7, 0.6, 1.7, 0.4, DM.shell2, -0.25, 2.78, -0.5));
      g.add(cyl(0.5, 0.1, DM.steel, 28, -0.25, 3.13, -0.5));
      // viewport onto the plasma, with a purple glow
      const win = rbox(1.2, 0.55, 0.06, 0.08, MAT.glass, -0.45, 1.78, 1.76);
      g.add(win);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), MAT.purple);
      glow.position.set(-0.45, 1.78, 1.72);
      g.add(glow);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), M(0xb026ff, { emissive: 0xb026ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.18, depthWrite: false }));
      halo.position.copy(glow.position);
      g.add(halo);
      // warning labels
      g.add(box(0.36, 0.2, 0.01, DM.warn, 0.75, 1.78, 1.77));
      g.add(box(0.2, 0.2, 0.01, DM.warn, 1.57, 1.95, 0.9).rotateY(Math.PI / 2));
      // light source module behind, joined by a bellows beam duct
      g.add(rbox(2.4, 2.1, 1.7, 0.18, DM.shell2, 0.15, 1.13, -2.75));
      g.add(box(2.42, 0.1, 1.72, DM.accent, 0.15, 1.5, -2.75));
      g.add(box(0.02, 0.9, 1.2, DM.grille, 1.36, 0.7, -2.75));
      for (let i = 0; i < 6; i++) g.add(cyl(0.26, 0.06, DM.bellows, 20, -0.3, 2.35, -1.55 - i * 0.09).rotateX(Math.PI / 2));
      g.add(pipe(new THREE.Vector3(-0.3, 2.35, -1.5), new THREE.Vector3(-0.3, 2.35, -2.05), 0.2, DM.steel));
      // pipe bundle from the source up to the ceiling (water, gas, power)
      [[DM.pipeY, -0.7], [DM.pipeB, -0.45], [DM.pipeG, -0.2], [DM.steel, 0.05]].forEach(([mat, xx]) => {
        g.add(pipe(new THREE.Vector3(xx, 2.2, -3.2), new THREE.Vector3(xx, 4.25, -3.2), 0.045, mat));
        g.add(pipe(new THREE.Vector3(xx, 2.2, -3.2), new THREE.Vector3(xx, 2.2, -2.4), 0.045, mat));
      });
      // exhaust ducts
      g.add(pipe(new THREE.Vector3(0.9, 2.4, -0.9), new THREE.Vector3(0.9, 4.25, -0.9), 0.16, DM.steel));
      g.add(pipe(new THREE.Vector3(0.9, 2.45, -0.4), new THREE.Vector3(0.9, 2.45, -0.9), 0.14, DM.steel));
      // vacuum pumps at the base of the source
      const fans = [];
      [-0.6, 0.6].forEach((xx) => {
        g.add(cyl(0.22, 0.5, DM.shell2, 20, xx + 0.15, 0.33, -3.85));
        const fan = cyl(0.16, 0.03, DM.panelFrame, 6, xx + 0.15, 0.6, -3.85);
        g.add(fan);
        fans.push(fan);
      });
      // wafer handler with load ports and an operator panel on an arm
      g.add(rbox(1.9, 1.0, 0.8, 0.1, DM.shell2, 0.25, 0.55, 2.25));
      loadPorts(g, 2, 1.4, 2.85, [true, false]);
      g.add(pipe(new THREE.Vector3(-1.25, 0.9, 2.0), new THREE.Vector3(-1.25, 1.45, 2.0), 0.03, DM.steel));
      const pnl = new THREE.Group();
      pnl.add(box(0.62, 0.42, 0.05, DM.panelFrame, 0, 0, 0));
      pnl.position.set(-1.25, 1.62, 2.08);
      pnl.rotation.x = -0.35;
      g.add(pnl);
      screen(pnl, 0.54, 0.34, 0, 0, 0.03);
      stackLight(g, 1.3, 2.47, 1.5, 'run');
      anim(g, (dt, time) => {
        const k = 0.7 + Math.sin(time * 9 + g.position.z) * 0.3;
        glow.material.emissiveIntensity = k;
        halo.material.opacity = 0.12 + k * 0.1;
        fans.forEach((f) => { f.rotation.y += dt * 6; });
      });
      return g;
    }

    /* ---------- tool builders (front faces local +z) ---------- */
    function euvTool() {
      if (DETAIL) return euvToolDetailed();
      const g = new THREE.Group();
      g.add(box(3.2, 2.5, 4.0, MAT.white, 0, 1.25, 0));
      g.add(box(3.22, 0.16, 4.02, MAT.orange, 0, 1.15, 0));
      g.add(box(1.6, 1.0, 1.6, MAT.white, -0.2, 3.0, -0.6));
      g.add(box(1.4, 0.7, 0.02, MAT.glass, -0.5, 1.75, 2.01));
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), MAT.purple);
      glow.position.set(-0.5, 1.72, 1.98);
      g.add(glow);
      g.add(box(1.0, 1.6, 1.4, MAT.white2, 0, 0.8, -2.7));
      screen(g, 0.7, 0.4, 0.9, 1.8, 2.012);
      loadPorts(g, 2, 1.4, 2.35, [true, false]);
      stackLight(g, 1.45, 2.5, 1.7, 'run');
      anim(g, (dt, time) => { glow.material.emissiveIntensity = 0.7 + Math.sin(time * 9 + g.position.z) * 0.3; });
      return g;
    }
    function duvTool() {
      const g = new THREE.Group();
      g.add(box(2.4, 2.2, 3.0, MAT.white, 0, 1.1, 0));
      g.add(box(2.42, 0.14, 3.02, MAT.blue, 0, 1.0, 0));
      g.add(cyl(0.38, 1.0, MAT.metal, 24, -0.2, 2.7, -0.3));
      g.add(box(1.1, 0.6, 0.02, MAT.glass, -0.3, 1.6, 1.51));
      g.add(box(0.9, 1.2, 1.0, MAT.dark, 0.7, 0.6, -2.0));
      screen(g, 0.5, 0.3, 0.75, 1.65, 1.512);
      loadPorts(g, 2, 1.2, 1.85, [false, true]);
      stackLight(g, 1.05, 2.2, 1.2, 'run');
      if (DETAIL) {
        g.add(cyl(0.46, 0.12, DM.steel, 24, -0.2, 2.25, -0.3));
        g.add(cyl(0.3, 0.3, DM.shell2, 20, -0.2, 3.3, -0.3));
        g.add(rbox(0.9, 0.5, 0.7, 0.06, DM.shell2, 0.55, 2.47, -0.5));
        for (let i = 0; i < 5; i++) { const b = cyl(0.16, 0.05, DM.bellows, 16, 0.7, 1.5, -1.55 - i * 0.07); b.rotation.x = Math.PI / 2; g.add(b); }
        g.add(box(0.02, 0.5, 0.6, DM.grille, 1.16, 0.5, -2.0));
        refine(g, { pipes: 3 });
      }
      return g;
    }
    /* Etch / deposition cluster tool, detailed: EFEM with FFU in front, load locks, hexagonal vacuum transfer chamber,
       four domed process chambers with RF match boxes, gas lines and turbo pumps, gas box and RF rack behind */
    function clusterToolDetailed(label, st) {
      const g = new THREE.Group();
      g.add(box(2.7, 0.08, 3.6, MAT.dark, 0, 0.04, -0.15));
      // EFEM (front-end module) with fan-filter unit on top and a window onto the atmospheric robot
      g.add(rbox(2.4, 1.7, 0.8, 0.08, DM.shell, 0, 0.93, 0.9));
      g.add(box(2.2, 0.12, 0.7, DM.grille, 0, 1.84, 0.9));
      g.add(rbox(1.1, 0.5, 0.04, 0.05, MAT.glass, -0.45, 1.15, 1.31));
      g.add(box(2.42, 0.08, 0.82, DM.accent, 0, 0.42, 0.9));
      // load locks between the EFEM and the vacuum transfer chamber
      [-0.45, 0.45].forEach((x) => {
        g.add(rbox(0.6, 0.45, 0.45, 0.06, DM.steel, x, 0.85, 0.3));
        g.add(cyl(0.06, 0.25, DM.steel, 10, x, 1.2, 0.3));
      });
      // transfer chamber: hexagonal, bevelled ring, glass lid with the vacuum robot
      g.add(cyl(0.88, 0.7, DM.shell2, 6, 0, 0.6, -0.4));
      g.add(cyl(0.92, 0.06, DM.steel, 6, 0, 0.97, -0.4));
      const lid = cyl(0.82, 0.04, MAT.clearGlass, 6, 0, 1.02, -0.4);
      g.add(lid);
      const arm = new THREE.Group();
      arm.add(cyl(0.08, 0.1, MAT.metal, 12, 0, 0, 0));
      arm.add(box(0.38, 0.04, 0.08, MAT.metal, 0.19, 0.03, 0));
      arm.add(box(0.36, 0.04, 0.08, MAT.metal, 0.5, 0.05, 0));
      const wafer = cyl(0.15, 0.01, MAT.wafer, 24, 0.7, 0.08, 0);
      arm.add(wafer);
      arm.position.set(0, 0.98, -0.4);
      g.add(arm);
      // process chambers: steel body with flanges, a dome, an RF match box with a coax feed, a gas line and a turbo pump
      const chambers = [[-1.0, -0.6], [1.0, -0.6], [-0.7, -1.5], [0.7, -1.5]];
      const plasma = [];
      chambers.forEach(([x, z]) => {
        g.add(cyl(0.42, 0.9, DM.shell, 24, x, 0.95, z));
        g.add(cyl(0.45, 0.06, DM.steel, 24, x, 1.42, z));
        g.add(cyl(0.45, 0.06, DM.steel, 24, x, 0.5, z));
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), DM.shell2);
        dome.position.set(x, 1.45, z);
        g.add(dome);
        g.add(rbox(0.36, 0.26, 0.3, 0.04, DM.panelFrame, x, 1.98, z));
        g.add(cyl(0.035, 0.2, DM.steel, 8, x, 1.75, z));
        g.add(pipe(new THREE.Vector3(x + 0.2, 2.0, z), new THREE.Vector3(x + 0.2, ROOM.h, z), 0.025, DM.pipeY));
        g.add(cyl(0.16, 0.34, DM.steel, 16, x, 0.27, z + 0.05));
        const pv = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), MAT.purple);
        pv.position.set(x + (x > 0 ? -0.36 : 0.36), 1.0, z);
        g.add(pv);
        plasma.push(pv);
      });
      // gas box and RF generator rack behind the chambers
      g.add(rbox(1.0, 1.7, 0.55, 0.05, DM.shell2, -0.7, 0.9, -2.15));
      g.add(box(0.8, 1.2, 0.02, DM.grille, -0.7, 0.95, -1.87));
      g.add(rbox(0.9, 1.4, 0.55, 0.05, DM.panelFrame, 0.65, 0.75, -2.15));
      for (let i = 0; i < 4; i++) g.add(box(0.7, 0.05, 0.02, M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 0.5 }), 0.65, 0.4 + i * 0.3, -1.87));
      [DM.pipeB, DM.pipeG, DM.steel].forEach((mt, i) => g.add(pipe(new THREE.Vector3(-0.95 + i * 0.25, 1.75, -2.2), new THREE.Vector3(-0.95 + i * 0.25, ROOM.h, -2.2), 0.04, mt)));
      // operator panel on an arm, screen, load ports, stack light, label (same places as the simple model)
      g.add(pipe(new THREE.Vector3(1.32, 0.9, 1.25), new THREE.Vector3(1.32, 1.35, 1.25), 0.025, DM.steel));
      const pnl = new THREE.Group();
      pnl.add(box(0.5, 0.34, 0.04, DM.panelFrame, 0, 0, 0));
      pnl.position.set(1.32, 1.5, 1.32);
      pnl.rotation.x = -0.3;
      g.add(pnl);
      screen(pnl, 0.44, 0.27, 0, 0, 0.025);
      loadPorts(g, 3, 2.2, 1.55, [true, false, true]);
      const sl = stackLight(g, 1.05, 1.9, 1.0, st);
      tag(g, label, -0.4, 1.62, 1.33);
      const phase = Math.random() * 6;
      anim(g, (dt, time) => {
        arm.rotation.y = phase + Math.sin(time * 0.8 + phase) * 2.4;
        plasma.forEach((pv, i) => { pv.material.emissiveIntensity = 0.6 + 0.5 * Math.max(0, Math.sin(time * 6 + i * 1.7 + phase)); });
      });
      return { g, sl };
    }
    function clusterTool(label, st) {
      if (DETAIL) return clusterToolDetailed(label, st);
      const g = new THREE.Group();
      g.add(box(2.6, 0.2, 3.4, MAT.grey, 0, 0.1, 0));
      g.add(cyl(0.85, 0.8, MAT.white2, 6, 0, 0.6, -0.4));
      const lid = cyl(0.82, 0.04, MAT.clearGlass, 6, 0, 1.02, -0.4);
      g.add(lid);
      // vacuum transfer robot visible through the glass lid
      const arm = new THREE.Group();
      arm.add(box(0.12, 0.08, 0.12, MAT.metal, 0, 0, 0));
      arm.add(box(0.7, 0.05, 0.1, MAT.metal, 0.35, 0.02, 0));
      const wafer = cyl(0.15, 0.01, MAT.wafer, 24, 0.68, 0.06, 0);
      arm.add(wafer);
      arm.position.set(0, 0.98, -0.4);
      g.add(arm);
      [[-1.0, -0.6], [1.0, -0.6], [-0.7, -1.5], [0.7, -1.5]].forEach((p) => {
        g.add(cyl(0.42, 1.3, MAT.white, 20, p[0], 0.85, p[1]));
        g.add(cyl(0.44, 0.08, MAT.grey, 20, p[0], 1.52, p[1]));
      });
      g.add(box(2.4, 1.7, 0.8, MAT.white, 0, 0.85, 0.9));
      screen(g, 0.6, 0.35, 0.75, 1.45, 1.311);
      loadPorts(g, 3, 2.2, 1.55, [true, false, true]);
      const sl = stackLight(g, 1.05, 1.7, 1.0, st);
      tag(g, label, -0.4, 1.5, 1.31);
      const phase = Math.random() * 6;
      anim(g, (dt, time) => { arm.rotation.y = phase + Math.sin(time * 0.8 + phase) * 2.4; });
      return { g, sl };
    }
    function metroTool() {
      const g = new THREE.Group();
      g.add(box(1.8, 1.6, 1.8, MAT.white, 0, 0.8, 0));
      screen(g, 0.9, 0.55, 0, 1.25, 0.911);
      loadPorts(g, 1, 0.6, 1.15, [true]);
      stackLight(g, 0.75, 1.6, 0.6, 'run');
      if (DETAIL) {
        g.add(rbox(0.6, 0.55, 0.6, 0.06, DM.shell2, -0.35, 1.88, -0.3));
        g.add(cyl(0.09, 0.4, MAT.dark, 14, -0.35, 1.45, -0.05));
        g.add(box(1.6, 0.06, 1.6, DM.grille, 0, 1.62, 0));
        refine(g, { pipes: 2 });
      }
      return g;
    }
    const padTex = canvasTex(THREE, 128, 128, (g, w, h) => {
      g.fillStyle = '#3b4252'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2b313d'; g.lineWidth = 2;
      for (let r = 6; r < 64; r += 6) { g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2); g.stroke(); }
    });
    /* CMP, detailed: polisher with two grooved pads behind a splash guard, carrier heads on spindles, pad conditioner
       arms that sweep, slurry arms with a dripping nozzle, then a brush cleaner and dryer in the front module */
    function cmpToolDetailed() {
      const g = new THREE.Group();
      g.add(box(2.7, 0.08, 3.5, MAT.dark, 0, 0.04, 0.05));
      g.add(rbox(2.6, 0.85, 2.6, 0.14, DM.shell, 0, 0.5, -0.3));
      g.add(box(2.62, 0.06, 2.62, DM.accent, 0, 0.95, -0.3));
      g.add(box(1.8, 0.4, 0.02, DM.grille, 0, 0.35, 1.01));
      const padMat = M(0xffffff, { map: padTex, roughness: 0.7 });
      const platens = [];
      const heads = [];
      const sweeps = [];
      const drops = [];
      [-0.6, 0.6].forEach((x, i) => {
        g.add(cyl(0.58, 0.12, M(0xcbd5e1, { transparent: true, opacity: 0.35, roughness: 0.1 }), 32, x, 1.04, -0.5));
        const pd = cyl(0.52, 0.06, padMat, 32, x, 1.0, -0.5);
        g.add(pd);
        platens.push(pd);
        // carrier head on a spindle from the bridge
        const h = new THREE.Group();
        h.add(cyl(0.2, 0.12, DM.steel, 20, 0, 0.06, 0));
        h.add(cyl(0.05, 0.6, DM.steel, 10, 0, 0.42, 0));
        h.position.set(x + 0.2, 1.06, -0.5);
        g.add(h);
        heads.push({ m: h, x });
        // pad conditioner arm (pivot at the back) with a diamond disk
        const arm = new THREE.Group();
        arm.add(box(0.55, 0.05, 0.07, DM.steel, 0.27, 0, 0));
        arm.add(cyl(0.08, 0.05, MAT.dark, 14, 0.55, -0.03, 0));
        arm.position.set(x - 0.5, 1.12, -1.05);
        g.add(arm);
        sweeps.push({ arm, ph: i * 1.3 });
        // slurry arm with a nozzle and a falling drop
        g.add(box(0.05, 0.05, 0.6, MAT.grey, x - 0.35, 1.12, -0.25));
        g.add(cyl(0.02, 0.08, MAT.dark, 8, x - 0.35, 1.07, 0.03));
        const dr = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M(0xe0f2fe, { roughness: 0.1, transparent: true, opacity: 0.9 }));
        dr.position.set(x - 0.35, 1.03, 0.03);
        g.add(dr);
        drops.push(dr);
      });
      g.add(box(2.3, 0.08, 0.12, DM.steel, 0, 1.6, -0.5));
      [-1.15, 1.15].forEach((x) => g.add(box(0.1, 0.62, 0.1, DM.steel, x, 1.3, -0.5)));
      // slurry and DI-water supply lines to the ceiling
      [[DM.pipeB, -1.1], [MAT.white2, -0.95]].forEach(([mt, x]) => g.add(pipe(new THREE.Vector3(x, 0.95, -1.5), new THREE.Vector3(x, ROOM.h, -1.5), 0.035, mt)));
      // front module: brush cleaner, dryer, FFU and window
      g.add(rbox(2.4, 1.5, 0.7, 0.08, DM.shell, 0, 0.78, 1.15));
      g.add(box(2.2, 0.1, 0.6, DM.grille, 0, 1.58, 1.15));
      g.add(rbox(1.0, 0.45, 0.04, 0.05, MAT.glass, -0.55, 1.05, 1.51));
      const brush = cyl(0.07, 0.8, M(0x93c5fd, { roughness: 0.9 }), 12, -0.55, 1.05, 1.45);
      brush.rotation.z = Math.PI / 2;
      g.add(brush);
      screen(g, 0.6, 0.35, 0.7, 1.25, 1.511);
      loadPorts(g, 2, 1.4, 1.75, [true, true]);
      stackLight(g, 1.1, 1.53, 1.0, 'run');
      anim(g, (dt, time) => {
        platens.forEach((pd) => { pd.rotation.y += dt * 4; });
        heads.forEach((h, i) => { h.m.position.x = h.x + Math.sin(time * 1.3 + i) * 0.25; h.m.rotation.y -= dt * 6; });
        sweeps.forEach((sw) => { sw.arm.rotation.y = 0.5 + Math.sin(time * 0.9 + sw.ph) * 0.45; });
        drops.forEach((dr, i) => { const u = (time * 1.5 + i * 0.5) % 1; dr.position.y = 1.03 - u * 0.03; dr.visible = u < 0.85; });
        brush.rotation.x += dt * 5;
      });
      return g;
    }
    function cmpTool() {
      if (DETAIL) return cmpToolDetailed();
      const g = new THREE.Group();
      g.add(box(2.6, 0.9, 2.6, MAT.white, 0, 0.45, -0.3));
      g.add(box(2.62, 0.06, 2.62, MAT.grey, 0, 0.93, -0.3));
      const platens = [];
      const heads = [];
      [-0.6, 0.6].forEach((x) => {
        const p = cyl(0.52, 0.06, MAT.pad, 32, x, 0.99, -0.5);
        p.add(box(0.9, 0.065, 0.05, MAT.grey, 0, 0, 0));
        g.add(p);
        platens.push(p);
        const h = cyl(0.2, 0.18, MAT.metal, 20, x + 0.2, 1.12, -0.5);
        g.add(h);
        heads.push({ m: h, x });
        g.add(box(0.05, 0.05, 0.6, MAT.grey, x - 0.35, 1.1, -0.25));
      });
      g.add(box(2.4, 1.5, 0.7, MAT.white, 0, 0.75, 1.15));
      screen(g, 0.6, 0.35, 0.7, 1.25, 1.511);
      loadPorts(g, 2, 1.4, 1.75, [true, true]);
      stackLight(g, 1.1, 1.5, 1.0, 'run');
      anim(g, (dt, time) => {
        platens.forEach((p) => { p.rotation.y += dt * 4; });
        heads.forEach((h, i) => { h.m.position.x = h.x + Math.sin(time * 1.3 + i) * 0.25; h.m.rotation.y -= dt * 6; });
      });
      return g;
    }
    function wetBench() {
      const g = new THREE.Group();
      g.add(box(6, 0.9, 1.3, MAT.white, 0, 0.45, 0));
      const tankMats = [M(0x38bdf8, { transparent: true, opacity: 0.55, emissive: 0x0b3a55 }), M(0xa5f3fc, { transparent: true, opacity: 0.5 })];
      for (let i = 0; i < 5; i++) g.add(box(0.95, 0.3, 0.95, tankMats[i % 2], -2.4 + i * 1.2, 0.98, 0));
      g.add(box(6, 0.3, 1.3, MAT.white2, 0, 2.5, 0));
      [-2.9, 2.9].forEach((x) => g.add(box(0.08, 2.1, 0.08, MAT.metal, x, 1.4, -0.6)));
      g.add(box(6, 0.06, 0.08, MAT.metal, 0, 2.2, -0.2));
      const carrier = new THREE.Group();
      carrier.add(box(0.08, 0.8, 0.08, MAT.metal, 0, 0.4, 0));
      carrier.add(box(0.5, 0.32, 0.45, MAT.foup, 0, -0.05, 0));
      g.add(carrier);
      screen(g, 0.6, 0.3, 2.3, 0.6, 0.661);
      if (DETAIL) {
        g.add(box(6, 0.9, 0.03, MAT.clearGlass, 0, 1.6, 0.66));
        [-3, -1.5, 0, 1.5, 3].forEach((x) => g.add(box(0.04, 0.95, 0.05, DM.steel, x, 1.6, 0.66)));
        [-2, 0, 2].forEach((x) => g.add(pipe(new THREE.Vector3(x, 2.65, -0.3), new THREE.Vector3(x, ROOM.h, -0.3), 0.12, DM.steel)));
        [DM.pipeB, DM.pipeY, DM.pipeG, M(0xf97316)].forEach((mt, i) => g.add(pipe(new THREE.Vector3(-2.7 + i * 0.12, 0.9, -0.62), new THREE.Vector3(-2.7 + i * 0.12, ROOM.h, -0.62), 0.03, mt)));
        g.add(box(6.02, 0.06, 1.32, DM.accent, 0, 2.36, 0));
        refine(g, { pipes: 0 });
      }
      anim(g, (dt, time) => {
        const cycle = (time * 0.18) % 1;
        const slot = Math.min(4, Math.floor(cycle * 5));
        const within = (cycle * 5) % 1;
        carrier.position.x = -2.4 + slot * 1.2 + (within > 0.8 ? (within - 0.8) / 0.2 * 1.2 : 0);
        carrier.position.y = within < 0.2 ? 1.95 - within / 0.2 * 0.75 : within < 0.6 ? 1.2 : within < 0.8 ? 1.2 + (within - 0.6) / 0.2 * 0.75 : 1.95;
      });
      return g;
    }
    /* vertical furnace, detailed: tall rounded cabinet, a quartz bell jar around the glowing heater, wafer boat on an
       elevator, gas cabinet and exhaust duct, scavenger vents, door seams and a panel */
    function furnaceDetailed() {
      const g = new THREE.Group();
      g.add(box(1.45, 0.08, 1.5, MAT.dark, 0, 0.04, 0));
      g.add(rbox(1.3, 3.2, 1.3, 0.12, DM.shell, 0, 1.64, 0));
      g.add(box(1.32, 0.1, 1.32, DM.accent, 0, 2.6, 0));
      g.add(rbox(0.7, 1.8, 0.04, 0.06, MAT.clearGlass, 0, 1.75, 0.66));
      // heater: glowing coils inside a quartz bell jar
      const tube = cyl(0.2, 1.5, M(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 1.1, transparent: true, opacity: 0.85 }), 20, 0, 1.8, 0.3);
      g.add(tube);
      for (let i = 0; i < 7; i++) g.add(cyl(0.23, 0.03, M(0xff9f43, { emissive: 0xff6a00, emissiveIntensity: 0.8 }), 20, 0, 1.15 + i * 0.22, 0.3));
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.7, 24, 1, true), M(0xe0f2fe, { transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide }));
      jar.position.set(0, 1.8, 0.3);
      g.add(jar);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe0f2fe, { transparent: true, opacity: 0.25, roughness: 0.05 }));
      dome.position.set(0, 2.65, 0.3);
      g.add(dome);
      const boat = new THREE.Group();
      for (let i = 0; i < 9; i++) boat.add(cyl(0.12, 0.012, MAT.wafer, 18, 0, i * 0.12, 0));
      [0.13, -0.13].forEach((x) => boat.add(box(0.025, 1.0, 0.025, M(0xe2e8f0, { transparent: true, opacity: 0.7 }), x, 0.48, 0)));
      boat.add(cyl(0.16, 0.05, DM.steel, 16, 0, -0.05, 0));
      boat.position.set(0, 1.0, 0.3);
      g.add(boat);
      // gas cabinet, exhaust duct and supply lines on top
      g.add(rbox(0.55, 0.45, 0.55, 0.05, DM.shell2, 0, 3.47, -0.25));
      g.add(pipe(new THREE.Vector3(0.35, 3.25, -0.4), new THREE.Vector3(0.35, ROOM.h, -0.4), 0.11, DM.steel));
      [[DM.pipeY, -0.4], [DM.pipeG, -0.28]].forEach(([mt, x]) => g.add(pipe(new THREE.Vector3(x, 3.25, -0.45), new THREE.Vector3(x, ROOM.h, -0.45), 0.03, mt)));
      g.add(box(0.02, 0.5, 0.9, DM.grille, 0.66, 0.45, 0));
      g.add(box(0.02, 2.3, 0.02, DM.seam, 0.66, 1.5, 0.3));
      g.add(box(0.03, 0.18, 0.04, DM.handle, 0.67, 1.4, 0.45));
      screen(g, 0.5, 0.3, 0, 0.6, 0.661);
      stackLight(g, 0.5, 3.24, 0.4, 'run');
      const ph = Math.random() * 6;
      anim(g, (dt, time) => {
        tube.material.emissiveIntensity = 0.9 + Math.sin(time * 2 + ph) * 0.35;
        boat.position.y = 1.0 + (Math.sin(time * 0.35 + ph) * 0.5 + 0.5) * 0.55;
      });
      return g;
    }
    function furnace() {
      if (DETAIL) return furnaceDetailed();
      const g = new THREE.Group();
      g.add(box(1.3, 3.2, 1.3, MAT.white, 0, 1.6, 0));
      g.add(box(0.62, 1.7, 0.02, MAT.clearGlass, 0, 1.75, 0.66));
      const tube = cyl(0.2, 1.5, M(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 1.1, transparent: true, opacity: 0.85 }), 20, 0, 1.8, 0.3);
      g.add(tube);
      const boat = new THREE.Group();
      for (let i = 0; i < 9; i++) boat.add(cyl(0.12, 0.012, MAT.wafer, 18, 0, i * 0.12, 0));
      boat.add(box(0.03, 1.0, 0.03, MAT.metal, 0.13, 0.48, 0));
      boat.position.set(0, 1.0, 0.3);
      g.add(boat);
      g.add(box(0.5, 0.4, 0.5, MAT.grey, 0, 3.4, -0.2));
      screen(g, 0.5, 0.3, 0, 0.6, 0.661);
      stackLight(g, 0.5, 3.2, 0.4, 'run');
      const ph = Math.random() * 6;
      anim(g, (dt, time) => {
        tube.material.emissiveIntensity = 0.9 + Math.sin(time * 2 + ph) * 0.35;
        boat.position.y = 1.0 + (Math.sin(time * 0.35 + ph) * 0.5 + 0.5) * 0.55;
      });
      return g;
    }
    /* ion implanter, detailed: ion source in a high-voltage cage, curved analyser magnet with the beam bending through it,
       acceleration column of insulator rings, glass beamline, end station with the spinning wafer wheel, pumps */
    function implanterDetailed() {
      const g = new THREE.Group();
      g.add(box(2.2, 0.08, 4.6, MAT.dark, 0, 0.04, 0));
      g.add(rbox(2.0, 1.0, 4.4, 0.14, DM.shell, 0, 0.58, 0));
      g.add(box(2.02, 0.08, 4.42, DM.accent, 0, 1.08, 0));
      // ion source: box inside a mesh HV cage with insulators and a warning sign
      g.add(rbox(0.8, 0.8, 0.8, 0.08, DM.panelFrame, 0, 1.55, -1.75));
      g.add(box(1.1, 1.2, 1.1, M(0xcbd5e1, { map: grilleTex, transparent: true, opacity: 0.35 }), 0, 1.7, -1.75));
      for (let i = 0; i < 3; i++) g.add(cyl(0.1, 0.06, M(0xf8fafc, { roughness: 0.3 }), 14, 0.3, 2.3 + i * 0.08, -1.75));
      g.add(box(0.3, 0.2, 0.01, DM.warn, 0, 1.75, -1.19));
      // analyser magnet: a curved yoke, the beam bends through it
      const mag = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 12, 24, Math.PI / 2), M(0x1d4ed8, { roughness: 0.4, metalness: 0.3 }));
      mag.rotation.y = Math.PI / 2;
      mag.position.set(0, 1.55 + 0.0, -1.0);
      mag.rotation.z = 0;
      g.add(mag);
      const beamMat = M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.2, transparent: true, opacity: 0.8 });
      const arcBeam = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 6, 24, Math.PI / 2), beamMat);
      arcBeam.rotation.y = Math.PI / 2;
      arcBeam.position.copy(mag.position);
      g.add(arcBeam);
      // acceleration column: stacked insulator rings around the beamline
      for (let i = 0; i < 7; i++) {
        const ring = cyl(0.22, 0.06, i % 2 ? DM.steel : M(0xf1f5f9, { roughness: 0.3 }), 20, 0, 2.1, -0.2 + i * 0.12);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      const beam = cyl(0.04, 2.4, beamMat, 8, 0, 2.1, 0.9);
      beam.rotation.x = Math.PI / 2;
      g.add(beam);
      g.add(pipe(new THREE.Vector3(0, 2.1, -0.45), new THREE.Vector3(0, 2.1, 2.05), 0.13, M(0xbfe3ff, { transparent: true, opacity: 0.25, roughness: 0.05 })));
      // end station with the spinning wafer wheel
      g.add(rbox(1.6, 1.6, 0.5, 0.1, DM.shell2, 0, 1.6, 2.0));
      const wheel = cyl(0.55, 0.05, MAT.metal, 32, 0, 1.3, 2.28);
      wheel.rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        wheel.add(cyl(0.1, 0.02, MAT.wafer, 16, Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4));
      }
      g.add(wheel);
      // turbo pumps and a cryo pump under the beamline
      [-0.5, 0.5].forEach((x) => g.add(cyl(0.16, 0.4, DM.steel, 16, x * 0.9, 1.3, 0.6)));
      g.add(pipe(new THREE.Vector3(-0.7, 1.1, -1.75), new THREE.Vector3(-0.7, ROOM.h, -1.75), 0.05, DM.pipeY));
      g.add(pipe(new THREE.Vector3(-0.55, 1.1, -1.75), new THREE.Vector3(-0.55, ROOM.h, -1.75), 0.05, DM.steel));
      screen(g, 0.6, 0.35, 0.65, 0.5, 2.251);
      stackLight(g, 0.85, 2.0, 1.6, 'run');
      anim(g, (dt, time) => {
        const o = 0.45 + Math.abs(Math.sin(time * 6)) * 0.45;
        beam.material.opacity = o;
        wheel.rotation.y += dt * 3;
      });
      return g;
    }
    function implanter() {
      if (DETAIL) return implanterDetailed();
      const g = new THREE.Group();
      g.add(box(2.0, 2.0, 4.4, MAT.white2, 0, 1.0, 0));
      g.add(box(1.0, 1.2, 1.0, MAT.dark, 0, 0.6, -1.6));
      const beam = cyl(0.04, 3.0, M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.2, transparent: true, opacity: 0.8 }), 8, 0, 1.6, 0.4);
      beam.rotation.x = Math.PI / 2;
      g.add(beam);
      g.add(box(2.02, 0.5, 3.2, MAT.clearGlass, 0, 1.6, 0.4));
      const wheel = cyl(0.55, 0.05, MAT.metal, 32, 0, 1.3, 2.21);
      wheel.rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const w = cyl(0.1, 0.02, MAT.wafer, 16, Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4);
        wheel.add(w);
      }
      g.add(wheel);
      screen(g, 0.6, 0.35, 0.65, 0.5, 2.201);
      stackLight(g, 0.85, 2.0, 1.6, 'run');
      anim(g, (dt, time) => { beam.material.opacity = 0.45 + Math.abs(Math.sin(time * 6)) * 0.45; wheel.rotation.y += dt * 3; });
      return g;
    }

    /* ---------- people ---------- */
    const suitMat = M(0xf8fafc, { roughness: 0.75 });
    const visorMat = M(0x0f172a, { roughness: 0.2, metalness: 0.4 });
    const gloveMat = M(0x6d5dfc, { roughness: 0.5 });
    const bootMat = M(0xbfdbfe, { roughness: 0.6 });
    const shieldMat = M(0x0b1324, { roughness: 0.08, metalness: 0.5, envMap: envTex, envMapIntensity: 1.2 });
    const maskMat = M(0xe2e8f0, { roughness: 0.8 });
    const seamMat = M(0xcbd5e1, { roughness: 0.8 });
    /* person in a cleanroom suit, detailed: hood with a face shield and mask, tapered coverall with a zip and seams,
       arms and legs that swing from the shoulder and hip, nitrile gloves and knee-high boots */
    function operatorDetailed(accent, look) {
      const suit = look.suit ? M(look.suit, { roughness: 0.75 }) : suitMat;
      const g = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.78, 18), suit);
      torso.position.y = 1.05;
      g.add(torso);
      const hips = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), suit);
      hips.position.y = 0.67;
      g.add(hips);
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), suit);
      shoulders.scale.set(1.15, 0.7, 0.9);
      shoulders.position.y = 1.42;
      g.add(shoulders);
      g.add(box(0.015, 0.7, 0.01, seamMat, 0, 1.05, 0.225));
      g.add(box(0.36, 0.02, 0.02, seamMat, 0, 0.72, 0.21));
      // hood: rounded, a little taller than wide; face shield and mask
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), suit);
      hood.scale.set(1, 1.12, 1.05);
      hood.position.y = 1.7;
      g.add(hood);
      const shield = new THREE.Mesh(new THREE.SphereGeometry(0.163, 18, 10, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.34, Math.PI * 0.26), shieldMat);
      shield.position.y = 1.7;
      shield.scale.set(1.02, 1.1, 1.08);
      g.add(shield);
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 8, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.6, Math.PI * 0.18), maskMat);
      mask.position.y = 1.7;
      mask.scale.set(1.04, 1.1, 1.1);
      g.add(mask);
      g.add(box(0.2, 0.07, 0.02, M(accent, { emissive: accent, emissiveIntensity: 0.3 }), 0.07, 1.3, 0.235));
      // limbs on pivots so they swing from the hip and shoulder
      const limb = (x, y, len, r, end, endMat) => {
        const pv = new THREE.Group();
        pv.position.set(x, y, 0);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, len, 10), suit);
        m.position.y = -len / 2;
        pv.add(m);
        if (end === 'glove') { const gl = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 10, 8), endMat); gl.scale.set(1, 1.3, 1); gl.position.y = -len - 0.02; pv.add(gl); }
        if (end === 'boot') { const bt = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.15, 0.34, 10), endMat); bt.position.y = -len + 0.13; pv.add(bt); pv.add(box(r * 2.2, 0.07, 0.26, endMat, 0, -len + 0.0, 0.05)); }
        g.add(pv);
        return pv;
      };
      const legL = limb(-0.1, 0.66, 0.62, 0.09, 'boot', bootMat);
      const legR = limb(0.1, 0.66, 0.62, 0.09, 'boot', bootMat);
      const armL = limb(-0.29, 1.4, 0.6, 0.07, 'glove', gloveMat);
      const armR = limb(0.29, 1.4, 0.6, 0.07, 'glove', gloveMat);
      if (look.carry) { armL.rotation.x = -0.9; armR.rotation.x = -0.9; }
      return { g, legL, legR, armL, armR };
    }
    function operator(accent, look) {
      look = look || {};
      if (DETAIL) {
        const o = operatorDetailed(accent, look);
        const g = o.g;
        if (look.carry === 'foup') { g.add(box(0.42, 0.36, 0.38, MAT.foup, 0, 1.05, 0.32)); g.add(box(0.36, 0.04, 0.02, MAT.grey, 0, 1.25, 0.52)); }
        if (look.carry === 'tablet') { const tb = box(0.26, 0.18, 0.02, MAT.dark, 0.12, 1.2, 0.3); tb.rotation.x = -0.7; g.add(tb); }
        if (look.carry === 'tray') { g.add(box(0.5, 0.04, 0.34, MAT.green, 0, 1.0, 0.32)); for (let i = 0; i < 6; i++) g.add(box(0.06, 0.02, 0.06, MAT.die, -0.18 + (i % 3) * 0.18, 1.03, 0.24 + Math.floor(i / 3) * 0.16)); }
        scene.add(g);
        return o;
      }
      const suit = look.suit ? M(look.suit, { roughness: 0.75 }) : suitMat;
      const g = new THREE.Group();
      g.add(cyl(0.24, 0.8, suit, 16, 0, 1.05, 0));
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), suit);
      shoulders.position.set(0, 1.45, 0);
      g.add(shoulders);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), suit);
      hood.position.set(0, 1.68, 0);
      g.add(hood);
      g.add(box(0.22, 0.1, 0.08, visorMat, 0, 1.69, 0.13));
      g.add(box(0.2, 0.08, 0.02, M(accent, { emissive: accent, emissiveIntensity: 0.3 }), 0.06, 1.28, 0.245));
      const legL = cyl(0.09, 0.62, suit, 10, -0.1, 0.33, 0);
      const legR = cyl(0.09, 0.62, suit, 10, 0.1, 0.33, 0);
      const armL = cyl(0.07, 0.6, suit, 10, -0.3, 1.1, 0);
      const armR = cyl(0.07, 0.6, suit, 10, 0.3, 1.1, 0);
      [legL, legR, armL, armR].forEach((p) => g.add(p));
      g.add(box(0.14, 0.08, 0.24, M(0x3b82f6), -0.1, 0.04, 0.04));
      g.add(box(0.14, 0.08, 0.24, M(0x3b82f6), 0.1, 0.04, 0.04));
      // something in their hands: a FOUP, a tablet or a tray of parts
      if (look.carry === 'foup') { g.add(box(0.42, 0.36, 0.38, MAT.foup, 0, 1.05, 0.32)); g.add(box(0.36, 0.04, 0.02, MAT.grey, 0, 1.25, 0.52)); }
      if (look.carry === 'tablet') { const tb = box(0.26, 0.18, 0.02, MAT.dark, 0.12, 1.2, 0.3); tb.rotation.x = -0.7; g.add(tb); }
      if (look.carry === 'tray') { g.add(box(0.5, 0.04, 0.34, MAT.green, 0, 1.0, 0.32)); for (let i = 0; i < 6; i++) g.add(box(0.06, 0.02, 0.06, MAT.die, -0.18 + (i % 3) * 0.18, 1.03, 0.24 + Math.floor(i / 3) * 0.16)); }
      scene.add(g);
      return { g, legL, legR, armL, armR };
    }
    function addNpc(def) {
      const n = Object.assign(def, operator(def.accent, def.look), { wp: 0, pause: 1 + Math.random() * 2, phase: Math.random() * 6 });
      n.g.position.set(n.path[0][0], 0, n.path[0][1]);
      npcs.push(n);
      if (n.id) {
        interactables.push({
          npc: n, get x() { return n.g.position.x; }, get z() { return n.g.position.z; }, r: 2.3,
          label: () => t('fw.talk', { name: t('npc.' + n.id + '.name'), role: t('npc.' + n.id + '.role') }),
          act: () => talk(n)
        });
      }
      return n;
    }

    /* ================= facility: front-end fab ================= */
    let alarmTool = null;
    let hotFoup = null;
    let portTarget = null;
    let portPos = null;
    const euvs = [];
    function buildFab() {
      const code = fac.slice(3);
      // entrance: metrology + stocker
      place(metroTool(), -6.0, 2.6, 'left', 'metro');
      place(metroTool(), -6.0, -0.2, 'left', 'metro');
      const stocker = new THREE.Group();
      stocker.add(box(2.2, 3.4, 2.6, MAT.white, 0, 1.7, 0));
      stocker.add(box(1.4, 2.2, 0.02, MAT.glass, 0, 1.8, 1.31));
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) stocker.add(box(0.32, 0.28, 0.05, MAT.foup, -0.42 + c * 0.42, 1.0 + r * 0.5, 1.29));
      stocker.add(box(0.6, 0.9, 0.5, MAT.white2, 0, 0.45, 1.6));
      if (DETAIL) {
        [-0.72, 0.72].forEach((x) => stocker.add(box(0.05, 2.25, 0.05, DM.steel, x, 1.8, 1.32)));
        stocker.add(box(0.1, 3.0, 0.1, DM.steel, 0.9, 1.6, 1.0));
        stocker.add(box(0.5, 0.1, 0.4, MAT.orange, 0.65, 2.4, 1.0));
        stocker.add(rbox(0.9, 0.18, 0.9, 0.06, DM.shell2, 0, 3.49, 0.4));
        stocker.add(box(0.6, 0.3, 0.02, MAT.dark, 0, 0.9, 1.851));
        refine(stocker, { pipes: 2 });
      }
      place(stocker, 6.2, 1.4, 'right', 'stocker');
      // etch / deposition cluster tools
      const etch = [];
      ['ETCH 1', 'ETCH 2', 'ETCH 3'].forEach((n, i) => { const c = clusterTool(n, 'run'); place(c.g, -5.6, -4 - i * 3.6, 'left', 'etch'); etch.push(c); });
      const dep = [];
      ['ETCH 4', 'CVD 1', 'PVD 1'].forEach((n, i) => { const c = clusterTool(n, isTW && i === 0 ? 'alarm' : 'run'); place(c.g, 5.6, -4 - i * 3.6, 'right', 'etch'); dep.push(c); });
      alarmTool = dep[0];
      // CMP and wet clean
      place(cmpTool(), -5.9, -16.2, 'left', 'cmp');
      place(cmpTool(), -5.9, -19.8, 'left', 'cmp');
      place(wetBench(), 6.2, -18, 'right', 'wet');
      // furnaces and implanter
      [-23.2, -25.0, -26.8].forEach((z) => place(furnace(), 6.4, z, 'right', 'furnace'));
      place(implanter(), -6.2, -25, 'left', 'implant');
      // lithography bay (machine counts follow the game)
      const euvSlots = [-31.6, -35.2, -38.8];
      const duvSlots = [-31.0, -34.0, -37.0, -40.0];
      const euvCount = Math.min(euvSlots.length, Math.max(1, code === 'TW' ? ctx.euv : 1));
      const duvCount = Math.min(duvSlots.length, Math.max(1, code === 'TW' ? ctx.duv : 1));
      const instEuv = code === 'TW' ? pendingInstall('euv') : null;
      const instDuv = code === 'TW' ? pendingInstall('duv') : null;
      let euvLeft = instEuv ? instEuv.qty : 0;
      let duvLeft = instDuv ? instDuv.qty : 0;
      euvSlots.forEach((z, i) => {
        if (i < euvCount) euvs.push(place(euvTool(), -6.2, z, 'left', 'euv'));
        else if (euvLeft-- > 0) installSite(-6.2, z, 'left', 'EUV', instEuv.ready);
        else reserved(-6.2, z, 3.6, 3.0);
      });
      duvSlots.forEach((z, i) => {
        if (i < duvCount) place(duvTool(), 5.9, z, 'right', 'duv');
        else if (duvLeft-- > 0) installSite(5.9, z, 'right', 'DUV', instDuv.ready);
        else reserved(5.9, z, 2.8, 2.4);
      });
      const yellow = new THREE.PointLight(0xffc94d, 1.4, 22, 1.6);
      yellow.position.set(0, 3.6, -35.5);
      scene.add(yellow);
      // signs
      sign(t('fw.signMetro'), -3.6, 1.2, Math.PI / 2);
      sign(t('fw.signStocker'), 3.6, 1.4, -Math.PI / 2);
      sign(t('fw.signEtch'), 0, -2.2, 0);
      sign(t('fw.signCmp'), 0, -14.4, 0);
      sign(t('fw.signFurnace'), 0, -21.6, 0);
      sign(t('fw.signLitho'), 0, -28.6, 0, '#facc15', '#1c1917');
      sign(t('fac.' + fac + '.sign'), 0, 4.8, Math.PI, '#0e7490', '#ecfeff');
      if (isTW && ctx.yieldCrisis) sign(t('fw.signCrisis'), 0, -28.6, Math.PI, '#ef4444', '#ffffff');
      // AMHS overhead rail loop with OHT vehicles
      const RAIL = { x: 2.3, z0: -42, z1: 3, y: 3.75 };
      [-RAIL.x, RAIL.x].forEach((x) => scene.add(box(0.08, 0.06, RAIL.z1 - RAIL.z0, MAT.metal, x, RAIL.y, (RAIL.z0 + RAIL.z1) / 2)));
      [RAIL.z0, RAIL.z1].forEach((z) => scene.add(box(RAIL.x * 2, 0.06, 0.08, MAT.metal, 0, RAIL.y, z)));
      const perim = 2 * (RAIL.z1 - RAIL.z0) + 4 * RAIL.x;
      const railPoint = (s) => {
        s = ((s % perim) + perim) % perim;
        const L = RAIL.z1 - RAIL.z0;
        const W = 2 * RAIL.x;
        if (s < L) return [-RAIL.x, RAIL.z1 - s];
        s -= L;
        if (s < W) return [-RAIL.x + s, RAIL.z0];
        s -= W;
        if (s < L) return [RAIL.x, RAIL.z0 + s];
        s -= L;
        return [RAIL.x - s, RAIL.z1];
      };
      const ohts = [];
      for (let i = 0; i < 9; i++) {
        const v = new THREE.Group();
        v.add(box(0.5, 0.3, 0.7, MAT.dark, 0, 0, 0));
        v.add(box(0.06, 0.25, 0.06, MAT.metal, 0, -0.27, 0));
        v.add(box(0.42, 0.36, 0.38, MAT.foup, 0, -0.55, 0));
        scene.add(v);
        ohts.push({ v, s: i * perim / 9 });
      }
      updaters.push((dt) => {
        ohts.forEach((o) => {
          o.s += dt * 2.2;
          const p = railPoint(o.s);
          const q = railPoint(o.s + 0.1);
          o.v.position.set(p[0], RAIL.y - 0.2, p[1]);
          o.v.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]);
        });
      });
      // OHT hoist demo: a vehicle on a spur rail lowers a FOUP onto ETCH 2's load port and lifts it back
      etch[1].g.updateMatrixWorld(true);
      const hp = new THREE.Vector3(0, 0, 1.55).applyMatrix4(etch[1].g.matrixWorld);
      scene.add(box(Math.abs(hp.x) - RAIL.x + 0.3, 0.06, 0.08, MAT.metal, (hp.x - RAIL.x) / 2 - 0.1, RAIL.y, hp.z));
      const hoist = box(0.5, 0.3, 0.7, MAT.dark, hp.x, RAIL.y - 0.2, hp.z);
      scene.add(hoist);
      const cable = box(0.02, 1, 0.02, MAT.metal, hp.x, RAIL.y - 0.35, hp.z);
      scene.add(cable);
      const hFoup = box(0.42, 0.36, 0.38, M(0x7dd3fc, { emissive: 0x0e7490, emissiveIntensity: 0.4 }), hp.x, RAIL.y - 0.6, hp.z);
      scene.add(hFoup);
      const top = RAIL.y - 0.6;
      const low = 1.08;
      updaters.push((dt, time) => {
        const c = (time * 0.12) % 1;
        const k = c < 0.35 ? c / 0.35 : c < 0.55 ? 1 : c < 0.9 ? 1 - (c - 0.55) / 0.35 : 0;
        const y = top - (top - low) * (0.5 - 0.5 * Math.cos(k * Math.PI));
        hFoup.position.y = y;
        const len = Math.max(0.05, RAIL.y - 0.35 - (y + 0.18));
        cable.scale.y = len;
        cable.position.y = RAIL.y - 0.35 - len / 2;
      });
      // kiosks
      kiosk('metro', -3.4, 3.4, Math.PI / 2);
      kiosk('amhs', 3.4, 3.6, -Math.PI / 2);
      kiosk('etch', -3.4, -5.8, Math.PI / 2);
      kiosk('cmp', -3.4, -18.0, Math.PI / 2);
      kiosk('wet', 3.4, -16.0, -Math.PI / 2);
      kiosk('furnace', 3.4, -22.6, -Math.PI / 2);
      kiosk('implant', -3.4, -23.0, Math.PI / 2);
      kiosk('euv', -3.4, -30.2, Math.PI / 2);
      kiosk('duv', 3.4, -29.6, -Math.PI / 2);
      zones.push({ id: 'entrance', x: 0, z: 4.6, yaw: 0 }, { id: 'etch', x: 0, z: -2.8, yaw: 0 }, { id: 'cmp', x: 0, z: -14.8, yaw: 0 },
        { id: 'furnace', x: 0, z: -21.9, yaw: 0 }, { id: 'litho', x: 0, z: -29.2, yaw: 0 });
      // people: named operators with cowork tasks in Taiwan, generic staff elsewhere
      if (isTW) {
        [
          { id: 'mei', task: 'align', accent: 0xfacc15, path: [[-2.6, -31.6], [-2.6, -38.8], [-2.2, -35.2]] },
          { id: 'joon', task: 'alarm', accent: 0xef4444, path: [[2.5, -4.6], [2.6, -8.0], [2.4, -4.0]] },
          { id: 'ken', task: 'foup', accent: 0x22d3ee, path: [[3.0, 2.2], [1.6, -1.0], [3.2, 0.6]] },
          { id: 'sofia', task: 'binmap', accent: 0xa78bfa, path: [[-3.0, 1.8], [-2.6, -0.6], [-3.1, 2.8]] },
          { id: 'arjun', task: null, accent: 0x34d399, path: [[0.4, -1.0], [-0.6, -12.0], [0.6, -20.0], [0, -8.0]] }
        ].forEach(addNpc);
        // hot-lot FOUP task: stocker → ETCH 1 port 2
        hotFoup = box(0.42, 0.36, 0.38, M(0xfde68a, { emissive: 0xf59e0b, emissiveIntensity: 0.6 }), 4.7, 1.08, 1.4);
        hotFoup.visible = false;
        scene.add(hotFoup);
        etch[0].g.updateMatrixWorld(true);
        portPos = new THREE.Vector3(0, 0.96, 1.55).applyMatrix4(etch[0].g.matrixWorld);
        portTarget = box(0.55, 0.12, 0.5, MAT.cyanGlow, portPos.x, portPos.y, portPos.z);
        portTarget.visible = false;
        scene.add(portTarget);
        interactables.push({ x: hotFoup.position.x, z: hotFoup.position.z, r: 1.8, when: () => foupTask && !carrying, label: () => t('fw.pick'), act: pickFoup });
        interactables.push({ x: portPos.x, z: portPos.z, r: 1.9, when: () => carrying, label: () => t('fw.place'), act: placeFoup });
      } else {
        addNpc({ id: code === 'KR' ? 'minji' : 'jake', task: 'qual' + code, accent: 0xf472b6, path: [[-2.4, -16.4], [-2.6, -19.6], [-2.2, -18.0]] });
        [[[2.0, -3.0], [2.4, -12.0]], [[2.2, -30.0], [2.0, -40.0]]].forEach((path, i) => addNpc({ id: null, accent: [0x22d3ee, 0x34d399][i], path }));
      }
    }

    /* ================= facility: advanced packaging (CoWoS) ================= */
    function buildPkg() {
      // receiving: interposer wafer racks and HBM dry cabinets
      const rack = new THREE.Group();
      rack.add(box(2.4, 2.4, 1.0, MAT.white2, 0, 1.2, 0));
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) rack.add(box(0.4, 0.3, 0.05, MAT.foup, -0.8 + c * 0.53, 0.5 + r * 0.5, 0.51));
      place(rack, -6.0, 2.5, 'left', 'rack');
      const dry = new THREE.Group();
      dry.add(box(2.0, 2.2, 0.9, MAT.white, 0, 1.1, 0));
      dry.add(box(1.6, 1.8, 0.02, MAT.clearGlass, 0, 1.15, 0.46));
      const hbmN = ctx.hbmFill == null ? 15 : Math.max(0, Math.min(15, Math.round(15 * ctx.hbmFill)));
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (r * 3 + c < hbmN) dry.add(box(0.4, 0.06, 0.4, MAT.hbm, -0.5 + c * 0.5, 0.4 + r * 0.34, 0.1));
      place(dry, 6.0, 2.5, 'right', 'dry');
      // dicing saws (spinning blade over a moving wafer) and a laser grooving tool
      const saw = () => {
        const g = new THREE.Group();
        g.add(box(1.9, 1.0, 1.9, MAT.white, 0, 0.5, 0));
        g.add(box(1.9, 0.6, 1.9, MAT.clearGlass, 0, 1.3, 0));
        g.add(box(1.92, 0.05, 1.92, MAT.metal, 0, 1.62, 0));
        const chuck = cyl(0.45, 0.04, MAT.wafer, 32, 0, 1.03, 0);
        g.add(chuck);
        const blade = cyl(0.22, 0.015, M(0xe5e7eb, { metalness: 0.9, roughness: 0.2 }), 32, 0, 1.3, 0);
        blade.rotation.z = Math.PI / 2;
        g.add(blade);
        g.add(box(0.2, 0.3, 0.2, MAT.metal, 0, 1.45, 0));
        const spray = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 12, 1, true), M(0x93c5fd, { transparent: true, opacity: 0.35 }));
        spray.position.set(0.05, 1.12, 0);
        spray.rotation.z = Math.PI;
        g.add(spray);
        screen(g, 0.5, 0.3, 0.55, 0.65, 0.961);
        stackLight(g, 0.8, 1.6, 0.7, 'run');
        if (DETAIL) {
          g.add(cyl(0.12, 0.25, DM.steel, 16, 0, 1.75, 0));
          g.add(pipe(new THREE.Vector3(0.12, 1.62, 0), new THREE.Vector3(0.35, 1.62, -0.6), 0.02, DM.pipeB));
          g.add(rbox(0.5, 0.8, 0.4, 0.05, DM.shell2, -0.7, 0.4, 1.15));
          refine(g, { pipes: 2 });
        }
        anim(g, (dt, time) => { blade.rotation.x += dt * 30; chuck.position.x = Math.sin(time * 0.9) * 0.3; chuck.position.z = Math.floor((time * 0.9) / Math.PI) % 6 * 0.08 - 0.2; });
        return g;
      };
      place(saw(), -5.8, -3.2, 'left', 'saw');
      place(saw(), -5.8, -6.2, 'left', 'saw');
      const laser = new THREE.Group();
      laser.add(box(2.0, 1.6, 2.2, MAT.white2, 0, 0.8, 0));
      laser.add(box(1.2, 0.6, 0.02, MAT.clearGlass, 0, 1.1, 1.11));
      const beam = cyl(0.015, 0.5, M(0xef4444, { emissive: 0xff0000, emissiveIntensity: 1.5 }), 6, 0, 1.0, 0.9);
      laser.add(beam);
      screen(laser, 0.5, 0.3, 0.6, 0.55, 1.111);
      anim(laser, (dt, time) => { beam.visible = Math.sin(time * 14) > -0.3; beam.position.x = Math.sin(time * 1.5) * 0.4; });
      if (DETAIL) {
        laser.add(rbox(0.7, 0.5, 0.6, 0.05, DM.panelFrame, -0.5, 1.85, -0.6));
        laser.add(cyl(0.06, 0.3, DM.steel, 12, 0, 1.75, 0.6));
        refine(laser, { pipes: 2 });
      }
      place(laser, 5.8, -4.6, 'right', 'laser');
      // chip-on-wafer bonders: gantry + bond head picking dies from a tray onto the interposer wafer
      /* chip-on-wafer bonder, detailed: machine base with doors, glass hood with FFU, linear-rail gantry with a cable chain,
         bond head with a vision camera, chuck, die tray magazine, wafer port, operator console and an E-stop */
      const bonderDetailed = (ph) => {
        const g = new THREE.Group();
        g.add(box(2.5, 0.08, 2.6, MAT.dark, 0, 0.04, -0.05));
        g.add(rbox(2.4, 0.95, 2.4, 0.12, DM.shell, 0, 0.55, 0));
        g.add(box(2.42, 0.08, 2.42, DM.accent, 0, 0.98, 0));
        [-0.6, 0.6].forEach((x) => { g.add(box(0.02, 0.7, 0.02, DM.seam, x, 0.5, 1.21)); g.add(box(0.05, 0.16, 0.03, DM.handle, x + 0.3, 0.6, 1.22)); });
        g.add(box(1.6, 0.25, 0.02, DM.grille, 0, 0.2, 1.215));
        // work area: chuck with the interposer wafer, die tray
        g.add(cyl(0.56, 0.06, DM.steel, 32, 0.5, 1.03, -0.2));
        g.add(cyl(0.5, 0.04, MAT.wafer, 32, 0.5, 1.07, -0.2));
        g.add(box(0.75, 0.05, 0.95, DM.panelFrame, -0.6, 1.04, -0.2));
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.add(box(0.12, 0.03, 0.15, r % 2 ? MAT.hbm : MAT.die, -0.8 + c * 0.2, 1.08, -0.5 + r * 0.2));
        // glass hood on a frame with a fan-filter unit
        [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([x, z]) => g.add(box(0.06, 1.15, 0.06, DM.steel, x, 1.57, z)));
        g.add(rbox(2.4, 0.18, 2.4, 0.08, DM.shell2, 0, 2.24, 0));
        g.add(box(2.0, 0.02, 2.0, DM.grille, 0, 2.14, 0));
        [[0, 1.17, 2.3, 0.04], [0, -1.17, 2.3, 0.04]].forEach(([x, z, w, d]) => g.add(box(w, 1.1, d, MAT.clearGlass, x, 1.57, z)));
        [-1.17, 1.17].forEach((x) => g.add(box(0.04, 1.1, 2.3, MAT.clearGlass, x, 1.57, 0)));
        // linear rails and the gantry bridge
        [-1.05, 1.05].forEach((x) => g.add(box(0.08, 0.06, 2.2, MAT.dark, x, 1.86, 0)));
        const bridge = box(2.3, 0.12, 0.2, DM.steel, 0, 1.8, 0);
        g.add(bridge);
        const chain = [];
        for (let i = 0; i < 9; i++) { const c = box(0.1, 0.06, 0.08, MAT.dark, 1.2, 1.96, -1.0 + i * 0.12); g.add(c); chain.push(c); }
        const head = new THREE.Group();
        head.add(rbox(0.24, 0.32, 0.24, 0.04, MAT.orange, 0, 0, 0));
        head.add(cyl(0.03, 0.25, MAT.metal, 8, 0, -0.27, 0));
        head.add(cyl(0.035, 0.12, MAT.dark, 10, 0.16, -0.08, 0));
        const die = box(0.12, 0.03, 0.15, MAT.die, 0, -0.41, 0);
        head.add(die);
        g.add(head);
        // side stations: wafer port (+x) and tray magazine (−x)
        g.add(rbox(0.5, 0.6, 0.6, 0.05, DM.shell2, 1.45, 0.9, 0.2));
        g.add(box(0.42, 0.36, 0.38, MAT.foup, 1.45, 1.38, 0.2));
        g.add(rbox(0.45, 1.3, 0.55, 0.05, DM.panelFrame, -1.43, 0.7, -0.3));
        for (let i = 0; i < 6; i++) g.add(box(0.36, 0.03, 0.45, i % 2 ? MAT.hbm : MAT.green, -1.43, 0.25 + i * 0.18, -0.3));
        // console, screen, E-stop, stack light, label
        g.add(pipe(new THREE.Vector3(-0.9, 1.0, 1.25), new THREE.Vector3(-0.9, 1.4, 1.25), 0.025, DM.steel));
        const pnl = new THREE.Group();
        pnl.add(box(0.5, 0.34, 0.04, DM.panelFrame, 0, 0, 0));
        pnl.position.set(-0.9, 1.55, 1.3);
        pnl.rotation.x = -0.3;
        g.add(pnl);
        screen(pnl, 0.44, 0.27, 0, 0, 0.025);
        screen(g, 0.6, 0.35, 0.6, 0.62, 1.211);
        g.add(cyl(0.05, 0.04, M(0xdc2626, { emissive: 0xdc2626, emissiveIntensity: 0.3 }), 14, 1.0, 0.92, 1.22).rotateX(Math.PI / 2));
        g.add(box(0.3, 0.16, 0.01, DM.warn, 0.15, 0.85, 1.215));
        stackLight(g, 1.1, 2.33, 1.0, 'run');
        anim(g, (dt, time) => {
          const c = ((time * 0.35 + ph) % 1);
          const pick = { x: -0.6, z: -0.2 };
          const putX = 0.5 + Math.cos(ph * 9) * 0.2;
          const putZ = -0.2 + Math.sin(ph * 7) * 0.2;
          let x; let y; let z;
          if (c < 0.2) { x = pick.x; z = pick.z; y = 1.55 - (c / 0.2) * 0.35; }
          else if (c < 0.5) { const k = (c - 0.2) / 0.3; x = pick.x + (putX - pick.x) * k; z = pick.z + (putZ - pick.z) * k; y = 1.55; }
          else if (c < 0.7) { x = putX; z = putZ; y = 1.55 - ((c - 0.5) / 0.2) * 0.35; }
          else { const k = (c - 0.7) / 0.3; x = putX + (pick.x - putX) * k; z = putZ + (pick.z - putZ) * k; y = 1.55; }
          head.position.set(x, y, z);
          bridge.position.z = z;
          // the cable chain follows the bridge
          chain.forEach((cc, i) => { cc.position.z = Math.min(z, -1.0 + i * 0.12); cc.position.y = 1.96 + (i * 0.12 - 1.0 > z ? 0.08 : 0); });
          die.visible = c >= 0.2 && c < 0.7;
        });
        return g;
      };
      const bonder = (ph) => {
        if (DETAIL) return bonderDetailed(ph);
        const g = new THREE.Group();
        g.add(box(2.4, 1.0, 2.4, MAT.white, 0, 0.5, 0));
        g.add(cyl(0.5, 0.04, MAT.wafer, 32, 0.5, 1.02, -0.2));
        const tray = box(0.7, 0.04, 0.9, MAT.dark, -0.6, 1.02, -0.2);
        g.add(tray);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.add(box(0.12, 0.03, 0.15, r % 2 ? MAT.hbm : MAT.die, -0.8 + c * 0.2, 1.06, -0.5 + r * 0.2));
        const bridge = box(2.3, 0.12, 0.2, MAT.metal, 0, 1.8, 0);
        g.add(bridge);
        [-1.1, 1.1].forEach((x) => g.add(box(0.1, 0.8, 0.1, MAT.metal, x, 1.4, 0)));
        const head = new THREE.Group();
        head.add(box(0.22, 0.3, 0.22, MAT.orange, 0, 0, 0));
        head.add(cyl(0.03, 0.25, MAT.metal, 8, 0, -0.27, 0));
        const die = box(0.12, 0.03, 0.15, MAT.die, 0, -0.41, 0);
        head.add(die);
        g.add(head);
        screen(g, 0.6, 0.35, 0.6, 0.55, 1.211);
        stackLight(g, 1.0, 1.0, 0.9, 'run');
        anim(g, (dt, time) => {
          const c = ((time * 0.35 + ph) % 1);
          const pick = { x: -0.6, z: -0.2 };
          const putX = 0.5 + Math.cos(ph * 9) * 0.2;
          const putZ = -0.2 + Math.sin(ph * 7) * 0.2;
          let x; let y; let z;
          if (c < 0.2) { x = pick.x; z = pick.z; y = 1.55 - (c / 0.2) * 0.35; }
          else if (c < 0.5) { const k = (c - 0.2) / 0.3; x = pick.x + (putX - pick.x) * k; z = pick.z + (putZ - pick.z) * k; y = 1.55; }
          else if (c < 0.7) { x = putX; z = putZ; y = 1.55 - ((c - 0.5) / 0.2) * 0.35; }
          else { const k = (c - 0.7) / 0.3; x = putX + (pick.x - putX) * k; z = putZ + (pick.z - putZ) * k; y = 1.55; }
          head.position.set(x, y, z);
          bridge.position.z = z;
          die.visible = c >= 0.2 && c < 0.7;
        });
        return g;
      };
      place(bonder(0), -5.9, -9.6, 'left', 'bond');
      place(bonder(0.33), -5.9, -12.8, 'left', 'bond');
      place(bonder(0.66), 5.9, -11.2, 'right', 'bond');
      // reflow oven tunnel with a conveyor of packages
      const oven = new THREE.Group();
      oven.add(box(6, 1.1, 1.3, MAT.grey, 0, 0.9, 0));
      for (let i = 0; i < 5; i++) oven.add(box(0.8, 0.1, 0.02, M(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 1.2 }), -2.4 + i * 1.2, 1.1, 0.66));
      oven.add(box(7.6, 0.08, 0.7, MAT.dark, 0, 0.5, 0.0));
      const pkgs = [];
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Group();
        p.add(box(0.35, 0.04, 0.35, MAT.green, 0, 0, 0));
        p.add(box(0.2, 0.04, 0.24, MAT.die, 0, 0.04, 0));
        p.position.set(-3.8 + i * 0.95, 0.58, 0);
        oven.add(p);
        pkgs.push(p);
      }
      screen(oven, 0.6, 0.35, 2.4, 0.55, 0.661);
      anim(oven, (dt) => { pkgs.forEach((p) => { p.position.x += dt * 0.6; if (p.position.x > 3.8) p.position.x -= 7.6; }); });
      if (DETAIL) {
        [-1.8, 1.8].forEach((x) => { oven.add(cyl(0.14, 0.3, DM.steel, 16, x, 1.6, -0.2)); oven.add(pipe(new THREE.Vector3(x, 1.75, -0.2), new THREE.Vector3(x, ROOM.h, -0.2), 0.12, DM.steel)); });
        [-0.32, 0.32].forEach((z) => oven.add(box(7.6, 0.04, 0.04, DM.steel, 0, 0.56, z)));
        for (let i = 0; i < 5; i++) oven.add(box(0.3, 0.14, 0.02, M(0x0f172a, { emissive: 0xff7a1a, emissiveIntensity: 0.25 }), -2.4 + i * 1.2, 1.32, 0.66));
        oven.add(pipe(new THREE.Vector3(2.8, 1.45, -0.5), new THREE.Vector3(2.8, ROOM.h, -0.5), 0.04, DM.pipeG));
        refine(oven, { pipes: 0 });
      }
      place(oven, 6.3, -18, 'right', 'reflow');
      // underfill dispenser
      const uf = new THREE.Group();
      uf.add(box(2.0, 1.0, 2.0, MAT.white, 0, 0.5, 0));
      uf.add(box(0.6, 0.04, 0.6, MAT.green, 0, 1.02, -0.1));
      uf.add(box(0.36, 0.05, 0.42, MAT.die, 0, 1.06, -0.1));
      const needle = new THREE.Group();
      needle.add(box(0.12, 0.35, 0.12, MAT.metal, 0, 0.18, 0));
      needle.add(cyl(0.01, 0.12, MAT.metal, 6, 0, -0.05, 0));
      uf.add(needle);
      [-0.9, 0.9].forEach((x) => uf.add(box(0.08, 0.9, 0.08, MAT.metal, x, 1.45, -0.6)));
      uf.add(box(1.9, 0.08, 0.08, MAT.metal, 0, 1.9, -0.6));
      screen(uf, 0.5, 0.3, 0.55, 0.55, 1.011);
      anim(uf, (dt, time) => {
        const a = (time * 0.6) % 4;
        const s = a % 1;
        const p = [[-0.2, -0.32], [0.2, -0.32], [0.2, 0.12], [-0.2, 0.12]];
        const i = Math.floor(a);
        const j = (i + 1) % 4;
        needle.position.set(p[i][0] + (p[j][0] - p[i][0]) * s, 1.18, p[i][1] + (p[j][1] - p[i][1]) * s);
      });
      if (DETAIL) {
        uf.add(cyl(0.05, 0.3, M(0xe2e8f0, { transparent: true, opacity: 0.7 }), 12, 0.7, 1.75, -0.6));
        uf.add(rbox(1.9, 0.12, 1.9, 0.06, DM.shell2, 0, 2.0, -0.1));
        refine(uf, { pipes: 2 });
      }
      place(uf, -5.9, -17.4, 'left', 'uf');
      // molding press
      const press = new THREE.Group();
      press.add(box(2.2, 1.0, 2.0, MAT.white2, 0, 0.5, 0));
      [[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]].forEach((p) => press.add(cyl(0.08, 2.2, MAT.metal, 12, p[0], 2.1, p[1])));
      press.add(box(2.2, 0.3, 2.0, MAT.grey, 0, 3.1, 0));
      const platen = box(1.9, 0.25, 1.7, MAT.dark, 0, 2.2, 0);
      press.add(platen);
      press.add(box(1.4, 0.06, 1.2, MAT.green, 0, 1.03, 0));
      screen(press, 0.5, 0.3, 0.6, 0.55, 1.011);
      stackLight(press, 1.0, 3.25, 0.8, 'run');
      anim(press, (dt, time) => { const k = 0.5 - 0.5 * Math.cos(time * 0.8); platen.position.y = 1.25 + (1 - k) * 1.1; });
      if (DETAIL) {
        press.add(cyl(0.3, 0.6, DM.steel, 20, 0, 3.55, 0));
        press.add(cyl(0.12, 0.3, DM.shell2, 14, 0, 3.95, 0));
        [-1.05, 1.05].forEach((x) => { press.add(box(0.06, 1.3, 0.06, M(0xfacc15), x, 1.65, 1.05)); press.add(box(0.03, 1.2, 0.02, M(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.6 }), x, 1.65, 1.08)); });
        press.add(box(1.5, 0.08, 1.3, DM.steel, 0, 1.08, 0));
        press.add(rbox(0.6, 0.9, 0.6, 0.06, DM.shell2, 1.45, 0.45, -0.4));
        press.add(pipe(new THREE.Vector3(-0.9, 3.25, -0.8), new THREE.Vector3(-0.9, ROOM.h, -0.8), 0.05, DM.pipeY));
        refine(press, { pipes: 2 });
      }
      place(press, -5.9, -24.0, 'left', 'mold');
      // CoWoS showcase on a turntable
      const show = new THREE.Group();
      show.add(cyl(0.9, 0.9, MAT.dark, 32, 0, 0.45, 0));
      const model = new THREE.Group();
      model.add(box(1.4, 0.08, 1.4, MAT.green, 0, 0, 0));
      const ballGeo = new THREE.SphereGeometry(0.025, 6, 6);
      const balls = [];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) balls.push([-0.6 + i * 0.15, -0.06, -0.6 + j * 0.15]);
      instances(ballGeo, MAT.metal, balls, model);
      model.add(box(1.1, 0.05, 0.85, M(0x94a3b8, { metalness: 0.6, roughness: 0.3 }), 0, 0.065, 0));
      model.add(box(0.42, 0.08, 0.6, MAT.die, 0, 0.13, 0));
      [[-0.38, -0.22], [-0.38, 0.22], [0.38, -0.22], [0.38, 0.22]].forEach((p) => {
        for (let k = 0; k < 8; k++) model.add(box(0.2, 0.022, 0.26, k % 2 ? MAT.hbm : M(0x3b5fd0), p[0], 0.1 + k * 0.024, p[1]));
      });
      model.position.y = 1.15;
      model.rotation.x = 0.25;
      show.add(model);
      show.add(box(1.8, 1.0, 1.8, MAT.clearGlass, 0, 1.4, 0));
      updaters.push((dt) => { model.rotation.y += dt * 0.5; });
      place(show, 5.8, -24.0, 'right', 'show');
      // co-packaged optics: optical engines and fibre ribbons attached next to the GPU on a precision bench
      const cpo = new THREE.Group();
      cpo.add(box(2.4, 0.95, 1.6, MAT.white, 0, 0.47, 0));
      cpo.add(box(1.2, 0.06, 1.2, MAT.green, 0, 0.98, 0));
      cpo.add(box(0.44, 0.06, 0.44, MAT.die, 0, 1.04, 0));
      const engines = [];
      [[-0.42, 0], [0.42, 0], [0, -0.42], [0, 0.42]].forEach((p) => {
        const e = box(0.22, 0.08, 0.22, M(0x1e293b, { emissive: 0x7c3aed, emissiveIntensity: 0.4 }), p[0], 1.05, p[1]);
        cpo.add(e);
        engines.push(e);
      });
      const fibreMat = M(0xfde047, { emissive: 0xfacc15, emissiveIntensity: 0.6 });
      for (let i = 0; i < 6; i++) cpo.add(box(0.012, 0.012, 1.0, fibreMat, -0.5 + i * 0.2, 1.02, -0.95));
      const spool = cyl(0.3, 0.16, M(0xf59e0b), 24, -0.7, 1.1, -0.65);
      spool.rotation.x = Math.PI / 2;
      cpo.add(spool);
      [-1.0, 1.0].forEach((x) => cpo.add(box(0.08, 1.1, 0.08, MAT.metal, x, 1.5, 0.6)));
      cpo.add(box(2.1, 0.08, 0.08, MAT.metal, 0, 2.05, 0.6));
      const head = new THREE.Group();
      head.add(box(0.2, 0.4, 0.2, MAT.metal, 0, 1.75, 0.6));
      head.add(cyl(0.025, 0.5, M(0xef4444, { emissive: 0xef4444, emissiveIntensity: 1.4 }), 8, 0, 1.4, 0.6));
      cpo.add(head);
      screen(cpo, 0.5, 0.3, 0.9, 0.6, 0.81);
      anim(cpo, (dt, time) => {
        head.position.x = Math.sin(time * 0.8) * 0.45;
        spool.rotation.y += dt * 1.5;
        engines.forEach((e, i) => { e.material.emissiveIntensity = 0.3 + 0.9 * Math.max(0, Math.sin(time * 4 + i * 1.6)); });
      });
      place(cpo, -5.9, -28.0, 'left', 'cpo');
      sign(t('fw.signReceive'), 0, 4.8, Math.PI, '#0e7490', '#ecfeff');
      sign(t('fw.signDicing'), 0, -1.6, 0);
      sign(t('fw.signBonding'), 0, -8.0, 0);
      sign(t('fw.signReflow'), 0, -14.6, 0);
      sign(t('fw.signMolding'), 0, -21.4, 0);
      kiosk('receive', -3.4, 2.8, Math.PI / 2);
      kiosk('dicing', -3.4, -4.7, Math.PI / 2);
      kiosk('bonding', 3.4, -9.4, -Math.PI / 2);
      kiosk('reflow', 3.4, -16.0, -Math.PI / 2);
      kiosk('underfill', -3.4, -19.0, Math.PI / 2);
      kiosk('molding', -3.4, -25.8, Math.PI / 2);
      kiosk('cowos', 3.4, -22.2, -Math.PI / 2);
      kiosk('cpo', -3.4, -28.4, Math.PI / 2);
      zones.push({ id: 'pkgIn', x: 0, z: 4.5, yaw: 0 }, { id: 'dicing', x: 0, z: -1.0, yaw: 0 }, { id: 'bonding', x: 0, z: -7.6, yaw: 0 },
        { id: 'reflow', x: 0, z: -14.2, yaw: 0 }, { id: 'molding', x: 0, z: -21.0, yaw: 0 });
      addNpc({ id: 'hana', task: 'bond', accent: 0xf97316, path: [[-2.4, -9.6], [-2.6, -12.8], [-2.2, -11.2]] });
      addNpc({ id: 'luis', task: 'hbm', accent: 0x60a5fa, path: [[3.0, 2.4], [2.6, 0.6], [3.2, 3.4]] });
      addNpc({ id: null, accent: 0xfacc15, path: [[-2.0, -15.0], [-2.2, -26.0]] });
      if (pendingInstall('cowos')) installSite(5.8, -27.6, 'right', 'CoWoS', pendingInstall('cowos').ready);
    }

    /* ================= facility: test house (OSAT) ================= */
    function buildTest() {
      /* wafer prober, detailed: rounded base with a window onto the stepping chuck, head plate with the probe card,
         test head on a swing manipulator, cassette loader, microscope camera and a panel */
      const proberDetailed = () => {
        const g = new THREE.Group();
        g.add(box(2.0, 0.08, 2.4, MAT.dark, 0, 0.04, -0.15));
        g.add(rbox(1.9, 1.25, 1.9, 0.12, DM.shell, 0, 0.7, 0));
        g.add(box(1.92, 0.08, 1.92, DM.accent, 0, 1.0, 0));
        g.add(rbox(1.2, 0.5, 0.04, 0.06, MAT.clearGlass, 0, 0.98, 0.96));
        const chuck = cyl(0.42, 0.05, MAT.wafer, 32, 0, 0.85, 0.2);
        g.add(chuck);
        g.add(cyl(0.46, 0.04, DM.steel, 32, 0, 0.81, 0.2));
        // head plate and probe card ring
        g.add(rbox(1.5, 0.08, 1.5, 0.08, DM.steel, 0, 1.36, 0.1));
        g.add(cyl(0.32, 0.06, M(0x166534), 28, 0, 1.33, 0.2));
        // test head on a swing manipulator
        const head = new THREE.Group();
        head.add(rbox(1.0, 0.42, 1.0, 0.08, DM.panelFrame, 0, 0, 0));
        for (let i = 0; i < 6; i++) head.add(box(0.04, 0.16, 0.9, DM.steel, -0.4 + i * 0.16, 0.29, 0));
        head.position.set(0, 1.62, 0.1);
        g.add(head);
        g.add(box(0.2, 0.2, 1.3, DM.steel, 0, 1.7, -0.85));
        g.add(cyl(0.12, 1.6, DM.steel, 14, 0, 0.85, -1.4));
        g.add(pipe(new THREE.Vector3(0.3, 1.75, -0.4), new THREE.Vector3(0.3, ROOM.h, -0.9), 0.06, MAT.dark));
        // cassette loader and microscope camera
        g.add(rbox(0.55, 0.7, 0.6, 0.06, DM.shell2, -1.2, 0.45, 0.3));
        g.add(box(0.42, 0.36, 0.38, MAT.foup, -1.2, 0.98, 0.3));
        g.add(cyl(0.06, 0.35, MAT.dark, 12, 0.6, 1.55, 0.6));
        screen(g, 0.5, 0.3, 0.6, 0.42, 0.961);
        stackLight(g, 0.85, 1.42, 0.8, 'run');
        let step = 0;
        let acc = 0;
        anim(g, (dt) => {
          acc += dt;
          if (acc > 0.35) { acc = 0; step = (step + 1) % 36; }
          chuck.position.x = ((step % 6) - 2.5) * 0.05;
          chuck.position.z = 0.2 + (Math.floor(step / 6) - 2.5) * 0.05;
          chuck.position.y = acc < 0.08 ? 0.83 : 0.85;
        });
        return g;
      };
      const prober = () => {
        if (DETAIL) return proberDetailed();
        const g = new THREE.Group();
        g.add(box(1.9, 1.3, 1.9, MAT.white, 0, 0.65, 0));
        g.add(box(1.2, 0.5, 0.02, MAT.clearGlass, 0, 1.0, 0.96));
        const chuck = cyl(0.42, 0.05, MAT.wafer, 32, 0, 0.85, 0.2);
        g.add(chuck);
        g.add(cyl(0.3, 0.06, MAT.metal, 32, 0, 1.33, 0.2));
        const head = box(1.0, 0.45, 1.0, MAT.orange, 0, 1.6, 0.1);
        g.add(head);
        g.add(box(0.2, 0.2, 1.2, MAT.dark, 0, 1.75, -0.8));
        screen(g, 0.5, 0.3, 0.6, 0.4, 0.961);
        stackLight(g, 0.85, 1.3, 0.8, 'run');
        let step = 0;
        let acc = 0;
        anim(g, (dt) => {
          acc += dt;
          if (acc > 0.35) { acc = 0; step = (step + 1) % 36; }
          chuck.position.x = ((step % 6) - 2.5) * 0.05;
          chuck.position.z = 0.2 + (Math.floor(step / 6) - 2.5) * 0.05;
          chuck.position.y = acc < 0.08 ? 0.83 : 0.85;
        });
        return g;
      };
      place(prober(), -5.8, -2.6, 'left', 'probe');
      place(prober(), -5.8, -5.6, 'left', 'probe');
      const cabinet = new THREE.Group();
      if (DETAIL) {
        // ATE mainframe: rounded cabinet with instrument slots, blinking channel LEDs, cooling vents and a cable trunk
        cabinet.add(rbox(1.2, 1.9, 1.0, 0.08, DM.panelFrame, 0, 0.98, 0));
        cabinet.add(box(1.22, 0.08, 1.02, DM.accent, 0, 1.75, 0));
        screen(cabinet, 0.8, 0.5, 0, 1.4, 0.511);
        const leds = [];
        for (let r = 0; r < 4; r++) {
          cabinet.add(box(0.95, 0.16, 0.02, M(0x1f2937, { roughness: 0.4 }), 0, 0.32 + r * 0.2, 0.505));
          for (let c = 0; c < 8; c++) { const l = box(0.03, 0.03, 0.01, M(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 0.9 }), -0.4 + c * 0.11, 0.32 + r * 0.2, 0.52); cabinet.add(l); leds.push(l); }
        }
        cabinet.add(box(0.02, 1.2, 0.7, DM.grille, 0.61, 0.9, 0));
        cabinet.add(pipe(new THREE.Vector3(-0.45, 1.93, -0.2), new THREE.Vector3(-0.45, ROOM.h, -0.2), 0.09, MAT.dark));
        anim(cabinet, (dt, time) => { leds.forEach((l, i) => { l.visible = Math.sin(time * 5 + i * 2.3) > -0.3; }); });
      } else {
        cabinet.add(box(1.2, 1.9, 1.0, MAT.dark, 0, 0.95, 0));
        screen(cabinet, 0.8, 0.5, 0, 1.4, 0.511);
        for (let r = 0; r < 4; r++) cabinet.add(box(0.9, 0.08, 0.02, M(0x151e2d), 0, 0.3 + r * 0.22, 0.51));
      }
      place(cabinet, 6.0, -4.0, 'right', 'ate');
      // final test: ATE + handler moving chips input → socket → pass/fail bins
      const failMat = M(0x7f1d1d);
      const ftCell = (ph) => {
        const g = new THREE.Group();
        if (DETAIL) {
          // tester mainframe, test head on a manipulator docked over the socket, cable bundle, handler with a glass cover
          g.add(rbox(1.0, 1.9, 1.0, 0.08, DM.panelFrame, -1.2, 0.98, -0.3));
          g.add(box(1.02, 0.06, 1.02, DM.accent, -1.2, 1.75, -0.3));
          for (let r = 0; r < 3; r++) g.add(box(0.8, 0.12, 0.02, M(0x1f2937), -1.2, 0.4 + r * 0.2, 0.205));
          screen(g, 0.7, 0.45, -1.2, 1.4, 0.211);
          g.add(rbox(2.2, 1.0, 1.5, 0.1, DM.shell2, 0.6, 0.52, 0));
          g.add(box(2.22, 0.06, 1.52, DM.accent, 0.6, 0.98, 0));
          g.add(box(1.4, 0.3, 0.02, DM.grille, 0.6, 0.35, 0.76));
          const th = new THREE.Group();
          th.add(rbox(0.8, 0.45, 0.8, 0.08, MAT.orange, 0, 0, 0));
          for (let i = 0; i < 5; i++) th.add(box(0.04, 0.14, 0.7, DM.steel, -0.3 + i * 0.15, 0.3, 0));
          th.position.set(0.6, 1.58, -0.3);
          g.add(th);
          g.add(box(0.14, 0.14, 0.9, DM.steel, 0.6, 1.7, -0.95));
          g.add(cyl(0.09, 1.7, DM.steel, 12, 0.6, 0.85, -1.35));
          const cable = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 18, Math.PI * 0.9), MAT.dark);
          cable.position.set(-0.3, 1.45, -0.55);
          cable.rotation.set(0, 0, Math.PI * 0.05);
          g.add(cable);
          [[0.6, 0.75], [0.6, -0.75]].forEach(([x, z]) => g.add(box(1.6, 0.5, 0.03, MAT.clearGlass, x + 0.2, 1.25, z)));
          g.add(cyl(0.05, 0.04, M(0xdc2626, { emissive: 0xdc2626, emissiveIntensity: 0.3 }), 14, 1.55, 0.9, 0.76).rotateX(Math.PI / 2));
        } else {
          g.add(box(1.0, 1.9, 1.0, MAT.dark, -1.2, 0.95, -0.3));
          screen(g, 0.7, 0.45, -1.2, 1.4, 0.211);
          g.add(box(2.2, 1.0, 1.5, MAT.grey, 0.6, 0.5, 0));
          g.add(box(0.8, 0.5, 0.8, MAT.orange, 0.6, 1.55, -0.3));
        }
        g.add(box(0.5, 0.03, 0.6, MAT.dark, 0.0, 1.02, 0.35));
        g.add(box(0.25, 0.03, 0.6, M(0x166534), 1.1, 1.02, 0.35));
        g.add(box(0.25, 0.03, 0.6, failMat, 1.45, 1.02, 0.35));
        for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) g.add(box(0.12, 0.025, 0.12, MAT.die, -0.1 + c * 0.2, 1.05, 0.15 + r * 0.2));
        const sock = box(0.18, 0.04, 0.18, MAT.metal, 0.6, 1.02, 0.0);
        g.add(sock);
        const pick = new THREE.Group();
        pick.add(cyl(0.03, 0.3, MAT.metal, 8, 0, 0.15, 0));
        const chip = box(0.12, 0.025, 0.12, MAT.die, 0, -0.01, 0);
        pick.add(chip);
        g.add(pick);
        stackLight(g, 1.6, 1.0, 0.6, 'run');
        anim(g, (dt, time) => {
          const c = (time * 0.4 + ph) % 1;
          const pass = Math.floor(time * 0.4 + ph) % 5 !== 3;
          const P = [[0.0, 0.35], [0.6, 0.0], [pass ? 1.1 : 1.45, 0.35]];
          let x; let z; let y = 1.25;
          if (c < 0.4) { const k = c / 0.4; x = P[0][0] + (P[1][0] - P[0][0]) * k; z = P[0][1] + (P[1][1] - P[0][1]) * k; }
          else if (c < 0.6) { x = P[1][0]; z = P[1][1]; y = 1.1; }
          else if (c < 0.9) { const k = (c - 0.6) / 0.3; x = P[1][0] + (P[2][0] - P[1][0]) * k; z = P[1][1] + (P[2][1] - P[1][1]) * k; }
          else { const k = (c - 0.9) / 0.1; x = P[2][0] + (P[0][0] - P[2][0]) * k; z = P[2][1] + (P[0][1] - P[2][1]) * k; }
          pick.position.set(x, y, z);
          chip.visible = c < 0.9;
          chip.material = c > 0.6 && !pass ? failMat : MAT.die;
        });
        return g;
      };
      place(ftCell(0), 5.8, -9.8, 'right', 'ft');
      place(ftCell(0.5), 5.8, -13.0, 'right', 'ft');
      // burn-in ovens with blinking LED arrays
      const ledOn = M(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.2 });
      const ledOff = M(0x14532d);
      const burnIn = () => {
        const g = new THREE.Group();
        g.add(box(1.3, 2.5, 1.2, MAT.white2, 0, 1.25, 0));
        g.add(box(0.9, 1.2, 0.02, M(0xff8a3d, { emissive: 0xff6a00, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }), 0, 1.6, 0.61));
        const leds = [];
        for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const l = box(0.06, 0.06, 0.02, ledOn, -0.3 + c * 0.12, 0.6 + r * 0.12, 0.61); g.add(l); leds.push(l); }
        anim(g, (dt, time) => { leds.forEach((l, i) => { l.material = Math.sin(time * 4 + i * 1.7) > 0.2 ? ledOn : ledOff; }); });
        return g;
      };
      [-16.0, -17.8, -19.6].forEach((z) => place(burnIn(), -6.0, z, 'left', 'burnin'));
      // system-level test racks and tape & reel
      const slt = new THREE.Group();
      slt.add(box(1.4, 2.2, 1.0, MAT.dark, 0, 1.1, 0));
      const sltLeds = [];
      for (let r = 0; r < 6; r++) { const b = box(1.1, 0.18, 0.02, M(0x0f3d2e), 0, 0.4 + r * 0.3, 0.51); slt.add(b); const l = box(0.06, 0.06, 0.02, ledOn, 0.45, 0.4 + r * 0.3, 0.52); slt.add(l); sltLeds.push(l); }
      updaters.push((dt, time) => { sltLeds.forEach((l, i) => { l.material = Math.sin(time * 6 + i * 2.3) > 0 ? ledOn : ledOff; }); });
      place(slt, 6.0, -19.0, 'right', 'slt');
      const reel = new THREE.Group();
      reel.add(box(1.6, 1.0, 1.2, MAT.white, 0, 0.5, 0));
      const spool = cyl(0.4, 0.08, MAT.blue, 32, 0, 1.4, 0.2);
      spool.rotation.x = Math.PI / 2;
      reel.add(spool);
      const hub = cyl(0.18, 0.1, MAT.white2, 24, 0, 1.4, 0.2);
      hub.rotation.x = Math.PI / 2;
      reel.add(hub);
      const tape = box(1.2, 0.02, 0.06, MAT.dark, -0.2, 1.02, 0.3);
      reel.add(tape);
      updaters.push((dt) => { spool.rotation.y += dt * 2; });
      place(reel, 6.0, -22.4, 'right', 'reel');
      sign(t('fw.signTestIn'), 0, 4.8, Math.PI, '#0e7490', '#ecfeff');
      sign(t('fw.signProbe'), 0, -1.4, 0);
      sign(t('fw.signFt'), 0, -8.2, 0);
      sign(t('fw.signBurnin'), 0, -14.6, 0);
      kiosk('probe', -3.4, -4.1, Math.PI / 2);
      kiosk('ft', 3.4, -11.4, -Math.PI / 2);
      kiosk('burnin', -3.4, -17.8, Math.PI / 2);
      kiosk('slt', 3.4, -20.6, -Math.PI / 2);
      zones.push({ id: 'testIn', x: 0, z: 4.5, yaw: 0 }, { id: 'probe', x: 0, z: -1.0, yaw: 0 }, { id: 'ft', x: 0, z: -7.8, yaw: 0 },
        { id: 'burnin', x: 0, z: -14.2, yaw: 0 });
      addNpc({ id: 'tom', task: 'probe', accent: 0x34d399, path: [[-2.6, -2.6], [-2.4, -5.6], [-2.8, -4.4]] });
      addNpc({ id: 'priya', task: 'sort', accent: 0xa78bfa, path: [[2.6, -9.8], [2.4, -13.0], [2.8, -11.6]] });
      addNpc({ id: null, accent: 0xfacc15, path: [[-2.0, -13.0], [-2.2, -22.0]] });
      if (pendingInstall('tester')) installSite(-6.0, -23.2, 'left', 'ATE', pendingInstall('tester').ready);
      if (events.indexOf('typhoon') >= 0 || events.indexOf('exportBlock') >= 0) {
        const hold = new THREE.Group();
        for (let i = 0; i < 6; i++) hold.add(box(0.6, 0.45, 0.5, M(0xc8a165), (i % 3) * 0.65 - 0.65, 0.23 + Math.floor(i / 3) * 0.46, 0));
        hold.add(box(2.1, 0.12, 0.9, M(0x8b6b3f), 0, 0.06, 0));
        place(hold, 5.6, 2.4, 'right', 'hold');
        sign(t('fw.signHold'), 3.6, 2.4, -Math.PI / 2, '#b45309', '#fff7ed');
      }
    }


    /* ================= facility: photomask shop ================= */
    function buildMask() {
      const quartz = M(0xd9f1ff, { transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1 });
      const chrome = M(0x1f2937, { metalness: 0.8, roughness: 0.25 });
      const ledG = M(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.2 });
      const ledOff = M(0x14532d);
      // data prep: OPC compute racks and a layout screen
      const racks = new THREE.Group();
      const leds = [];
      for (let i = 0; i < 3; i++) {
        racks.add(box(0.75, 2.2, 0.9, MAT.dark, -0.85 + i * 0.85, 1.1, 0));
        for (let k = 0; k < 8; k++) { const l = box(0.06, 0.05, 0.02, ledG, -0.85 + i * 0.85 + 0.25, 0.4 + k * 0.22, 0.46); racks.add(l); leds.push(l); }
      }
      const layoutTex = canvasTex(THREE, 512, 288, (g, w, h) => {
        g.fillStyle = '#06131f'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#22d3ee';
        for (let y = 20; y < h - 20; y += 34) for (let x = 20; x < w - 40; x += 58) {
          g.fillRect(x, y, 40, 14);
          g.fillStyle = '#f472b6'; g.fillRect(x - 3, y - 3, 6, 6); g.fillRect(x + 37, y + 11, 6, 6); g.fillStyle = '#22d3ee';
        }
        g.fillStyle = '#e2e8f0'; g.font = 'bold 20px monospace'; g.fillText('OPC  v3.2  · layout → mask data', 14, h - 10);
      });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.07), new THREE.MeshBasicMaterial({ map: layoutTex }));
      scr.position.set(0, 1.6, 0.47);
      racks.add(box(2.0, 1.2, 0.05, MAT.dark, 0, 1.6, 0.44));
      racks.add(scr);
      anim(racks, (dt, time) => { leds.forEach((l, i) => { l.material = Math.sin(time * 5 + i * 1.9) > 0 ? ledG : ledOff; }); });
      place(racks, 6.0, 2.4, 'right', 'opc');
      // mask blank cabinet
      const blanks = new THREE.Group();
      blanks.add(box(2.0, 2.2, 0.9, MAT.white, 0, 1.1, 0));
      blanks.add(box(1.7, 1.9, 0.02, MAT.clearGlass, 0, 1.15, 0.46));
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        blanks.add(box(0.42, 0.03, 0.42, quartz, -0.5 + c * 0.5, 0.35 + r * 0.38, 0.1));
        blanks.add(box(0.36, 0.005, 0.36, chrome, -0.5 + c * 0.5, 0.37 + r * 0.38, 0.1));
      }
      place(blanks, -6.0, 2.4, 'left', 'blank');
      // e-beam writers: electron column over a moving mask plate, the beam spot rasters the pattern
      const ebeam = (ph) => {
        const g = new THREE.Group();
        g.add(box(2.4, 1.0, 2.4, MAT.white, 0, 0.5, 0));
        g.add(box(2.0, 0.5, 2.0, MAT.clearGlass, 0, 1.25, 0));
        g.add(box(2.02, 0.04, 2.02, MAT.metal, 0, 1.5, 0));
        g.add(cyl(0.32, 1.5, MAT.metal, 24, 0, 2.25, 0));
        g.add(cyl(0.4, 0.2, MAT.grey, 24, 0, 1.6, 0));
        const stage = new THREE.Group();
        stage.add(box(0.8, 0.05, 0.8, MAT.dark, 0, 0, 0));
        stage.add(box(0.6, 0.03, 0.6, quartz, 0, 0.04, 0));
        stage.add(box(0.52, 0.005, 0.52, chrome, 0, 0.058, 0));
        stage.position.set(0, 1.04, 0);
        g.add(stage);
        const beam = cyl(0.008, 0.42, M(0x60a5fa, { emissive: 0x60a5fa, emissiveIntensity: 1.6, transparent: true, opacity: 0.85 }), 6, 0, 1.3, 0);
        g.add(beam);
        const spot = cyl(0.025, 0.005, M(0x93c5fd, { emissive: 0x93c5fd, emissiveIntensity: 2 }), 12, 0, 1.105, 0);
        g.add(spot);
        screen(g, 0.6, 0.35, 0.7, 0.6, 1.211);
        stackLight(g, 1.05, 1.55, 0.9, 'run');
        if (DETAIL) {
          for (let i = 0; i < 4; i++) g.add(cyl(0.36, 0.06, DM.steel, 24, 0, 1.75 + i * 0.35, 0));
          g.add(cyl(0.18, 0.25, DM.shell2, 18, 0, 3.12, 0));
          g.add(pipe(new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(0, ROOM.h, -0.6), 0.05, MAT.dark));
          [-0.55, 0.55].forEach((x) => g.add(cyl(0.12, 0.3, DM.shell2, 16, x, 1.75, -0.4)));
          refine(g, { pipes: 2 });
        }
        anim(g, (dt, time) => {
          const k = (time * 0.6 + ph) % 1;
          stage.position.x = (k - 0.5) * 0.5;
          stage.position.z = Math.sin(time * 9 + ph) * 0.22;
          beam.material.opacity = 0.5 + Math.abs(Math.sin(time * 40)) * 0.4;
        });
        return g;
      };
      place(ebeam(0), -5.8, -3.6, 'left', 'ebeam');
      place(ebeam(0.5), -5.8, -6.8, 'left', 'ebeam');
      const et = clusterTool('MASK ETCH', 'run');
      place(et.g, 5.6, -4.8, 'right', 'maskEtch');
      // inspection: a gantry with a light bar scans the plate; a defect blinks now and then
      const inspector = (ph) => {
        const g = new THREE.Group();
        g.add(box(2.2, 1.0, 2.2, MAT.white2, 0, 0.5, 0));
        g.add(box(0.9, 0.03, 0.9, quartz, 0, 1.03, 0));
        g.add(box(0.8, 0.005, 0.8, chrome, 0, 1.05, 0));
        const gantry = new THREE.Group();
        gantry.add(box(0.08, 0.6, 0.08, MAT.metal, -0.6, 0.3, 0));
        gantry.add(box(0.08, 0.6, 0.08, MAT.metal, 0.6, 0.3, 0));
        gantry.add(box(1.3, 0.12, 0.16, MAT.grey, 0, 0.62, 0));
        const lens = cyl(0.07, 0.25, MAT.dark, 12, 0, 0.45, 0);
        gantry.add(lens);
        const bar = box(0.9, 0.01, 0.04, M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }), 0, 0.03, 0);
        gantry.add(bar);
        gantry.position.y = 1.03;
        g.add(gantry);
        const defect = ball(0.035, M(0xef4444, { emissive: 0xef4444, emissiveIntensity: 2 }));
        defect.position.set(0.2, 1.07, -0.15);
        g.add(defect);
        screen(g, 0.6, 0.35, 0.6, 0.55, 1.111);
        stackLight(g, 0.95, 1.0, 0.8, 'run');
        if (DETAIL) {
          g.add(box(2.0, 0.85, 2.0, MAT.clearGlass, 0, 1.45, 0));
          g.add(rbox(2.0, 0.16, 2.0, 0.06, DM.shell2, 0, 1.95, 0));
          g.add(box(1.7, 0.02, 1.7, DM.grille, 0, 1.86, 0));
          gantry.add(rbox(0.3, 0.22, 0.3, 0.04, DM.panelFrame, 0, 0.8, 0));
          refine(g, { pipes: 2 });
        }
        anim(g, (dt, time) => {
          gantry.position.z = Math.sin(time * 0.9 + ph) * 0.4;
          lens.position.x = Math.sin(time * 3.1 + ph) * 0.4;
          defect.visible = Math.abs(gantry.position.z - defect.position.z) < 0.08 && Math.sin(time * 12) > 0;
        });
        return g;
      };
      const ball = (rr, mat) => new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), mat);
      place(inspector(0), 5.8, -11.0, 'right', 'inspect');
      place(inspector(2), 5.8, -14.2, 'right', 'inspect');
      // repair: focused ion beam column with a sparkle at the plate
      const fib = new THREE.Group();
      fib.add(box(2.0, 1.0, 2.0, MAT.white, 0, 0.5, 0));
      fib.add(box(1.6, 0.5, 1.6, MAT.clearGlass, 0, 1.25, 0));
      fib.add(box(0.7, 0.03, 0.7, quartz, 0, 1.03, 0));
      const col = cyl(0.22, 1.2, MAT.metal, 20, 0.25, 2.0, 0);
      col.rotation.z = 0.5;
      fib.add(col);
      const spark = ball(0.06, M(0xc084fc, { emissive: 0xc084fc, emissiveIntensity: 2, transparent: true, opacity: 0.9 }));
      spark.position.set(0, 1.07, 0);
      fib.add(spark);
      screen(fib, 0.5, 0.3, 0.55, 0.55, 1.011);
      stackLight(fib, 0.85, 1.0, 0.75, 'run');
      anim(fib, (dt, time) => { spark.scale.setScalar(0.5 + Math.abs(Math.sin(time * 7)) * 1.2); });
      place(fib, -5.8, -12.4, 'left', 'repair');
      // pellicle mounter: a frame with a thin membrane comes down onto the mask
      const pel = new THREE.Group();
      pel.add(box(2.0, 1.0, 2.0, MAT.white, 0, 0.5, 0));
      pel.add(box(0.8, 0.03, 0.8, quartz, 0, 1.03, 0));
      pel.add(box(0.7, 0.005, 0.7, chrome, 0, 1.05, 0));
      const frame = new THREE.Group();
      [[0, 0.38, 0.76, 0.04], [0, -0.38, 0.76, 0.04], [0.38, 0, 0.04, 0.76], [-0.38, 0, 0.04, 0.76]].forEach((f) => frame.add(box(f[2], 0.06, f[3], MAT.metal, f[0], 0, f[1])));
      const membrane = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.74), M(0xa5f3fc, { transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
      membrane.rotation.x = -Math.PI / 2;
      membrane.position.y = 0.03;
      frame.add(membrane);
      pel.add(frame);
      [-0.9, 0.9].forEach((x) => pel.add(box(0.08, 1.4, 0.08, MAT.metal, x, 1.7, -0.6)));
      pel.add(box(1.9, 0.08, 0.08, MAT.metal, 0, 2.4, -0.6));
      screen(pel, 0.5, 0.3, 0.55, 0.55, 1.011);
      anim(pel, (dt, time) => { const k = 0.5 - 0.5 * Math.cos(time * 0.7); frame.position.y = 1.1 + (1 - k) * 0.9; });
      place(pel, -5.8, -19.4, 'left', 'pellicle');
      // EUV mask pod stocker with a lift
      const pods = new THREE.Group();
      pods.add(box(2.2, 2.6, 1.0, MAT.white2, 0, 1.3, 0));
      pods.add(box(1.9, 2.3, 0.02, MAT.clearGlass, 0, 1.35, 0.51));
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) pods.add(box(0.45, 0.22, 0.4, MAT.dark, -0.6 + c * 0.6, 0.4 + r * 0.45, 0.1));
      const lift = box(0.5, 0.06, 0.5, MAT.orange, 0.95, 0.5, 0.3);
      pods.add(lift);
      anim(pods, (dt, time) => { lift.position.y = 0.5 + (Math.sin(time * 0.6) * 0.5 + 0.5) * 1.8; });
      place(pods, 5.9, -19.4, 'right', 'pods');
      sign(t('fac.mask.sign'), 0, 4.8, Math.PI, '#0e7490', '#ecfeff');
      sign(t('fw.signWrite'), 0, -1.4, 0);
      sign(t('fw.signInspect'), 0, -8.4, 0);
      sign(t('fw.signPellicle'), 0, -16.2, 0);
      kiosk('opc', 3.4, 0.4, -Math.PI / 2);
      kiosk('blank', -3.4, 2.4, Math.PI / 2);
      kiosk('ebeam', -3.4, -5.2, Math.PI / 2);
      kiosk('maskEtch', 3.4, -4.8, -Math.PI / 2);
      kiosk('inspect', 3.4, -12.6, -Math.PI / 2);
      kiosk('repair', -3.4, -12.4, Math.PI / 2);
      kiosk('pellicle', -3.4, -19.4, Math.PI / 2);
      zones.push({ id: 'maskIn', x: 0, z: 4.5, yaw: 0 }, { id: 'write', x: 0, z: -1.0, yaw: 0 }, { id: 'inspect', x: 0, z: -8.0, yaw: 0 }, { id: 'pellicleZ', x: 0, z: -15.8, yaw: 0 });
      addNpc({ id: 'nadia', task: 'maskDefect', accent: 0xf472b6, path: [[2.6, -11.0], [2.4, -14.2], [2.8, -12.6]] });
      addNpc({ id: 'hiro', task: 'pellicle', accent: 0x60a5fa, path: [[-2.6, -18.4], [-2.4, -20.6], [-2.8, -19.4]] });
      addNpc({ id: null, accent: 0xfacc15, path: [[2.0, 1.0], [2.2, -7.0]] });
    }

    /* ================= facility: HBM memory fab ================= */
    function buildHbm() {
      const ball = (rr, mat) => new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), mat);
      // DRAM front end
      const c1 = clusterTool('DRAM ETCH', 'run');
      place(c1.g, -5.6, -1.0, 'left', 'dram');
      place(euvTool(), 6.2, -1.2, 'right', 'dram');
      // TSV: deep silicon etch + copper fill
      const t1 = clusterTool('TSV DRIE', 'run');
      place(t1.g, -5.6, -6.6, 'left', 'tsv');
      place(wetBench(), 6.2, -7.6, 'right', 'tsv');
      // wafer thinning: grinding wheel over a spinning wafer with coolant
      const grinder = new THREE.Group();
      grinder.add(box(2.2, 1.0, 2.2, MAT.white, 0, 0.5, 0));
      grinder.add(box(2.0, 0.6, 2.0, MAT.clearGlass, 0, 1.3, 0));
      const chuck = cyl(0.55, 0.04, MAT.wafer, 32, 0, 1.03, 0);
      grinder.add(chuck);
      const wheel = new THREE.Group();
      wheel.add(cyl(0.3, 0.08, MAT.metal, 32, 0, 0, 0));
      wheel.add(cyl(0.32, 0.03, M(0x334155), 32, 0, -0.05, 0));
      wheel.add(cyl(0.06, 0.5, MAT.metal, 12, 0, 0.29, 0));
      wheel.position.set(0.25, 1.15, 0);
      grinder.add(wheel);
      const drops = [];
      for (let i = 0; i < 8; i++) { const d = ball(0.02, M(0x93c5fd, { transparent: true, opacity: 0.7 })); grinder.add(d); drops.push(d); }
      screen(grinder, 0.5, 0.3, 0.6, 0.55, 1.111);
      stackLight(grinder, 0.95, 1.0, 0.8, 'run');
      anim(grinder, (dt, time) => {
        chuck.rotation.y += dt * 3;
        wheel.rotation.y -= dt * 14;
        wheel.position.y = 1.15 - (Math.sin(time * 0.4) * 0.5 + 0.5) * 0.04;
        drops.forEach((d, i) => { const k = (time * 1.5 + i / 8) % 1; d.position.set(0.25 + Math.cos(i) * k * 0.5, 1.12 + Math.sin(k * Math.PI) * 0.15, Math.sin(i) * k * 0.5); });
      });
      if (DETAIL) {
        wheel.add(rbox(0.32, 0.35, 0.32, 0.05, DM.shell2, 0, 0.7, 0));
        grinder.add(pipe(new THREE.Vector3(0.7, 1.62, -0.6), new THREE.Vector3(0.4, 1.25, -0.2), 0.02, DM.pipeB));
        grinder.add(rbox(0.5, 0.8, 0.5, 0.05, DM.shell2, -0.75, 0.4, 1.3));
        refine(grinder, { pipes: 2 });
      }
      place(grinder, -5.8, -12.4, 'left', 'thin');
      // thermo-compression stackers: a bond head builds an 8-high stack, then it is carried away
      const stacker = (ph) => {
        const g = new THREE.Group();
        g.add(box(2.2, 1.0, 2.2, MAT.white, 0, 0.5, 0));
        g.add(box(0.7, 0.04, 0.7, MAT.dark, 0, 1.02, 0));
        const dies = [];
        for (let k = 0; k < 8; k++) { const d = box(0.4, 0.04, 0.46, k % 2 ? MAT.hbm : M(0x3b5fd0), 0, 1.06 + k * 0.045, 0); d.visible = false; g.add(d); dies.push(d); }
        const head = new THREE.Group();
        head.add(box(0.5, 0.3, 0.5, MAT.orange, 0, 0.15, 0));
        head.add(box(0.08, 0.9, 0.08, MAT.metal, 0, 0.75, 0));
        const carried = box(0.4, 0.04, 0.46, MAT.hbm, 0, -0.02, 0);
        head.add(carried);
        g.add(head);
        [-0.9, 0.9].forEach((x) => g.add(box(0.08, 1.4, 0.08, MAT.metal, x, 1.7, -0.7)));
        g.add(box(1.9, 0.08, 0.08, MAT.metal, 0, 2.4, -0.7));
        screen(g, 0.55, 0.32, 0.6, 0.55, 1.111);
        stackLight(g, 0.95, 1.0, 0.85, 'run');
        if (DETAIL) {
          g.add(box(2.0, 1.2, 2.0, MAT.clearGlass, 0, 1.62, 0));
          g.add(rbox(2.0, 0.14, 2.0, 0.06, DM.shell2, 0, 2.29, 0));
          g.add(rbox(0.45, 1.1, 0.5, 0.05, DM.panelFrame, -1.35, 0.55, -0.3));
          for (let i = 0; i < 5; i++) g.add(box(0.36, 0.03, 0.42, MAT.hbm, -1.35, 0.25 + i * 0.18, -0.3));
          refine(g, { pipes: 2 });
        }
        anim(g, (dt, time) => {
          const tt = time * 0.5 + ph * 9;
          const n = Math.floor(tt) % 10;
          const c = tt % 1;
          dies.forEach((d, i) => { d.visible = i < n || (i === n && c > 0.5); });
          const topY = 1.06 + Math.min(n, 8) * 0.045;
          head.position.y = n >= 8 ? 1.7 : c < 0.5 ? 1.7 - (c / 0.5) * (1.7 - topY - 0.02) : topY + 0.02 + ((c - 0.5) / 0.5) * (1.7 - topY);
          carried.visible = n < 8 && c < 0.5;
        });
        return g;
      };
      place(stacker(0), 5.8, -12.0, 'right', 'stackBond');
      place(stacker(0.37), 5.8, -15.2, 'right', 'stackBond');
      // MR-MUF reflow oven with a conveyor of stacks
      const muf = new THREE.Group();
      muf.add(box(4.0, 1.0, 1.2, MAT.grey, 0, 0.9, 0));
      for (let i = 0; i < 3; i++) muf.add(box(0.8, 0.08, 0.02, M(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 1.2 }), -1.2 + i * 1.2, 1.1, 0.61));
      muf.add(box(5.4, 0.08, 0.6, MAT.dark, 0, 0.5, 0));
      const packs = [];
      for (let i = 0; i < 6; i++) { const pk = box(0.3, 0.3, 0.3, MAT.hbm, -2.7 + i * 0.9, 0.7, 0); muf.add(pk); packs.push(pk); }
      anim(muf, (dt) => { packs.forEach((pk) => { pk.position.x += dt * 0.5; if (pk.position.x > 2.7) pk.position.x -= 5.4; }); });
      refine(muf, { pipes: 2 });
      place(muf, -6.4, -18.6, 'left', 'mrmuf');
      // HBM test cell and the shipping dock to CoWoS
      place(metroTool(), 5.9, -21.6, 'right', 'hbmTest');
      const dock = new THREE.Group();
      for (let i = 0; i < 6; i++) dock.add(box(0.6, 0.45, 0.5, M(0x1d4ed8), (i % 3) * 0.65 - 0.65, 0.23 + Math.floor(i / 3) * 0.46, 0));
      dock.add(box(2.1, 0.12, 0.9, M(0x8b6b3f), 0, 0.06, 0));
      place(dock, -6.0, -25.6, 'left', 'hbmShip');
      if (events.indexOf('typhoon') >= 0 || events.indexOf('exportBlock') >= 0) sign(t('fw.signHold'), -3.6, -25.6, Math.PI / 2, '#b45309', '#fff7ed');
      sign(t('fac.hbm.sign'), 0, 4.8, Math.PI, '#0e7490', '#ecfeff');
      sign(t('fw.signTsv'), 0, -4.2, 0);
      sign(t('fw.signStack'), 0, -9.8, 0);
      sign(t('fw.signHbmOut'), 0, -20.0, 0);
      kiosk('dram', -3.4, -1.0, Math.PI / 2);
      kiosk('tsv', -3.4, -6.6, Math.PI / 2);
      kiosk('thin', -3.4, -12.4, Math.PI / 2);
      kiosk('stack', 3.4, -13.6, -Math.PI / 2);
      kiosk('mrmuf', -3.4, -18.6, Math.PI / 2);
      kiosk('hbmTest', 3.4, -21.6, -Math.PI / 2);
      kiosk('hbmShip', -3.4, -25.6, Math.PI / 2);
      zones.push({ id: 'hbmIn', x: 0, z: 4.5, yaw: 0 }, { id: 'tsvZ', x: 0, z: -3.8, yaw: 0 }, { id: 'stackZ', x: 0, z: -9.4, yaw: 0 }, { id: 'hbmOut', x: 0, z: -19.6, yaw: 0 });
      addNpc({ id: 'seojun', task: 'tsvStack', accent: 0xf97316, path: [[2.6, -12.0], [2.4, -15.2], [2.8, -13.6]] });
      addNpc({ id: 'yuna', task: 'tsvCheck', accent: 0xa78bfa, path: [[2.6, -20.6], [2.4, -22.8], [2.8, -21.6]] });
      addNpc({ id: null, accent: 0x34d399, path: [[-2.0, 1.0], [-2.2, -9.0]] });
    }

    /* ================= gowning lobby + air shower (every facility) ================= */
    function buildLobby() {
      const L = LOBBY_Z;
      const xw = ROOM.x1 - ROOM.x0;
      // anti-static vinyl floor and plain light panels
      const vinyl = canvasTex(THREE, 128, 128, (g, w, h) => {
        g.fillStyle = '#8f99a6'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 380; i++) { g.fillStyle = Math.random() < 0.5 ? '#a3adb9' : '#7b8592'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      });
      vinyl.wrapS = vinyl.wrapT = THREE.RepeatWrapping;
      vinyl.repeat.set(xw / 2, (ROOM.z1 - L) / 2);
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(xw, ROOM.z1 - L), new THREE.MeshStandardMaterial({ map: vinyl, roughness: 0.55 }));
      lf.rotation.x = -Math.PI / 2;
      lf.position.set(0, 0.004, (L + ROOM.z1) / 2);
      lf.receiveShadow = true;
      scene.add(lf);
      const panelMat = M(0xf8fafc, { emissive: 0xffffff, emissiveIntensity: 0.5 });
      const panels = [];
      for (let x = ROOM.x0 + 2; x < ROOM.x1 - 1; x += 4) for (let z = L + 1.5; z < ROOM.z1 - 0.5; z += 3) panels.push([x, ROOM.h - 0.03, z]);
      instances(new THREE.BoxGeometry(1.8, 0.04, 0.6), panelMat, panels);
      // cleanroom wall: solid base, windows above, a doorway with the air shower in the middle
      const wallSeg = (xa, xb) => {
        const w = xb - xa;
        const cx = (xa + xb) / 2;
        scene.add(box(w, 1.0, 0.2, MAT.white2, cx, 0.5, L));
        scene.add(box(w, ROOM.h - 1.0, 0.06, MAT.clearGlass, cx, 1.0 + (ROOM.h - 1.0) / 2, L));
        for (let x = xa; x <= xb; x += 2.4) scene.add(box(0.08, ROOM.h, 0.24, MAT.grey, Math.min(x, xb), ROOM.h / 2, L));
        colliders.push({ x0: xa, x1: xb, z0: L - 0.12, z1: L + 0.12 });
      };
      wallSeg(ROOM.x0, -1.8);
      wallSeg(1.8, ROOM.x1);
      scene.add(box(3.6, ROOM.h - 2.5, 0.24, MAT.white2, 0, 2.5 + (ROOM.h - 2.5) / 2, L));
      // air shower: stainless tunnel with nozzle rows; it blows while you walk through
      const AS = new THREE.Group();
      const steel = DM.steel;
      [-1, 1].forEach((sd) => {
        AS.add(box(0.2, 2.45, 2.2, steel, sd * 1.7, 1.225, 1.1));
        const nzl = [];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) nzl.push([sd * 1.59, 0.7 + r * 0.34, 0.4 + c * 0.45, 0, 0, Math.PI / 2]);
        instances(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), MAT.dark, nzl, AS);
        colliders.push({ x0: sd > 0 ? 1.6 : -1.8, x1: sd > 0 ? 1.8 : -1.6, z0: L, z1: L + 2.2 });
      });
      AS.add(box(3.6, 0.2, 2.2, steel, 0, 2.55, 1.1));
      [0, 2.2].forEach((zz) => {
        AS.add(box(0.08, 2.45, 0.08, MAT.grey, -1.55, 1.225, zz));
        AS.add(box(0.08, 2.45, 0.08, MAT.grey, 1.55, 1.225, zz));
        AS.add(box(3.1, 0.08, 0.08, MAT.grey, 0, 2.42, zz));
      });
      const asLight = cyl(0.06, 0.05, M(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.2 }), 12, 1.3, 2.3, 2.25);
      asLight.rotation.x = Math.PI / 2;
      AS.add(asLight);
      AS.position.set(0, 0, L);
      scene.add(AS);
      const jets = [];
      for (let i = 0; i < 26; i++) {
        const j = box(0.35, 0.012, 0.012, M(0xffffff, { transparent: true, opacity: 0.5, emissive: 0xffffff, emissiveIntensity: 0.4 }), 0, 0, 0);
        j.userData = { side: i % 2 ? 1 : -1, y: 0.7 + (i % 5) * 0.34, z: L + 0.4 + (i % 4) * 0.45, off: Math.random() };
        j.visible = false;
        scene.add(j);
        jets.push(j);
      }
      updaters.push((dt, time) => {
        const inside = camera.position.z > L && camera.position.z < L + 2.2 && Math.abs(camera.position.x) < 1.6;
        asLight.material.color.setHex(inside ? 0xef4444 : 0x22c55e);
        asLight.material.emissive.setHex(inside ? 0xef4444 : 0x22c55e);
        jets.forEach((j) => {
          j.visible = inside;
          if (!inside) return;
          const u = (time * 2.2 + j.userData.off) % 1;
          j.position.set(j.userData.side * (1.5 - u * 1.3), j.userData.y, j.userData.z);
        });
      });
      // sticky mat in front of the shower
      scene.add(box(3.2, 0.01, 0.9, M(0x60a5fa, { roughness: 0.3 }), 0, 0.012, L + 2.75));
      // cross-over benches
      [[-4.8, 4.4], [4.8, 4.4]].forEach(([cx, w]) => {
        const b = new THREE.Group();
        b.add(box(w, 0.08, 0.4, MAT.white2, 0, 0.45, 0));
        for (let k = -1; k <= 1; k += 2) b.add(box(0.06, 0.45, 0.36, MAT.metal, k * (w / 2 - 0.2), 0.22, 0));
        b.position.set(cx, 0, L + 4.2);
        scene.add(b);
        colliders.push({ x0: cx - w / 2, x1: cx + w / 2, z0: L + 4.0, z1: L + 4.4 });
      });
      // lockers along the back wall
      const lockerMat = M(0x94a3b8, { roughness: 0.45, metalness: 0.2 });
      const lk = [];
      const vents = [];
      const handles = [];
      [[ROOM.x0 + 1, -3.2], [3.2, ROOM.x1 - 1]].forEach(([xa, xb]) => {
        for (let x = xa; x < xb - 0.4; x += 0.55) {
          lk.push([x + 0.27, 0.95, ROOM.z1 - 0.4]);
          vents.push([x + 0.27, 1.6, ROOM.z1 - 0.65]);
          handles.push([x + 0.45, 1.1, ROOM.z1 - 0.66]);
        }
        colliders.push({ x0: xa, x1: xb, z0: ROOM.z1 - 0.7, z1: ROOM.z1 });
      });
      instances(new THREE.BoxGeometry(0.52, 1.9, 0.5), lockerMat, lk);
      instances(new THREE.BoxGeometry(0.3, 0.03, 0.01), MAT.dark, vents);
      instances(new THREE.BoxGeometry(0.03, 0.12, 0.02), MAT.metal, handles);
      // bunny-suit racks on the side walls
      [-1, 1].forEach((sd) => {
        const x = sd * (Math.abs(sd > 0 ? ROOM.x1 : ROOM.x0) - 0.6);
        const rack = new THREE.Group();
        rack.add(box(0.05, 0.05, 3.2, MAT.metal, 0, 1.85, 0));
        [-1.6, 1.6].forEach((zz) => rack.add(box(0.05, 1.85, 0.05, MAT.metal, 0, 0.92, zz)));
        const bodies = [];
        const hoods = [];
        for (let i = 0; i < 7; i++) { bodies.push([0, 1.2, -1.35 + i * 0.45]); hoods.push([0, 1.86, -1.35 + i * 0.45]); }
        instances(new THREE.BoxGeometry(0.12, 1.15, 0.38), suitMat, bodies, rack);
        instances(new THREE.SphereGeometry(0.1, 10, 8), suitMat, hoods, rack);
        rack.position.set(x, 0, L + 5.2);
        scene.add(rack);
        colliders.push({ x0: x - 0.3, x1: x + 0.3, z0: L + 3.5, z1: L + 6.9 });
      });
      // sinks and a hairnet / glove dispenser
      const sink = new THREE.Group();
      sink.add(box(1.8, 0.9, 0.6, MAT.white, 0, 0.45, 0));
      [-0.45, 0.45].forEach((xx) => { sink.add(box(0.5, 0.05, 0.4, DM.steel, xx, 0.91, 0)); sink.add(cyl(0.02, 0.3, DM.steel, 8, xx, 1.05, -0.2)); });
      sink.add(box(0.6, 0.4, 0.15, MAT.white2, 0, 1.6, -0.22));
      sink.position.set(ROOM.x0 + 1.0, 0, L + 1.6);
      sink.rotation.y = Math.PI / 2;
      scene.add(sink);
      colliders.push({ x0: ROOM.x0, x1: ROOM.x0 + 1.4, z0: L + 0.6, z1: L + 2.6 });
      // signs, the gowning poster and an info kiosk
      sign(t('fw.signShower'), 0, L + 0.15, 0, '#0e7490', '#ecfeff');
      sign(t('fw.signGown'), 0, ROOM.z1 - 1.0, Math.PI, '#334155', '#e2e8f0');
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(THREE, 320, 220, (g, w, h) => {
        g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#0e7490'; g.fillRect(0, 0, w, 34);
        g.fillStyle = '#fff'; g.font = 'bold 18px system-ui, sans-serif'; g.fillText(t('fw.gownTitle'), 12, 23);
        g.fillStyle = '#0f172a'; g.font = '15px system-ui, sans-serif';
        [1, 2, 3, 4, 5].forEach((i) => g.fillText(i + '. ' + t('fw.gown' + i), 14, 34 + i * 33));
      }) }));
      poster.position.set(ROOM.x1 - 0.12, 1.7, L + 2.0);
      poster.rotation.y = -Math.PI / 2;
      scene.add(poster);
      kiosk('gowning', 3.4, L + 2.9, -Math.PI / 2);
      zones.unshift({ id: 'lobby', x: 0, z: ROOM.z1 - 1.6, yaw: 0 });
      // people getting ready
      addNpc({ id: null, accent: 0x60a5fa, path: [[-6.0, ROOM.z1 - 1.5], [-5.2, L + 4.9], [-7.4, ROOM.z1 - 1.5]] });
      addNpc({ id: null, accent: 0xf472b6, look: { suit: 0xfce7f3 }, path: [[6.2, L + 4.9], [7.6, ROOM.z1 - 1.5], [5.4, L + 4.9]] });
      addNpc({ id: null, accent: 0x34d399, path: [[1.4, L + 4.6], [0.5, L + 3.0], [0.3, L + 1.0], [0.4, L - 3.5], [0.3, L + 1.0], [0.6, L + 3.0]] });
    }

    /* ================= the quarter's surprise, early, on the floor ================= */
    let spBeacon = null;
    const badgeTex = (sym, bg) => canvasTex(THREE, 128, 128, (g, w, h) => {
      g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.font = 'bold 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sym, 64, 70);
    });
    function floorSurprise() {
      const sp = ctx.surprise;
      if (!sp || sp.fac !== fac) return;
      const tool = tools.find((x) => x.kind === sp.kind);
      if (!tool) return;
      const g = tool.g;
      const bb = new THREE.Box3().setFromObject(g);
      const cx = (bb.min.x + bb.max.x) / 2;
      const cz = (bb.min.z + bb.max.z) / 2;
      // a floating warning beacon over the tool, and the stack light in alarm
      const beacon = new THREE.Group();
      const ringMat = M(0xef4444, { emissive: 0xef4444, emissiveIntensity: 1.4, transparent: true, opacity: 0.85 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 10, 28), ringMat);
      beacon.add(ring);
      const bang = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: badgeTex('!', '#ef4444'), transparent: true, side: THREE.DoubleSide }));
      beacon.add(bang);
      // larger, lower and leaning toward the aisle so it is visible from a distance
      beacon.scale.setScalar(1.7);
      beacon.position.set(Math.abs(cx) > 3 ? cx - Math.sign(cx) * 1.1 : cx, Math.min(ROOM.h - 0.8, bb.max.y + 0.35), cz);
      scene.add(beacon);
      const floorRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.25, 40), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
      floorRing.rotation.x = -Math.PI / 2;
      floorRing.position.set(cx, 0.015, cz);
      scene.add(floorRing);
      spBeacon = { beacon, ring, ringMat, floorRing, tool, done: !!sp.handled };
      const setDone = () => {
        spBeacon.done = true;
        ringMat.color.setHex(0x22c55e); ringMat.emissive.setHex(0x22c55e);
        floorRing.material.color.setHex(0x22c55e);
        bang.material.map = badgeTex('✓', '#16a34a');
        bang.material.needsUpdate = true;
        if (g.userData.sl) g.userData.sl.setState('run');
        g.userData.idle = false;
      };
      if (spBeacon.done) setDone();
      else { if (g.userData.sl) g.userData.sl.setState('alarm'); g.userData.idle = true; }
      updaters.push((dt, time) => {
        beacon.rotation.y = Math.atan2(camera.position.x - beacon.position.x, camera.position.z - beacon.position.z);
        beacon.position.y += Math.sin(time * 3) * 0.002;
        ring.rotation.z += dt * (spBeacon.done ? 0.5 : 2.5);
        if (!spBeacon.done) {
          const k = 0.5 + 0.5 * Math.sin(time * 6);
          ringMat.emissiveIntensity = 0.6 + k * 1.2;
          floorRing.material.opacity = 0.3 + k * 0.5;
          if (g.userData.sl) g.userData.sl.red.material.emissiveIntensity = 0.2 + k * 1.4;
        }
      });
      // walk up to it: the interactable sits in the aisle in front of the tool
      // the trigger sits on the tool's aisle-facing side; an open alarm wins over kiosks nearby
      const ax = Math.abs(cx) > 3 ? Math.sign(cx) * Math.max(3.4, Math.abs(cx) - 1.3) : cx;
      interactables.push({
        x: ax, z: cz, r: 2.8, priority: () => !spBeacon.done,
        label: () => (spBeacon.done ? t('sp.floorDone') : t('sp.floorLabel', { what: t('sp.' + sp.id + '.t') })),
        act: () => {
          openCard('<b>⚠ ' + escapeHtml(t('sp.' + sp.id + '.t')) + '</b>');
          if (spBeacon.done) {
            ui.line.textContent = t('sp.floorHandled', { choice: t('sp.' + sp.id + '.' + (sp.handled || '')) });
            actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
            return;
          }
          ui.line.textContent = t('sp.' + sp.id + '.d') + ' ' + t('sp.floorIntro');
          actions(sp.options.map((o, i) => ({
            label: t('sp.' + sp.id + '.' + o.key) + (o.cost ? ' (' + t('sp.half', { v: '$' + (o.cost / 1e6).toFixed(1) + 'M' }) + ')' : ''),
            primary: i === 0,
            onClick: () => {
              sp.handled = o.key;
              sp.onChoose(o.key);
              setDone();
              closeDialog();
              flash(t('sp.floorOk', { choice: t('sp.' + sp.id + '.' + o.key) }));
            }
          })).concat([{ label: t('fw.close'), onClick: closeDialog }]));
        }
      });
      // after the scene finishes building (the toast helper is defined later)
      setTimeout(() => flash(t('sp.floorArrive', { what: t('sp.' + sp.id + '.t') })), 900);
    }

    /* ================= facility links: inbound and outbound docks at the far wall ================= */
    let goNext = null;
    function buildDocks() {
      const L = LINKS[fac] || { in: [], out: [] };
      const fl = ctx.flow || {};
      const unitSize = { wafers: 400, blank: 500, dies: 3000, kits: 3000, pkgs: 2500, chips: 2500 };
      const crateMat = { wafers: MAT.foup, blank: MAT.foup, dies: M(0x1e3a8a), kits: MAT.hbm, pkgs: M(0x0f766e), chips: M(0x92400e) };
      const fmtN = (v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'K' : Math.round(v).toLocaleString());
      const stations = L.in.map((l) => ['in', l]).concat(L.out.map((l) => ['out', l]));
      // find a free row near the far wall
      let z = ROOM.z0 + 1.4;
      const xs = stations.map((_, i) => (i - (stations.length - 1) / 2) * 3.2);
      const freeRow = (zz) => xs.every((x) => !colliders.some((c) => x + 1.3 > c.x0 - 0.2 && x - 1.3 < c.x1 + 0.2 && zz + 0.9 > c.z0 - 0.2 && zz - 0.9 < c.z1 + 0.2));
      for (let k = 0; k < 16 && !freeRow(z); k++) z += 0.6;
      stations.forEach(([dir, [other, key, unit]], i) => {
        const x = xs[i];
        const qty = fl[key] || 0;
        const g = new THREE.Group();
        // hatched floor bay
        const bay = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshBasicMaterial({ map: canvasTex(THREE, 128, 96, (c, w, h) => {
          c.fillStyle = 'rgba(250,204,21,0.25)'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#facc15'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
          c.lineWidth = 3; for (let s = -h; s < w; s += 16) { c.beginPath(); c.moveTo(s, h); c.lineTo(s + h, 0); c.stroke(); }
        }), transparent: true, depthWrite: false }));
        bay.rotation.x = -Math.PI / 2;
        bay.position.y = 0.01;
        g.add(bay);
        // pallet with crates: one crate per unit of stock, up to 12
        g.add(box(1.6, 0.12, 1.1, M(0x92633a, { roughness: 0.8 }), 0, 0.06, 0));
        const n = Math.max(0, Math.min(12, Math.ceil(qty / unitSize[unit])));
        for (let c = 0; c < n; c++) {
          const cr = box(0.48, 0.34, 0.48, crateMat[unit], -0.52 + (c % 3) * 0.52, 0.3 + Math.floor(c / 6) * 0.36, -0.26 + (Math.floor(c / 3) % 2) * 0.52);
          g.add(cr);
        }
        // sign with the live quantity
        const l1 = (dir === 'in' ? '← ' : '→ ') + t('lk.' + other);
        const l2 = fmtN(qty) + ' ' + t('lk.u.' + unit);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), new THREE.MeshBasicMaterial({ map: canvasTex(THREE, 640, 165, (c, w, h) => {
          c.fillStyle = dir === 'in' ? '#0e7490' : '#7c2d12'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          const fit = (txt, size, y) => { let f = size; do { c.font = 'bold ' + f + 'px system-ui, sans-serif'; f -= 2; } while (c.measureText(txt).width > w - 30 && f > 16); c.fillText(txt, w / 2, y); };
          fit(l1, 52, 50);
          c.fillStyle = '#fde68a';
          fit(l2, 44, 118);
        }) }));
        sg.position.set(0, 2.2, -0.75);
        g.add(sg);
        [-1.1, 1.1].forEach((px) => g.add(box(0.06, 2.1, 0.06, MAT.metal, px, 1.05, -0.78)));
        g.position.set(x, 0, z);
        scene.add(g);
        colliders.push({ x0: x - 0.85, x1: x + 0.85, z0: z - 0.6, z1: z + 0.6 });
        // walk up to read it; outbound docks can take you to the next facility
        const target = FACILITIES.indexOf(other) >= 0 ? other : null;
        interactables.push({
          x, z: z + 1.1, r: 1.9, dock: true,
          label: () => t('lk.read', { dir: t('lk.' + dir), other: t('lk.' + other) }),
          act: () => {
            openCard('<b>' + escapeHtml((dir === 'in' ? '← ' : '→ ') + t('lk.' + other)) + '</b>');
            ui.line.textContent = t('lk.d.' + fac + '.' + dir + '.' + other, { n: fmtN(qty) }) || '';
            const list = [];
            if (target && !facilityLocked(target, ctx)) list.push({ label: t('lk.go', { other: t('lk.' + other) }), primary: true, onClick: () => { closeDialog(); if (goNext) goNext(target); } });
            list.push({ label: t('fw.close'), primary: !list.length, onClick: closeDialog });
            actions(list);
          }
        });
      });
      // an AGV shuttles crates between the line and the outbound dock
      const outX = xs[stations.findIndex((s) => s[0] === 'out')];
      if (outX != null) {
        const agv = new THREE.Group();
        agv.add(box(0.7, 0.22, 0.5, M(0xf59e0b, { roughness: 0.5 }), 0, 0.14, 0));
        agv.add(box(0.4, 0.28, 0.4, MAT.foup, 0, 0.39, 0));
        const lamp = cyl(0.04, 0.05, M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.2 }), 8, 0.3, 0.28, 0);
        agv.add(lamp);
        scene.add(agv);
        const z0 = z + 1.4;
        const z1 = Math.min(LOBBY_Z - 2, z + 9);
        updaters.push((dt, time) => {
          const u = (Math.sin(time * 0.35) + 1) / 2;
          agv.position.set(outX + 1.6, 0, z0 + (z1 - z0) * u);
          agv.rotation.y = Math.cos(time * 0.35) > 0 ? 0 : Math.PI;
          lamp.material.emissiveIntensity = 0.6 + Math.abs(Math.sin(time * 6));
        });
      }
    }

    /* ================= floor patrol: a few things out of place, found by walking around ================= */
    function patrolRng() {
      let a = (((ctx.seed || 1) ^ ((ctx.quarter || 1) * 0x9E3779B1) ^ (fac.length * 0x85EBCA6B) ^ fac.charCodeAt(fac.length - 1) * 0x27D4EB2F) >>> 0) || 1;
      return () => { a = (a + 0x6D2B79F5) | 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    }
    function placePatrol() {
      const r = patrolRng();
      const spTool = spBeacon ? spBeacon.tool : null;
      const pool = tools.filter((x) => x !== spTool && x.kind !== 'stocker');
      const kinds = ['spill', 'amber', 'carrier', 'door', 'glove'];
      const used = new Set();
      for (let i = 0; i < PATROL_N && pool.length; i++) {
        let tool = null;
        for (let k = 0; k < 20 && !tool; k++) { const c = pool[Math.floor(r() * pool.length)]; if (!used.has(c)) tool = c; }
        if (!tool) break;
        used.add(tool);
        let kind = kinds[Math.floor(r() * kinds.length)];
        if (kind === 'amber' && !tool.g.userData.sl) kind = 'spill';
        const id = 'patrol:' + fac + ':' + i;
        const bb = new THREE.Box3().setFromObject(tool.g);
        const cx = (bb.min.x + bb.max.x) / 2;
        const cz = (bb.min.z + bb.max.z) / 2;
        const side = Math.abs(cx) < 1 ? 0 : Math.sign(cx);
        const faceX = side > 0 ? bb.min.x - 0.5 : side < 0 ? bb.max.x + 0.5 : cx;
        const pz = cz + (r() - 0.5) * Math.min(1.2, bb.max.z - bb.min.z);
        const found = done.has(id);
        const marks = [];
        if (!found) {
          if (kind === 'spill') {
            const p = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), M(0x7dd3fc, { roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.75, envMap: envTex }));
            p.rotation.x = -Math.PI / 2; p.scale.set(1.3, 0.8, 1); p.position.set(faceX, 0.012, pz);
            scene.add(p); marks.push(p);
          } else if (kind === 'carrier' || kind === 'glove') {
            const m = kind === 'carrier' ? box(0.42, 0.36, 0.38, MAT.foup, faceX, 0.18, pz) : new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M(0x6d5dfc));
            if (kind === 'glove') { m.scale.set(1.4, 0.4, 0.8); m.position.set(faceX, 0.04, pz); } else m.rotation.set(0.5, 0.7, 0.2);
            scene.add(m); marks.push(m);
          } else if (kind === 'door') {
            const d = box(0.7, 1.4, 0.04, MAT.white2, 0, 0, 0);
            const hinge = new THREE.Group();
            d.position.set(0.35, 0.95, 0);
            hinge.add(d);
            hinge.position.set(side > 0 ? bb.min.x - 0.02 : bb.max.x + 0.02, 0, pz - 0.35);
            hinge.rotation.y = side > 0 ? -1.1 : 1.1;
            scene.add(hinge); marks.push(hinge);
          } else if (kind === 'amber' && tool.g.userData.sl) {
            tool.g.userData.patrolAmber = true;
            tool.g.userData.idle = true;
            updaters.push((dt, time) => {
              if (!tool.g.userData.patrolAmber) return;
              tool.g.userData.sl.setState(Math.sin(time * 5) > 0 ? 'idle' : 'off');
            });
          }
        }
        interactables.push({
          x: faceX, z: pz, r: 1.6, when: () => !done.has(id), patrolId: id, patrolKind: kind,
          label: () => t('pt.look'),
          act: () => {
            done.add(id);
            marks.forEach((m) => { m.visible = false; });
            if (tool.g.userData.patrolAmber) { tool.g.userData.patrolAmber = false; tool.g.userData.idle = false; tool.g.userData.sl.setState('run'); }
            opts.onBonus('patrol', PATROL_BONUS, id);
            updateTasks();
            openCard('<b>✓ ' + escapeHtml(t('pt.k.' + kind)) + '</b>');
            ui.line.textContent = t('pt.why.' + kind) + ' ' + t('pt.bonus');
            actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
          }
        });
      }
    }
    const PATROL_BONUS = 0.003;

    /* ================= wall equipment in the free strips along both walls ================= */
    function fits(cx, cz, hw, hd) {
      if (cx - hw < ROOM.x0 + 0.2 || cx + hw > ROOM.x1 - 0.2 || cz - hd < ROOM.z0 + 0.3 || cz + hd > LOBBY_Z - 0.4) return false;
      return !colliders.some((c) => cx + hw > c.x0 - 0.3 && cx - hw < c.x1 + 0.3 && cz + hd > c.z0 - 0.3 && cz - hd < c.z1 + 0.3);
    }
    const PROPS = {
      chemY: () => chemCabinet(0xf2c230), chemB: () => chemCabinet(0x2f6fd6),
      gas: () => {
        const g = new THREE.Group();
        g.add(rbox(0.9, 2.0, 0.7, 0.05, M(0x9ca3af, { roughness: 0.45 }), 0, 1.0, 0));
        g.add(box(0.5, 0.9, 0.02, MAT.clearGlass, 0, 1.3, 0.36));
        [-0.12, 0.12].forEach((xx) => { g.add(cyl(0.1, 1.1, M(0x6b7280, { metalness: 0.5 }), 14, xx, 0.75, 0.05)); g.add(cyl(0.04, 0.12, DM.steel, 8, xx, 1.36, 0.05)); });
        g.add(pipe(new THREE.Vector3(0, 2.0, 0), new THREE.Vector3(0, ROOM.h, 0), 0.04, DM.steel));
        stackLight(g, 0.35, 2.0, 0.2, 'run');
        return g;
      },
      drop: () => {
        const g = new THREE.Group();
        [[DM.pipeY, -0.18], [DM.pipeB, -0.06], [DM.pipeG, 0.06], [DM.steel, 0.18]].forEach(([mt, xx]) => g.add(pipe(new THREE.Vector3(xx, 0, 0), new THREE.Vector3(xx, ROOM.h, 0), 0.05, mt)));
        g.add(box(0.7, 0.5, 0.3, MAT.white2, 0, 1.2, 0.2));
        g.add(box(0.12, 0.12, 0.05, M(0xef4444), 0.2, 1.25, 0.36));
        return g;
      },
      safety: () => {
        const g = new THREE.Group();
        g.add(box(0.6, 0.02, 0.6, M(0x16a34a), 0, 0.011, 0.1));
        g.add(cyl(0.09, 0.5, M(0xdc2626, { roughness: 0.4 }), 14, -0.2, 0.55, 0));
        g.add(box(0.3, 0.3, 0.02, M(0x16a34a, { emissive: 0x16a34a, emissiveIntensity: 0.4 }), 0.15, 1.8, -0.1));
        g.add(pipe(new THREE.Vector3(0.2, 0, -0.1), new THREE.Vector3(0.2, 2.2, -0.1), 0.03, M(0x16a34a)));
        g.add(cyl(0.16, 0.05, M(0x16a34a), 14, 0.2, 2.2, 0.08));
        return g;
      },
      monitor: () => {
        const g = new THREE.Group();
        g.add(box(0.06, 1.3, 0.06, MAT.metal, 0, 0.65, 0));
        g.add(box(0.5, 0.04, 0.4, MAT.dark, 0, 0.02, 0));
        g.add(box(1.0, 0.62, 0.05, MAT.dark, 0, 1.55, 0.03));
        screen(g, 0.92, 0.54, 0, 1.55, 0.06);
        return g;
      },
      cart: () => {
        const g = new THREE.Group();
        g.add(box(0.9, 0.04, 0.55, MAT.metal, 0, 0.35, 0));
        g.add(box(0.9, 0.04, 0.55, MAT.metal, 0, 0.85, 0));
        [[-0.42, -0.25], [0.42, -0.25], [-0.42, 0.25], [0.42, 0.25]].forEach(([xx, zz]) => { g.add(box(0.03, 0.85, 0.03, MAT.metal, xx, 0.45, zz)); g.add(cyl(0.05, 0.04, MAT.dark, 10, xx, 0.05, zz)); });
        g.add(box(0.45, 0.22, 0.28, M(0xdc2626, { roughness: 0.4 }), -0.15, 0.98, 0));
        g.add(box(0.3, 0.1, 0.2, MAT.grey, 0.25, 0.92, 0.05));
        return g;
      },
      rack: () => {
        const g = new THREE.Group();
        g.add(box(1.4, 1.9, 0.5, M(0xcbd5e1, { roughness: 0.5 }), 0, 0.95, -0.05));
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.add(box(0.36, 0.32, 0.36, isFab ? MAT.foup : M(0x1e3a8a), -0.45 + c * 0.45, 0.35 + r * 0.6, 0.12));
        return g;
      },
      chiller: () => {
        const g = new THREE.Group();
        g.add(rbox(1.2, 1.3, 0.8, 0.06, MAT.white2, 0, 0.65, 0));
        g.add(box(0.9, 0.5, 0.02, DM.grille, 0, 0.55, 0.41));
        const fan = cyl(0.22, 0.04, MAT.dark, 6, 0, 1.33, 0);
        g.add(fan);
        anim(g, (dt) => { fan.rotation.y += dt * 8; });
        g.add(pipe(new THREE.Vector3(0.4, 1.3, -0.2), new THREE.Vector3(0.4, ROOM.h, -0.2), 0.05, DM.pipeB));
        g.add(pipe(new THREE.Vector3(0.25, 1.3, -0.2), new THREE.Vector3(0.25, ROOM.h, -0.2), 0.05, DM.steel));
        return g;
      },
      bench: () => {
        const g = new THREE.Group();
        g.add(box(1.6, 0.05, 0.7, MAT.white2, 0, 0.88, 0));
        g.add(box(1.5, 0.01, 0.6, M(0x2563eb), 0, 0.91, 0));
        [-0.7, 0.7].forEach((xx) => g.add(box(0.05, 0.88, 0.6, MAT.metal, xx, 0.44, 0)));
        g.add(cyl(0.05, 0.35, MAT.dark, 10, -0.35, 1.1, -0.05));
        g.add(cyl(0.09, 0.12, MAT.metal, 12, -0.35, 1.3, 0.02));
        g.add(box(0.5, 0.32, 0.04, MAT.dark, 0.4, 1.12, -0.2));
        screen(g, 0.44, 0.26, 0.4, 1.12, -0.17);
        return g;
      },
      reels: () => {
        const g = new THREE.Group();
        g.add(box(1.2, 1.7, 0.45, M(0xcbd5e1, { roughness: 0.5 }), 0, 0.85, -0.05));
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const rl = cyl(0.13, 0.05, c % 2 ? M(0x1f2937) : M(0x2563eb), 16, -0.4 + c * 0.27, 0.25 + r * 0.4, 0.16);
          rl.rotation.x = Math.PI / 2;
          g.add(rl);
        }
        return g;
      }
    };
    function chemCabinet(color) {
      const g = new THREE.Group();
      g.add(rbox(1.0, 1.9, 0.6, 0.04, M(color, { roughness: 0.45 }), 0, 0.95, 0));
      g.add(box(0.02, 1.7, 0.02, MAT.dark, 0, 0.95, 0.31));
      [-0.1, 0.1].forEach((xx) => g.add(box(0.03, 0.2, 0.03, MAT.metal, xx, 1.0, 0.32)));
      g.add(box(0.3, 0.26, 0.01, M(0xffffff), 0, 1.55, 0.305));
      g.add(pipe(new THREE.Vector3(0.3, 1.9, -0.1), new THREE.Vector3(0.3, ROOM.h, -0.1), 0.06, DM.steel));
      return g;
    }
    function furnishWalls() {
      const set = isFab ? ['chemY', 'gas', 'drop', 'safety', 'rack', 'chiller', 'chemB', 'monitor', 'cart', 'gas', 'drop']
        : ['bench', 'reels', 'safety', 'monitor', 'drop', 'cart', 'chiller', 'rack', 'bench'];
      let k = fac.length; // vary the order between facilities
      [-1, 1].forEach((sd) => {
        const x = sd > 0 ? ROOM.x1 - 0.75 : ROOM.x0 + 0.75;
        for (let z = LOBBY_Z - 1.6; z > ROOM.z0 + 1.2; z -= 2.3) {
          if (!fits(x, z, 0.55, 0.75)) continue;
          const g = PROPS[set[k++ % set.length]]();
          place(g, x, z, sd < 0 ? 'left' : 'right', 'prop');
        }
      });
      // back-aisle walkers between the tools and the wall equipment
      const carries = isFab ? ['foup', 'tablet', null, 'foup'] : ['tray', 'tablet', null, 'tray'];
      const suits = [null, 0xdbeafe, null, 0xfef3c7];
      let n = 0;
      [-1, 1].forEach((sd) => {
        const lane = sd > 0 ? ROOM.x1 - 2.3 : ROOM.x0 + 2.3;
        let start = null;
        const segs = [];
        for (let z = LOBBY_Z - 1; z > ROOM.z0 + 1; z -= 0.5) {
          const ok = fits(lane, z, 0.25, 0.25);
          if (ok && start === null) start = z;
          if ((!ok || z - 0.5 <= ROOM.z0 + 1) && start !== null) { if (start - z > 7) segs.push([start, z]); start = null; }
        }
        segs.slice(0, 2).forEach(([za, zb]) => {
          addNpc({ id: null, accent: [0x22d3ee, 0xa78bfa, 0xfbbf24, 0x34d399][n % 4], look: { carry: carries[n % 4], suit: suits[n % 4] },
            path: [[lane, za - 0.5], [lane + sd * 0.2, (za + zb) / 2], [lane, zb + 0.5], [lane - sd * 0.15, (za + zb) / 2]] });
          n++;
        });
      });
    }

    if (isFab) buildFab();
    else if (fac === 'pkg') buildPkg();
    else if (fac === 'mask') buildMask();
    else if (fac === 'hbm') buildHbm();
    else buildTest();
    buildLobby();
    buildDocks();
    furnishWalls();
    applyState();
    floorSurprise();
    placePatrol();
    statusBoard(1.9, LOBBY_Z - 3.0, -0.35);

    /* ---------- High quality: real-time shadows from the key light, and laminar air-flow motes ---------- */
    tools.forEach((tl) => tl.g.traverse((o) => { if (o.isMesh && !(o.material && o.material.transparent)) o.castShadow = true; }));
    npcs.forEach((n) => n.g.traverse((o) => { if (o.isMesh) o.castShadow = true; }));
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    const shadowCam = sun.shadow.camera;
    shadowCam.near = 1;
    shadowCam.far = 40;
    shadowCam.left = -14; shadowCam.right = 14; shadowCam.top = 14; shadowCam.bottom = -14;
    shadowCam.updateProjectionMatrix();
    const motes = (() => {
      const N = 420;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = Math.random() * ROOM.h; pos[i * 3 + 2] = (Math.random() - 0.5) * 16; }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.022, transparent: true, opacity: 0.45, depthWrite: false }));
      pts.frustumCulled = false;
      scene.add(pts);
      return { pts, pos, geo, N };
    })();
    updaters.push((dt) => {
      if (!motes.pts.visible) return;
      const P = motes.pos;
      const cx = camera.position.x;
      const cz = camera.position.z;
      for (let i = 0; i < motes.N; i++) {
        P[i * 3 + 1] -= dt * (0.22 + (i % 7) * 0.02);   // filtered air falls from the ceiling to the raised floor
        const dx = P[i * 3] - cx;
        const dz = P[i * 3 + 2] - cz;
        if (P[i * 3 + 1] < 0 || Math.abs(dx) > 8 || Math.abs(dz) > 8) {
          P[i * 3] = cx + (Math.random() - 0.5) * 16; P[i * 3 + 1] = ROOM.h - Math.random() * 0.3; P[i * 3 + 2] = cz + (Math.random() - 0.5) * 16;
        }
      }
      motes.geo.attributes.position.needsUpdate = true;
    });
    function applyShadows() {
      const on = quality === 'high';
      renderer.shadowMap.enabled = on;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sun.castShadow = on;
      motes.pts.visible = on;
      scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => { mm.needsUpdate = true; }); });
    }
    applyShadows();

    /* ================= player and input ================= */
    const player = { x: 0, z: ROOM.z1 - 1.4, yaw: 0, pitch: -0.05, speed: 2.6 };
    const keys = {};
    let dialogOpen = false;
    let carrying = false;
    let foupTask = false;
    const RADIUS = 0.32;
    const blocked = (x, z) => {
      if (x < ROOM.x0 + 0.4 || x > ROOM.x1 - 0.4 || z < ROOM.z0 + 0.4 || z > ROOM.z1 - 0.4) return true;
      return colliders.some((c) => x > c.x0 - RADIUS && x < c.x1 + RADIUS && z > c.z0 - RADIUS && z < c.z1 + RADIUS);
    };

    const onKey = (e, down) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (document.querySelector('.learn')) return;
      keys[e.code] = down;
      if (down && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !dialogOpen && !zonesOpen && !follow && !inside) { e.preventDefault(); interact(); }
      if (down && e.code === 'Escape') {
        if (zonesOpen) toggleZones(false);
        else if (inside) closeInside();
        else if (follow) endFollow();
        else if (dialogOpen) closeDialog();
        else if (document.pointerLockElement !== ui.canvas) close();
      }
    };
    const kd = (e) => onKey(e, true);
    const ku = (e) => onKey(e, false);
    root.addEventListener('keydown', kd);
    root.addEventListener('keyup', ku);

    let drag = null;
    ui.canvas.addEventListener('mousedown', (e) => {
      if (menuOpen) toggleMenu(false);
      if (dialogOpen && !inside) return;
      if (!touch && !inside && ui.canvas.requestPointerLock) { try { ui.canvas.requestPointerLock(); } catch (err) { /* optional */ } }
      drag = { x: e.clientX, y: e.clientY };
    });
    const onMouseMove = (e) => {
      if (dialogOpen && !inside) return;
      if (document.pointerLockElement === ui.canvas) look(e.movementX, e.movementY);
      else if (drag) { look(e.clientX - drag.x, e.clientY - drag.y); drag = { x: e.clientX, y: e.clientY }; }
    };
    const onMouseUp = () => { drag = null; };
    root.addEventListener('mousemove', onMouseMove);
    root.addEventListener('mouseup', onMouseUp);
    function look(dx, dy) {
      if (inside) {
        inside.az -= dx * 0.006;
        inside.el = Math.max(0.05, Math.min(1.3, inside.el + dy * 0.005));
        inside.dragAt = performance.now();
        return;
      }
      player.yaw -= dx * 0.0032;
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - dy * 0.0032));
    }

    // touch: fixed left-thumb D-pad (joystick) and drag-to-look on the right
    const joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 };
    let lookTouch = null;
    if (touch) {
      ui.joy.classList.remove('hidden');
      ui.use.classList.remove('hidden');
    }
    const JOY_R = 56;
    ui.canvas.addEventListener('touchstart', (e) => {
      if (menuOpen) toggleMenu(false);
      Array.prototype.forEach.call(e.changedTouches, (tc) => {
        const jr = ui.joy.getBoundingClientRect();
        const nearJoy = tc.clientX < jr.right + 90 && tc.clientY > jr.top - 120;
        if (!inside && (nearJoy || tc.clientX < innerWidth * 0.4) && joy.id == null) {
          joy.id = tc.identifier;
          joy.cx = jr.left + jr.width / 2;
          joy.cy = jr.top + jr.height / 2;
          ui.joy.classList.add('active');
          moveJoy(tc);
        } else if (lookTouch == null) {
          lookTouch = { id: tc.identifier, x: tc.clientX, y: tc.clientY };
        }
      });
      e.preventDefault();
    }, { passive: false });
    function moveJoy(tc) {
      const dx = tc.clientX - joy.cx;
      const dy = tc.clientY - joy.cy;
      const d = Math.hypot(dx, dy);
      const k = d > JOY_R ? JOY_R / d : 1;
      joy.x = dx * k / JOY_R;
      joy.y = dy * k / JOY_R;
      ui.knob.style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
    }
    let pinch = null;
    ui.canvas.addEventListener('touchmove', (e) => {
      if (inside && e.touches.length >= 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (!pinch) pinch = { d, zoom: inside.zoom };
        else inside.zoom = Math.max(0.45, Math.min(1.8, pinch.zoom * pinch.d / Math.max(20, d)));
        inside.dragAt = performance.now();
        lookTouch = null;
        e.preventDefault();
        return;
      }
      Array.prototype.forEach.call(e.changedTouches, (tc) => {
        if (tc.identifier === joy.id) moveJoy(tc);
        else if (lookTouch && tc.identifier === lookTouch.id) {
          look((tc.clientX - lookTouch.x) * 1.6, (tc.clientY - lookTouch.y) * 1.6);
          lookTouch.x = tc.clientX;
          lookTouch.y = tc.clientY;
        }
      });
      e.preventDefault();
    }, { passive: false });
    const endTouch = (e) => {
      if (e.touches.length < 2) pinch = null;
      Array.prototype.forEach.call(e.changedTouches, (tc) => {
        if (tc.identifier === joy.id) { joy.id = null; joy.x = 0; joy.y = 0; ui.knob.style.transform = ''; ui.joy.classList.remove('active'); }
        if (lookTouch && tc.identifier === lookTouch.id) lookTouch = null;
      });
    };
    ui.canvas.addEventListener('touchend', endTouch);
    ui.canvas.addEventListener('touchcancel', endTouch);
    ui.use.addEventListener('click', () => { if (!dialogOpen) interact(); });
    ui.exit.onclick = close;
    ui.guide.onclick = () => { if (!dialogOpen) introGuide(); };

    /* ---------- zones panel: teleport, or switch facility ---------- */
    let zonesOpen = false;
    function toggleZones(open) {
      zonesOpen = open;
      ui.zones.classList.toggle('hidden', !open);
      if (!open) return;
      if (document.pointerLockElement) document.exitPointerLock();
      ui.zones.innerHTML = '<b>' + escapeHtml(t('fw.zones')) + '</b><div class="fw-zone-list">' +
        zones.map((z, i) => '<button type="button" class="btn small" data-zone="' + i + '">' + escapeHtml(t('zone.' + z.id)) + '</button>').join('') +
        '</div>' + (root.FabLearn ? '<button type="button" class="btn small fw-zquiz">' + escapeHtml(t('fw.quiz')) + '</button>' : '') +
        '<button type="button" class="btn small fw-quality">' + escapeHtml(qualityLabel()) + '</button>' +
        '<button type="button" class="btn small primary fw-switch">' + escapeHtml(t('fw.switch')) + '</button>' +
        '<button type="button" class="btn small ghost fw-zclose">' + escapeHtml(t('fw.close')) + '</button>';
      Array.prototype.forEach.call(ui.zones.querySelectorAll('[data-zone]'), (b) => b.addEventListener('click', () => {
        const z = zones[Number(b.dataset.zone)];
        player.x = z.x; player.z = z.z; player.yaw = z.yaw; player.pitch = -0.05;
        toggleZones(false);
        flash(t('zone.' + z.id));
      }));
      ui.zones.querySelector('.fw-switch').addEventListener('click', () => { close(true); });
      const zq = ui.zones.querySelector('.fw-zquiz');
      if (zq) zq.addEventListener('click', () => openQuiz());
      ui.zones.querySelector('.fw-quality').addEventListener('click', (e) => { toggleQuality(); e.currentTarget.textContent = qualityLabel(); });
      ui.zones.querySelector('.fw-zclose').addEventListener('click', () => toggleZones(false));
    }
    ui.zonesBtn.onclick = () => { toggleMenu(false); toggleZones(!zonesOpen); };

    function qualityLabel() { return t('fw.quality', { q: t('fw.q.' + quality) }); }
    function applyQuality() {
      renderer.setPixelRatio(pixelRatio());
      scene.fog.near = quality === 'low' ? 9 : 12;
      scene.fog.far = quality === 'low' ? 30 : 46;
      camera.far = quality === 'low' ? 34 : 100;
      camera.updateProjectionMatrix();
      applyShadows();
      resize();
    }
    function toggleQuality() {
      quality = quality === 'low' ? 'high' : 'low';
      try { localStorage.setItem(QUALITY_KEY, quality); } catch (e) { /* ignore */ }
      applyQuality();
      flash(qualityLabel());
    }

    /* ---------- ⋯ menu (phones): the top-bar buttons that do not fit ---------- */
    let menuOpen = false;
    function toggleMenu(open) {
      menuOpen = open;
      ui.menu.classList.toggle('hidden', !open);
      ui.more.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) return;
      const items = [];
      if (!inside && flowIds.length) items.push({ label: follow ? t('fw.followStop') : t('fw.follow'), run: () => ui.follow.onclick() });
      if (!inside) items.push({ label: t('fw.zones'), run: () => toggleZones(true) });
      if (!inside && !ui.guide.classList.contains('hidden')) items.push({ label: t('fw.guideBtn'), run: () => ui.guide.onclick() });
      if (root.FabLearn) items.push({ label: t('fw.quiz'), run: () => openQuiz() });
      items.push({ label: qualityLabel(), run: () => toggleQuality() });
      items.push({ label: t('fw.switch'), run: () => close(true) });
      ui.menu.innerHTML = items.map((it, i) => '<button type="button" class="btn small" role="menuitem" data-mi="' + i + '">' + escapeHtml(it.label) + '</button>').join('');
      Array.prototype.forEach.call(ui.menu.querySelectorAll('[data-mi]'), (b) => b.addEventListener('click', () => {
        toggleMenu(false);
        items[Number(b.dataset.mi)].run();
      }));
    }
    ui.more.onclick = () => { if (zonesOpen) toggleZones(false); toggleMenu(!menuOpen); };

    /* ---------- foldable cards: keep the title and buttons, hide the text ---------- */
    Array.prototype.forEach.call(ui.el.querySelectorAll('.fw-fold'), (b) => {
      b.setAttribute('aria-label', t('fw.fold'));
      b.addEventListener('click', () => {
        const panel = b.parentElement;
        const folded = panel.classList.toggle('folded');
        b.textContent = folded ? '▴' : '▾';
        b.setAttribute('aria-expanded', folded ? 'false' : 'true');
        b.setAttribute('aria-label', folded ? t('fw.unfold') : t('fw.fold'));
      });
    });
    const unfold = (panel) => {
      panel.classList.remove('folded');
      const b = panel.querySelector('.fw-fold');
      b.textContent = '▾';
      b.setAttribute('aria-expanded', 'true');
    };

    /* ---------- first visit on a touch screen: show how the two thumbs work ---------- */
    const HINT_KEY = 'fabchain_fab_touchhint';
    let hintSeen = false;
    try { hintSeen = localStorage.getItem(HINT_KEY) === '1'; } catch (e) { /* storage unavailable */ }
    function touchHint() {
      ui.coach.innerHTML = '<div class="fwc-left"><span class="fwc-ring"></span><b>' + escapeHtml(t('fw.coachLeft')) + '</b></div>' +
        '<div class="fwc-right"><span class="fwc-swipe"></span><b>' + escapeHtml(t('fw.coachRight')) + '</b></div>' +
        '<div class="fwc-use"><b>' + escapeHtml(t('fw.coachUse')) + '</b></div>' +
        '<p class="fwc-tap">' + escapeHtml(t('fw.coachTap')) + '</p>';
      ui.coach.classList.remove('hidden');
      const done = () => {
        ui.coach.classList.add('hidden');
        try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* ignore */ }
      };
      ui.coach.addEventListener('pointerdown', done, { once: true });
      setTimeout(done, 9000);
    }
    if (touch && !hintSeen) touchHint();

    /* ---------- interaction ---------- */
    let target = null;
    function findTarget() {
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      let best = null;
      interactables.forEach((it) => {
        if (it.when && !it.when()) return;
        const dx = it.x - player.x;
        const dz = it.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d > it.r || (dx * fx + dz * fz) / Math.max(d, 0.001) <= 0.35) return;
        // the FOUP task targets win over people standing nearby
        const score = d - (it.when ? 5 : 0) - (it.priority && it.priority() ? 4 : 0);
        if (!best || score < best.score) best = { it, score };
      });
      return best ? best.it : null;
    }
    function showPrompt() {
      target = dialogOpen || zonesOpen || follow || inside ? null : findTarget();
      if (!target) { ui.prompt.classList.add('hidden'); return; }
      ui.prompt.textContent = '[' + (touch ? t('fw.use') : 'E') + '] ' + target.label();
      ui.prompt.classList.remove('hidden');
    }
    function interact() { if (target) target.act(); }

    let heldFoup = null;
    function pickFoup() {
      carrying = true;
      hotFoup.visible = false;
      if (!heldFoup) { heldFoup = box(0.3, 0.26, 0.28, MAT.foup, 0.32, -0.38, -0.7); camera.add(heldFoup); }
      heldFoup.visible = true;
      portTarget.visible = true;
      flash(t('fw.picked'));
    }
    function placeFoup() {
      carrying = false;
      foupTask = false;
      heldFoup.visible = false;
      portTarget.visible = false;
      scene.add(box(0.42, 0.36, 0.38, MAT.foup, portPos.x, portPos.y + 0.12, portPos.z));
      complete('foup');
    }
    scene.add(camera);

    let toastTimer = null;
    function flash(text, ms) {
      ui.toast.textContent = text;
      ui.toast.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => ui.toast.classList.add('hidden'), ms || 3200);
    }
    function updateTasks() {
      ui.tasks.textContent = (facTasks.length ? t('fw.tasks', { n: facTasks.filter((k) => done.has(k)).length, total: facTasks.length }) : t('fw.noTasks')) +
        ' · ' + t('pt.hud', { n: Array.from(done).filter((k) => k.indexOf('patrol:' + fac + ':') === 0).length, total: PATROL_N });
    }
    updateTasks();
    function complete(task) {
      if (done.has(task)) return;
      done.add(task);
      const b = BONUS[task];
      opts.onBonus(b[0], b[1], task);
      if (opts.done && opts.done.indexOf(task) < 0) opts.done.push(task);
      updateTasks();
      flash(t('fw.bonus.' + b[0], { v: PCT1.indexOf(b[0]) >= 0 ? (b[1] * 100).toFixed(1) : Math.round(b[1] * 100) }));
      if (facTasks.every((k) => done.has(k))) setTimeout(() => flash(isTW ? t('fw.allDone') : t('fw.allDoneFac')), 3300);
    }

    function openCard(whoHtml) {
      dialogOpen = true;
      if (document.pointerLockElement) document.exitPointerLock();
      ui.dialog.classList.remove('hidden');
      ui.el.classList.add('dialog-open');
      ui.prompt.classList.add('hidden');
      ui.who.innerHTML = whoHtml;
      ui.mini.innerHTML = '';
      ui.actions.innerHTML = '';
    }
    let miniCleanup = null;
    function stopMini() { if (miniCleanup) { miniCleanup(); miniCleanup = null; } }
    function closeDialog() {
      stopMini();
      dialogOpen = false;
      npcs.forEach((n) => { n.talking = false; });
      ui.dialog.classList.add('hidden');
      ui.el.classList.remove('dialog-open');
      ui.mini.innerHTML = '';
    }
    function actions(list) {
      ui.actions.innerHTML = '';
      list.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ' + (a.primary ? 'primary' : 'ghost');
        b.textContent = a.label;
        b.addEventListener('click', a.onClick);
        ui.actions.appendChild(b);
      });
      const first = ui.actions.querySelector('button');
      if (first) first.focus();
    }
    function infoCard(id) {
      openCard('<b>' + escapeHtml(t('kiosk.' + id + '.t')) + '</b>');
      ui.line.textContent = t('kiosk.' + id + '.d');
      const list = [];
      if (canInside(id)) list.push({ label: t('fw.lookInside'), primary: true, onClick: () => openInside(id, () => infoCard(id)) });
      list.push({ label: t('fw.close'), primary: !canInside(id), onClick: closeDialog });
      actions(list);
    }

    /* ================= follow a wafer ================= */
    let follow = null;
    let lot = null;
    const flowIds = (FLOW[isFab ? 'fab' : fac] || []).filter((id) => kioskPos[id]);
    function makeLot() {
      const g = new THREE.Group();
      if (isFab) {
        g.add(box(0.42, 0.36, 0.38, M(0x7dd3fc, { emissive: 0x0891b2, emissiveIntensity: 0.6 }), 0, 0, 0));
        g.add(box(0.36, 0.04, 0.05, MAT.grey, 0, 0.2, 0));
      } else {
        g.add(box(0.5, 0.05, 0.36, M(0x22c55e, { emissive: 0x166534, emissiveIntensity: 0.5 }), 0, 0, 0));
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(box(0.11, 0.03, 0.11, MAT.die, -0.15 + i * 0.15, 0.04, -0.08 + j * 0.16));
      }
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), M(0x22d3ee, { transparent: true, opacity: 0.07, emissive: 0x22d3ee, emissiveIntensity: 0.6, depthWrite: false }));
      g.add(halo);
      scene.add(g);
      return g;
    }
    function stopPose(id) {
      const k = kioskPos[id];
      const side = k.x < 0 ? -1 : 1;
      const cam = { x: side * 0.4, z: k.z + 1.9 };
      const tx = side * 5.6;
      const tz = k.z - 0.2;
      return { cam, yaw: Math.atan2(-(tx - cam.x), -(tz - cam.z)), lot: { x: side * 2.3, z: k.z - 0.2 } };
    }
    function startFollow() {
      if (!flowIds.length) return;
      if (zonesOpen) toggleZones(false);
      if (dialogOpen) closeDialog();
      if (!lot) lot = makeLot();
      lot.visible = true;
      lot.position.set(player.x - Math.sin(player.yaw) * 1.4, 1.3, player.z - Math.cos(player.yaw) * 1.4);
      follow = { i: -1, moving: false };
      ui.follow.textContent = t('fw.followStop');
      ui.el.classList.add('following');
      goStop(0);
    }
    function endFollow() {
      if (!follow) return;
      follow = null;
      if (dialogOpen) closeDialog();
      if (lot) lot.visible = false;
      ui.follow.textContent = t('fw.follow');
      ui.el.classList.remove('following');
      player.pitch = -0.05;
    }
    function goStop(i) {
      if (dialogOpen) closeDialog();
      const to = stopPose(flowIds[i]);
      const from = { cam: { x: player.x, z: player.z }, yaw: player.yaw, lot: { x: lot.position.x, z: lot.position.z } };
      const dist = Math.hypot(to.cam.x - from.cam.x, to.cam.z - from.cam.z);
      Object.assign(follow, { i, moving: true, t: 0, dur: Math.max(1.0, Math.min(4.5, dist / 4.5)), from, to });
    }
    const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    function stepFollow(dt) {
      const f = follow;
      f.t = Math.min(1, f.t + dt / f.dur);
      const k = ease(f.t);
      player.x = f.from.cam.x + (f.to.cam.x - f.from.cam.x) * k;
      player.z = f.from.cam.z + (f.to.cam.z - f.from.cam.z) * k;
      let dy = f.to.yaw - f.from.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      player.yaw = f.from.yaw + dy * k;
      player.pitch = -0.05 - Math.sin(f.t * Math.PI) * 0.06 - 0.08 * k;
      const kl = ease(Math.min(1, f.t * 1.15));
      // the lot rides ahead of you, lifted like an OHT carrier between tools
      lot.position.set(f.from.lot.x + (f.to.lot.x - f.from.lot.x) * kl, 1.3 + Math.sin(kl * Math.PI) * 0.9, f.from.lot.z + (f.to.lot.z - f.from.lot.z) * kl);
      lot.rotation.y += dt * 1.5;
      if (f.t >= 1) { f.moving = false; stepCard(); }
    }
    function stepCard() {
      const id = flowIds[follow.i];
      const n = follow.i + 1;
      const total = flowIds.length;
      openCard('<b>' + escapeHtml(t('flow.step', { n, total })) + '</b> · ' + escapeHtml(t('kiosk.' + id + '.t')));
      ui.line.textContent = t('flow.' + id);
      const list = [];
      if (canInside(id)) list.push({ label: t('fw.lookInside'), onClick: () => openInside(id, stepCard) });
      if (follow.i > 0) list.push({ label: t('flow.back'), onClick: () => goStop(follow.i - 1) });
      if (n < total) list.push({ label: t('flow.next'), primary: true, onClick: () => goStop(follow.i + 1) });
      else list.push({ label: t('flow.finish'), primary: true, onClick: finishFollow });
      actions(list);
    }
    function finishFollow() {
      openCard('<b>' + escapeHtml(t('flow.doneTitle')) + '</b>');
      ui.line.textContent = t('flow.done.' + (isFab ? 'fab' : fac));
      const list = [];
      if (root.FabLearn) list.push({ label: t('flow.quiz'), primary: true, onClick: () => { endFollow(); openQuiz(); } });
      list.push({ label: t('fw.close'), primary: !root.FabLearn, onClick: endFollow });
      actions(list);
    }
    function openQuiz() {
      if (dialogOpen) closeDialog();
      if (zonesOpen) toggleZones(false);
      if (document.pointerLockElement) document.exitPointerLock();
      Object.keys(keys).forEach((k) => { keys[k] = false; });
      root.FabLearn.openQuiz(t, QUIZ_OF[fac] || 'fab');
    }
    ui.follow.onclick = () => { if (inside) return; if (follow) endFollow(); else startFollow(); };

    /* ================= look inside a tool ================= */
    let inside = null;
    const canInside = (id) => !!(root.FabInside && root.FabInside.has(id));
    function openInside(id, back) {
      if (dialogOpen) closeDialog();
      if (document.pointerLockElement) document.exitPointerLock();
      const built = root.FabInside.build(THREE, id);
      if (envTex) built.scene.environment = envTex;
      const cam = new THREE.PerspectiveCamera(50, camera.aspect, 0.05, 60);
      inside = Object.assign(built, { id, cam, back, az: 0.7, el: 0.38, dragAt: 0, labelEls: [], zoom: 1 });
      ui.el.classList.add('inside-open');
      ui.labels.classList.remove('hidden');
      ui.labels.innerHTML = '';
      inside.labelEls = inside.labels.map((l, i) => {
        const d = document.createElement('div');
        d.className = 'fw-label';
        d.innerHTML = '<i>' + (i + 1) + '</i>' + escapeHtml(t('in.' + id + '.' + l.key));
        ui.labels.appendChild(d);
        return d;
      });
      ui.inside.classList.remove('hidden');
      toggleMenu(false);
      ui.inside.querySelector('.fw-who').innerHTML = '<b>' + escapeHtml(t('in.' + id + '.t')) + '</b>';
      ui.inside.querySelector('.fw-in-text').textContent = t('in.' + id + '.d');
      ui.inside.querySelector('.fw-in-legend').innerHTML = inside.labels.map((l) => '<li>' + escapeHtml(t('in.' + id + '.' + l.key)) + '</li>').join('');
      ui.inside.querySelector('.fw-in-hint').textContent = touch ? t('in.dragTouch') : t('in.drag');
      const acts = ui.inside.querySelector('.fw-actions');
      acts.innerHTML = '';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn primary';
      b.textContent = t('in.back');
      b.addEventListener('click', () => closeInside());
      [['−', 1.2, t('in.zoomOut')], ['+', 1 / 1.2, t('in.zoomIn')]].forEach((z) => {
        const zb = document.createElement('button');
        zb.type = 'button';
        zb.className = 'btn ghost fw-zoom';
        zb.textContent = z[0];
        zb.setAttribute('aria-label', z[2]);
        zb.addEventListener('click', () => zoomInside(z[1]));
        acts.appendChild(zb);
      });
      acts.appendChild(b);
      b.focus();
    }
    function zoomInside(f) {
      if (!inside) return;
      inside.zoom = Math.max(0.45, Math.min(1.8, inside.zoom * f));
      inside.dragAt = performance.now();
    }
    ui.canvas.addEventListener('wheel', (e) => {
      if (!inside) return;
      e.preventDefault();
      zoomInside(Math.exp(e.deltaY * 0.0012));
    }, { passive: false });
    function closeInside(silent) {
      if (!inside) return;
      const back = inside.back;
      inside.scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      inside = null;
      ui.el.classList.remove('inside-open');
      ui.labels.classList.add('hidden');
      ui.labels.innerHTML = '';
      ui.inside.classList.add('hidden');
      if (!silent && back) back();
    }
    const tmpV = new THREE.Vector3();
    function renderInside(dt, time) {
      const I = inside;
      if (performance.now() - I.dragAt > 2500) I.az += dt * 0.18;
      // portrait phones: pull back so the whole tool fits, and frame it above the info panel
      const narrow = camera.aspect < 1;
      const r = I.radius * (narrow ? Math.min(2.3, 0.95 / camera.aspect) : 1) * I.zoom;
      I.cam.aspect = camera.aspect;
      I.cam.updateProjectionMatrix();
      I.cam.position.set(I.target.x + Math.sin(I.az) * Math.cos(I.el) * r, I.target.y + Math.sin(I.el) * r, I.target.z + Math.cos(I.az) * Math.cos(I.el) * r);
      tmpV.copy(I.target);
      if (narrow) tmpV.y -= r * 0.1;
      I.cam.lookAt(tmpV);
      I.update(dt, time);
      renderer.render(I.scene, I.cam);
      const w = ui.el.clientWidth;
      const h = ui.el.clientHeight;
      I.labels.forEach((l, i) => {
        tmpV.copy(l.pos).project(I.cam);
        const el = I.labelEls[i];
        if (tmpV.z > 1) { el.style.display = 'none'; return; }
        el.style.display = '';
        el.style.transform = 'translate(' + Math.round((tmpV.x * 0.5 + 0.5) * w) + 'px,' + Math.round((-tmpV.y * 0.5 + 0.5) * h) + 'px)';
      });
    }
    function statusCard(lines) {
      openCard('<b>' + escapeHtml(t('st.title', { q: ctx.quarter })) + '</b>');
      ui.line.innerHTML = lines.map((l) => '<span style="color:' + l.color + '">• ' + escapeHtml(l.text) + '</span>').join('<br>') +
        '<br><br><small>' + escapeHtml(t('st.explain.' + level)) + '</small>';
      actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
    }
    function introGuide() {
      openCard('<b>' + escapeHtml(t('fw.guideTitle')) + '</b>');
      ui.line.innerHTML = '<ul class="fw-guide">' + [1, 2, 3, 4, 5].map((i) => '<li>' + escapeHtml(t('fw.guide' + i)) + '</li>').join('') + '</ul>';
      actions([{ label: t('fw.guideGo'), primary: true, onClick: () => {
        try { localStorage.setItem('fabchain_fab_intro', '1'); } catch (e) { /* ignore */ }
        closeDialog();
      } }]);
    }

    function talk(n) {
      unfold(ui.dialog);
      n.talking = true;
      openCard('<b>' + escapeHtml(t('npc.' + n.id + '.name')) + '</b> · ' + escapeHtml(t('npc.' + n.id + '.role')));
      if (n.id === 'arjun') {
        ui.line.innerHTML = '<b>' + escapeHtml(t('npc.arjun.brief', { q: ctx.quarter })) + '</b><br>' +
          [ctx.bottleneck ? t('npc.arjun.bottleneck', { what: ctx.bottleneck }) : t('npc.arjun.noBottleneck'),
            ctx.crisisName ? t('npc.arjun.crisis', { name: ctx.crisisName }) : t('npc.arjun.calm'), ctx.tip]
            .filter(Boolean).map((s) => '• ' + escapeHtml(s)).join('<br>');
        actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
        return;
      }
      const hello = (n.id === 'mei' && ctx.yieldCrisis) ? t('npc.mei.crisis') : t('npc.' + n.id + '.hello');
      if (done.has(n.task)) {
        ui.line.textContent = hello + ' ' + t('fw.already');
        actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
        return;
      }
      ui.line.textContent = hello + ' ' + t('npc.' + n.id + '.ask');
      actions([{ label: t('fw.help_btn'), primary: true, onClick: () => runTask(n) }, { label: t('fw.later'), onClick: closeDialog }]);
    }
    function runTask(n) {
      if (n.task === 'align') return miniAlign();
      if (n.task === 'alarm') return miniAlarm();
      if (n.task === 'binmap') return miniBinmap();
      if (n.task === 'bond') return miniBond();
      if (n.task === 'hbm') return miniHbm();
      if (n.task === 'sort') return miniSort();
      if (n.task === 'probe') return miniProbe();
      if (n.task === 'qualKR' || n.task === 'qualUS') return miniSpc(n.task);
      if (n.task === 'maskDefect') return miniMaskDefect();
      if (n.task === 'pellicle') return miniPellicle();
      if (n.task === 'tsvStack') return miniStack();
      if (n.task === 'tsvCheck') return miniTsv();
      if (n.task === 'foup') {
        foupTask = true;
        hotFoup.visible = true;
        ui.line.textContent = t('npc.ken.go');
        actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
      }
      return null;
    }

    function miniAlign() {
      ui.line.textContent = t('mini.align.title');
      ui.mini.innerHTML = '<div class="mg-bar"><i class="mg-win"></i><i class="mg-mark"></i></div><div class="mg-stat"></div>';
      const mark = ui.mini.querySelector('.mg-mark');
      const win = ui.mini.querySelector('.mg-win');
      const stat = ui.mini.querySelector('.mg-stat');
      let hits = 0;
      let left = 5;
      let pos = 0;
      let dir = 1;
      let lo = 0.4;
      const w = 0.16;
      const placeWin = () => { lo = 0.15 + Math.random() * 0.6; win.style.left = (lo * 100) + '%'; win.style.width = (w * 100) + '%'; };
      placeWin();
      const render = () => { stat.textContent = t('mini.align.hits', { n: hits, a: left }); };
      render();
      let raf = 0;
      let last = performance.now();
      const tick = (now) => {
        const dt = (now - last) / 1000;
        last = now;
        pos += dir * dt * (0.75 + hits * 0.25);
        if (pos > 1) { pos = 1; dir = -1; }
        if (pos < 0) { pos = 0; dir = 1; }
        mark.style.left = (pos * 100) + '%';
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      actions([
        { label: t('mini.align.lock'), primary: true, onClick: () => {
          left--;
          if (pos >= lo && pos <= lo + w) { hits++; placeWin(); }
          render();
          if (hits >= 3) { cancelAnimationFrame(raf); ui.line.textContent = t('fw.doneThanks'); complete('align'); actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]); }
          else if (left <= 0) { cancelAnimationFrame(raf); ui.line.textContent = t('mini.align.fail'); actions([{ label: t('fw.retry'), primary: true, onClick: miniAlign }, { label: t('fw.close'), onClick: closeDialog }]); }
        } },
        { label: t('fw.later'), onClick: () => { cancelAnimationFrame(raf); closeDialog(); } }
      ]);
    }
    function miniAlarm() {
      const COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
      const seq = [];
      for (let i = 0; i < 4; i++) seq.push(Math.floor(Math.random() * 4));
      ui.line.textContent = t('mini.alarm.watch');
      ui.mini.innerHTML = '<div class="mg-pads">' + COLORS.map((c, i) => '<button type="button" class="mg-pad" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>').join('') + '</div>';
      const pads = Array.prototype.slice.call(ui.mini.querySelectorAll('.mg-pad'));
      pads.forEach((p, i) => { p.style.background = COLORS[i]; p.disabled = true; });
      actions([{ label: t('fw.later'), onClick: closeDialog }]);
      let k = 0;
      const showSeq = () => {
        if (k >= seq.length) { ui.line.textContent = t('mini.alarm.repeat'); pads.forEach((p) => { p.disabled = false; }); return; }
        const p = pads[seq[k]];
        p.classList.add('lit');
        setTimeout(() => { p.classList.remove('lit'); k++; setTimeout(showSeq, 220); }, 480);
      };
      setTimeout(showSeq, 500);
      let step = 0;
      pads.forEach((p) => p.addEventListener('click', () => {
        p.classList.add('lit');
        setTimeout(() => p.classList.remove('lit'), 160);
        if (Number(p.dataset.i) === seq[step]) {
          step++;
          if (step === seq.length) {
            alarmTool.sl.setState('run');
            ui.line.textContent = t('fw.doneThanks');
            complete('alarm');
            pads.forEach((q) => { q.disabled = true; });
            actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
          }
        } else {
          ui.line.textContent = t('mini.alarm.fail');
          pads.forEach((q) => { q.disabled = true; });
          actions([{ label: t('fw.retry'), primary: true, onClick: miniAlarm }, { label: t('fw.close'), onClick: closeDialog }]);
        }
      }));
    }
    function miniBinmap() {
      const PATTERNS = ['edge', 'center', 'scratch', 'random'];
      const answer = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
      ui.line.textContent = t('mini.bin.ask');
      ui.mini.innerHTML = '<canvas class="mg-map" width="180" height="180"></canvas>';
      drawBinMap(ui.mini.querySelector('canvas'), answer);
      const order = PATTERNS.slice().sort(() => Math.random() - 0.5);
      actions(order.map((p) => ({ label: t('mini.bin.' + p), onClick: () => {
        if (p === answer) { ui.line.textContent = t('mini.bin.right') + ' ' + t('mini.bin.why.' + answer); complete('binmap'); }
        else ui.line.textContent = t('mini.bin.wrong', { why: t('mini.bin.why.' + answer) });
        actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
      } })));
    }
    const done1 = (task) => {
      stopMini();
      ui.line.textContent = t('fw.doneThanks');
      complete(task);
      actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
    };
    const failRetry = (text, again) => {
      stopMini();
      ui.line.textContent = text;
      actions([{ label: t('fw.retry'), primary: true, onClick: again }, { label: t('fw.close'), onClick: closeDialog }]);
    };

    /** Bonding: nudge the die onto the interposer target before thermal drift moves it again. */
    function miniBond() {
      stopMini();
      const rnd = () => { let v = 0; while (!v) v = Math.round(Math.random() * 8 - 4); return v; };
      let dx = rnd();
      let dy = rnd();
      let left = 25;
      ui.line.textContent = t('mini.bond.title');
      ui.mini.innerHTML = '<canvas class="mg-map mg-sq" width="200" height="200"></canvas><div class="mg-stat"></div>';
      const c = ui.mini.querySelector('canvas');
      const stat = ui.mini.querySelector('.mg-stat');
      const draw = () => {
        const g = c.getContext('2d');
        g.fillStyle = '#0b1220'; g.fillRect(0, 0, 200, 200);
        g.strokeStyle = 'rgba(148,163,184,0.25)';
        for (let i = 10; i < 200; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 200); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(200, i); g.stroke(); }
        g.strokeStyle = '#34d399'; g.lineWidth = 2;
        g.strokeRect(70, 70, 60, 60);
        g.beginPath(); g.moveTo(100, 60); g.lineTo(100, 140); g.moveTo(60, 100); g.lineTo(140, 100); g.stroke();
        const ok = dx === 0 && dy === 0;
        g.fillStyle = ok ? 'rgba(52,211,153,0.35)' : 'rgba(249,115,22,0.35)';
        g.strokeStyle = ok ? '#34d399' : '#f97316';
        g.fillRect(70 + dx * 12, 70 + dy * 12, 60, 60);
        g.strokeRect(70 + dx * 12, 70 + dy * 12, 60, 60);
        stat.textContent = t('mini.bond.stat', { e: (Math.hypot(dx, dy) * 0.5).toFixed(1), s: left });
      };
      draw();
      const nudge = (x, y) => { dx += x; dy += y; draw(); };
      const timer = setInterval(() => {
        left--;
        if (left % 4 === 0) { if (Math.random() < 0.5) dx += Math.random() < 0.5 ? -1 : 1; else dy += Math.random() < 0.5 ? -1 : 1; }
        draw();
        if (left <= 0) failRetry(t('mini.bond.timeout'), miniBond);
      }, 1000);
      miniCleanup = () => clearInterval(timer);
      actions([
        { label: '◀', onClick: () => nudge(-1, 0) }, { label: '▲', onClick: () => nudge(0, -1) },
        { label: '▼', onClick: () => nudge(0, 1) }, { label: '▶', onClick: () => nudge(1, 0) },
        { label: t('mini.bond.go'), primary: true, onClick: () => {
          if (dx === 0 && dy === 0) done1('bond');
          else failRetry(t('mini.bond.fail', { e: (Math.hypot(dx, dy) * 0.5).toFixed(1) }), miniBond);
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    /** HBM dry cabinets: flag every cabinet above the humidity spec. */
    function miniHbm() {
      const vals = [];
      const nBad = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < 9; i++) vals.push(+(1.4 + Math.random() * 3.4).toFixed(1));
      const bad = new Set();
      while (bad.size < nBad) bad.add(Math.floor(Math.random() * 9));
      bad.forEach((i) => { vals[i] = +(5.3 + Math.random() * 3.5).toFixed(1); });
      const flagged = new Set();
      ui.line.textContent = t('mini.hbm.title');
      ui.mini.innerHTML = '<div class="mg-grid">' + vals.map((v, i) => '<button type="button" class="mg-cell" data-i="' + i + '"><b>#' + (i + 1) + '</b><span>' + v.toFixed(1) + '% RH</span></button>').join('') + '</div>';
      Array.prototype.forEach.call(ui.mini.querySelectorAll('.mg-cell'), (b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        if (flagged.has(i)) flagged.delete(i); else flagged.add(i);
        b.classList.toggle('flag', flagged.has(i));
      }));
      actions([
        { label: t('mini.hbm.go'), primary: true, onClick: () => {
          const ok = flagged.size === bad.size && Array.from(bad).every((i) => flagged.has(i));
          if (ok) done1('hbm');
          else failRetry(t('mini.hbm.fail', { list: Array.from(bad).map((i) => '#' + (i + 1)).sort().join(', ') }), miniHbm);
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    /** Final test: sort six chips into PASS / FAIL against the datasheet limits. */
    function miniSort() {
      const chips = [];
      const nFail = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < 6; i++) chips.push({ f: +(2.05 + Math.random() * 0.4).toFixed(2), l: Math.round(12 + Math.random() * 16) });
      const fails = new Set();
      while (fails.size < nFail) fails.add(Math.floor(Math.random() * 6));
      fails.forEach((i) => { if (Math.random() < 0.5) chips[i].f = +(1.78 + Math.random() * 0.2).toFixed(2); else chips[i].l = Math.round(31 + Math.random() * 14); });
      const pick = chips.map(() => null);
      ui.line.textContent = t('mini.sort.title');
      ui.mini.innerHTML = '<div class="mg-rows">' + chips.map((c, i) => '<div class="mg-row"><span>' + escapeHtml(t('mini.sort.chip', { n: i + 1, f: c.f.toFixed(2), l: c.l })) +
        '</span><button type="button" class="btn small mg-bin" data-i="' + i + '">?</button></div>').join('') + '</div>';
      Array.prototype.forEach.call(ui.mini.querySelectorAll('.mg-bin'), (b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        pick[i] = pick[i] === 'pass' ? 'fail' : 'pass';
        b.textContent = pick[i] === 'pass' ? 'PASS' : 'FAIL';
        b.classList.toggle('pass', pick[i] === 'pass');
        b.classList.toggle('fail', pick[i] === 'fail');
      }));
      actions([
        { label: t('mini.sort.go'), primary: true, onClick: () => {
          const wrong = chips.map((c, i) => ((c.f < 2 || c.l > 30) ? 'fail' : 'pass') !== pick[i] ? i + 1 : 0).filter(Boolean);
          if (!wrong.length) done1('sort');
          else failRetry(t('mini.sort.fail', { list: wrong.join(', ') }), miniSort);
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    /** Probe card change: click the five steps in the right order. */
    function miniProbe() {
      const order = [1, 2, 3, 4, 5];
      const shown = order.slice().sort(() => Math.random() - 0.5);
      let next = 1;
      ui.line.textContent = t('mini.probe.title');
      ui.mini.innerHTML = '<div class="mg-steps">' + shown.map((k) => '<button type="button" class="btn ghost mg-step" data-k="' + k + '">' + escapeHtml(t('mini.probe.s' + k)) + '</button>').join('') + '</div>';
      Array.prototype.forEach.call(ui.mini.querySelectorAll('.mg-step'), (b) => b.addEventListener('click', () => {
        const k = Number(b.dataset.k);
        if (k === next) {
          b.disabled = true;
          b.classList.add('ok');
          b.textContent = next + '. ' + b.textContent;
          next++;
          if (next > 5) done1('probe');
        } else {
          failRetry(t('mini.probe.fail', { step: t('mini.probe.s' + next) }), miniProbe);
        }
      }));
      actions([{ label: t('fw.later'), onClick: closeDialog }]);
    }

    /** New-fab tool qualification: read an SPC control chart. */
    /** New-fab tool qualification: read an SPC control chart (Western Electric rules, three levels). */
    function miniSpc(task, level) {
      const L = root.FabLearn;
      if (!level) {
        ui.line.textContent = t('spc.pick');
        ui.mini.innerHTML = '';
        actions(Object.keys(L.spc.LEVELS).map((lv) => ({ label: t('spc.level.' + lv), primary: lv === 'basic', onClick: () => miniSpc(task, lv) }))
          .concat([{ label: t('fw.later'), onClick: closeDialog }]));
        return;
      }
      const c = L.spc.make(level);
      ui.line.textContent = t('mini.spc.ask') + ' ' + t('spc.levelHelp.' + level);
      ui.mini.innerHTML = '<canvas class="mg-chart" width="300" height="160"></canvas>';
      L.spc.draw(ui.mini.querySelector('canvas'), c.pts, level);
      actions(c.options.map((k) => ({ label: t('mini.spc.' + k), onClick: () => {
        if (k === c.kind) { ui.line.textContent = t('mini.bin.right') + ' ' + t('mini.spc.why.' + c.kind); complete(task); }
        else ui.line.textContent = t('mini.bin.wrong', { why: t('mini.spc.why.' + c.kind) });
        const next = [{ label: t('fw.close'), primary: true, onClick: closeDialog }];
        if (k !== c.kind) next.unshift({ label: t('fw.retry'), onClick: () => miniSpc(task, level) });
        actions(next);
      } })));
    }


    /** Mask inspection: die-to-die comparison, tap where the right die differs from the left. */
    function miniMaskDefect() {
      const N = 6;
      const ref = [];
      for (let i = 0; i < N * N; i++) ref.push(Math.random() < 0.45);
      const test = ref.slice();
      const diff = new Set();
      while (diff.size < 3) diff.add(Math.floor(Math.random() * N * N));
      diff.forEach((i) => { test[i] = !test[i]; });
      const picked = new Set();
      ui.line.textContent = t('mini.maskDefect.title');
      const grid = (cells, clickable) => '<div class="mg-die' + (clickable ? ' click' : '') + '">' + cells.map((on, i) =>
        (clickable ? '<button type="button" data-i="' + i + '"' : '<span') + ' class="mg-px' + (on ? ' on' : '') + '">' + (clickable ? '</button>' : '</span>')).join('') + '</div>';
      ui.mini.innerHTML = '<div class="mg-d2d"><div><small>' + escapeHtml(t('mini.maskDefect.ref')) + '</small>' + grid(ref, false) + '</div><div><small>' + escapeHtml(t('mini.maskDefect.test')) + '</small>' + grid(test, true) + '</div></div>';
      Array.prototype.forEach.call(ui.mini.querySelectorAll('.mg-die.click button'), (b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        if (picked.has(i)) picked.delete(i); else picked.add(i);
        b.classList.toggle('flag', picked.has(i));
      }));
      actions([
        { label: t('mini.maskDefect.go'), primary: true, onClick: () => {
          const ok = picked.size === diff.size && Array.from(diff).every((i) => picked.has(i));
          if (ok) done1('maskDefect');
          else {
            Array.prototype.forEach.call(ui.mini.querySelectorAll('.mg-die.click button'), (b) => { if (diff.has(Number(b.dataset.i))) b.classList.add('truth'); });
            failRetry(t('mini.maskDefect.fail'), miniMaskDefect);
          }
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    /** Pellicle mounting: tap every particle off the mask before time runs out, then mount. */
    function miniPellicle() {
      stopMini();
      const TOTAL = 8;
      let shown = 0;
      let left = 12;
      ui.line.textContent = t('mini.pellicle.title');
      ui.mini.innerHTML = '<div class="mg-mask"></div><div class="mg-stat"></div>';
      const area = ui.mini.querySelector('.mg-mask');
      const stat = ui.mini.querySelector('.mg-stat');
      const render = () => { stat.textContent = t('mini.pellicle.stat', { n: area.querySelectorAll('.mg-dust').length, s: left }); };
      const spawn = () => {
        if (shown >= TOTAL) return;
        shown++;
        const d = document.createElement('button');
        d.type = 'button';
        d.className = 'mg-dust';
        d.setAttribute('aria-label', t('mini.pellicle.dust'));
        d.style.left = (8 + Math.random() * 80) + '%';
        d.style.top = (10 + Math.random() * 75) + '%';
        d.addEventListener('click', () => { d.remove(); render(); });
        area.appendChild(d);
        render();
      };
      spawn();
      const sp = setInterval(spawn, 700);
      const tm = setInterval(() => {
        left--;
        render();
        if (left <= 0) failRetry(t('mini.pellicle.timeout'), miniPellicle);
      }, 1000);
      miniCleanup = () => { clearInterval(sp); clearInterval(tm); };
      actions([
        { label: t('mini.pellicle.go'), primary: true, onClick: () => {
          if (shown < TOTAL || area.querySelectorAll('.mg-dust').length) failRetry(t('mini.pellicle.dirty'), miniPellicle);
          else done1('pellicle');
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
      render();
    }

    /** HBM stacking: drop 8 sliding dies onto the stack; alignment error must stay small. */
    function miniStack() {
      stopMini();
      const MAXOFF = 16;
      const placed = [];
      let x = 0;
      let dir = 1;
      let speed = 70;
      ui.line.textContent = t('mini.stack.title');
      ui.mini.innerHTML = '<div class="mg-stackwrap"><div class="mg-stackbox"><div class="mg-base"></div><div class="mg-slider"></div></div></div><div class="mg-stat"></div>';
      const boxEl = ui.mini.querySelector('.mg-stackbox');
      const slider = ui.mini.querySelector('.mg-slider');
      const stat = ui.mini.querySelector('.mg-stat');
      const render = () => {
        slider.style.transform = 'translateX(' + x + 'px)';
        slider.style.bottom = (16 + placed.length * 12) + 'px';
        stat.textContent = t('mini.stack.stat', { n: placed.length, err: placed.length ? Math.max.apply(null, placed.map(Math.abs)).toFixed(0) : 0 });
      };
      let last = performance.now();
      let raf = 0;
      const tick = (now) => {
        const dt = (now - last) / 1000;
        last = now;
        x += dir * speed * dt;
        if (x > 40) { x = 40; dir = -1; }
        if (x < -40) { x = -40; dir = 1; }
        render();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      miniCleanup = () => cancelAnimationFrame(raf);
      render();
      actions([
        { label: t('mini.stack.go'), primary: true, onClick: () => {
          const off = Math.round(x);
          placed.push(off);
          const d = document.createElement('div');
          d.className = 'mg-die-layer' + (Math.abs(off) > MAXOFF ? ' bad' : '');
          d.style.transform = 'translateX(' + off + 'px)';
          d.style.bottom = (16 + (placed.length - 1) * 12) + 'px';
          boxEl.appendChild(d);
          speed += 14;
          render();
          if (Math.abs(off) > MAXOFF) failRetry(t('mini.stack.fail', { n: placed.length }), miniStack);
          else if (placed.length >= 8) done1('tsvStack');
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    /** TSV test: flag every stack whose TSV resistance or thermal rise is out of spec. */
    function miniTsv() {
      const rows = [];
      const bad = new Set();
      const nBad = 2 + Math.floor(Math.random() * 2);
      while (bad.size < nBad) bad.add(Math.floor(Math.random() * 8));
      for (let i = 0; i < 8; i++) {
        let r = Math.round(28 + Math.random() * 14);
        let h = +(3 + Math.random() * 4.5).toFixed(1);
        if (bad.has(i)) { if (Math.random() < 0.5) r = Math.round(47 + Math.random() * 20); else h = +(8.4 + Math.random() * 4).toFixed(1); }
        rows.push({ r, h });
      }
      const flagged = new Set();
      ui.line.textContent = t('mini.tsv.title');
      ui.mini.innerHTML = '<div class="mg-grid mg-grid4">' + rows.map((x, i) => '<button type="button" class="mg-cell" data-i="' + i + '"><b>HBM ' + (i + 1) + '</b><span>' + x.r + ' mΩ</span><span>+' + x.h + ' °C</span></button>').join('') + '</div>';
      Array.prototype.forEach.call(ui.mini.querySelectorAll('.mg-cell'), (b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        if (flagged.has(i)) flagged.delete(i); else flagged.add(i);
        b.classList.toggle('flag', flagged.has(i));
      }));
      actions([
        { label: t('mini.tsv.go'), primary: true, onClick: () => {
          const truth = new Set(rows.map((x, i) => (x.r > 45 || x.h > 8 ? i : -1)).filter((i) => i >= 0));
          const ok = flagged.size === truth.size && Array.from(truth).every((i) => flagged.has(i));
          if (ok) done1('tsvCheck');
          else failRetry(t('mini.tsv.fail', { list: Array.from(truth).map((i) => 'HBM ' + (i + 1)).join(', ') }), miniTsv);
        } },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    function drawBinMap(c, pattern) {
      const g = c.getContext('2d');
      const R = 84;
      const cx = 90;
      const cy = 90;
      g.fillStyle = '#0b1220'; g.fillRect(0, 0, 180, 180);
      g.fillStyle = '#334155'; g.beginPath(); g.arc(cx, cy, R + 3, 0, Math.PI * 2); g.fill();
      const s = 10;
      for (let y = cy - R; y < cy + R; y += s) {
        for (let x = cx - R; x < cx + R; x += s) {
          const mx = x + s / 2 - cx;
          const my = y + s / 2 - cy;
          const r = Math.hypot(mx, my);
          if (r > R - 4) continue;
          let bad = Math.random() < 0.05;
          if (pattern === 'edge') bad = r > R - 20 ? Math.random() < 0.8 : Math.random() < 0.04;
          if (pattern === 'center') bad = r < 30 ? Math.random() < 0.85 : Math.random() < 0.04;
          if (pattern === 'scratch') bad = Math.abs(my - mx * 0.55 + 10) < 7 ? Math.random() < 0.9 : Math.random() < 0.03;
          if (pattern === 'random') bad = Math.random() < 0.22;
          g.fillStyle = bad ? '#f43f5e' : '#34d399';
          g.globalAlpha = bad ? 0.95 : 0.55;
          g.fillRect(x + 1, y + 1, s - 2, s - 2);
        }
      }
      g.globalAlpha = 1;
      g.fillStyle = '#0b1220'; g.beginPath(); g.arc(cx, cy + R + 1, 4, 0, Math.PI * 2); g.fill();
    }

    /* ================= loop ================= */
    const clock = new THREE.Clock();
    let raf = 0;
    let closed = false;
    function resize() {
      const w = ui.el.clientWidth;
      const h = ui.el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    root.addEventListener('resize', resize);
    applyQuality();
    flash(t('fac.' + fac + '.welcome'));
    // first visit ever: say once that every facility hides a few problems to find
    let seenPatrolTip = '1';
    try { seenPatrolTip = localStorage.getItem('fabchain_hint_patrol'); localStorage.setItem('fabchain_hint_patrol', '1'); } catch (e) { /* storage unavailable */ }
    if (seenPatrolTip !== '1') setTimeout(() => { if (!closed) flash(t('hint.patrol3d'), 7000); }, spBeacon ? 4400 : 3400);
    let introSeen = false;
    try { introSeen = localStorage.getItem('fabchain_fab_intro') === '1'; } catch (e) { /* storage unavailable */ }
    if (isTW && !introSeen) introGuide();

    function frame() {
      if (closed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const time = clock.elapsedTime;
      if (follow && follow.moving) stepFollow(dt);
      if (!dialogOpen && !zonesOpen && !follow && !inside) {
        let mx = 0;
        let mz = 0;
        if (keys.KeyW || keys.ArrowUp) mz -= 1;
        if (keys.KeyS || keys.ArrowDown) mz += 1;
        if (keys.KeyA || keys.ArrowLeft) mx -= 1;
        if (keys.KeyD || keys.ArrowRight) mx += 1;
        mx += joy.x;
        mz += joy.y;
        const len = Math.hypot(mx, mz);
        if (len > 0.08) {
          const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.92 ? 1.7 : 1;
          const sp = player.speed * run * dt / Math.max(1, len);
          const sin = Math.sin(player.yaw);
          const cos = Math.cos(player.yaw);
          const dx = (mx * cos + mz * sin) * sp;
          const dz = (-mx * sin + mz * cos) * sp;
          if (!blocked(player.x + dx, player.z)) player.x += dx;
          if (!blocked(player.x, player.z + dz)) player.z += dz;
        }
      }
      const walking = keys.KeyW || keys.KeyS || keys.ArrowUp || keys.ArrowDown || Math.abs(joy.y) > 0.1 || Math.abs(joy.x) > 0.1;
      camera.position.set(player.x + (shake ? (Math.random() - 0.5) * shake : 0), 1.62 + (walking ? Math.sin(time * 7) * 0.015 : 0) + (shake ? (Math.random() - 0.5) * shake : 0), player.z);
      camera.rotation.set(player.pitch, player.yaw, 0);

      updaters.forEach((u) => u(dt, time));
      if (alarmTool && !done.has('alarm')) alarmTool.sl.red.material.emissiveIntensity = Math.sin(time * 8) > 0 ? 1.5 : 0.1;
      if (portTarget && (carrying || foupTask)) portTarget.material.opacity = 0.35 + Math.sin(time * 5) * 0.2;
      if (hotFoup && foupTask && !carrying) hotFoup.rotation.y += dt * 1.2;

      npcs.forEach((n) => {
        let moving = false;
        if (n.talking) n.g.rotation.y = Math.atan2(player.x - n.g.position.x, player.z - n.g.position.z);
        else if (n.pause > 0) n.pause -= dt;
        else {
          const w = n.path[n.wp];
          const dx = w[0] - n.g.position.x;
          const dz = w[1] - n.g.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.08) { n.wp = (n.wp + 1) % n.path.length; n.pause = 1.5 + Math.random() * 3; }
          else {
            const step = Math.min(d, 0.85 * dt);
            n.g.position.x += dx / d * step;
            n.g.position.z += dz / d * step;
            n.g.rotation.y = Math.atan2(dx, dz);
            moving = true;
          }
        }
        const sw = moving ? Math.sin(time * 6 + n.phase) * 0.45 : 0;
        n.legL.rotation.x = sw;
        n.legR.rotation.x = -sw;
        // people carrying something keep their arms forward
        const ab = n.look && n.look.carry ? -0.9 : 0;
        const as = n.look && n.look.carry ? 0.15 : 0.7;
        n.armL.rotation.x = ab - sw * as;
        n.armR.rotation.x = ab + sw * as;
        n.g.position.y = moving ? Math.abs(Math.sin(time * 6 + n.phase)) * 0.025 : 0;
      });

      showPrompt();
      if (sun.castShadow) {
        sun.position.set(camera.position.x + 4, 12, camera.position.z + 6);
        sun.target.position.set(camera.position.x, 0, camera.position.z);
      }
      if (inside) renderInside(dt, time);
      else renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    root.FabWalk.debug = {
      facility: fac,
      zones: () => zones.map((z) => z.id),
      player: () => ({ x: player.x, z: player.z, yaw: player.yaw }),
      teleport: (x, z, yaw) => { player.x = x; player.z = z; if (yaw != null) player.yaw = yaw; showPrompt(); return ui.prompt.classList.contains('hidden') ? '' : ui.prompt.textContent; },
      npcs: () => npcs.filter((n) => n.id).map((n) => ({ id: n.id, x: +n.g.position.x.toFixed(2), z: +n.g.position.z.toFixed(2) })),
      blocked: (x, z) => blocked(x, z),
      interact: () => interact(),
      tasks: () => facTasks.slice(),
      flow: () => flowIds.slice(),
      follow: (i) => { if (!follow) startFollow(); if (i != null) goStop(i); return !!follow; },
      followState: () => (follow ? { i: follow.i, moving: follow.moving } : null),
      inside: (id) => { if (id) openInside(id, null); return inside ? inside.id : null; },
      level: () => level,
      flags: () => ({ dialogOpen, zonesOpen, follow: !!follow, inside: !!inside, target: target ? target.label() : null }),
      patrol: () => interactables.filter((it) => it.patrolId).map((it) => ({ id: it.patrolId, kind: it.patrolKind, x: +it.x.toFixed(2), z: +it.z.toFixed(2), found: done.has(it.patrolId) })),
      docks: () => interactables.filter((it) => it.dock).map((it) => ({ x: it.x, z: it.z, label: it.label() })),
      surprise: () => (spBeacon ? { done: spBeacon.done, kind: spBeacon.tool.kind, x: spBeacon.beacon.position.x, z: spBeacon.beacon.position.z } : null),
      gfx: () => ({ quality, shadows: renderer.shadowMap.enabled, sunShadow: sun.castShadow, env: !!envTex }),
      idle: () => tools.filter((x) => x.g.userData.idle).map((x) => x.kind),
      stats: () => ({ meshes: (() => { let c = 0; scene.traverse((o) => { if (o.isMesh) c++; }); return c; })(), updaters: updaters.length, kiosks: interactables.filter((i) => !i.npc && !i.when).length })
    };

    goNext = (target) => close(target);
    function close(toChooser) {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      root.removeEventListener('keydown', kd);
      root.removeEventListener('keyup', ku);
      root.removeEventListener('mousemove', onMouseMove);
      root.removeEventListener('mouseup', onMouseUp);
      root.removeEventListener('resize', resize);
      if (document.pointerLockElement) document.exitPointerLock();
      closeInside(true);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
      renderer.dispose();
      ui.el.remove();
      document.body.classList.remove('fw-open');
      const doneList = Array.from(done);
      if (toChooser === true || typeof toChooser === 'string') {
        open(Object.assign({}, opts, { done: doneList, autoEnter: typeof toChooser === 'string' ? toChooser : null }));
        return;
      }
      if (opts.onClose) opts.onClose(doneList);
    }
  }

  root.FabWalk = { open, TASKS, TASKS_BY_FAC, BONUS, FACILITIES, FLOW, THREE_URL };
})(typeof self !== 'undefined' ? self : this);
