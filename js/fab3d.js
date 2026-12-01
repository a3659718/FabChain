/*
 * FabChain fab walk — a first-person 3D cleanroom built with three.js (loaded on demand
 * from cdnjs). The player walks the Taiwan fab, talks to operators in bunny suits and
 * coworks on short tasks that grant one-quarter bonuses through the onBonus callback.
 *
 * FabWalk.open({ t, context, done, onBonus, onClose })
 *   context: { quarter, euv, duv, yieldCrisis, crisisName, bottleneck, tip }
 *   done:    task ids already completed this quarter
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

  const TASKS = ['align', 'alarm', 'foup', 'binmap'];
  const BONUS = { align: ['yield', 0.02], alarm: ['capacity', 0.04], foup: ['cowos', 0.05], binmap: ['yield', 0.015] };
  const isTouch = () => ('ontouchstart' in root) || navigator.maxTouchPoints > 0;

  function open(opts) {
    const t = opts.t;
    const ctx = opts.context;
    const done = new Set(opts.done || []);
    const ui = buildOverlay(t);
    ui.loading.textContent = t('fw.loading');
    loadThree().then((THREE) => start(THREE, ui, opts, t, ctx, done)).catch(() => {
      ui.loading.textContent = t('fw.loadFail');
      ui.loading.classList.add('bad');
    });
  }

  /* ---------- DOM overlay ---------- */
  function buildOverlay(t) {
    const el = document.createElement('div');
    el.id = 'fabwalk';
    el.className = 'fabwalk';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', t('fw.titleShort'));
    el.innerHTML =
      '<canvas class="fw-canvas"></canvas>' +
      '<div class="fw-top"><b class="fw-title"></b><span class="fw-tasks"></span><button type="button" class="btn small fw-q"></button><button type="button" class="btn small fw-exit"></button></div>' +
      '<div class="fw-loading"></div>' +
      '<div class="fw-cross" aria-hidden="true"></div>' +
      '<div class="fw-prompt hidden"></div>' +
      '<div class="fw-toast hidden"></div>' +
      '<div class="fw-dialog hidden"><div class="fw-who"></div><p class="fw-line"></p><div class="fw-mini"></div><div class="fw-actions"></div></div>' +
      '<div class="fw-help"></div>' +
      '<div class="fw-joy hidden"><div class="fw-knob"></div></div>' +
      '<button type="button" class="fw-use hidden"></button>';
    document.body.appendChild(el);
    document.body.classList.add('fw-open');
    const q = (s) => el.querySelector(s);
    return {
      el, canvas: q('.fw-canvas'), title: q('.fw-title'), tasks: q('.fw-tasks'), exit: q('.fw-exit'), guide: q('.fw-q'), loading: q('.fw-loading'),
      prompt: q('.fw-prompt'), toast: q('.fw-toast'), dialog: q('.fw-dialog'), who: q('.fw-who'), line: q('.fw-line'),
      mini: q('.fw-mini'), actions: q('.fw-actions'), help: q('.fw-help'), joy: q('.fw-joy'), knob: q('.fw-knob'), use: q('.fw-use')
    };
  }

  /* ---------- canvas textures ---------- */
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
      g.fillStyle = fg; g.font = 'bold 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + 2);
    });
  }

  /* ---------- the scene ---------- */
  function start(THREE, ui, opts, t, ctx, done) {
    ui.loading.classList.add('hidden');
    ui.title.textContent = t('fw.title', { q: ctx.quarter });
    ui.exit.textContent = t('fw.exit');
    ui.guide.textContent = t('fw.guideBtn');
    ui.use.textContent = t('fw.use');
    ui.help.textContent = isTouch() ? t('fw.helpTouch') : t('fw.help');

    const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc4cfdb);
    scene.fog = new THREE.Fog(0xc4cfdb, 12, 44);
    const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
    camera.rotation.order = 'YXZ';

    scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8a9c, 0.7));
    const sun = new THREE.DirectionalLight(0xffffff, 0.35);
    sun.position.set(4, 10, 6);
    scene.add(sun);
    const yellow = new THREE.PointLight(0xffc94d, 1.4, 22, 1.6);
    yellow.position.set(0, 3.6, -23);
    scene.add(yellow);

    const M = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, extra || {}));
    const MAT = {
      white: M(0xe9eef4), white2: M(0xd3dbe5), grey: M(0x8b97a8), dark: M(0x2a3446), metal: M(0xb8c2cf, { metalness: 0.6, roughness: 0.3 }),
      orange: M(0xf97316), blue: M(0x3b82f6), glass: M(0x1b3150, { roughness: 0.15, metalness: 0.2, emissive: 0x0a1a33 }),
      purple: M(0x2a1040, { emissive: 0xb026ff, emissiveIntensity: 0.9 }), foup: M(0xcfd6df, { roughness: 0.35 }),
      floorLine: M(0xfacc15, { emissive: 0x3a2f00 }), cyanGlow: M(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 0.8, transparent: true, opacity: 0.55 })
    };
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
    const cyl = (r, h, mat, seg, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 20), mat); m.position.set(x || 0, y || 0, z || 0); return m; };

    // room: raised floor, walls, ceiling with fan-filter units (yellow over litho)
    const ROOM = { x0: -13.5, x1: 13.5, z0: -30, z1: 6, h: 4.3 };
    const floorTex = canvasTex(THREE, 256, 256, (g, w, h) => {
      g.fillStyle = '#b7c1cd'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#94a0b0'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
      g.fillStyle = '#a2adbb';
      for (let y = 20; y < h; y += 22) for (let x = 20; x < w; x += 22) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill(); }
    });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set((ROOM.x1 - ROOM.x0) / 0.6, (ROOM.z1 - ROOM.z0) / 0.6);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, (ROOM.z0 + ROOM.z1) / 2);
    scene.add(floor);
    [-3.3, 3.3].forEach((x) => scene.add(box(0.12, 0.01, ROOM.z1 - ROOM.z0 - 1, MAT.floorLine, x, 0.006, (ROOM.z0 + ROOM.z1) / 2)));
    const wallMat = M(0xdfe5ec);
    scene.add(box(ROOM.x1 - ROOM.x0, ROOM.h, 0.2, wallMat, 0, ROOM.h / 2, ROOM.z0));
    scene.add(box(ROOM.x1 - ROOM.x0, ROOM.h, 0.2, wallMat, 0, ROOM.h / 2, ROOM.z1));
    scene.add(box(0.2, ROOM.h, ROOM.z1 - ROOM.z0, wallMat, ROOM.x0, ROOM.h / 2, (ROOM.z0 + ROOM.z1) / 2));
    scene.add(box(0.2, ROOM.h, ROOM.z1 - ROOM.z0, wallMat, ROOM.x1, ROOM.h / 2, (ROOM.z0 + ROOM.z1) / 2));
    const ffuWhite = M(0xf4f7fb, { emissive: 0xeef3fa, emissiveIntensity: 0.3 });
    const ffuYellow = M(0xffd86b, { emissive: 0xffbf3a, emissiveIntensity: 0.55 });
    for (let z = ROOM.z0 + 1; z < ROOM.z1; z += 2) {
      for (let x = ROOM.x0 + 1.5; x < ROOM.x1; x += 2.4) {
        scene.add(box(1.9, 0.04, 1.6, z < -15.5 ? ffuYellow : ffuWhite, x, ROOM.h - 0.02, z));
      }
    }

    const colliders = [];
    const addCollider = (obj, pad) => {
      obj.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(obj);
      colliders.push({ x0: b.min.x - (pad || 0), x1: b.max.x + (pad || 0), z0: b.min.z - (pad || 0), z1: b.max.z + (pad || 0) });
    };

    function sign(text, x, z, ry, bg, fg) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.52), new THREE.MeshBasicMaterial({ map: signTex(THREE, text, bg || '#0f172a', fg || '#e2e8f0') }));
      m.position.set(x, 3.25, z);
      m.rotation.y = ry || 0;
      scene.add(m);
    }

    function stackLight(parent, x, y, z, state) {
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
      setState(state);
      return { setState, red: lights.red };
    }

    function loadPorts(g, n, w, z, foups) {
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * (w / n);
        g.add(box(0.5, 0.9, 0.45, MAT.white2, x, 0.45, z));
        if (foups[i]) {
          const f = box(0.42, 0.36, 0.38, MAT.foup, x, 1.08, z);
          g.add(f);
          g.add(box(0.36, 0.04, 0.02, MAT.grey, x, 1.27, z));
        }
      }
    }

    // --- tool builders: front faces local +z ---
    function euvTool() {
      const g = new THREE.Group();
      g.add(box(3.2, 2.5, 4.0, MAT.white, 0, 1.25, 0));
      g.add(box(3.22, 0.16, 4.02, MAT.orange, 0, 1.15, 0));
      g.add(box(1.6, 1.0, 1.6, MAT.white, -0.2, 3.0, -0.6));
      const win = box(1.4, 0.7, 0.02, MAT.glass, -0.5, 1.75, 2.01);
      g.add(win);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), MAT.purple);
      glow.position.set(-0.5, 1.72, 1.98);
      g.add(glow);
      g.add(box(1.0, 1.6, 1.4, MAT.white2, 0, 0.8, -2.7));
      g.add(box(0.7, 0.4, 0.02, M(0x04121b, { emissive: 0x0b3a2a }), 0.9, 1.8, 2.01));
      loadPorts(g, 2, 1.4, 2.35, [true, false]);
      const sl = stackLight(g, 1.45, 2.5, 1.7, 'run');
      return { g, glow, sl };
    }
    function duvTool() {
      const g = new THREE.Group();
      g.add(box(2.4, 2.2, 3.0, MAT.white, 0, 1.1, 0));
      g.add(box(2.42, 0.14, 3.02, MAT.blue, 0, 1.0, 0));
      g.add(cyl(0.38, 1.0, MAT.metal, 24, -0.2, 2.7, -0.3));
      g.add(box(1.1, 0.6, 0.02, MAT.glass, -0.3, 1.6, 1.51));
      g.add(box(0.9, 1.2, 1.0, MAT.dark, 0.7, 0.6, -2.0));
      loadPorts(g, 2, 1.2, 1.85, [false, true]);
      const sl = stackLight(g, 1.05, 2.2, 1.2, 'run');
      return { g, sl };
    }
    function clusterTool(label, state) {
      const g = new THREE.Group();
      g.add(box(2.6, 0.2, 3.4, MAT.grey, 0, 0.1, 0));
      g.add(cyl(0.85, 0.9, MAT.white2, 6, 0, 0.75, -0.4));
      [[-1.0, -0.6], [1.0, -0.6], [-0.7, -1.5], [0.7, -1.5]].forEach((p) => {
        g.add(cyl(0.42, 1.3, MAT.white, 20, p[0], 0.85, p[1]));
        g.add(cyl(0.44, 0.08, MAT.grey, 20, p[0], 1.52, p[1]));
      });
      g.add(box(2.4, 1.7, 0.8, MAT.white, 0, 0.85, 0.9));
      g.add(box(0.6, 0.35, 0.02, M(0x04121b, { emissive: 0x0b2a3a }), 0.75, 1.45, 1.31));
      loadPorts(g, 3, 2.2, 1.55, [true, false, true]);
      const sl = stackLight(g, 1.05, 1.7, 1.0, state);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshBasicMaterial({ map: signTex(THREE, label, '#1e293b', '#e2e8f0') }));
      tag.position.set(-0.4, 1.5, 1.31);
      g.add(tag);
      return { g, sl };
    }
    function metroTool() {
      const g = new THREE.Group();
      g.add(box(1.8, 1.6, 1.8, MAT.white, 0, 0.8, 0));
      g.add(box(0.9, 0.55, 0.02, M(0x04121b, { emissive: 0x123d2a }), 0, 1.25, 0.91));
      loadPorts(g, 1, 0.6, 1.15, [true]);
      stackLight(g, 0.75, 1.6, 0.6, 'run');
      return { g };
    }
    function place(tool, x, z, side) {
      tool.g.position.set(x, 0, z);
      tool.g.rotation.y = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
      scene.add(tool.g);
      addCollider(tool.g, 0.05);
      return tool;
    }
    function reserved(x, z, w, d) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: signTex(THREE, t('fw.reserved'), '#e7ecf2', '#94a3b8'), transparent: true, opacity: 0.85 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.01, z);
      scene.add(m);
    }

    // entrance zone: metrology + stocker
    place(metroTool(), -6.0, 2.6, 'left');
    place(metroTool(), -6.0, -0.2, 'left');
    const stocker = new THREE.Group();
    stocker.add(box(2.2, 3.4, 2.6, MAT.white, 0, 1.7, 0));
    stocker.add(box(1.4, 2.2, 0.02, MAT.glass, 0, 1.8, 1.31));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) stocker.add(box(0.32, 0.28, 0.05, MAT.foup, -0.42 + c * 0.42, 1.0 + r * 0.5, 1.29));
    stocker.add(box(0.6, 0.9, 0.5, MAT.white2, 0, 0.45, 1.6));
    stocker.position.set(6.2, 0, 1.4);
    stocker.rotation.y = -Math.PI / 2;
    scene.add(stocker);
    addCollider(stocker, 0.05);

    // etch / deposition zone
    const etch = [];
    ['ETCH 1', 'ETCH 2', 'ETCH 3'].forEach((n, i) => etch.push(place(clusterTool(n, 'run'), -5.6, -4 - i * 3.6, 'left')));
    const dep = [];
    ['ETCH 4', 'CVD 1', 'PVD 1'].forEach((n, i) => dep.push(place(clusterTool(n, i === 0 ? 'alarm' : 'run'), 5.6, -4 - i * 3.6, 'right')));
    const alarmTool = dep[0];

    // litho bay: EUV on the left, DUV on the right, counts follow the game
    const euvSlots = [-18.2, -21.8, -25.4];
    const duvSlots = [-18.0, -21.0, -24.0, -27.0];
    const euvCount = Math.min(euvSlots.length, Math.max(1, ctx.euv));
    const duvCount = Math.min(duvSlots.length, Math.max(1, ctx.duv));
    const euvs = [];
    euvSlots.forEach((z, i) => { if (i < euvCount) euvs.push(place(euvTool(), -6.2, z, 'left')); else reserved(-6.2, z, 3.6, 3.0); });
    duvSlots.forEach((z, i) => { if (i < duvCount) place(duvTool(), 5.9, z, 'right'); else reserved(5.9, z, 2.8, 2.4); });

    sign(t('fw.signMetro'), -3.6, 1.2, Math.PI / 2);
    sign(t('fw.signStocker'), 3.6, 1.4, -Math.PI / 2);
    sign(t('fw.signEtch'), 0, -2.2, 0, '#0f172a', '#e2e8f0');
    sign(t('fw.signLitho'), 0, -15.4, 0, '#facc15', '#1c1917');
    if (ctx.yieldCrisis) sign(t('fw.signCrisis'), 0, -15.4, Math.PI, '#ef4444', '#ffffff');

    // AMHS overhead rail loop with OHT vehicles carrying FOUPs
    const RAIL = { x: 2.3, z0: -28, z1: 3, y: 3.75 };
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
    for (let i = 0; i < 7; i++) {
      const v = new THREE.Group();
      v.add(box(0.5, 0.3, 0.7, MAT.dark, 0, 0, 0));
      v.add(box(0.06, 0.25, 0.06, MAT.metal, 0, -0.27, 0));
      v.add(box(0.42, 0.36, 0.38, MAT.foup, 0, -0.55, 0));
      scene.add(v);
      ohts.push({ v, s: i * perim / 7 });
    }

    // the hot-lot FOUP task: pickup at the stocker, deliver to ETCH 1 port 2
    const hotFoup = box(0.42, 0.36, 0.38, M(0xfde68a, { emissive: 0xf59e0b, emissiveIntensity: 0.6 }), 4.7, 1.08, 1.4);
    hotFoup.visible = false;
    scene.add(hotFoup);
    const portTarget = box(0.55, 0.12, 0.5, MAT.cyanGlow, 0, 0, 0);
    portTarget.visible = false;
    scene.add(portTarget);
    etch[0].g.updateMatrixWorld(true);
    const portPos = new THREE.Vector3(0, 0.96, 1.55).applyMatrix4(etch[0].g.matrixWorld);
    portTarget.position.copy(portPos);
    const heldFoup = box(0.3, 0.26, 0.28, MAT.foup, 0.32, -0.38, -0.7);
    heldFoup.visible = false;
    camera.add(heldFoup);
    scene.add(camera);

    // --- operators in bunny suits ---
    const suit = M(0xf8fafc, { roughness: 0.75 });
    const visorMat = M(0x0f172a, { roughness: 0.2, metalness: 0.4 });
    function operator(accent) {
      const g = new THREE.Group();
      const body = cyl(0.24, 0.8, suit, 16, 0, 1.05, 0);
      g.add(body);
      const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), suit);
      shoulders.position.set(0, 1.45, 0);
      g.add(shoulders);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), suit);
      hood.position.set(0, 1.68, 0);
      g.add(hood);
      const visor = box(0.22, 0.1, 0.08, visorMat, 0, 1.69, 0.13);
      g.add(visor);
      g.add(box(0.2, 0.08, 0.02, M(accent, { emissive: accent, emissiveIntensity: 0.3 }), 0.06, 1.28, 0.245));
      const legL = cyl(0.09, 0.62, suit, 10, -0.1, 0.33, 0);
      const legR = cyl(0.09, 0.62, suit, 10, 0.1, 0.33, 0);
      const armL = cyl(0.07, 0.6, suit, 10, -0.3, 1.1, 0);
      const armR = cyl(0.07, 0.6, suit, 10, 0.3, 1.1, 0);
      [legL, legR, armL, armR].forEach((p) => g.add(p));
      g.add(box(0.14, 0.08, 0.24, M(0x3b82f6), -0.1, 0.04, 0.04));
      g.add(box(0.14, 0.08, 0.24, M(0x3b82f6), 0.1, 0.04, 0.04));
      scene.add(g);
      return { g, legL, legR, armL, armR };
    }
    const NPCS = [
      { id: 'mei', task: 'align', accent: 0xfacc15, path: [[-2.6, -18.2], [-2.6, -25.4], [-2.2, -21.8]] },
      { id: 'joon', task: 'alarm', accent: 0xef4444, path: [[2.5, -4.6], [2.6, -8.0], [2.4, -4.0]] },
      { id: 'ken', task: 'foup', accent: 0x22d3ee, path: [[3.0, 2.2], [1.6, -1.0], [3.2, 0.6]] },
      { id: 'sofia', task: 'binmap', accent: 0xa78bfa, path: [[-3.0, 1.8], [-2.6, -0.6], [-3.1, 2.8]] },
      { id: 'arjun', task: null, accent: 0x34d399, path: [[0.4, -1.0], [-0.6, -12.0], [0.6, -14.0], [0, -6.0]] }
    ].map((n) => Object.assign(n, operator(n.accent), { wp: 0, pause: 1 + Math.random() * 2, phase: Math.random() * 6 }));
    NPCS.forEach((n) => n.g.position.set(n.path[0][0], 0, n.path[0][1]));

    /* ---------- player and input ---------- */
    const player = { x: 0, z: 4.6, yaw: 0, pitch: -0.05, speed: 2.6 };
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
      keys[e.code] = down;
      if (down && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !dialogOpen) { e.preventDefault(); interact(); }
      if (down && e.code === 'Escape') {
        if (dialogOpen) closeDialog();
        else if (document.pointerLockElement !== ui.canvas) close();
      }
    };
    const kd = (e) => onKey(e, true);
    const ku = (e) => onKey(e, false);
    root.addEventListener('keydown', kd);
    root.addEventListener('keyup', ku);

    // mouse look: pointer lock when available, drag otherwise
    let drag = null;
    ui.canvas.addEventListener('mousedown', (e) => {
      if (dialogOpen) return;
      if (!isTouch() && ui.canvas.requestPointerLock) { try { ui.canvas.requestPointerLock(); } catch (err) { /* optional */ } }
      drag = { x: e.clientX, y: e.clientY };
    });
    const onMouseMove = (e) => {
      if (dialogOpen) return;
      if (document.pointerLockElement === ui.canvas) look(e.movementX, e.movementY);
      else if (drag) { look(e.clientX - drag.x, e.clientY - drag.y); drag = { x: e.clientX, y: e.clientY }; }
    };
    const onMouseUp = () => { drag = null; };
    root.addEventListener('mousemove', onMouseMove);
    root.addEventListener('mouseup', onMouseUp);
    function look(dx, dy) {
      player.yaw -= dx * 0.0032;
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - dy * 0.0032));
    }

    // touch: left thumb joystick, right side look
    const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
    let lookTouch = null;
    if (isTouch()) {
      ui.joy.classList.remove('hidden');
      ui.use.classList.remove('hidden');
    }
    ui.canvas.addEventListener('touchstart', (e) => {
      Array.prototype.forEach.call(e.changedTouches, (tc) => {
        if (tc.clientX < innerWidth * 0.45 && joy.id == null) {
          joy.id = tc.identifier; joy.ox = tc.clientX; joy.oy = tc.clientY; joy.x = 0; joy.y = 0;
          ui.joy.style.left = (tc.clientX - 60) + 'px';
          ui.joy.style.top = (tc.clientY - 60) + 'px';
          ui.joy.classList.add('active');
        } else if (lookTouch == null) {
          lookTouch = { id: tc.identifier, x: tc.clientX, y: tc.clientY };
        }
      });
      e.preventDefault();
    }, { passive: false });
    ui.canvas.addEventListener('touchmove', (e) => {
      Array.prototype.forEach.call(e.changedTouches, (tc) => {
        if (tc.identifier === joy.id) {
          const dx = tc.clientX - joy.ox;
          const dy = tc.clientY - joy.oy;
          const len = Math.min(50, Math.hypot(dx, dy)) / Math.max(1, Math.hypot(dx, dy));
          joy.x = dx * len / 50;
          joy.y = dy * len / 50;
          ui.knob.style.transform = 'translate(' + (dx * len) + 'px,' + (dy * len) + 'px)';
        } else if (lookTouch && tc.identifier === lookTouch.id) {
          look((tc.clientX - lookTouch.x) * 1.6, (tc.clientY - lookTouch.y) * 1.6);
          lookTouch.x = tc.clientX;
          lookTouch.y = tc.clientY;
        }
      });
      e.preventDefault();
    }, { passive: false });
    const endTouch = (e) => {
      Array.prototype.forEach.call(e.changedTouches, (tc) => {
        if (tc.identifier === joy.id) { joy.id = null; joy.x = 0; joy.y = 0; ui.knob.style.transform = ''; ui.joy.classList.remove('active'); }
        if (lookTouch && tc.identifier === lookTouch.id) lookTouch = null;
      });
    };
    ui.canvas.addEventListener('touchend', endTouch);
    ui.canvas.addEventListener('touchcancel', endTouch);
    ui.use.addEventListener('click', () => { if (!dialogOpen) interact(); });
    ui.exit.addEventListener('click', close);
    ui.guide.addEventListener('click', () => { if (!dialogOpen) introGuide(); });

    /* ---------- interaction ---------- */
    let target = null;
    function findTarget() {
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const near = (x, z, r) => {
        const dx = x - player.x;
        const dz = z - player.z;
        const d = Math.hypot(dx, dz);
        return d < r && (dx * fx + dz * fz) / Math.max(d, 0.001) > 0.35;
      };
      if (foupTask && !carrying && near(hotFoup.position.x, hotFoup.position.z, 1.8)) return { kind: 'pick' };
      if (carrying && near(portPos.x, portPos.z, 1.9)) return { kind: 'place' };
      let best = null;
      NPCS.forEach((n) => {
        const d = Math.hypot(n.g.position.x - player.x, n.g.position.z - player.z);
        if (near(n.g.position.x, n.g.position.z, 2.3) && (!best || d < best.d)) best = { kind: 'npc', npc: n, d };
      });
      return best;
    }
    function showPrompt() {
      target = dialogOpen ? null : findTarget();
      if (!target) { ui.prompt.classList.add('hidden'); return; }
      const key = isTouch() ? t('fw.use') : 'E';
      let text = '';
      if (target.kind === 'pick') text = t('fw.pick');
      else if (target.kind === 'place') text = t('fw.place');
      else text = t('fw.talk', { name: t('npc.' + target.npc.id + '.name'), role: t('npc.' + target.npc.id + '.role') });
      ui.prompt.textContent = '[' + key + '] ' + text;
      ui.prompt.classList.remove('hidden');
    }
    function interact() {
      if (!target) return;
      if (target.kind === 'pick') {
        carrying = true;
        hotFoup.visible = false;
        heldFoup.visible = true;
        portTarget.visible = true;
        flash(t('fw.picked'));
        return;
      }
      if (target.kind === 'place') {
        carrying = false;
        foupTask = false;
        heldFoup.visible = false;
        portTarget.visible = false;
        const f = box(0.42, 0.36, 0.38, MAT.foup, portPos.x, portPos.y + 0.12, portPos.z);
        scene.add(f);
        complete('foup');
        return;
      }
      talk(target.npc);
    }

    let toastTimer = null;
    function flash(text) {
      ui.toast.textContent = text;
      ui.toast.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => ui.toast.classList.add('hidden'), 3200);
    }
    function updateTasks() {
      ui.tasks.textContent = t('fw.tasks', { n: TASKS.filter((k) => done.has(k)).length, total: TASKS.length });
    }
    updateTasks();

    function complete(task) {
      if (done.has(task)) return;
      done.add(task);
      const b = BONUS[task];
      opts.onBonus(b[0], b[1], task);
      updateTasks();
      flash(t('fw.bonus.' + b[0], { v: b[0] === 'yield' ? (b[1] * 100).toFixed(1) : Math.round(b[1] * 100) }));
      if (TASKS.every((k) => done.has(k))) setTimeout(() => flash(t('fw.allDone')), 3300);
    }

    function openDialog(n) {
      dialogOpen = true;
      n.talking = true;
      if (document.pointerLockElement) document.exitPointerLock();
      ui.dialog.classList.remove('hidden');
      ui.el.classList.add('dialog-open');
      ui.prompt.classList.add('hidden');
      ui.who.innerHTML = '<b>' + escapeHtml(t('npc.' + n.id + '.name')) + '</b> · ' + escapeHtml(t('npc.' + n.id + '.role'));
      ui.mini.innerHTML = '';
      ui.actions.innerHTML = '';
    }
    function closeDialog() {
      dialogOpen = false;
      NPCS.forEach((n) => { n.talking = false; });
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

    function talk(n) {
      openDialog(n);
      if (n.id === 'arjun') {
        ui.line.innerHTML = '<b>' + escapeHtml(t('npc.arjun.brief', { q: ctx.quarter })) + '</b><br>' +
          [ctx.bottleneck ? t('npc.arjun.bottleneck', { what: ctx.bottleneck }) : t('npc.arjun.noBottleneck'),
            ctx.crisisName ? t('npc.arjun.crisis', { name: ctx.crisisName }) : t('npc.arjun.calm'),
            ctx.tip].filter(Boolean).map((s) => '• ' + escapeHtml(s)).join('<br>');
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
      actions([
        { label: t('fw.help_btn'), primary: true, onClick: () => runTask(n) },
        { label: t('fw.later'), onClick: closeDialog }
      ]);
    }

    function runTask(n) {
      if (n.task === 'align') return miniAlign();
      if (n.task === 'alarm') return miniAlarm();
      if (n.task === 'binmap') return miniBinmap();
      if (n.task === 'foup') {
        foupTask = true;
        hotFoup.visible = true;
        ui.line.textContent = t('npc.ken.go');
        actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
      }
      return null;
    }

    // mini-game: lock a moving marker inside the tolerance window 3 times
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
      const place = () => { lo = 0.15 + Math.random() * 0.6; win.style.left = (lo * 100) + '%'; win.style.width = (w * 100) + '%'; };
      place();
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
          if (pos >= lo && pos <= lo + w) { hits++; place(); }
          render();
          if (hits >= 3) { cancelAnimationFrame(raf); ui.line.textContent = t('fw.doneThanks'); complete('align'); actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]); }
          else if (left <= 0) { cancelAnimationFrame(raf); ui.line.textContent = t('mini.align.fail'); actions([{ label: t('fw.retry'), primary: true, onClick: miniAlign }, { label: t('fw.close'), onClick: closeDialog }]); }
        } },
        { label: t('fw.later'), onClick: () => { cancelAnimationFrame(raf); closeDialog(); } }
      ]);
    }

    // mini-game: repeat the recovery sequence shown on the tool's buttons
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
      const show = () => {
        if (k >= seq.length) {
          ui.line.textContent = t('mini.alarm.repeat');
          pads.forEach((p) => { p.disabled = false; });
          return;
        }
        const p = pads[seq[k]];
        p.classList.add('lit');
        setTimeout(() => { p.classList.remove('lit'); k++; setTimeout(show, 220); }, 480);
      };
      setTimeout(show, 500);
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

    // mini-game: classify the failure pattern of a CP bin map
    function miniBinmap() {
      const PATTERNS = ['edge', 'center', 'scratch', 'random'];
      const answer = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
      ui.line.textContent = t('mini.bin.ask');
      ui.mini.innerHTML = '<canvas class="mg-map" width="180" height="180"></canvas>';
      drawBinMap(ui.mini.querySelector('canvas'), answer);
      const order = PATTERNS.slice().sort(() => Math.random() - 0.5);
      actions(order.map((p) => ({ label: t('mini.bin.' + p), onClick: () => {
        if (p === answer) {
          ui.line.textContent = t('mini.bin.right') + ' ' + t('mini.bin.why.' + answer);
          complete('binmap');
        } else {
          ui.line.textContent = t('mini.bin.wrong', { why: t('mini.bin.why.' + answer) });
        }
        actions([{ label: t('fw.close'), primary: true, onClick: closeDialog }]);
      } })));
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

    /* ---------- loop ---------- */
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
    resize();
    flash(t('fw.intro'));
    let introSeen = false;
    try { introSeen = localStorage.getItem('fabchain_fab_intro') === '1'; } catch (e) { /* storage unavailable */ }
    if (!introSeen) introGuide();

    /** First-visit guide: controls, the four operators, where they are and what each task gives. */
    function introGuide() {
      dialogOpen = true;
      if (document.pointerLockElement) document.exitPointerLock();
      ui.dialog.classList.remove('hidden');
      ui.el.classList.add('dialog-open');
      ui.prompt.classList.add('hidden');
      ui.who.innerHTML = '<b>' + escapeHtml(t('fw.guideTitle')) + '</b>';
      ui.line.innerHTML = '<ul class="fw-guide">' + [1, 2, 3, 4, 5].map((i) => '<li>' + escapeHtml(t('fw.guide' + i)) + '</li>').join('') + '</ul>';
      ui.mini.innerHTML = '';
      actions([{ label: t('fw.guideGo'), primary: true, onClick: () => {
        try { localStorage.setItem('fabchain_fab_intro', '1'); } catch (e) { /* ignore */ }
        closeDialog();
      } }]);
    }

    function frame() {
      if (closed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const time = clock.elapsedTime;
      if (!dialogOpen) {
        let mx = 0;
        let mz = 0;
        if (keys.KeyW || keys.ArrowUp) mz -= 1;
        if (keys.KeyS || keys.ArrowDown) mz += 1;
        if (keys.KeyA || keys.ArrowLeft) mx -= 1;
        if (keys.KeyD || keys.ArrowRight) mx += 1;
        mx += joy.x;
        mz += joy.y;
        const len = Math.hypot(mx, mz);
        if (len > 0.05) {
          const sp = player.speed * (keys.ShiftLeft || keys.ShiftRight ? 1.7 : 1) * dt / Math.max(1, len);
          const sin = Math.sin(player.yaw);
          const cos = Math.cos(player.yaw);
          const dx = (mx * cos + mz * sin) * sp;
          const dz = (-mx * sin + mz * cos) * sp;
          if (!blocked(player.x + dx, player.z)) player.x += dx;
          if (!blocked(player.x, player.z + dz)) player.z += dz;
        }
      }
      const bob = Math.sin(time * 7) * 0.015 * (keys.KeyW || keys.KeyS || keys.ArrowUp || keys.ArrowDown || joy.y ? 1 : 0);
      camera.position.set(player.x, 1.62 + bob, player.z);
      camera.rotation.set(player.pitch, player.yaw, 0);

      // OHT vehicles
      ohts.forEach((o) => {
        o.s += dt * 2.2;
        const p = railPoint(o.s);
        const q = railPoint(o.s + 0.1);
        o.v.position.set(p[0], RAIL.y - 0.2, p[1]);
        o.v.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]);
      });
      // EUV plasma flicker, alarm blink
      euvs.forEach((e, i) => { e.glow.material.emissiveIntensity = 0.7 + Math.sin(time * 9 + i) * 0.3; });
      if (!done.has('alarm')) alarmTool.sl.red.material.emissiveIntensity = Math.sin(time * 8) > 0 ? 1.5 : 0.1;
      if (carrying || foupTask) portTarget.material.opacity = 0.35 + Math.sin(time * 5) * 0.2;
      if (foupTask && !carrying) hotFoup.rotation.y += dt * 1.2;

      // operators walk their routes, stop to talk and face the player
      NPCS.forEach((n) => {
        let moving = false;
        if (n.talking) {
          n.g.rotation.y = Math.atan2(player.x - n.g.position.x, player.z - n.g.position.z);
        } else if (n.pause > 0) {
          n.pause -= dt;
        } else {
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
        n.armL.rotation.x = -sw * 0.7;
        n.armR.rotation.x = sw * 0.7;
        n.g.position.y = moving ? Math.abs(Math.sin(time * 6 + n.phase)) * 0.025 : 0;
      });

      showPrompt();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    root.FabWalk.debug = {
      player: () => ({ x: player.x, z: player.z, yaw: player.yaw }),
      teleport: (x, z, yaw) => { player.x = x; player.z = z; if (yaw != null) player.yaw = yaw; showPrompt(); return ui.prompt.textContent; },
      npcs: () => NPCS.map((n) => ({ id: n.id, x: +n.g.position.x.toFixed(2), z: +n.g.position.z.toFixed(2) })),
      blocked: (x, z) => blocked(x, z),
      interact: () => interact()
    };

    function close() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      root.removeEventListener('keydown', kd);
      root.removeEventListener('keyup', ku);
      root.removeEventListener('mousemove', onMouseMove);
      root.removeEventListener('mouseup', onMouseUp);
      root.removeEventListener('resize', resize);
      if (document.pointerLockElement) document.exitPointerLock();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
      renderer.dispose();
      ui.el.remove();
      document.body.classList.remove('fw-open');
      if (opts.onClose) opts.onClose(Array.from(done));
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  root.FabWalk = { open, TASKS, BONUS, THREE_URL };
})(typeof self !== 'undefined' ? self : this);
