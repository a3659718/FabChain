/*
 * FabChain machine art — larger, detailed 2.5D illustrations of the equipment.
 * Drawn once into a hidden SVG sprite (<symbol>s sharing one set of gradients) and
 * referenced with <use>. Every drawing uses a 200×120 viewBox.
 */
(function (root) {
  'use strict';

  const EDGE = '#0b1220';
  const PAL = {
    white: { top: '#f4f7fb', front: '#d8e0ea', side: '#a9b5c4' },
    grey: { top: '#a3afc0', front: '#7e8b9e', side: '#5b6779' },
    dark: { top: '#3d4e68', front: '#2a384d', side: '#1b2536' },
    orange: { top: '#fdba74', front: '#f97316', side: '#b9540b' },
    bldg: { top: '#eef2f7', front: '#cdd7e3', side: '#9babbf' },
    bldg2: { top: '#dde4ed', front: '#b8c4d3', side: '#8696ab' }
  };

  /** 2.5D box: front face at (x,y,w,h), receding up-right by depth d. */
  function box(x, y, w, h, d, c) {
    const dx = +(d * 0.85).toFixed(1);
    const dy = +(d * 0.5).toFixed(1);
    const top = 'M' + x + ',' + y + ' L' + (x + dx) + ',' + (y - dy) + ' L' + (x + w + dx) + ',' + (y - dy) + ' L' + (x + w) + ',' + y + 'Z';
    const side = 'M' + (x + w) + ',' + y + ' L' + (x + w + dx) + ',' + (y - dy) + ' L' + (x + w + dx) + ',' + (y + h - dy) + ' L' + (x + w) + ',' + (y + h) + 'Z';
    const s = ' stroke="' + EDGE + '" stroke-width="0.7" stroke-linejoin="round"';
    return '<path d="' + top + '" fill="' + c.top + '"' + s + '/>' +
      '<path d="' + side + '" fill="' + c.side + '"' + s + '/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c.front + '"' + s + '/>';
  }
  const shadow = (cx, rx) => '<ellipse cx="' + cx + '" cy="104" rx="' + rx + '" ry="8" fill="#000" opacity="0.38"/>';
  const lines = (x1, x2, ys, color, w) => ys.map((y) => '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + color + '" stroke-width="' + (w || 0.8) + '"/>').join('');
  const leds = (pts) => pts.map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.7" fill="' + p[2] + '"/>').join('');
  const range = (a, b, step) => { const r = []; for (let v = a; v <= b + 1e-9; v += step) r.push(+v.toFixed(2)); return r; };

  const DEFS =
    '<radialGradient id="fa-plasma"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#f5d0fe"/><stop offset="0.7" stop-color="#c026d3" stop-opacity="0.8"/><stop offset="1" stop-color="#701a75" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="fa-wafer" x1="0" x2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="0.5" stop-color="#67e8f9"/><stop offset="1" stop-color="#fcd34d"/></linearGradient>' +
    '<linearGradient id="fa-metal" x1="0" x2="1"><stop offset="0" stop-color="#64748b"/><stop offset="0.35" stop-color="#e2e8f0"/><stop offset="0.6" stop-color="#94a3b8"/><stop offset="1" stop-color="#475569"/></linearGradient>' +
    '<linearGradient id="fa-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a5f"/><stop offset="1" stop-color="#0b1626"/></linearGradient>' +
    '<linearGradient id="fa-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e879f9" stop-opacity="0.75"/><stop offset="1" stop-color="#e879f9" stop-opacity="0.15"/></linearGradient>' +
    '<linearGradient id="fa-uv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#60a5fa" stop-opacity="0.75"/><stop offset="1" stop-color="#60a5fa" stop-opacity="0.15"/></linearGradient>' +
    '<linearGradient id="fa-sub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8a62"/><stop offset="1" stop-color="#14532d"/></linearGradient>' +
    '<linearGradient id="fa-si" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8090a8"/><stop offset="1" stop-color="#3f4c61"/></linearGradient>' +
    '<linearGradient id="fa-die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b4a63"/><stop offset="0.45" stop-color="#172033"/><stop offset="1" stop-color="#0b1220"/></linearGradient>' +
    '<radialGradient id="fa-solder" cx="0.35" cy="0.35"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#7c8aa0"/></radialGradient>' +
    '<linearGradient id="fa-screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05202b"/><stop offset="1" stop-color="#020b12"/></linearGradient>' +
    '<linearGradient id="fa-wafer2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c3d8f"/><stop offset="0.35" stop-color="#1f6f8b"/><stop offset="0.65" stop-color="#5b4fa8"/><stop offset="1" stop-color="#8a6d1f"/></linearGradient>' +
    '<linearGradient id="fa-amber" x1="0" x2="1"><stop offset="0" stop-color="#92400e"/><stop offset="0.35" stop-color="#d97706"/><stop offset="1" stop-color="#78350f"/></linearGradient>' +
    '<radialGradient id="fa-sky"><stop offset="0" stop-color="#f1f5f9" stop-opacity="0.8"/><stop offset="1" stop-color="#f1f5f9" stop-opacity="0"/></radialGradient>';

  /* ---------- EUV scanner ---------- */
  function euv() {
    let s = shadow(100, 94);
    // light-source vessel (tin plasma) with viewing window
    s += box(6, 56, 40, 38, 16, PAL.white);
    s += '<rect x="12" y="62" width="27" height="19" rx="2" fill="#140a22" stroke="#4b5d78" stroke-width="0.8"/>';
    s += '<circle cx="22" cy="71.5" r="7" fill="url(#fa-plasma)"><animate attributeName="r" values="6;8;6" dur="1.6s" repeatCount="indefinite"/></circle>';
    s += '<circle cx="22" cy="71.5" r="1.8" fill="#fff"/>';
    s += '<path d="M23 71.5 L39 67" stroke="#f0abfc" stroke-width="1.3" opacity="0.9"/>';
    s += lines(11, 41, [85, 88, 91], '#8b97a8', 0.7);
    s += leds([[38, 59.5, '#34d399']]);
    // beam-line pipe into the scanner
    s += box(46, 66, 20, 8, 8, PAL.grey);
    // main scanner body
    s += box(64, 42, 104, 52, 26, PAL.white);
    s += '<line x1="136" y1="44" x2="136" y2="92" stroke="#b6c1cf" stroke-width="0.8"/>';
    s += '<line x1="64" y1="76.5" x2="168" y2="76.5" stroke="#b6c1cf" stroke-width="0.6"/>';
    // observation window: mirror-folded EUV beam onto the wafer stage
    s += '<rect x="72" y="49" width="58" height="24" rx="2" fill="url(#fa-glass)" stroke="#4b5d78" stroke-width="0.8"/>';
    s += '<path d="M72 55 L88 53 L95 60 L104 52" fill="none" stroke="#f0abfc" stroke-width="1.1"/>';
    s += '<rect x="86" y="51" width="6" height="2" fill="#cbd5e1"/><rect x="92" y="59" width="6" height="2" fill="#cbd5e1"/>';
    s += '<path d="M101 52 L107 52 L110 64.5 L98 64.5 Z" fill="url(#fa-beam)"/>';
    s += '<ellipse cx="104" cy="65.5" rx="15" ry="2.8" fill="url(#fa-wafer)"/>';
    s += '<rect x="86" y="67.5" width="36" height="3.5" rx="1" fill="#475569"/>';
    // orange safety stripe, control panel, vents
    s += '<rect x="64" y="79" width="104" height="3" fill="#f97316"/>';
    s += leds([[142, 50, '#34d399'], [148, 50, '#fbbf24'], [154, 50, '#22d3ee']]);
    s += '<rect x="140" y="55" width="22" height="13" rx="1.5" fill="#0f1a2b" stroke="#4b5d78" stroke-width="0.6"/>';
    s += '<polyline points="142,64 146,60 150,63 154,58 160,61" fill="none" stroke="#34d399" stroke-width="0.9"/>';
    s += lines(140, 163, [85, 88, 91], '#8b97a8', 0.7);
    // projection-optics tower on the roof
    s += box(104, 13, 40, 23, 14, PAL.white);
    s += lines(104, 144, [19, 25, 31], '#b6c1cf', 0.7);
    s += '<rect x="110" y="16" width="12" height="6" rx="1" fill="url(#fa-glass)"/>';
    s += leds([[138, 18, '#a78bfa']]);
    // feet
    s += '<rect x="70" y="94" width="8" height="3" fill="#1b2536"/><rect x="154" y="94" width="8" height="3" fill="#1b2536"/>';
    return s;
  }

  /* ---------- DUV immersion scanner ---------- */
  function duv() {
    let s = shadow(104, 90);
    s += box(26, 46, 94, 48, 22, PAL.white);
    s += '<line x1="98" y1="48" x2="98" y2="92" stroke="#b6c1cf" stroke-width="0.8"/>';
    s += '<rect x="34" y="54" width="52" height="22" rx="2" fill="url(#fa-glass)" stroke="#4b5d78" stroke-width="0.8"/>';
    s += '<path d="M56 54 L64 54 L67 67 L53 67 Z" fill="url(#fa-uv)"/>';
    s += '<ellipse cx="60" cy="68" rx="14" ry="2.6" fill="url(#fa-wafer)"/>';
    s += '<path d="M51 66.5 Q60 63.5 69 66.5" fill="none" stroke="#93c5fd" stroke-width="0.8" opacity="0.8"/>';
    s += '<rect x="43" y="70.5" width="34" height="3.5" rx="1" fill="#475569"/>';
    s += '<rect x="26" y="80" width="94" height="3" fill="#3b82f6"/>';
    s += leds([[104, 54, '#34d399'], [110, 54, '#fbbf24']]);
    s += lines(102, 116, [62, 65, 68, 71], '#8b97a8', 0.7);
    // lens column (metal cylinder) on the roof
    s += '<rect x="62" y="12" width="26" height="28" fill="url(#fa-metal)" stroke="' + EDGE + '" stroke-width="0.7"/>';
    s += lines(62, 88, [18, 24, 30], '#475569', 0.8);
    s += '<ellipse cx="75" cy="12" rx="13" ry="3.6" fill="#e2e8f0" stroke="' + EDGE + '" stroke-width="0.7"/>';
    s += '<ellipse cx="75" cy="40" rx="13" ry="3.6" fill="#64748b" stroke="' + EDGE + '" stroke-width="0.7"/>';
    // ArF excimer laser unit with beam
    s += box(148, 60, 36, 34, 12, PAL.dark);
    s += lines(152, 180, [74, 77, 80, 83, 86], '#46597a', 0.8);
    s += '<rect x="152" y="64" width="12" height="6" rx="1" fill="#f43f5e"/>';
    s += leds([[176, 66, '#34d399']]);
    s += '<path d="M148 70 L120 70" stroke="#fb7185" stroke-width="1.6" stroke-dasharray="3 2"><animate attributeName="stroke-dashoffset" values="0;-10" dur="0.8s" repeatCount="indefinite"/></path>';
    s += '<rect x="34" y="94" width="8" height="3" fill="#1b2536"/><rect x="106" y="94" width="8" height="3" fill="#1b2536"/>';
    return s;
  }

  /* ---------- CoWoS 2.5D package, cross-section ---------- */
  function cowos() {
    let s = '';
    // BGA solder balls
    range(22, 178, 10).forEach((x) => { s += '<circle cx="' + x + '" cy="105" r="3.4" fill="url(#fa-solder)" stroke="' + EDGE + '" stroke-width="0.4"/>'; });
    // organic substrate with copper layers and vias
    s += '<rect x="12" y="86" width="176" height="15" rx="2" fill="url(#fa-sub)" stroke="' + EDGE + '" stroke-width="0.7"/>';
    [90, 94, 98].forEach((y, i) => { s += '<line x1="16" y1="' + y + '" x2="184" y2="' + y + '" stroke="#e0a84f" stroke-width="0.8" stroke-dasharray="' + (12 + i * 3) + ' 4" opacity="0.85"/>'; });
    range(30, 170, 20).forEach((x) => { s += '<line x1="' + x + '" y1="87" x2="' + x + '" y2="100" stroke="#e0a84f" stroke-width="1"/>'; });
    // C4 bumps
    range(28, 172, 8).forEach((x) => { s += '<circle cx="' + x + '" cy="83.5" r="2.3" fill="url(#fa-solder)"/>'; });
    // silicon interposer with TSVs and RDL
    s += '<rect x="20" y="69" width="160" height="12" fill="url(#fa-si)" stroke="' + EDGE + '" stroke-width="0.7"/>';
    s += '<rect x="20" y="69" width="160" height="2.2" fill="#b4c0d0"/>';
    range(28, 172, 8).forEach((x) => { s += '<line x1="' + x + '" y1="71" x2="' + x + '" y2="81" stroke="#e0a84f" stroke-width="1"/>'; });
    // underfill fillets
    s += '<path d="M24 69 L28 63 L60 63 L64 69Z M64 69 L68 63 L132 63 L136 69Z M136 69 L140 63 L172 63 L176 69Z" fill="#94a3b8" opacity="0.35"/>';
    // micro-bumps
    range(30, 58, 3.5).concat(range(70, 130, 3.5), range(142, 170, 3.5)).forEach((x) => {
      s += '<circle cx="' + x + '" cy="66.5" r="1.2" fill="#e2e8f0"/>';
    });
    // HBM stacks: base logic die + 8 DRAM dies with TSV columns
    const hbm = (x) => {
      let h = '<rect x="' + x + '" y="57" width="32" height="8" fill="#1e293b" stroke="' + EDGE + '" stroke-width="0.6"/>';
      for (let i = 0; i < 8; i++) {
        const y = 52.5 - i * 4.5;
        h += '<rect x="' + x + '" y="' + y + '" width="32" height="4.5" fill="' + (i % 2 ? '#2b4fb3' : '#1f3d94') + '" stroke="' + EDGE + '" stroke-width="0.4"/>';
      }
      [x + 8, x + 16, x + 24].forEach((tx) => { h += '<line x1="' + tx + '" y1="21" x2="' + tx + '" y2="65" stroke="#e0a84f" stroke-width="0.8" opacity="0.8"/>'; });
      h += '<rect x="' + x + '" y="21" width="32" height="1.5" fill="#93c5fd" opacity="0.6"/>';
      h += '<text x="' + (x + 16) + '" y="17" text-anchor="middle" font-size="7" font-family="ui-monospace,monospace" fill="#93c5fd">HBM</text>';
      return h;
    };
    s += hbm(26) + hbm(142);
    // GPU die with on-die grid and sheen
    s += '<rect x="66" y="27" width="68" height="38" rx="1" fill="url(#fa-die)" stroke="' + EDGE + '" stroke-width="0.7"/>';
    range(74, 126, 8).forEach((x) => { s += '<line x1="' + x + '" y1="30" x2="' + x + '" y2="62" stroke="#38bdf8" stroke-width="0.4" opacity="0.35"/>'; });
    range(34, 58, 8).forEach((y) => { s += '<line x1="69" y1="' + y + '" x2="131" y2="' + y + '" stroke="#38bdf8" stroke-width="0.4" opacity="0.35"/>'; });
    s += '<path d="M68 29 L96 29 L80 63 L68 63Z" fill="#ffffff" opacity="0.06"/>';
    s += '<text x="100" y="23" text-anchor="middle" font-size="7" font-family="ui-monospace,monospace" fill="#67e8f9">GPU</text>';
    s += '<text x="100" y="78.5" text-anchor="middle" font-size="5.5" font-family="ui-monospace,monospace" fill="#e2e8f0" opacity="0.85">Si interposer</text>';
    s += '<text x="100" y="96" text-anchor="middle" font-size="5.5" font-family="ui-monospace,monospace" fill="#d1fae5" opacity="0.85">substrate</text>';
    return s;
  }

  /* ---------- ATE tester with handler ---------- */
  function tester() {
    let s = shadow(100, 94);
    // mainframe
    s += box(8, 22, 52, 72, 18, PAL.dark);
    s += '<rect x="14" y="28" width="40" height="24" rx="1.5" fill="url(#fa-screen)" stroke="#22d3ee" stroke-width="0.6"/>';
    s += '<polyline points="16,44 20,44 20,36 24,36 24,44 28,44 28,36 32,36 32,44 36,44 36,40 42,40 42,36 46,36 46,44 52,44" fill="none" stroke="#34d399" stroke-width="0.8"/>';
    s += lines(16, 30, [31, 33.5], '#22d3ee', 0.6);
    for (let i = 0; i < 4; i++) {
      const y = 58 + i * 8.5;
      s += '<rect x="14" y="' + y + '" width="40" height="6" rx="1" fill="#151e2d" stroke="#3d4e68" stroke-width="0.5"/>';
      s += leds([[49, y + 3, i === 2 ? '#fbbf24' : '#34d399']]);
      s += lines(17, 40, [y + 3], '#3d4e68', 0.6);
    }
    // cable bundle to the test head
    s += '<path d="M60 32 C 80 22 92 30 100 40" fill="none" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/>';
    s += '<path d="M60 32 C 80 22 92 30 100 40" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/>';
    // manipulator post and arm
    s += box(176, 24, 9, 70, 7, PAL.grey);
    s += box(122, 26, 56, 7, 7, PAL.grey);
    s += '<rect x="176" y="40" width="9" height="3" fill="#f97316"/>';
    // test head with pogo pins
    s += box(96, 38, 54, 21, 14, PAL.orange);
    s += lines(102, 144, [44, 48, 52], '#c2560c', 0.9);
    s += leds([[146, 42, '#34d399']]);
    range(104, 142, 6).forEach((x) => { s += '<line x1="' + x + '" y1="59" x2="' + x + '" y2="65" stroke="#e0a84f" stroke-width="1.1"/>'; });
    // handler with device tray (pass / fail bins)
    s += box(82, 68, 76, 26, 16, PAL.dark);
    s += '<rect x="88" y="74" width="64" height="13" rx="1.5" fill="#0d1522" stroke="#3d4e68" stroke-width="0.6"/>';
    range(91, 145, 9).forEach((x, i) => {
      const fill = i === 4 ? '#f43f5e' : (i === 1 || i === 2 ? '#34d399' : '#64748b');
      s += '<rect x="' + x + '" y="77" width="6.5" height="6.5" rx="0.8" fill="' + fill + '" stroke="' + EDGE + '" stroke-width="0.4"/>';
    });
    s += '<rect x="8" y="94" width="8" height="3" fill="#111827"/><rect x="146" y="94" width="8" height="3" fill="#111827"/>';
    return s;
  }

  /* ---------- Fab module (Korea / USA) ---------- */
  function fab(code, accent) {
    let s = shadow(104, 96);
    s += '<circle cx="10" cy="88" r="7" fill="#166534"/><circle cx="16" cy="92" r="5" fill="#15803d"/><rect x="9" y="92" width="2" height="6" fill="#3f2d1e"/>';
    // main cleanroom building
    s += box(22, 48, 108, 46, 32, PAL.bldg);
    s += '<rect x="22" y="48" width="108" height="2.5" fill="' + accent + '"/>';
    s += '<rect x="28" y="56" width="96" height="6" fill="url(#fa-glass)"/>';
    s += '<rect x="28" y="68" width="96" height="6" fill="url(#fa-glass)"/>';
    range(42, 112, 14).forEach((x) => { s += '<line x1="' + x + '" y1="53" x2="' + x + '" y2="78" stroke="#a8b6c8" stroke-width="0.9"/>'; });
    s += '<rect x="66" y="80" width="20" height="14" fill="#1e293b" stroke="' + EDGE + '" stroke-width="0.6"/>';
    s += '<line x1="76" y1="80" x2="76" y2="94" stroke="#475569" stroke-width="0.6"/>';
    // site sign
    s += '<rect x="30" y="81" width="26" height="10" rx="2" fill="' + accent + '"/>';
    s += '<text x="43" y="88.6" text-anchor="middle" font-size="7.5" font-weight="700" font-family="ui-monospace,monospace" fill="#fff">' + code + '</text>';
    // rooftop air handlers
    s += box(40, 37, 22, 7, 9, PAL.grey);
    s += box(78, 37, 22, 7, 9, PAL.grey);
    // central utility building with exhaust stacks and steam
    s += box(138, 64, 38, 30, 16, PAL.bldg2);
    s += lines(142, 172, [72, 78, 84], '#8696ab', 0.8);
    [[148, 34], [160, 38]].forEach((p) => {
      s += '<rect x="' + p[0] + '" y="' + p[1] + '" width="7" height="' + (62 - p[1]) + '" fill="url(#fa-metal)" stroke="' + EDGE + '" stroke-width="0.6"/>';
      s += '<ellipse cx="' + (p[0] + 3.5) + '" cy="' + p[1] + '" rx="3.5" ry="1.3" fill="#cbd5e1" stroke="' + EDGE + '" stroke-width="0.5"/>';
      s += '<circle cx="' + (p[0] + 4) + '" cy="' + (p[1] - 7) + '" r="4" fill="url(#fa-sky)"><animate attributeName="cy" values="' + (p[1] - 5) + ';' + (p[1] - 13) + '" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.9;0" dur="3s" repeatCount="indefinite"/></circle>';
    });
    return s;
  }

  /* ---------- 300mm wafer with CP bin map, next to a FOUP carrier ---------- */
  function wafer() {
    let s = shadow(104, 92);
    // FOUP (front-opening unified pod) with wafers visible through the door
    s += box(6, 40, 46, 52, 18, PAL.white);
    s += '<rect x="11" y="46" width="36" height="40" rx="2" fill="url(#fa-glass)" stroke="#4b5d78" stroke-width="0.7"/>';
    range(50, 82, 4).forEach((y) => { s += '<path d="M13 ' + y + ' Q29 ' + (y - 1.6) + ' 45 ' + y + '" fill="none" stroke="#a5b4fc" stroke-width="1" opacity="0.75"/>'; });
    s += '<rect x="20" y="27" width="22" height="4" rx="1" fill="#94a3b8" stroke="' + EDGE + '" stroke-width="0.5"/>';
    s += '<rect x="44" y="88" width="6" height="3" fill="#f97316"/>';
    // wafer thickness, then face
    const cx = 126, cy = 60, rx = 62, ry = 30;
    s += '<ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="' + rx + '" ry="' + ry + '" fill="#334155" stroke="' + EDGE + '" stroke-width="0.6"/>';
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#fa-wafer2)" stroke="#cbd5e1" stroke-width="0.8"/>';
    // die grid and a CP wafer-sort bin map, clipped to the usable area
    let g = '';
    const dw = 9, dh = 4.4;
    for (let i = -7; i <= 6; i++) {
      for (let j = -6; j <= 5; j++) {
        const x = cx + i * dw;
        const y = cy + j * dh;
        const nx = (x + dw / 2 - cx) / (rx - 5);
        const ny = (y + dh / 2 - cy) / (ry - 2.5);
        if (nx * nx + ny * ny > 1) continue;
        const h = (i * 7 + j * 13 + 91) % 23;
        const fill = h === 0 || h === 11 ? '#f43f5e' : h === 5 ? '#fbbf24' : '#34d399';
        g += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (dw - 0.8) + '" height="' + (dh - 0.6) + '" fill="' + fill + '" opacity="' + (fill === '#34d399' ? 0.28 : 0.85) + '"/>';
      }
    }
    s += g;
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx - 3) + '" ry="' + (ry - 1.5) + '" fill="none" stroke="#e2e8f0" stroke-width="0.6" opacity="0.6"/>';
    s += '<path d="M' + (cx - 40) + ' ' + (cy - 20) + ' Q' + cx + ' ' + (cy - 32) + ' ' + (cx + 34) + ' ' + (cy - 22) + '" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.18"/>';
    s += '<path d="M' + (cx - 3) + ' ' + (cy + ry) + ' a3 2 0 0 1 6 0" fill="#0b1220" stroke="#cbd5e1" stroke-width="0.6"/>';
    s += '<text x="' + cx + '" y="108" text-anchor="middle" font-size="6.5" font-family="ui-monospace,monospace" fill="#94a3b8">300 mm · CP bin map</text>';
    return s;
  }

  /* ---------- Photoresist bottles and a spin coater ---------- */
  function resist() {
    let s = shadow(100, 94);
    // amber glass bottles (light-sensitive chemistry)
    const bottle = (x, w, top, label) => {
      const h = 96 - top;
      let b = '<path d="M' + (x + w * 0.3) + ' ' + top + ' h' + (w * 0.4) + ' v6 q' + (w * 0.3) + ' 2 ' + (w * 0.3) + ' 9 V93 a3 3 0 0 1 -3 3 H' + (x + 3) + ' a3 3 0 0 1 -3 -3 V' + (top + 15) + ' q0 -7 ' + (w * 0.3) + ' -9 z" fill="url(#fa-amber)" stroke="' + EDGE + '" stroke-width="0.7"/>';
      b += '<rect x="' + (x + w * 0.28) + '" y="' + (top - 7) + '" width="' + (w * 0.44) + '" height="8" rx="1.5" fill="#111827" stroke="' + EDGE + '" stroke-width="0.6"/>';
      b += lines(x + w * 0.3, x + w * 0.7, [top - 5, top - 3, top - 1], '#374151', 0.6);
      if (label) {
        b += '<rect x="' + (x + 4) + '" y="' + (top + 22) + '" width="' + (w - 8) + '" height="' + (h * 0.42) + '" rx="1" fill="#f8fafc"/>';
        b += '<text x="' + (x + w / 2) + '" y="' + (top + 31) + '" text-anchor="middle" font-size="6.5" font-weight="700" font-family="ui-monospace,monospace" fill="#0f172a">' + label + '</text>';
        b += lines(x + 8, x + w - 8, [top + 35, top + 37.5], '#94a3b8', 0.7);
        b += '<path d="M' + (x + w / 2) + ' ' + (top + 40) + ' l4 4 l-4 4 l-4 -4 z" fill="#fff" stroke="#dc2626" stroke-width="0.9"/>';
        range(x + 8, x + w - 9, 2.2).forEach((bx, i) => { b += '<rect x="' + bx + '" y="' + (top + 50) + '" width="' + (i % 3 ? 0.8 : 1.4) + '" height="5" fill="#0f172a"/>'; });
      }
      b += '<path d="M' + (x + 4) + ' ' + (top + 17) + ' V90" stroke="#fde68a" stroke-width="1.5" opacity="0.35"/>';
      return b;
    };
    s += bottle(44, 30, 42, '') + bottle(10, 40, 30, 'ArF PR');
    // spin coater: wafer on a spinning chuck inside the catch cup, nozzle dispensing resist
    s += box(92, 70, 92, 24, 22, PAL.white);
    s += '<rect x="98" y="76" width="22" height="10" rx="1.5" fill="url(#fa-screen)" stroke="#4b5d78" stroke-width="0.5"/>';
    s += '<text x="109" y="83.5" text-anchor="middle" font-size="5.5" font-family="ui-monospace,monospace" fill="#34d399">3000rpm</text>';
    s += leds([[128, 81, '#34d399'], [134, 81, '#fbbf24']]);
    s += lines(146, 178, [78, 81, 84, 87], '#a9b5c4', 0.7);
    s += '<ellipse cx="147" cy="61" rx="32" ry="8.5" fill="#1e293b" stroke="' + EDGE + '" stroke-width="0.7"/>';
    s += '<ellipse cx="147" cy="60" rx="22" ry="5.6" fill="url(#fa-wafer2)" stroke="#cbd5e1" stroke-width="0.5"/>';
    s += '<ellipse cx="147" cy="60" rx="6" ry="1.6" fill="#d97706" opacity="0.85"><animate attributeName="rx" values="4;20;4" dur="2.4s" repeatCount="indefinite"/><animate attributeName="ry" values="1.1;5;1.1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.9;0.35;0.9" dur="2.4s" repeatCount="indefinite"/></ellipse>';
    s += '<path d="M147 60 m-18 0 a18 4.6 0 0 1 36 0" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.5" stroke-dasharray="6 30"><animate attributeName="stroke-dashoffset" values="0;-36" dur="0.5s" repeatCount="indefinite"/></path>';
    // dispense arm
    s += '<rect x="180" y="26" width="5" height="34" fill="url(#fa-metal)" stroke="' + EDGE + '" stroke-width="0.5"/>';
    s += '<rect x="146" y="26" width="38" height="4" rx="1" fill="#94a3b8" stroke="' + EDGE + '" stroke-width="0.5"/>';
    s += '<path d="M145 30 h5 l-1 8 h-3 z" fill="#64748b" stroke="' + EDGE + '" stroke-width="0.5"/>';
    s += '<circle cx="147.5" cy="42" r="1.6" fill="#d97706"><animate attributeName="cy" values="40;58" dur="1.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0" keyTimes="0;0.85;1" dur="1.2s" repeatCount="indefinite"/></circle>';
    return s;
  }

  /* ---------- HBM: 8-high DRAM stack on a base die, plus a DRAM die floorplan ---------- */
  function hbmArt() {
    let s = shadow(78, 70);
    const green = { top: '#3a9a6e', front: '#1f6b49', side: '#164d35' };
    const base = { top: '#64748b', front: '#3f4c61', side: '#2c3647' };
    const dramA = { top: '#4f74d9', front: '#2647a6', side: '#1b3478' };
    const dramB = { top: '#5b80e6', front: '#2d51b8', side: '#1f3a85' };
    s += box(10, 90, 104, 6, 46, green);
    s += box(22, 82, 74, 7, 38, base);
    let topY = 82;
    for (let i = 0; i < 8; i++) {
      topY = 82 - (i + 1) * 6;
      s += box(22, topY, 74, 5, 38, i % 2 ? dramB : dramA);
    }
    // TSV array on the top die
    const dx = 38 * 0.85;
    const dy = 38 * 0.5;
    for (let a = 0; a < 6; a++) {
      for (let b = 0; b < 3; b++) {
        const sx = 0.14 + a * 0.144;
        const ty = 0.22 + b * 0.28;
        const px = 22 + sx * 74 + ty * dx;
        const py = topY - ty * dy;
        s += '<ellipse cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" rx="1.5" ry="0.9" fill="#e0a84f"/>';
      }
    }
    // micro-bump rows visible between dies on the front
    for (let i = 0; i < 8; i++) {
      const y = 82 - i * 6 - 0.5;
      range(27, 91, 6).forEach((x) => { s += '<circle cx="' + x + '" cy="' + y + '" r="0.7" fill="#fcd34d"/>'; });
    }
    s += '<text x="59" y="' + (topY - 24) + '" text-anchor="middle" font-size="6.5" font-family="ui-monospace,monospace" fill="#93c5fd">8-Hi DRAM stack</text>';
    s += '<text x="59" y="104" text-anchor="middle" font-size="5.5" font-family="ui-monospace,monospace" fill="#cbd5e1">base logic die</text>';
    // DRAM die floorplan (top view): 16 banks around a central TSV spine
    s += '<rect x="134" y="20" width="58" height="62" rx="2" fill="#172554" stroke="#93c5fd" stroke-width="0.8"/>';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const x = 137 + c * 13.6 + (c >= 2 ? 3 : 0);
        const y = 23 + r * 14.6;
        s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="11" height="12.4" rx="0.8" fill="#2b4fb3"/>';
        s += lines(x + 1, x + 10, [y + 3, y + 5.5, y + 8, y + 10.5], '#7aa2f7', 0.4);
      }
    }
    range(25, 77, 4).forEach((y) => { s += '<circle cx="163" cy="' + y + '" r="0.9" fill="#e0a84f"/>'; });
    s += '<text x="163" y="92" text-anchor="middle" font-size="6" font-family="ui-monospace,monospace" fill="#93c5fd">DRAM die · TSV spine</text>';
    s += '<path d="M100 40 C 112 34 120 34 132 40" fill="none" stroke="#93c5fd" stroke-width="0.8" stroke-dasharray="2 2" marker-end=""/>';
    return s;
  }

  const ART = {
    wafer: wafer(),
    resist: resist(),
    hbm: hbmArt(),
    euv: euv(),
    duv: duv(),
    cowos: cowos(),
    tester: tester(),
    fabKR: fab('KR', '#0ea5e9'),
    fabUS: fab('US', '#ef4444'),
    fabJP: fab('JP', '#f43f5e'),
    fabDE: fab('DE', '#eab308'),
    fabIN: fab('IN', '#f97316'),
    osatIN: tester()
  };

  /** Hidden sprite with every drawing; insert once into the document. */
  function sprite() {
    return '<svg class="art-sprite" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' + DEFS + '</defs>' +
      Object.keys(ART).map((k) => '<symbol id="fart-' + k + '" viewBox="0 0 200 120">' + ART[k] + '</symbol>').join('') + '</svg>';
  }

  function art(name, cls, label) {
    if (!ART[name]) return '';
    return '<svg class="art ' + (cls || '') + '" viewBox="0 0 200 120" role="img"' + (label ? ' aria-label="' + label + '"' : ' aria-hidden="true"') + '><use href="#fart-' + name + '"/></svg>';
  }

  root.FabArt = { ART, sprite, art, has: (k) => !!ART[k] };
})(typeof self !== 'undefined' ? self : this);
