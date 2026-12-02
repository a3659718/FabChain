/*
 * FabChain UI v2 — single-screen dashboard for desktop, tablet and phone.
 * Every input change dry-runs the quarter (FabEngine.previewQuarter) so the map,
 * hints, orders and projected P&L always reflect the plan being typed.
 */
(function () {
  'use strict';

  const E = window.FabEngine;
  const I18N = window.FabI18n;
  const ICO = window.FabIcons;
  const ART = window.FabArt;
  const FX = window.FabFX;
  const META = window.FabMeta;
  const WALK = window.FabWalk;
  let coworkDone = [];
  let busy = false;
  const hudPrev = { cash: null, rep: null };
  const t = I18N.t;
  // Embedded mode (claude.ai artifact): no service worker or file downloads; links carry only #hash
  const EMBED = !!window.FABCHAIN_EMBED;
  const C = E.CONFIG;
  const P = C.products;
  const money = E.fmtMoney;
  const cnt = E.fmtCount;
  const pct = (v) => (v * 100).toFixed(0) + '%';
  const SAVE_KEY = 'fabchain_save_v2';
  const RECORDS_KEY = 'fabchain_records_v1';
  const COACH_KEY = 'fabchain_coach_hidden';
  const TOUR_KEY = 'fabchain_tour_done';
  const PHONE_MAX = 720;
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  let state = null;
  let decisions = null;
  let preview = null;
  let selectedNode = 'fab';
  let layoutMode = null;

  /* ================= map layouts ================= */
  const NODE_W = 180;
  const NODE_H = 96;
  const LAYOUTS = {
    wide: {
      viewBox: '0 0 1100 520',
      nodes: {
        design: [150, 170], equipment: [430, 200], materials: [975, 95], fab: [790, 215],
        testing: [700, 425], packaging: [965, 425], market: [395, 425]
      },
      regions: [
        { key: 'americas', x: 20, y: 40, w: 290, h: 290 },
        { key: 'europe', x: 330, y: 40, w: 230, h: 280 },
        { key: 'eastAsia', x: 600, y: 20, w: 480, h: 300 },
        { key: 'sea', x: 590, y: 345, w: 490, h: 165 },
        { key: 'demand', x: 280, y: 350, w: 240, h: 155 }
      ],
      links: {
        bp: { d: 'M 240 165 Q 470 -40 700 195', dy: -12 },
        eq: { d: 'M 520 205 L 700 220', dy: -12 },
        l1: { d: 'M 885 115 Q 830 125 815 167', dx: -80 },
        l4: { d: 'M 1015 143 C 1065 220 1065 300 1015 377', dx: -38 },
        l2: { d: 'M 850 263 Q 900 310 925 377', dx: -70, dy: 6 },
        pkg: { d: 'M 875 425 L 790 425', dy: -12 },
        l3: { d: 'M 610 425 L 485 425', dy: -12 }
      },
      compact: false
    },
    tall: {
      viewBox: '0 0 440 700',
      nodes: {
        design: [110, 70], materials: [320, 70], equipment: [110, 250], fab: [320, 250],
        packaging: [320, 440], testing: [110, 440], market: [110, 620]
      },
      regions: [],
      links: {
        bp: { d: 'M 170 118 C 200 170 230 185 255 202', hide: true },
        l1: { d: 'M 320 118 L 320 202' },
        eq: { d: 'M 200 250 L 230 250', hide: true },
        l2: { d: 'M 300 298 L 300 392' },
        // no room for a label beside this edge route; its ship icons and the Materials node show the cargo
        l4: { d: 'M 410 90 C 438 160 438 380 410 430', dx: -6, hide: true },
        pkg: { d: 'M 230 440 L 200 440', hide: true },
        l3: { d: 'M 110 488 L 110 572' }
      },
      compact: true
    }
  };
  const NODE_IDS = ['design', 'equipment', 'materials', 'fab', 'packaging', 'testing', 'market'];
  const NODE_LOC = { design: 'US · TW', equipment: 'NL · US · JP', materials: 'JP · DE · KR', fab: 'TW · KR · US · JP · DE · IN', packaging: 'TW · MY · IN', testing: 'TW · SEA · IN', market: null };
  const LINK_DEFS = [
    { id: 'bp', leg: null, kind: 'data' }, { id: 'eq', leg: 'eq', kind: 'tools' }, { id: 'l1', leg: 'l1', kind: 'freight' },
    { id: 'l4', leg: 'l4', kind: 'freight' }, { id: 'l2', leg: 'l2', kind: 'freight' }, { id: 'pkg', leg: null, kind: 'local' },
    { id: 'l3', leg: 'l3', kind: 'freight' }
  ];
  const linkGeo = {};
  const particleSets = {};

  /* ================= control cards ================= */
  const mods = () => E.getModifiers(state, state.quarter);
  const yesNo = () => [['0', t('ui.no')], ['1', t('ui.yes')]];
  const modeOpts = () => [['air', t('opt.air')], ['sea', t('opt.sea')]];

  function whenText(type) {
    const Eq = C.equipment[type];
    const blocked = Eq.viaLeg && mods().blockedLegs.indexOf('eq') >= 0;
    const lead = E.equipLead(state, type, mods());
    const ready = state.quarter + lead;
    const queue = type === 'euv' ? lead - Eq.lead - (blocked ? C.logistics.eqBlockDelay : 0) : 0;
    const s = t('h.online', { q: ready }) + (queue > 0 ? ' · ' + t('h.euvQueue', { n: queue }) : '') +
      (ready > C.totalQuarters ? ' ' + t('h.tooLate') : '');
    return blocked || ready > C.totalQuarters ? '<b class="bad">' + s + '</b>' : s;
  }
  function eqCost(type) { return money(E.equipCost(state, type)); }
  function subsidyPct(type) { return Math.round((1 - E.equipCost(state, type) / C.equipment[type].cost) * 100) + '%'; }
  /** MCU wafer starts requested across every mature site, and whether any hit one of the given limits. */
  function mcuReq(fab) { return fab.mcu.requested + Object.keys(fab.mcuSites || {}).reduce((a, k) => a + fab.mcuSites[k].requested, 0); }
  function mcuLimited(fab, keys) {
    return keys.indexOf(fab.mcu.limitedBy) >= 0 || Object.keys(fab.mcuSites || {}).some((k) => keys.indexOf(fab.mcuSites[k].limitedBy) >= 0);
  }
  function matureCap() { return E.MATURE_SITES.reduce((a, k) => a + state.sites[k].mature, 0); }
  function legHint(leg) {
    const m = mods();
    if (m.blockedLegs.indexOf(leg) >= 0) return '<b class="bad">' + t('h.legBlocked', { m: C.logistics.blockedAirMultiplier }) + (leg === 'l2' ? t('h.legL2') : '') + '</b>';
    return t('h.leg', { d: C.logistics.seaDelay + m.seaExtraDelay });
  }
  function startsHint(st) {
    if (!st) return '';
    const L = st.limits;
    let s = t('h.starts', { cap: cnt(L.capacity), bp: cnt(L.blueprints), wf: cnt(L.wafers), rs: cnt(L.resist) });
    if (st.limitedBy) s = '<b class="bad">' + t('h.limited', { n: cnt(st.started), limit: t('limit.' + st.limitedBy) }) + '</b><br>' + s;
    return s;
  }
  function transitCargo(leg, kind) {
    return state.transit.filter((x) => x.leg === leg).reduce((s, x) => s + x.cargo[kind], 0);
  }
  const signed = (v, digits) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(digits || 0);
  function pkgHint(tc, descKey) {
    return t('h.pkgTech', { cap: '×' + tc.capacity.toFixed(2), y: signed(tc.yieldAdj * 100), cost: '×' + tc.costMult.toFixed(2), v: signed(tc.vmAdd * 100) + '%' }) +
      '<br><span class="muted">' + t(descKey) + '</span>';
  }
  function stackHint(sk, descKey) {
    const price = (sk.priceDelta > 0 ? '+' : sk.priceDelta < 0 ? '−' : '±') + '$' + Math.abs(sk.priceDelta);
    return t('h.hbmStack', { price, y: signed(sk.yieldAdj * 100, 1), v: signed(sk.vmAdd * 100) + '%' }) +
      '<br><span class="muted">' + t(descKey) + '</span>';
  }

  /** Unlocked now, or R&D finishing this quarter (the engine unlocks it before the plan is applied). */
  function isUnlocked(key) {
    if (state.unlocked[key]) return true;
    return state.pendingRd.some((r) => C.rdUnlock[r.project] === key && r.readyQuarter <= state.quarter);
  }

  function rdStatus(project) {
    const key = C.rdUnlock[project];
    if (isUnlocked(key)) return t('ui.unlocked');
    if (state.pendingRd.some((r) => r.project === project)) return t('ui.inProgress');
    return null;
  }

  const CARDS = [
    {
      node: 'design', fields: [
        { key: 'gpuNode', type: 'select',
          options: () => E.NODES.map((n) => [n, t('node.' + n) + (n === 'N3' && !isUnlocked('N3') ? ' (' + t('ui.locked') + ')' : ''), n === 'N3' && !isUnlocked('N3')]),
          hint: () => {
            const n = decisions.gpuNode;
            const cyc = C.nodes[n].cycle > 1 ? ' · <b class="warn">' + t('h.cycle', { n: C.nodes[n].cycle }) + '</b>' : '';
            return t('h.node', { y: pct(E.gpuYield(state, mods(), 'TW', n, decisions.gpuArch)), v: C.nodes[n].valueMult, cost: money(C.nodes[n].processCost) }) + cyc;
          } },
        { key: 'gpuArch', type: 'select',
          options: () => [['mono', t('arch.mono')], ['chiplet', t('arch.chiplet') + (!isUnlocked('chiplet') ? ' (' + t('ui.locked') + ')' : ''), !isUnlocked('chiplet')]],
          hint: () => t('h.arch') },
        { key: 'rdProject', type: 'select',
          options: () => [['none', t('opt.none')]].concat(['n3', 'chiplet', 'cowosL', 'hybrid', 'npo', 'cpo'].map((p) => {
            const st = rdStatus(p);
            return [p, t('rd.' + p) + (st ? ' — ' + st : ''), !!st];
          })),
          hint: () => t('h.rd', { n3: money(C.rd.n3.cost), ch: money(C.rd.chiplet.cost) }) + '<br>' +
            t('h.rdPkg', { l: money(C.rd.cowosL.cost), hb: money(C.rd.hybrid.cost) }) + '<br>' +
            t('h.rdOptics', { npo: money(C.rd.npo.cost), cpo: money(C.rd.cpo.cost) }) },
        { key: 'gpuBlueprints', min: 0, max: 20, step: 1,
          hint: () => t('h.blueprints', { cost: money(P.gpu.blueprintCost), cov: cnt(P.gpu.blueprintCoverage), have: cnt(state.fab.coverage.gpu[decisions.gpuNode]) }) },
        { key: 'mcuBlueprints', min: 0, max: 20, step: 1,
          hint: () => t('h.blueprints', { cost: money(P.mcu.blueprintCost), cov: cnt(P.mcu.blueprintCoverage), have: cnt(state.fab.coverage.mcu) }) }
      ]
    },
    {
      node: 'materials', fields: [
        { key: 'waferOrder', min: 0, max: 200000, step: 100,
          hint: () => t('h.wafer', { price: money(C.materials.waferPrice), stock: cnt(state.fab.rawWafers), sea: cnt(transitCargo('l1', 'wafer')) }) },
        { key: 'resistOrder', min: 0, max: 200000, step: 100,
          hint: () => {
            const m = mods();
            const s = t('h.resist', { price: money(C.materials.resistPrice * m.resistPriceMult), stock: cnt(state.fab.resist) });
            return m.resistMaxOrder < 1e9 ? s + ' · <b class="bad">' + t('h.resistCap', { cap: cnt(m.resistMaxOrder) }) + '</b>' : s;
          } },
        { key: 'hbmOrder', min: 0, max: 200000, step: 500,
          hint: () => t('h.hbm', { price: money(C.materials.hbmPrice), stock: cnt(state.packaging.hbm) }) },
        { key: 'hbmGen', type: 'select', options: () => [['hbm3', 'HBM3'], ['hbm3e', 'HBM3E']], hint: () => t('h.hbmGen') }
      ]
    },
    {
      node: 'equipment', fields: [
        { key: 'euv', min: 0, max: 5, step: 1, hint: () => t('h.euv', { cost: eqCost('euv'), when: whenText('euv') }) },
        { key: 'duv', min: 0, max: 5, step: 1, hint: () => t('h.duv', { cost: eqCost('duv'), when: whenText('duv') }) },
        { key: 'cowos', min: 0, max: 5, step: 1, hint: () => t('h.cowos', { cost: eqCost('cowos'), when: whenText('cowos') }) },
        { key: 'tester', min: 0, max: 5, step: 1, hint: () => t('h.tester', { cost: eqCost('tester'), when: whenText('tester') }) },
        { key: 'fabKR', min: 0, max: 5, step: 1, group: 'sites', hint: () => t('h.fabKR', { cost: eqCost('fabKR'), when: whenText('fabKR') }) },
        { key: 'fabUS', min: 0, max: 5, step: 1, group: 'sites', hint: () => t('h.fabUS', { cost: eqCost('fabUS'), sub: subsidyPct('fabUS'), when: whenText('fabUS') }) }
      ].concat(['fabJP', 'fabDE', 'fabIN', 'osatIN'].map((k) => ({
        key: k, min: 0, max: 5, step: 1, group: 'sites', hint: () => t('h.' + k, { cost: eqCost(k), sub: subsidyPct(k), when: whenText(k) })
      })))
    },
    {
      node: 'fab', fields: E.SITES.map((s) => ({
        key: 'gpuStarts' + s, min: 0, max: 100000, step: 10,
        site: s === 'TW' ? null : () => state.sites[s].adv > 0 || state.pendingInstalls.some((i) => C.equipment[i.type].site === s && C.equipment[i.type].adv),
        disabled: () => state.sites[s].adv <= 0,
        hint: () => (state.sites[s].adv <= 0 ? t('h.siteLocked') : startsHint(preview && preview.report.stats.fab.gpu[s]))
      })).concat([
        { key: 'mcuStarts', min: 0, max: 100000, step: 100, hint: () => startsHint(preview && preview.report.stats.fab.mcu) }
      ]).concat(['JP', 'DE', 'IN'].map((s) => ({
        key: 'mcuStarts' + s, min: 0, max: 100000, step: 100,
        site: () => state.sites[s].mature > 0 || state.pendingInstalls.some((i) => C.equipment[i.type].site === s && C.equipment[i.type].mature),
        disabled: () => state.sites[s].mature <= 0,
        hint: () => (state.sites[s].mature <= 0 ? t('h.siteLockedM') : startsHint(preview && preview.report.stats.fab.mcuSites && preview.report.stats.fab.mcuSites[s]))
      }))).concat([
        { key: 'dispatchEngineers', type: 'select', options: yesNo,
          hint: () => (E.hasYieldPenalty(mods()) ? '<b class="warn">' + t('h.engineers', { cost: money(C.engineers.cost) }) + '</b>' : t('h.engineersIdle')) }
      ])
    },
    {
      node: 'packaging', fields: [
        { key: 'pkgTech', type: 'select',
          options: () => Object.keys(C.pkgTech).map((k) => {
            const u = C.pkgTech[k].unlock;
            const locked = u && !isUnlocked(u);
            return [k, t('pkgt.' + k) + (locked ? ' (' + t('ui.locked') + ')' : ''), locked];
          }),
          hint: () => pkgHint(C.pkgTech[decisions.pkgTech], 'pkgtd.' + decisions.pkgTech) },
        { key: 'hbmStack', type: 'select',
          options: () => Object.keys(C.hbmStack).map((k) => {
            const u = C.hbmStack[k].unlock;
            const locked = u && !isUnlocked(u);
            return [k, t('hbms.' + k) + (locked ? ' (' + t('ui.locked') + ')' : ''), locked];
          }),
          hint: () => stackHint(C.hbmStack[decisions.hbmStack], 'hbmsd.' + decisions.hbmStack) },
        { key: 'optics', type: 'select',
          options: () => Object.keys(C.optics).map((k) => {
            const u = C.optics[k].unlock;
            const locked = u && !isUnlocked(u);
            return [k, t('optics.' + k) + (locked ? ' (' + t('ui.locked') + ')' : ''), locked];
          }),
          hint: () => {
            const o = C.optics[decisions.optics || 'none'];
            return t('h.optics', { cost: '+$' + o.cost, y: signed(o.yieldAdj * 100), v: signed(o.vmAdd * 100) + '%' }) +
              '<br><span class="muted">' + t('opticsd.' + (decisions.optics || 'none')) + '</span>';
          } }
      ]
    },
    {
      node: 'testing', fields: [
        { key: 'testMode', type: 'select', options: () => [['strict', t('opt.strict')], ['fast', t('opt.fast')]],
          hint: () => { const tp = E.testParams(decisions); return t('h.test', { c: pct(tp.catchRate), t: tp.timeFactor.toFixed(2) }); } },
        { key: 'sampleCoverage', min: 10, max: 100, step: 5, disabled: () => decisions.testMode !== 'fast',
          hint: () => (decisions.testMode === 'fast' ? t('h.coverageFast') : t('h.coverageOff')) }
      ]
    },
    {
      node: 'logistics', fields: ['l1', 'l2', 'l3', 'l4'].map((leg) => ({ key: 'leg_' + leg, type: 'select', options: modeOpts, hint: () => legHint(leg) }))
    },
    {
      node: 'finance', fields: [
        { key: 'borrow', min: 0, max: 800, step: 10,
          hint: () => t('h.borrow', { rate: (E.loanRate(state) * 100).toFixed(1), bal: money(state.loan) }) },
        { key: 'repay', min: 0, max: 800, step: 10, disabled: () => state.loan <= 0, hint: () => t('h.repay', { bal: money(state.loan) }) },
        { key: 'spotGpu', min: 0, max: 1000000, step: 500,
          hint: () => t('h.spot', { price: money(E.spotPrice(state, mods(), 'gpu')), stock: cnt(invTotal('gpu')) }) },
        { key: 'spotMcu', min: 0, max: 100000000, step: 10000,
          hint: () => t('h.spot', { price: money(E.spotPrice(state, mods(), 'mcu')), stock: cnt(invTotal('mcu')) }) }
      ]
    }
  ];
  const CARD_TITLE = { design: 'card.design', materials: 'card.materials', equipment: 'card.equipment', fab: 'card.fab', packaging: 'card.packaging', testing: 'card.testing', logistics: 'card.logistics', finance: 'card.finance' };
  const CARD_SUB = { design: 'US · TW', materials: 'JP · DE · KR', equipment: 'NL · US · JP', fab: 'TW · KR · US · JP · DE · IN', packaging: 'TW · MY', testing: 'CP + FT', logistics: '✈ / ⛴', finance: '$' };
  const ALL_FIELDS = [];
  CARDS.forEach((c) => c.fields.forEach((f) => ALL_FIELDS.push(f)));

  function invTotal(p) { const l = state.market.inventory[p]; return l.good + l.bad; }

  let sitesOpen = false;
  const DIFF_KEY = 'fabchain_difficulty';
  function buildControls() {
    const host = $('#control-cards');
    let html = '';
    CARDS.forEach((card) => {
      html += '<div class="card" data-node="' + card.node + '" data-group="' + (['equipment', 'logistics', 'finance'].indexOf(card.node) >= 0 ? 'ops' : 'prod') + '"><h3>' + ICO.icon(ICO.NODE_ICON[card.node], 'card-ico ' + card.node) +
        esc(t(CARD_TITLE[card.node])) + '<small>' + esc(CARD_SUB[card.node]) + '</small></h3>';
      if (card.node === 'equipment') html += '<button type="button" class="linkbtn" data-showroom="euv">' + esc(t('ui.viewMachines')) + ' →</button>';
      if (card.node === 'materials') html += '<button type="button" class="linkbtn mat" data-showroom="wafer">' + esc(t('ui.viewMaterials')) + ' →</button>';
      if (card.node === 'fab') html += '<button type="button" class="linkbtn walk" data-walk="1">' + esc(t('ui.walkFab')) + ' →</button><small class="hint cowork-hint" id="cowork-hint"></small>';
      const grouped = card.fields.filter((f) => f.group === 'sites');
      card.fields.forEach((f) => {
        const id = 'in-' + f.key;
        if (f.group === 'sites' && f === grouped[0]) {
          html += '<details class="field-group" data-group="sites"' + (sitesOpen ? ' open' : '') + '><summary>' + esc(t('ui.moreSites', { n: grouped.length })) + '</summary>';
        }
        const artKey = FIELD_ART[f.key];
        const hasArt = !!artKey && ART.has(artKey);
        html += '<div class="field' + (hasArt ? ' with-art' : '') + '">' +
          (hasArt ? '<button type="button" class="field-art" data-showroom="' + artKey + '" aria-label="' + esc(artName(artKey)) + '">' + ART.art(artKey) + '</button>' : '') +
          '<label for="' + id + '">' + (hasArt ? '' : ICO.icon(ICO.FIELD_ICON[f.key], 'field-ico')) + '<span>' + esc(t('f.' + f.key)) + '</span>' +
          '<button type="button" class="fh-btn" data-fh="' + f.key + '" aria-expanded="false" aria-controls="fh-' + f.key + '" aria-label="?">?</button></label>' +
          '<div class="fh hidden" id="fh-' + f.key + '">' + esc(t('fh.' + f.key)) + '</div>';
        if (f.type === 'select') {
          html += '<select id="' + id + '" data-key="' + f.key + '"></select>';
        } else {
          html += '<div class="num"><button type="button" class="step" data-step="-1" data-for="' + f.key + '" aria-label="−">−</button>' +
            '<input id="' + id + '" data-key="' + f.key + '" type="number" inputmode="numeric" pattern="[0-9]*" min="' + f.min +
            '" max="' + f.max + '" step="' + f.step + '">' +
            '<button type="button" class="step" data-step="1" data-for="' + f.key + '" aria-label="+">+</button></div>';
        }
        html += '<small class="hint" id="hint-' + f.key + '"></small></div>';
        if (f.group === 'sites' && f === grouped[grouped.length - 1]) html += '</details>';
      });
      if (card.node === 'fab') html += '<small class="hint muted sites-note" id="sites-note">' + esc(t('ui.sitesNote')) + '</small>';
      html += '</div>';
    });
    html += '<div class="card projection" data-node="projection"><h3>' + esc(t('ui.projTitle')) + '<small id="proj-q"></small></h3>' +
      '<div id="proj-body"></div>' +
      '<svg id="cash-spark" viewBox="0 0 240 46" preserveAspectRatio="none" aria-hidden="true"></svg>' +
      '<div id="proj-warnings"></div>' +
      '<button type="button" id="btn-end" class="btn primary big"></button></div>';
    host.innerHTML = html;

    $$('[data-key]', host).forEach((el) => {
      el.addEventListener('input', onPlanChange);
      el.addEventListener('change', () => { onPlanChange(); writeDecisions(decisions, true); });
      el.addEventListener('focus', () => {
        const card = el.closest('.card');
        if (card && NODE_IDS.indexOf(card.dataset.node) >= 0) selectNode(card.dataset.node, true);
      });
    });
    // − / +: tap for one step; press and hold to repeat, speeding up (×1 → ×5 → ×20 steps)
    const bump = (b, mult) => {
      const input = $('#in-' + b.dataset.for);
      if (!input || input.disabled) return false;
      const step = Number(input.step) || 1;
      const v = (Number(input.value) || 0) + step * mult * Number(b.dataset.step);
      const nv = Math.max(Number(input.min), Math.min(Number(input.max), v));
      if (String(nv) === input.value) return false;
      input.value = nv;
      onPlanChange();
      return true;
    };
    $$('.step', host).forEach((b) => {
      let timer = null;
      let delay = null;
      let t0 = 0;
      let held = false;
      const stop = () => {
        clearTimeout(delay);
        clearInterval(timer);
        delay = null;
        timer = null;
        if (held) { held = false; writeDecisions(decisions, true); }
      };
      b.addEventListener('pointerdown', (e) => {
        if (e.button != null && e.button !== 0) return;
        e.preventDefault();
        held = true;
        t0 = performance.now();
        bump(b, 1);
        b.classList.add('held');
        delay = setTimeout(() => {
          timer = setInterval(() => {
            const held2 = performance.now() - t0;
            if (!bump(b, held2 > 2600 ? 20 : held2 > 1300 ? 5 : 1)) stop();
          }, 90);
        }, 380);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => { b.classList.remove('held'); stop(); }));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      // keyboard (Enter / Space) still steps once
      b.addEventListener('click', (e) => { if (e.detail === 0 && bump(b, 1)) writeDecisions(decisions, true); });
    });
    $$('[data-showroom]', host).forEach((b) => b.addEventListener('click', () => showShowroom(b.dataset.showroom)));
    $$('[data-walk]', host).forEach((b) => b.addEventListener('click', openFabWalk));
    $$('.fh-btn', host).forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const box = $('#fh-' + b.dataset.fh);
      const open = box.classList.toggle('hidden') === false;
      b.setAttribute('aria-expanded', String(open));
      b.classList.toggle('on', open);
    }));
    $('#btn-end').addEventListener('click', endQuarter);
  }

  function fillSelects() {
    ALL_FIELDS.filter((f) => f.type === 'select').forEach((f) => {
      const el = $('#in-' + f.key);
      const opts = f.options();
      el.innerHTML = opts.map((o) => '<option value="' + o[0] + '"' + (o[2] ? ' disabled' : '') + '>' + esc(o[1]) + '</option>').join('');
    });
  }

  /* ---------- simple mode: only starts and materials are typed; everything else follows the example plan ---------- */
  const SIMPLE_KEY = 'fabchain_simple';
  const SIMPLE_FIELDS = ['gpuStartsTW', 'gpuStartsKR', 'gpuStartsUS', 'mcuStarts', 'mcuStartsJP', 'mcuStartsDE', 'mcuStartsIN', 'waferOrder', 'resistOrder', 'hbmOrder'];
  function isSimple() {
    const v = store.get(SIMPLE_KEY);
    return v == null ? loadRecords().length === 0 : v === '1';
  }
  /** Fill every non-simple decision from the example plan, keeping the player's starts, materials and orders. */
  function simpleAuto(d) {
    if (!isSimple() || !state || state.gameOver || !window.FabGuide) return d;
    const g = window.FabGuide.suggest(state, d, { cnt, money }).d;
    Object.keys(g).forEach((k) => {
      if (SIMPLE_FIELDS.indexOf(k) >= 0 || k === 'acceptOrders' || k === 'cowork') return;
      d[k] = g[k];
    });
    d.legMode = Object.assign({}, g.legMode);
    // masks must cover the starts the player typed, not only the example's
    const P = C.products;
    const gpuStarts = E.SITES.reduce((a, s) => a + (d['gpuStarts' + s] || 0), 0);
    const mcuStarts = E.MATURE_SITES.reduce((a, s) => a + (d[s === 'TW' ? 'mcuStarts' : 'mcuStarts' + s] || 0), 0);
    d.gpuBlueprints = Math.min(20, Math.max(d.gpuBlueprints, Math.ceil((gpuStarts * 2 - (state.fab.coverage.gpu[d.gpuNode] || 0)) / P.gpu.blueprintCoverage)));
    d.mcuBlueprints = Math.min(20, Math.max(d.mcuBlueprints, Math.ceil((mcuStarts * 2 - state.fab.coverage.mcu) / P.mcu.blueprintCoverage)));
    return d;
  }
  function renderSimple() {
    const on = isSimple();
    document.body.classList.toggle('simple-mode', on);
    const b = $('#btn-simple');
    b.textContent = on ? t('sm.on') : t('sm.off');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = t('sm.tip');
    $$('.card[data-node]').forEach((c) => {
      const fields = $$('[data-key]', c).map((el) => el.dataset.key);
      const keep = c.dataset.node === 'projection' || fields.some((k) => SIMPLE_FIELDS.indexOf(k) >= 0);
      c.classList.toggle('simple-hidden', on && !keep);
      $$('.field', c).forEach((f) => {
        const el = $('[data-key]', f);
        f.classList.toggle('simple-hidden', on && keep && !!el && SIMPLE_FIELDS.indexOf(el.dataset.key) < 0);
      });
    });
    const note = $('#simple-note');
    note.classList.toggle('hidden', !on);
    if (on) {
      note.innerHTML = t('sm.note') + ' <button type="button" class="linkbtn" id="sm-see">' + esc(t('sm.see')) + '</button> · ' +
        '<button type="button" class="linkbtn" id="sm-full">' + esc(t('sm.full')) + '</button>';
      $('#sm-see').addEventListener('click', showExample);
      $('#sm-full').addEventListener('click', () => setSimple(false));
    }
  }
  function setSimple(on) {
    store.set(SIMPLE_KEY, on ? '1' : '0');
    decisions = readDecisions();
    writeDecisions(decisions, true);
    renderSimple();
    refreshPreview();
    FX.toast(on ? '🟢' : '🧭', on ? t('sm.toastOn') : t('sm.toastOff'));
  }

  function readDecisions() {
    const d = { legMode: {}, acceptOrders: decisions ? decisions.acceptOrders.slice() : [], cowork: decisions ? decisions.cowork : null,
      crisisChoice: decisions ? decisions.crisisChoice : '',
      surpriseChoice: decisions ? decisions.surpriseChoice : '', surpriseEarly: decisions ? decisions.surpriseEarly : false };
    $$('[data-key]').forEach((el) => {
      const k = el.dataset.key;
      if (k.indexOf('leg_') === 0) d.legMode[k.slice(4)] = el.value;
      else if (el.type === 'number') d[k] = el.value === '' ? 0 : Number(el.value);
      else d[k] = el.value;
    });
    return simpleAuto(E.normalizeDecisions(d));
  }

  function writeDecisions(d, force) {
    $$('[data-key]').forEach((el) => {
      const k = el.dataset.key;
      let v = k.indexOf('leg_') === 0 ? d.legMode[k.slice(4)] : d[k];
      if (k === 'dispatchEngineers') v = String(v);
      if (force || document.activeElement !== el || el.tagName === 'SELECT') el.value = v;
    });
  }

  let planTouched = false;
  function onPlanChange() {
    planTouched = true;
    decisions = readDecisions();
    refreshPreview();
  }

  /* ================= map ================= */
  function currentLayoutMode() { return window.innerWidth <= PHONE_MAX ? 'tall' : 'wide'; }

  function buildMap() {
    layoutMode = currentLayoutMode();
    const L = LAYOUTS[layoutMode];
    const svg = $('#map');
    svg.setAttribute('viewBox', L.viewBox);
    svg.classList.toggle('compact', L.compact);
    const vb = L.viewBox.split(' ').map(Number);
    let h = '<defs>' +
      '<pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" class="dot-fill"/></pattern>' +
      '<marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrow-fill"/></marker>' +
      '<marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrow-red"/></marker>' +
      '</defs><g class="grid">';
    for (let x = 50; x < vb[2]; x += 50) h += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + vb[3] + '"/>';
    for (let y = 50; y < vb[3]; y += 50) h += '<line x1="0" y1="' + y + '" x2="' + vb[2] + '" y2="' + y + '"/>';
    h += '</g><g class="regions">';
    L.regions.forEach((r) => {
      h += '<rect class="region" x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="26"/>' +
        '<text class="region-label" x="' + (r.x + 16) + '" y="' + (r.y + 24) + '">' + esc(t('region.' + r.key).toUpperCase()) + '</text>';
    });
    h += '</g><g class="links">';
    LINK_DEFS.forEach((l) => { h += '<path id="link-' + l.id + '" class="link ' + l.kind + '" d="' + L.links[l.id].d + '" marker-end="url(#arrow)"/>'; });
    h += '</g><g id="particles"></g><g id="transit-icons"></g><g class="link-labels">';
    LINK_DEFS.forEach((l) => { h += '<g id="lbl-' + l.id + '" class="link-label"><rect rx="6" height="20"/><text y="14"></text></g>'; });
    h += '</g><g class="nodes">';
    NODE_IDS.forEach((id) => {
      const c = L.nodes[id];
      const x = c[0] - NODE_W / 2;
      const y = c[1] - NODE_H / 2;
      const loc = NODE_LOC[id] || t('loc.market');
      h += '<g class="node" id="node-' + id + '" data-node="' + id + '" transform="translate(' + x + ',' + y + ')" tabindex="0" role="button" aria-label="' + esc(t('n.' + id)) + '">' +
        '<rect class="node-box" width="' + NODE_W + '" height="' + NODE_H + '" rx="12"/>' +
        '<rect class="node-accent ' + id + '" width="6" height="' + NODE_H + '" rx="3"/>' +
        ICO.svgIcon(ICO.NODE_ICON[id], 12, 5, 24, 'node-ico ' + id) +
        '<text class="node-title" x="41" y="22">' + esc(t('n.' + id)) + '</text>' +
        '<title>' + esc(t('n.' + id) + ' · ' + loc) + '</title>' +
        '<text class="node-line l1" x="16" y="44"></text>' +
        '<text class="node-line l2" x="16" y="62"></text>' +
        '<rect class="ubar-bg" x="16" y="74" width="112" height="8" rx="4"/>' +
        '<rect class="ubar" x="16" y="74" width="0" height="8" rx="4"/>' +
        '<text class="node-util" x="' + (NODE_W - 10) + '" y="83" text-anchor="end"></text>' +
        '<text class="node-flag" x="' + (NODE_W / 2) + '" y="' + (NODE_H + 15) + '" text-anchor="middle"></text>' +
        (GAUGE_NODES.indexOf(id) >= 0 ? '<g class="gauge"><rect class="gauge-bg" x="' + (NODE_W - 12) + '" y="30" width="6" height="40" rx="3"/>' +
          '<rect class="gauge-fill" x="' + (NODE_W - 12) + '" y="70" width="6" height="0" rx="3"/><title></title></g>' : '') +
        '</g>';
    });
    h += '</g>';
    svg.innerHTML = h;
    Object.keys(particleSets).forEach((k) => delete particleSets[k]);

    LINK_DEFS.forEach((l) => {
      const path = $('#link-' + l.id);
      const len = path.getTotalLength();
      const mid = path.getPointAtLength(len / 2);
      const conf = L.links[l.id];
      linkGeo[l.id] = { path, len, mid: { x: mid.x + (conf.dx || 0), y: mid.y + (conf.dy || 0) }, hide: !!conf.hide };
    });
    $$('.node', svg).forEach((g) => {
      g.addEventListener('click', () => selectNode(g.dataset.node));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectNode(g.dataset.node); } });
    });
  }

  function nodeView(id) {
    const s = state;
    const st = preview.report.stats;
    const m = mods();
    const fab = st.fab;
    const gpuReq = E.SITES.reduce((a, k) => a + fab.gpu[k].requested, 0);
    switch (id) {
      case 'design': {
        const ug = gpuReq / Math.max(1, fab.gpu.TW.limits.blueprints);
        const um = mcuReq(fab) / Math.max(1, fab.mcu.limits.blueprints);
        const limited = E.SITES.some((k) => fab.gpu[k].limitedBy === 'blueprints') || mcuLimited(fab, ['blueprints']);
        return {
          lines: [t('nl.masks', { node: t('node.' + fab.node), n: cnt(s.fab.coverage.gpu[fab.node]) }), t('nl.mcuMasks', { n: cnt(s.fab.coverage.mcu) })],
          util: Math.max(ug, um), bottleneck: limited
        };
      }
      case 'materials': {
        const a = fab.materialsAvailable;
        const needW = gpuReq + mcuReq(fab);
        const needR = gpuReq * P.gpu.resistPerWafer + mcuReq(fab) * P.mcu.resistPerWafer;
        const lim = ['wafers', 'resist'];
        const limited = E.SITES.some((k) => lim.indexOf(fab.gpu[k].limitedBy) >= 0) || mcuLimited(fab, lim);
        const hbmUtil = st.packaging.gpu.load > 0 ? Math.min(st.packaging.gpu.load, st.packaging.gpu.capacity) / Math.max(1, st.packaging.gpu.processed + st.packaging.hbmStock) : 0;
        return {
          lines: [t('nl.stock', { w: cnt(s.fab.rawWafers), r: cnt(s.fab.resist) }), t('nl.hbm', { h: cnt(s.packaging.hbm), s: cnt(E.transitUnits(s, 'l4')) })],
          util: Math.max(needW / Math.max(1, a.wafers), needR / Math.max(1, a.resist), hbmUtil),
          bottleneck: limited || st.packaging.gpu.hbmLimited || m.resistPriceMult > 1
        };
      }
      case 'equipment': {
        const pend = s.pendingInstalls.reduce((x, i) => x + i.qty, 0);
        return {
          lines: [t('nl.cap', { a: cnt(s.sites.TW.adv + s.sites.KR.adv + s.sites.US.adv), m: cnt(matureCap()) }),
            t('nl.installing', { n: pend }) + (st.equipment.blocked ? t('nl.licenses') : '')],
          util: null, bottleneck: st.equipment.blocked
        };
      }
      case 'fab': {
        let util = fab.mcu.requested / Math.max(1, s.sites.TW.mature);
        Object.keys(fab.mcuSites || {}).forEach((k) => { if (s.sites[k].mature > 0) util = Math.max(util, fab.mcuSites[k].requested / s.sites[k].mature); });
        E.SITES.forEach((k) => { if (s.sites[k].adv > 0) util = Math.max(util, fab.gpu[k].requested / s.sites[k].adv); });
        const capLimited = E.SITES.some((k) => fab.gpu[k].limitedBy === 'capacity') || mcuLimited(fab, ['capacity']);
        return {
          lines: [t('nl.sites', { tw: cnt(s.sites.TW.adv), kr: cnt(s.sites.KR.adv), us: cnt(s.sites.US.adv) }),
            t('nl.yield', { node: t('node.' + fab.node), y: pct(fab.yields.TW), m: pct(fab.yields.mcu) })],
          util, bottleneck: capLimited || E.hasYieldPenalty(m)
        };
      }
      case 'packaging': {
        const g = st.packaging.gpu;
        const mc = st.packaging.mcu;
        return {
          lines: [t('nl.cowos', { l: cnt(g.load), c: cnt(g.capacity) }), t('pkgts.' + (st.packaging.tech || 'cowosS')) + ' · ' + t('nl.hbmLine', { h: cnt(st.packaging.hbmStock + g.processed), crunch: m.cowosFactor < 1 ? ' ⚠' : '' })],
          util: Math.max(g.load / Math.max(1, g.capacity), mc.load / Math.max(1, mc.capacity)),
          bottleneck: g.backlog > 0 || mc.backlog > 0
        };
      }
      case 'testing': {
        const x = st.testing;
        return {
          lines: [x.mode === 'strict' ? t('nl.strict') : t('nl.fast', { c: pct(x.catchRate) }), t('nl.hours', { n: cnt(Math.round(x.hoursNeeded)), c: cnt(x.hoursCap) })],
          util: x.hoursNeeded / Math.max(1, x.hoursCap), bottleneck: x.hoursNeeded > x.hoursCap + 1e-6
        };
      }
      case 'market': {
        const open = s.orders.filter((o) => o.status === 'active').length;
        const offers = s.orders.filter((o) => o.status === 'offer').length;
        return {
          lines: [t('nl.inv', { g: cnt(invTotal('gpu')), m: cnt(invTotal('mcu')) }), t('nl.orders', { a: open, o: offers })],
          util: null, bottleneck: st.market.failed > 0
        };
      }
      default: return { lines: ['', ''], util: null, bottleneck: false };
    }
  }

  const GAUGE_NODES = ['materials', 'packaging', 'testing', 'market'];
  /** Stock beside a node as a share of one quarter's use (full gauge = two quarters). */
  function gaugeView(id) {
    const s = state;
    const st = preview.report.stats;
    const lotN = (l) => l.good + l.bad;
    if (id === 'materials') {
      const need = E.SITES.reduce((a, k) => a + st.fab.gpu[k].requested, 0) + st.fab.mcu.requested + Object.keys(st.fab.mcuSites || {}).reduce((a, k) => a + st.fab.mcuSites[k].requested, 0);
      return { v: s.fab.rawWafers, per: Math.max(1, need), label: t('gg.wafers') };
    }
    if (id === 'packaging') return { v: lotN(s.packaging.queue.gpu), per: Math.max(1, st.packaging.gpu.capacity), label: t('gg.pkg') };
    if (id === 'testing') return { v: lotN(s.testing.queue.gpu) + lotN(s.testing.queue.mcu) / 100, per: Math.max(1, st.testing.gpu.tested + st.testing.mcu.tested / 100), label: t('gg.test') };
    const owed = s.orders.filter((o) => o.status === 'active').reduce((a, o) => a + (o.product === 'gpu' ? o.qty - o.delivered : (o.qty - o.delivered) / 100), 0);
    return { v: lotN(s.market.inventory.gpu) + lotN(s.market.inventory.mcu) / 100, per: Math.max(1, owed), label: t('gg.market') };
  }
  function renderGauges() {
    GAUGE_NODES.forEach((id) => {
      const g = $('#node-' + id + ' .gauge');
      if (!g) return;
      const gv = gaugeView(id);
      const q = gv.v / gv.per;
      const hgt = Math.min(1, q / 2) * 40;
      const f = $('.gauge-fill', g);
      f.setAttribute('y', 70 - hgt);
      f.setAttribute('height', hgt);
      f.setAttribute('class', 'gauge-fill ' + (q < 0.5 ? 'low' : q > 1.6 ? 'high' : 'ok'));
      $('title', g).textContent = gv.label + ': ' + t('gg.q', { q: q.toFixed(1) });
    });
  }
  /** A ship for cargo at sea and a plane for this quarter's air freight, on each lane, with the unit count. */
  function renderTransit() {
    const host = $('#transit-icons');
    if (!host) return;
    let h = '';
    ['l1', 'l2', 'l3', 'l4'].forEach((leg) => {
      const geo = linkGeo[leg];
      if (!geo) return;
      const route = preview.report.routes[leg];
      const atSea = E.transitUnits(state, leg);
      const flow = preview.report.flows[leg] || 0;
      const icons = [];
      if (atSea > 0) icons.push(['⛴', atSea, 0.28, 'sea']);
      if (flow > 0 && route && route.mode === 'air') icons.push(['✈', flow, 0.72, 'air']);
      else if (flow > 0 && route && route.mode === 'sea') icons.push(['⛴', flow, 0.72, 'sea']);
      icons.forEach(([glyph, n, at, cls]) => {
        const pt = geo.path.getPointAtLength(geo.len * at);
        h += '<g class="tr-icon ' + cls + '" transform="translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')"><circle r="11"/><text y="4.5" text-anchor="middle">' + glyph + '</text>' +
          '<title>' + esc(t(cls === 'sea' ? 'gg.sea' : 'gg.air', { n: cnt(n), leg: t('leg.' + leg) })) + '</title></g>';
      });
    });
    host.innerHTML = h;
  }

  /** Sets a node line, shrinking its font (then its spacing) when it would run past the node's edge. */
  function fitLine(el, text, room) {
    el.textContent = text;
    el.style.fontSize = '';
    el.removeAttribute('textLength');
    el.removeAttribute('lengthAdjust');
    const w = el.getComputedTextLength ? el.getComputedTextLength() : 0;
    if (!w || w <= room) return;
    const base = parseFloat(getComputedStyle(el).fontSize) || 12;
    const fs = Math.max(9.5, base * room / w);
    el.style.fontSize = fs + 'px';
    if (el.getComputedTextLength() > room) {
      el.setAttribute('textLength', room);
      el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
  }

  function renderMap() {
    renderGauges();
    renderTransit();
    const compact = LAYOUTS[layoutMode].compact;
    NODE_IDS.forEach((id) => {
      const g = $('#node-' + id);
      const v = nodeView(id);
      // keep each line inside the node, clear of the stock gauge on the right edge
      const room = NODE_W - 16 - (GAUGE_NODES.indexOf(id) >= 0 ? 18 : 8);
      fitLine($('.l1', g), v.lines[0], room);
      fitLine($('.l2', g), v.lines[1], room);
      const bar = $('.ubar', g);
      const utilText = $('.node-util', g);
      if (v.util == null) {
        bar.setAttribute('width', 0);
        $('.ubar-bg', g).classList.add('hidden');
        utilText.textContent = '';
      } else {
        $('.ubar-bg', g).classList.remove('hidden');
        bar.setAttribute('width', Math.max(0, Math.min(1, v.util)) * 112);
        bar.setAttribute('class', 'ubar ' + (v.util > 1.0001 ? 'over' : v.util > 0.85 ? 'high' : 'ok'));
        utilText.textContent = v.util > 9.99 ? '>999%' : pct(v.util);
      }
      g.classList.toggle('bottleneck', !!v.bottleneck);
      g.classList.toggle('selected', selectedNode === id);
      $('.node-flag', g).textContent = v.bottleneck ? t('ui.bottleneck') : '';
    });

    const r = preview.report;
    LINK_DEFS.forEach((l) => {
      const geo = linkGeo[l.id];
      const lbl = $('#lbl-' + l.id);
      let text = '';
      let mode = 'data';
      let blocked = false;
      const flow = r.flows[l.id] || 0;
      let atSea = 0;
      if (l.leg && l.leg !== 'eq') {
        const route = r.routes[l.leg];
        blocked = route.blocked;
        mode = route.mode;
        atSea = E.transitUnits(state, l.leg);
        const head = blocked ? t('lbl.blocked') : (mode === 'air' ? (compact ? '✈' : t('opt.air')) : (compact ? '⛴' : t('opt.sea')));
        text = head + (atSea > 0 ? ' · ' + (compact ? cnt(atSea) : t('lbl.atSea', { n: cnt(atSea) })) : '');
      } else if (l.id === 'eq') {
        blocked = r.routes.eq.blocked;
        const pend = state.pendingInstalls.reduce((x, i) => x + i.qty, 0);
        text = blocked ? t('lbl.license') : (pend ? t('lbl.toolsPending', { n: pend }) : t('lbl.tools'));
        mode = 'tools';
      } else if (l.id === 'bp') {
        text = t('lbl.mask', { n: cnt(flow) });
      } else if (l.id === 'pkg') {
        text = t('lbl.onsite');
        mode = 'local';
      }
      geo.path.setAttribute('class', 'link ' + l.kind + ' ' + mode + (blocked ? ' blocked' : '') + (flow > 0 || atSea > 0 ? ' active' : ''));
      geo.path.setAttribute('marker-end', blocked ? 'url(#arrow-red)' : 'url(#arrow)');
      const hide = geo.hide && !blocked;
      lbl.setAttribute('class', 'link-label' + (blocked ? ' blocked' : '') + (hide ? ' hidden' : ''));
      const tx = $('text', lbl);
      tx.textContent = text;
      const w = Math.max(30, measure(text) + 16);
      $('rect', lbl).setAttribute('width', w);
      // keep the label inside the map (routes along the edge would push it out)
      const vbW = $('#map').viewBox.baseVal.width || 1100;
      const lx = Math.min(Math.max(4, geo.mid.x - w / 2), vbW - w - 4);
      lbl.setAttribute('transform', 'translate(' + lx + ',' + (geo.mid.y - 10) + ')');
      tx.setAttribute('x', w / 2);

      let count = flow > 0 ? Math.min(9, 2 + Math.round(Math.log10(flow + 1))) : 0;
      if (count === 0 && atSea > 0) count = 2;
      const speed = mode === 'sea' ? 0.07 : mode === 'air' ? 0.32 : mode === 'tools' ? 0.12 : 0.2;
      setParticles(l.id, count, speed, mode + (blocked ? ' blocked' : ''));
    });
  }

  // CJK glyphs are about twice as wide as Latin ones in the label font
  function measure(text) {
    let w = 0;
    for (const ch of text) w += ch.charCodeAt(0) >= 0x2E80 ? 11.5 : 6.6;
    return w;
  }

  function setParticles(id, count, speed, cls) {
    let set = particleSets[id];
    const host = $('#particles');
    if (!set) { set = { id, els: [], speed }; particleSets[id] = set; }
    set.speed = speed;
    while (set.els.length < count) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', 4);
      host.appendChild(c);
      set.els.push(c);
    }
    while (set.els.length > count) set.els.pop().remove();
    set.els.forEach((c) => c.setAttribute('class', 'particle ' + cls));
    if (REDUCED_MOTION) placeParticles(0);
  }

  function placeParticles(tSec) {
    Object.keys(particleSets).forEach((k) => {
      const set = particleSets[k];
      const geo = linkGeo[k];
      const n = set.els.length;
      set.els.forEach((c, i) => {
        const f = ((tSec * set.speed) + i / n) % 1;
        const pt = geo.path.getPointAtLength(f * geo.len);
        c.setAttribute('cx', pt.x.toFixed(1));
        c.setAttribute('cy', pt.y.toFixed(1));
      });
    });
  }

  function animate(ts) {
    if (!document.hidden) placeParticles(ts / 1000);
    requestAnimationFrame(animate);
  }

  /* ================= inspector ================= */
  function row(k, v, cls) { return '<div class="kv"><span>' + k + '</span><b class="' + (cls || '') + '">' + v + '</b></div>'; }

  function inspectorHtml(id) {
    const s = state;
    const r = preview.report;
    const st = r.stats;
    const m = mods();
    let h = '<div class="panel-head"><h2>' + ICO.icon(ICO.NODE_ICON[id], 'card-ico ' + id) + esc(t('n.' + id)) + '</h2><span class="muted">' +
      esc(NODE_LOC[id] || t('loc.market')) + '</span></div><div class="insp">';
    switch (id) {
      case 'design':
        h += '<p>' + t('i.design') + '</p>' + row(t('i.currentNode'), t('node.' + s.gpuNode)) + row(t('i.arch'), t('arch.' + s.gpuArch));
        E.NODES.forEach((n) => { h += row(t('i.coverage', { node: t('node.' + n) }), cnt(s.fab.coverage.gpu[n])); });
        h += row(t('i.coverage', { node: 'MCU 28nm' }), cnt(s.fab.coverage.mcu));
        ['n3', 'chiplet', 'cowosL', 'hybrid', 'npo', 'cpo'].forEach((p) => { h += row(t('i.rd') + ' · ' + t('rd.' + p), rdStatus(p) || t('ui.locked')); });
        break;
      case 'materials':
        h += '<p>' + t('i.materials') + '</p>' + materialsGallery() + row(t('i.rawWafers'), cnt(s.fab.rawWafers)) + row(t('i.resist'), cnt(s.fab.resist)) +
          row(t('i.hbm'), cnt(s.packaging.hbm)) +
          row(t('i.inTransit'), cnt(transitCargo('l1', 'wafer')) + ' / ' + cnt(transitCargo('l1', 'resist')) + ' / ' + cnt(E.transitUnits(s, 'l4'))) +
          row(t('i.resistPrice'), money(C.materials.resistPrice * m.resistPriceMult), m.resistPriceMult > 1 ? 'bad' : '');
        break;
      case 'equipment':
        h += '<p>' + t('i.equipment') + '</p>' + equipmentGallery();
        E.SITES.forEach((k) => { h += row(t('i.siteCap', { site: t('site.' + k) }), s.sites[k].adv > 0 ? cnt(s.sites[k].adv) + ' wf/Q' : t('ui.notBuilt')); });
        E.MATURE_SITES.forEach((k) => { h += row(t('i.matureCap', { site: t('site.' + k) }), s.sites[k].mature > 0 ? cnt(s.sites[k].mature) + ' wf/Q' : t('ui.notBuilt')); });
        h += row(t('i.cowosCap'), cnt(s.capacity.cowos)) + row(t('i.testCap'), cnt(s.capacity.testHours) + ' h' + (s.capacity.testHoursIN ? ' · ' + t('i.testIN', { n: cnt(s.capacity.testHoursIN) }) : ''));
        if (s.sites.IN.mature > 0 || s.siteRamp.IN < C.sites.IN.rampD0) h += row(t('i.rampIN'), '×' + s.siteRamp.IN.toFixed(2), s.siteRamp.IN > 1.2 ? 'warn' : '');
        E.NODES.forEach((n) => { h += row(t('i.d0', { node: t('node.' + n) }), s.d0[n].toFixed(3)); });
        break;
      case 'fab': {
        h += '<p>' + t('i.fab') + '</p><button type="button" class="linkbtn walk" data-walk="1">' + esc(t('ui.walkFab')) + ' →</button>';
        E.SITES.forEach((k) => {
          const f = st.fab.gpu[k];
          if (s.sites[k].adv <= 0 && f.requested === 0) return;
          const y = st.fab.yields[k];
          const py = E.gpuPkgYield(s, st.fab.arch, decisions.hbmGen);
          h += '<h4>' + t('prod.gpu') + ' · ' + t('site.' + k) + ' · ' + t('node.' + st.fab.node) + '</h4>' +
            row(t('i.startsReq'), cnt(f.requested) + ' → ' + cnt(f.started), f.limitedBy ? 'bad' : '') +
            row(t('i.fabYield'), pct(y), E.hasYieldPenalty(m) && (k === 'TW' || m.globalYieldPenalty > 0) ? 'bad' : '') +
            '<div class="formula">' + t('i.formula', { w: cnt(f.started), dpw: P.gpu.diesPerWafer, fy: pct(y), py: pct(py), n: cnt(Math.round(f.started * P.gpu.diesPerWafer * y * py)), q: s.quarter + 1 }) + '</div>';
        });
        const f = st.fab.mcu;
        const y = st.fab.yields.mcu;
        h += '<h4>' + t('prod.mcu') + ' · 28nm</h4>' + row(t('i.startsReq'), cnt(f.requested) + ' → ' + cnt(f.started), f.limitedBy ? 'bad' : '') +
          row(t('i.fabYield'), pct(y)) +
          '<div class="formula">' + t('i.formula', { w: cnt(f.started), dpw: P.mcu.diesPerWafer, fy: pct(y), py: pct(s.pkgYield.mcu), n: cnt(Math.round(f.started * P.mcu.diesPerWafer * y * s.pkgYield.mcu)), q: s.quarter + 1 }) + '</div>';
        Object.keys(st.fab.mcuSites || {}).forEach((k) => {
          const g = st.fab.mcuSites[k];
          if (s.sites[k].mature <= 0 && g.requested === 0) return;
          const yk = st.fab.yields['mcu' + k];
          h += '<h4>' + t('prod.mcu') + ' · ' + t('site.' + k) + ' · 28nm</h4>' + row(t('i.startsReq'), cnt(g.requested) + ' → ' + cnt(g.started), g.limitedBy ? 'bad' : '') +
            row(t('i.fabYield'), pct(yk), yk < y - 0.02 ? 'warn' : '') + '<div class="note small">' + t('perk.' + k) + '</div>';
        });
        h += row(t('i.outputQ'), 'GPU ' + cnt(st.fab.out.gpu.good) + ' · MCU ' + cnt(st.fab.out.mcu.good));
        break;
      }
      case 'packaging':
        h += '<p>' + t('i.packaging') + '</p>';
        E.PRODUCTS.forEach((p) => {
          const k = st.packaging[p];
          h += '<h4>' + t('prod.' + p) + ' · ' + t('pkg.' + p) + '</h4>' + row(t('i.queue'), cnt(k.load)) +
            row(t('i.capacity'), cnt(k.capacity), p === 'gpu' && m.cowosFactor < 1 ? 'bad' : '') + row(t('i.processed'), cnt(k.processed)) +
            row(t('i.backlog'), cnt(k.backlog), k.backlog > 0 ? 'bad' : '') + row(t('i.wasted'), cnt(k.wastedOnBad), k.wastedOnBad > 100 ? 'warn' : '') +
            row(t('i.pkgYield'), pct(k.yieldEff));
        });
        h += row(t('i.hbm'), cnt(st.packaging.hbmStock), st.packaging.gpu.hbmLimited ? 'bad' : '') +
          row(t('i.pkgTech'), t('pkgt.' + (st.packaging.tech || 'cowosS'))) +
          row(t('i.hbmStack'), t('hbms.' + (st.packaging.stack || 'mrmuf'))) +
          row(t('i.optics'), t('optics.' + (st.packaging.optics || 'none')));
        break;
      case 'testing': {
        const x = st.testing;
        h += '<p>' + t('i.testing') + '</p>' + row(t('i.mode'), x.mode === 'strict' ? t('opt.strict') : t('opt.fast')) + row(t('i.catch'), pct(x.catchRate)) +
          row(t('i.hours'), cnt(Math.round(x.hoursNeeded)) + ' / ' + cnt(x.hoursCap), x.hoursNeeded > x.hoursCap ? 'bad' : '');
        E.PRODUCTS.forEach((p) => {
          const k = x[p];
          h += '<h4>' + t('prod.' + p) + '</h4>' + row(t('i.testedPassed'), cnt(k.tested) + ' → ' + cnt(k.passed)) +
            row(t('i.testYield'), k.tested ? pct(k.testYield) : '—') + row(t('i.escaped'), cnt(k.escaped), k.escaped > 0 ? 'bad' : '') +
            row(t('i.backlog'), cnt(k.backlog), k.backlog > 0 ? 'bad' : '');
        });
        break;
      }
      case 'market':
        h += '<p>' + t('i.market') + '</p>' + row(t('i.stock', { p: 'GPU' }), cnt(invTotal('gpu'))) + row(t('i.stock', { p: 'MCU' }), cnt(invTotal('mcu'))) +
          row(t('i.projDelivered'), 'GPU ' + cnt(st.market.delivered.gpu) + ' · MCU ' + cnt(st.market.delivered.mcu)) +
          row(t('i.spotPrice'), 'GPU ' + money(st.market.spotPrice.gpu) + ' · MCU ' + money(st.market.spotPrice.mcu)) +
          row(t('i.failing'), String(st.market.failed), st.market.failed ? 'bad' : '') +
          rivalRows() +
          row(t('i.pendingRma'), cnt(s.pendingRma.reduce((x, y) => x + y.units, 0)), s.pendingRma.length ? 'bad' : '');
        break;
      default: break;
    }
    h += '<div class="note"><b>' + t('ui.industryNote') + '</b> ' + t('note.' + id) + '</div>';
    return h + '</div>';
  }

  const MATERIALS = ['wafer', 'resist', 'hbm'];
  const FIELD_ART = {
    euv: 'euv', duv: 'duv', cowos: 'cowos', tester: 'tester', fabKR: 'fabKR', fabUS: 'fabUS',
    fabJP: 'fabJP', fabDE: 'fabDE', fabIN: 'fabIN', osatIN: 'osatIN',
    waferOrder: 'wafer', resistOrder: 'resist', hbmOrder: 'hbm',
    pkgTech: 'cowos', hbmStack: 'hbm'
  };
  function artName(k) { return MATERIALS.indexOf(k) >= 0 ? t('mat.' + k) : t('eq.' + k); }

  /** Installed count per machine type, derived from capacity above the starting line. */
  function installedCount(type) {
    const I = C.initial;
    const Q = C.equipment;
    switch (type) {
      case 'euv': return Math.round((state.sites.TW.adv - I.sites.TW.adv) / Q.euv.adv);
      case 'duv': return Math.round((state.sites.TW.mature - I.sites.TW.mature) / Q.duv.mature);
      case 'cowos': return Math.round((state.capacity.cowos - I.cowos) / Q.cowos.cowos);
      case 'tester': return Math.round((state.capacity.testHours - I.testHours) / Q.tester.testHours);
      case 'fabKR': return Math.round(state.sites.KR.adv / Q.fabKR.adv);
      case 'fabUS': return Math.round(state.sites.US.adv / Q.fabUS.adv);
      case 'fabJP': case 'fabDE': case 'fabIN': return Math.round(state.sites[Q[type].site].mature / Q[type].mature);
      case 'osatIN': return Math.round(state.capacity.testHoursIN / Q.osatIN.testHours);
      default: return 0;
    }
  }

  function machineStat(type) {
    const pend = state.pendingInstalls.filter((i) => i.type === type);
    const pendN = pend.reduce((x, i) => x + i.qty, 0);
    const base = ['euv', 'duv', 'cowos', 'tester'].indexOf(type) < 0 ? '' : t('g.base') + ' + ';
    return base + t('g.installed', { n: installedCount(type) }) +
      (pendN ? ' · <span class="warn">' + t('g.pending', { n: pendN, q: Math.min.apply(null, pend.map((i) => i.readyQuarter)) }) + '</span>' : '') +
      ' · ' + eqCost(type);
  }

  function equipmentGallery() {
    return '<div class="gallery">' + C.equipmentOrder.map((type) =>
      '<button type="button" class="machine" data-showroom="' + type + '">' + ART.art(type, 'machine-art') +
      '<span class="mbody"><b>' + esc(t('eq.' + type)) + '</b><small>' + esc(t('eqd.' + type)) + '</small>' +
      '<span class="mstat">' + machineStat(type) + '</span></span></button>'
    ).join('') + '</div>';
  }

  function materialStat(k) {
    if (k === 'wafer') return t('g.stock', { n: cnt(state.fab.rawWafers), price: money(C.materials.waferPrice) });
    if (k === 'resist') return t('g.stock', { n: cnt(state.fab.resist), price: money(C.materials.resistPrice * mods().resistPriceMult) });
    return t('g.stock', { n: cnt(state.packaging.hbm), price: money(C.materials.hbmPrice) });
  }

  function materialsGallery() {
    return '<div class="gallery">' + MATERIALS.map((k) =>
      '<button type="button" class="machine mat" data-showroom="' + k + '">' + ART.art(k, 'machine-art') +
      '<span class="mbody"><b>' + esc(artName(k)) + '</b><small>' + esc(t('matd.' + k)) + '</small>' +
      '<span class="mstat">' + materialStat(k) + '</span></span></button>'
    ).join('') + '</div>';
  }

  /** Full-size showroom: one drawing large, the rest of its set as a thumbnail strip. */
  function showShowroom(type) {
    const isMat = MATERIALS.indexOf(type) >= 0;
    const order = isMat ? MATERIALS : C.equipmentOrder;
    const i = Math.max(0, order.indexOf(type));
    const cur = order[i];
    const stat = isMat ? materialStat(cur) : machineStat(cur) + ' · ' + t('h.online', { q: state.quarter + C.equipment[cur].lead });
    const h = '<h2 id="modal-title">' + t(isMat ? 'ui.materialsRoom' : 'ui.showroom') + '</h2>' +
      '<div class="showroom-stage">' + ART.art(cur, 'showroom-art', esc(artName(cur))) + '</div>' +
      '<h3 class="showroom-name">' + esc(artName(cur)) + '</h3><p>' + esc(t((isMat ? 'matd.' : 'eqd.') + cur)) + '</p>' +
      '<p class="mstat">' + stat + '</p>' +
      '<div class="showroom-strip' + (isMat ? ' three' : '') + '">' + order.map((k) => '<button type="button" class="thumb' + (k === cur ? ' on' : '') + '" data-room="' + k + '" aria-label="' + esc(artName(k)) + '">' + ART.art(k) + '</button>').join('') + '</div>';
    openModal(h, [
      { label: '←', keepOpen: true, onClick: () => showShowroom(order[(i + order.length - 1) % order.length]) },
      { label: '→', keepOpen: true, onClick: () => showShowroom(order[(i + 1) % order.length]) },
      { label: t('ui.close'), primary: true }
    ]);
    $$('[data-room]').forEach((b) => b.addEventListener('click', () => showShowroom(b.dataset.room)));
  }

  function rivalRows() {
    const rv = E.rivalStatus(state, state.quarter);
    if (!rv) return '';
    const rel = rv.gap < 0 ? t('i.rivalAhead') : rv.gap > 0 ? t('i.rivalBehind') : t('i.rivalLevel');
    let h = row(t('i.rivalNode'), t('node.' + rv.node) + ' · ' + rel, rv.gap < 0 ? 'bad' : rv.gap > 0 ? 'good' : '') +
      row(t('i.rivalPlan'), 'Q' + rv.n3Quarter);
    [1, 2].forEach((k) => {
      const f = E.forecast(state, state.quarter + k);
      if (f) h += row(t('i.forecast', { q: f.quarter }), 'GPU ' + cnt(f.gpu.est) + ' · MCU ' + cnt(f.mcu.est));
    });
    return h;
  }

  function selectNode(id, fromInput) {
    if (NODE_IDS.indexOf(id) < 0) return;
    selectedNode = id;
    $$('.card').forEach((c) => c.classList.toggle('focus', c.dataset.node === id));
    renderInspector();
    NODE_IDS.forEach((n) => $('#node-' + n).classList.toggle('selected', selectedNode === n));
    if (!fromInput && layoutMode === 'tall') {
      const el = $('#inspector');
      if (el) el.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
    }
  }
  function renderInspector() {
    const box = $('#inspector');
    box.innerHTML = inspectorHtml(selectedNode);
    $$('[data-showroom]', box).forEach((b) => b.addEventListener('click', () => showShowroom(b.dataset.showroom)));
    $$('[data-walk]', box).forEach((b) => b.addEventListener('click', openFabWalk));
  }

  /* ================= HUD, orders, log, projection ================= */
  function renderHud() {
    $('#hud-quarter').textContent = 'Q' + state.quarter + ' / ' + C.totalQuarters;
    $('#hud-qbar').style.width = (state.quarter / C.totalQuarters * 100) + '%';
    const cashEl = $('#hud-cash');
    FX.tweenNumber(cashEl, hudPrev.cash, state.cash, money);
    hudPrev.cash = state.cash;
    cashEl.className = state.cash < 0 ? 'bad' : '';
    const last = state.history[state.history.length - 1];
    const delta = $('#hud-cash-delta');
    if (last) {
      delta.textContent = (last.profit >= 0 ? '▲ ' : '▼ ') + money(Math.abs(last.profit)) + ' ' + t('ui.lastQ');
      delta.className = 'delta ' + (last.profit >= 0 ? 'good' : 'bad');
    } else delta.textContent = '';
    FX.tweenNumber($('#hud-rep'), hudPrev.rep, state.reputation, (v) => v.toFixed(0) + ' / 100');
    hudPrev.rep = state.reputation;
    const rb = $('#hud-repbar');
    rb.style.width = state.reputation + '%';
    rb.className = state.reputation < 35 ? 'bad' : state.reputation < 60 ? 'warn' : 'good';
    const headroom = C.creditLine + Math.min(0, state.cash);
    $('#hud-debt').textContent = money(state.loan) + ' / ' + money(headroom);
    const r = E.roic(state);
    $('#hud-roic').textContent = r == null ? '' : t('ui.roic') + ' ' + (r * 100).toFixed(0) + '%';
    $('#hud-roic').className = 'delta ' + (r == null ? '' : r >= 0 ? 'good' : 'bad');

    const chips = state.activeEvents.filter((e) => e.endQuarter >= state.quarter).map((e) => {
      const desc = t('ev.' + e.id + '.desc', { leg: e.data.leg ? { t: 'leg.' + e.data.leg } : '' });
      return '<span class="chip' + (e.repaired ? ' fixed' : '') + '" title="' + esc(desc) + '">⚠ ' + esc(t('ev.' + e.id + '.name')) +
        ' <small>' + t('ui.qLeft', { n: e.endQuarter - state.quarter + 1 }) + '</small></span>';
    });
    if (state.quarter % C.eventEvery === 0 && state.quarter < C.totalQuarters) chips.push('<span class="chip soon">' + esc(t('ui.crisisSoon')) + '</span>');
    const rv = E.rivalStatus(state, state.quarter);
    if (rv) {
      if (rv.gap < 0) chips.push('<span class="chip">' + esc(t('rv.behind', { node: t('node.' + rv.node) })) + '</span>');
      else if (rv.gap > 0) chips.push('<span class="chip good">' + esc(t('rv.ahead')) + '</span>');
      if (rv.priceWar) chips.push('<span class="chip">' + esc(t('rv.priceWar')) + '</span>');
      if (state.quarter === rv.n3Quarter - 1) chips.push('<span class="chip soon">' + esc(t('rv.soon')) + '</span>');
    }
    const fsp = !state.gameOver ? E.pendingSurprise(state) : null;
    if (fsp) {
      const done = decisions && decisions.surpriseEarly;
      chips.push('<button type="button" class="chip ' + (done ? 'good' : 'soon') + ' sp-chip" data-walk="1">' +
        esc(done ? t('sp.chipDone') : t('sp.chip', { fac: t('fac.' + E.SURPRISE_FLOOR[fsp.id].fac + '.name') })) + '</button>');
    }
    if (state.difficulty && state.difficulty !== 'normal') chips.unshift('<span class="chip diff-' + state.difficulty + '">' + esc(t('df.' + state.difficulty)) + '</span>');
    $('#hud-events').innerHTML = chips.join('');
    $$('#hud-events [data-walk]').forEach((b) => b.addEventListener('click', openFabWalk));
    $('#btn-lang').textContent = t('ui.langSwitch');
  }

  /** Quarter 1 of the tutorial: a live checklist that ticks itself as the player does each step. */
  function firstQuarterChecklist() {
    const items = [
      ['orders', decisions.acceptOrders.length > 0, () => $('#sec-orders')],
      ['plan', planTouched, () => $('#btn-example')],
      ['check', planTouched && decisions.acceptOrders.length > 0, () => (window.innerWidth <= 1180 ? $('#bottombar') : $('.projection'))],
      ['end', false, () => (window.innerWidth <= 1180 ? $('#btn-end-mobile') : $('#btn-end'))]
    ];
    return '<span class="q1-title">' + esc(t('q1.title')) + '</span><ol class="q1-list">' + items.map((it, i) =>
      '<li class="' + (it[1] ? 'done' : '') + '"><span class="q1-box" aria-hidden="true">' + (it[1] ? '✓' : i + 1) + '</span>' +
      '<span>' + esc(t('q1.' + it[0])) + '</span> <button type="button" class="linkbtn q1-show" data-q1="' + i + '">' + esc(t('coach.show')) + '</button></li>').join('') + '</ol>';
  }
  const Q1_TARGETS = [() => $('#sec-orders'), () => $('#btn-example'), () => (window.innerWidth <= 1180 ? $('#bottombar') : $('.projection')),
    () => (window.innerWidth <= 1180 ? $('#btn-end-mobile') : $('#btn-end'))];

  function renderCoach() {
    const box = $('#coach');
    const tip = E.SCENARIOS[state.scenarioId].coach ? t('coach.' + state.quarter) : null;
    const hidden = store.get(COACH_KEY) === '1';
    if (!tip || tip === 'coach.' + state.quarter || hidden || state.gameOver) { box.classList.add('hidden'); return; }
    if (state.quarter === 1) {
      $('#coach-text').innerHTML = firstQuarterChecklist();
      $$('.q1-show', box).forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.q1);
        const el = Q1_TARGETS[i]();
        if (el) window.FabTour.spot(el, t('q1.title'), esc(t('q1.' + ['orders', 'plan', 'check', 'end'][i] + 'D')), tourLabels());
      }));
      const s0 = $('#coach-show');
      if (s0) s0.classList.add('hidden');
      box.classList.add('q1');
      box.classList.remove('hidden');
      return;
    }
    box.classList.remove('q1');
    $('#coach-text').textContent = tip;
    let show = $('#coach-show');
    if (!show) {
      show = document.createElement('button');
      show.type = 'button';
      show.id = 'coach-show';
      show.className = 'btn small coach-show';
      $('#coach-hide').before(show);
      show.addEventListener('click', () => {
        const el = coachTarget(state.quarter);
        if (el) window.FabTour.spot(el, t('ui.tutorialTip'), esc(t('coach.' + state.quarter)), tourLabels());
      });
    }
    show.textContent = t('coach.show');
    const ct = coachTarget(state.quarter);
    show.classList.toggle('hidden', !ct || !ct.offsetParent);
    box.classList.remove('hidden');
  }

  /** The control each tutorial coach tip talks about. */
  function coachTarget(q) {
    const field = (id) => { const el = $(id); return el ? (el.closest('.field') || el) : null; };
    const map = {
      1: () => $('#sec-orders'), 2: () => field('#in-gpuBlueprints'), 3: () => field('#in-leg_l1'),
      4: () => $('.card[data-node=equipment]'), 5: () => field('#in-dispatchEngineers'), 6: () => field('#in-testMode'),
      7: () => $('.card[data-node=finance]'), 8: () => $('.card[data-node=packaging]'), 9: () => $('.forecast'),
      10: () => $('.card[data-node=fab] [data-walk]'), 11: () => $('#btn-more')
    };
    return map[q] ? revealCard(map[q]()) : null;
  }

  function tourLabels() {
    return { skip: t('tour.skip'), back: t('tour.back'), next: t('tour.next'), finish: t('tour.finishBtn'), gotIt: t('tour.gotIt'),
      step: t('tour.step'), nice: t('tour.nice') };
  }

  /* ---------- first-time tips: one short spotlight the first time each feature shows up ---------- */
  const HINT_KEY = 'fabchain_hints_seen';
  const HINTS = [
    { id: 'crisis', el: () => visible($('#crisis-card')) },
    { id: 'surprise', el: () => visible($('.sp-chip.soon')) },
    { id: 'compare', el: () => visible($('#orders-list .ocmp')) },
    { id: 'group', el: () => visible($('#orders-list .ogroup-more')) },
    { id: 'gauges', el: () => (state.quarter >= 2 ? visible($('#map .gauge')) : null) }
  ];
  function visible(el) {
    if (!el || el.classList.contains('hidden')) return null;
    const r = el.getBoundingClientRect();
    return r.width || r.height ? el : null;
  }
  function hintsSeen() {
    try { return JSON.parse(store.get(HINT_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function hintsOff() { return hintsSeen().off === 1; }
  let hintTimer = 0;
  /** Shows at most one unseen tip, after the page settles and only when nothing else is on screen. */
  function queueHint() {
    clearTimeout(hintTimer);
    hintTimer = setTimeout(showHint, 700);
  }
  function showHint() {
    if (!state || state.gameOver || busy || !window.FabTour || window.FabTour.active() || hintsOff()) return;
    if (store.get(TOUR_KEY) !== '1') return; // the first-run tour comes first
    if (!$('#modal').classList.contains('hidden') || document.body.classList.contains('fw-open')) return;
    const seen = hintsSeen();
    const h = HINTS.find((x) => !seen[x.id] && x.el());
    if (!h) return;
    seen[h.id] = 1;
    store.set(HINT_KEY, JSON.stringify(seen));
    activeHint = h.id;
    window.FabTour.start([{ target: () => h.el(), title: t('hint.' + h.id + '.t'), text: esc(t('hint.' + h.id + '.d')) + '<br><small class="muted">' + esc(t('hint.once')) + '</small>' }],
      { labels: tourLabels(), single: true, onEnd: () => { activeHint = null; } });
  }
  let activeHint = null;
  /** A dialog that opens over a tip (e.g. the quarter report) takes the tip down; it shows again later. */
  function yieldHint() {
    clearTimeout(hintTimer);
    if (!activeHint || !window.FabTour || !window.FabTour.active()) return;
    const seen = hintsSeen();
    delete seen[activeHint];
    store.set(HINT_KEY, JSON.stringify(seen));
    window.FabTour.end();
  }

  function tourSteps() {
    const step = (key, target, extra) => Object.assign({ target, title: t('tour.' + key + '.t'), text: esc(t('tour.' + key + '.d')) }, extra || {});
    return [
      step('welcome', null),
      step('hud', () => $('.hud-stats')),
      step('map', () => $('#map')),
      step('pkg', () => $('#node-packaging')),
      step('orders', () => $('#sec-orders'), {
        waitFor: () => decisions.acceptOrders.length > 0 || !state.orders.some((o) => o.status === 'offer'),
        tryText: t('tour.orders.try')
      }),
      step('forecast', () => $('.forecast') || $('#sec-orders')),
      step('cards', () => revealCard($('.card[data-node=design]'))),
      step('fab', () => revealCard($('.card[data-node=fab]'))),
      step('packaging', () => revealCard($('.card[data-node=packaging]'))),
      step('example', () => $('#btn-example')),
      step('end', () => (window.innerWidth <= 1180 ? $('#bottombar') : $('.projection'))),
      step('more', () => $('#btn-more')),
      step('finish', null)
    ];
  }

  function startTour() {
    closeModal();
    if (!window.FabTour) return;
    window.FabTour.start(tourSteps(), { labels: tourLabels(), onEnd: () => store.set(TOUR_KEY, '1') });
  }

  function toggleOffer(o, checked) {
    const ids = o.group ? state.orders.filter((x) => x.group === o.group && x.status === 'offer').map((x) => x.id) : [o.id];
    const set = new Set(decisions.acceptOrders);
    ids.forEach((id) => { if (checked) set.add(id); else set.delete(id); });
    decisions.acceptOrders = Array.from(set);
    refreshPreview();
  }

  function forecastHtml() {
    const parts = [1, 2].map((k) => E.forecast(state, state.quarter + k)).filter(Boolean).map((f) =>
      '<span class="fc"><i>Q' + f.quarter + '</i>GPU ' + cnt(f.gpu.lo) + '–' + cnt(f.gpu.hi) + ' · MCU ' + cnt(f.mcu.lo) + '–' + cnt(f.mcu.hi) + '</span>');
    if (!parts.length) return '';
    return '<div class="forecast" title="' + esc(t('fc.note')) + '"><b>' + esc(t('fcx.title')) + '</b>' + parts.join('') + '</div>';
  }

  const openGroups = new Set();
  function kindTagHtml(o) {
    return o.kind === 'asic' ? '<span class="tag asic" title="' + esc(t('ord.asicTip')) + '">ASIC</span>' :
      o.kind === 'bmc' ? '<span class="tag bmc" title="' + esc(t('ord.bmcTip')) + '">BMC</span>' : '';
  }
  /** Status pill for one order, using this quarter's projection. */
  function orderStatus(o, pr) {
    const signed = decisions.acceptOrders.indexOf(o.id) >= 0;
    if (o.status === 'offer') return { status: signed ? 'accept' : 'new', cls: 'offer' };
    if (o.status === 'active' && pr.status === 'failed') return { status: 'willFail', cls: 'failed' };
    if (o.status === 'active' && pr.status === 'done') return { status: 'willShip', cls: 'done' };
    return { status: o.status, cls: o.status };
  }
  function cmpButton(ids) {
    return ' <button type="button" class="linkbtn ocmp" data-cmp="' + ids.join(',') + '">⚖ ' + esc(t('cmp.btn')) + '</button>';
  }

  /** One order row; `sub` rows sit inside an expanded contract and have no checkbox. */
  function orderRowHtml(o, projected, sub) {
    const pr = projected[o.id] || o;
    const fillPct = Math.min(100, pr.delivered / o.qty * 100);
    const signed = decisions.acceptOrders.indexOf(o.id) >= 0;
    const st = orderStatus(o, pr);
    const dueSoon = (o.status === 'active' || o.status === 'offer') && o.dueQuarter <= state.quarter;
    const showBox = !sub && o.status === 'offer';
    const tranche = sub ? '<span class="tag lta">' + t('ord.trancheN', { k: o.tranche, n: o.tranches }) + '</span>' : '';
    const nre = !sub && o.nre && o.status === 'offer' ? ' · <b class="good">' + t('ord.nre', { v: money(o.nre) }) + '</b>' : '';
    return '<label class="order ' + o.status + (sub ? ' sub' : '') + '">' +
      '<span class="ochk">' + (showBox ? '<input type="checkbox" class="accept" data-order="' + o.id + '"' + (signed ? ' checked' : '') + '>' : '') + '</span>' +
      '<span class="obody"><span class="otop"><b>' + o.id + '</b>' + (sub ? tranche : '<span class="prod ' + o.product + '">' + (o.product === 'gpu' ? 'GPU' : 'MCU') + '</span>' + kindTagHtml(o)) +
      '<span class="pill ' + st.cls + '">' + t('ui.status.' + st.status) + '</span></span>' +
      (sub ? '' : '<span class="cust">' + esc(o.customer) + ' · ' + cnt(o.qty) + ' × ' + money(o.price) + (o.kind === 'asic' ? ' ' + t('ord.flat') : '') + nre +
        (o.status === 'offer' ? cmpButton([o.id]) : '') + '</span>') +
      '<span class="obar"><span class="fill"><i data-w="' + fillPct.toFixed(1) + '"></i></span><span class="muted">' + cnt(pr.delivered) + ' ' + t('ui.projected') + '</span>' +
      '<span class="due ' + (dueSoon ? 'bad' : '') + '">' + t('ui.due') + ' Q' + o.dueQuarter + '</span></span></span></label>';
  }

  /** A multi-quarter contract (LTA or ASIC) as one summary row that expands into its deliveries. */
  function groupRowHtml(members, projected) {
    const o = members[0];
    const pr = (x) => projected[x.id] || x;
    const offers = members.filter((x) => x.status === 'offer');
    const active = members.filter((x) => x.status === 'active');
    const signed = offers.length && decisions.acceptOrders.indexOf(offers[0].id) >= 0;
    const status = offers.length ? 'offer' : active.length ? 'active' : members.some((x) => x.status === 'failed') ? 'failed' : 'done';
    let pill;
    if (status === 'offer') pill = { status: signed ? 'accept' : 'new', cls: 'offer' };
    else if (status === 'active') pill = orderStatus(active[0], pr(active[0]));
    else pill = { status, cls: status };
    const qty = members.reduce((a, x) => a + x.qty, 0);
    const got = members.reduce((a, x) => a + pr(x).delivered, 0);
    const doneN = members.filter((x) => pr(x).status === 'done').length;
    const failN = members.filter((x) => x.status === 'failed').length;
    const firstDue = Math.min.apply(null, members.map((x) => x.dueQuarter));
    const lastDue = Math.max.apply(null, members.map((x) => x.dueQuarter));
    const next = active.concat(offers).sort((a, b) => a.dueQuarter - b.dueQuarter)[0];
    const dueSoon = next && next.dueQuarter <= state.quarter;
    const label = t(o.kind === 'asic' ? 'ord.contractN' : 'ord.ltaN', { n: members.length });
    const nre = o.nre && status === 'offer' ? ' · <b class="good">' + t('ord.nre', { v: money(o.nre) }) + '</b>' : '';
    const open = openGroups.has(o.group);
    const ids = members[0].id + '–' + members[members.length - 1].id.replace('PO-', '');
    return '<div class="order group ' + status + '">' +
      '<label class="ogroup-head"><span class="ochk">' + (status === 'offer' ? '<input type="checkbox" class="accept" data-order="' + offers[0].id + '"' + (signed ? ' checked' : '') + '>' : '') + '</span>' +
      '<span class="obody"><span class="otop"><b>' + ids + '</b><span class="prod ' + o.product + '">' + (o.product === 'gpu' ? 'GPU' : 'MCU') + '</span>' + kindTagHtml(o) +
      '<span class="tag lta">' + label + '</span><span class="pill ' + pill.cls + '">' + t('ui.status.' + pill.status) + '</span></span>' +
      '<span class="cust">' + esc(o.customer) + ' · ' + t('ord.perQ', { q: cnt(o.qty), n: members.length, total: cnt(qty) }) + ' × ' + money(o.price) +
      (o.kind === 'asic' ? ' ' + t('ord.flat') : '') + nre + (status === 'offer' ? cmpButton(offers.map((x) => x.id)) : '') + '</span>' +
      '<span class="obar"><span class="fill"><i data-w="' + Math.min(100, got / qty * 100).toFixed(1) + '"></i></span><span class="muted">' +
      t('ord.groupProg', { got: cnt(got), total: cnt(qty), done: doneN, n: members.length }) + (failN ? ' · <b class="bad">' + t('ord.groupFailed', { n: failN }) + '</b>' : '') + '</span>' +
      '<span class="due ' + (dueSoon ? 'bad' : '') + '">' + t('ui.due') + ' Q' + firstDue + (lastDue > firstDue ? '–Q' + lastDue : '') + '</span></span></span></label>' +
      '<details class="ogroup-more" data-group="' + esc(o.group) + '"' + (open ? ' open' : '') + '><summary>' + esc(t('ord.showTranches', { n: members.length })) + '</summary>' +
      members.map((x) => orderRowHtml(x, projected, true)).join('') + '</details></div>';
  }

  function renderOrders() {
    const projected = {};
    preview.state.orders.forEach((o) => { projected[o.id] = o; });
    const recent = (o) => o.closedQuarter != null && o.closedQuarter >= state.quarter - 2;
    const rank = { offer: 0, active: 1, done: 2, failed: 2 };
    const shown = (o) => o.status === 'offer' || o.status === 'active' || ((o.status === 'done' || o.status === 'failed') && recent(o));
    const rows = state.orders.filter(shown)
      .sort((a, b) => rank[a.status] - rank[b.status] || a.dueQuarter - b.dueQuarter || a.seq - b.seq);
    let h = '';
    if (!rows.length) h = '<p class="muted">' + t('ui.noOrders') + '</p>';
    const seen = new Set();
    rows.forEach((o) => {
      if (!o.group) { h += orderRowHtml(o, projected, false); return; }
      if (seen.has(o.group)) return;
      seen.add(o.group);
      const members = state.orders.filter((x) => x.group === o.group && x.status !== 'declined').sort((a, b) => a.tranche - b.tranche);
      if (members.length) h += groupRowHtml(members, projected);
    });
    const list = $('#orders-list');
    list.innerHTML = forecastHtml() + h;
    $$('.fill i', list).forEach((i) => { i.style.width = i.dataset.w + '%'; });
    $$('input.accept', list).forEach((cb) => {
      cb.addEventListener('change', () => {
        const o = state.orders.find((x) => x.id === cb.dataset.order);
        toggleOffer(o, cb.checked);
      });
    });
    $$('.ogroup-more', list).forEach((d) => d.addEventListener('toggle', () => {
      if (d.open) openGroups.add(d.dataset.group); else openGroups.delete(d.dataset.group);
    }));
    $$('.ocmp', list).forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showCompare(b.dataset.cmp.split(','));
    }));
    const offers = state.orders.filter((o) => o.status === 'offer').length;
    $('#orders-hint').textContent = offers ? t('ui.offersHint', { n: offers }) : '';
    $$('.stab[data-stab=orders]').forEach((b) => { b.textContent = t('lay.orders') + (offers ? ' · ' + offers : ''); });
  }

  /** Side-by-side "sign vs decline" over the offer's whole delivery window. */
  function showCompare(ids) {
    const offers = state.orders.filter((o) => ids.indexOf(o.id) >= 0);
    if (!offers.length || !window.FabExplain) return;
    const o = offers[0];
    const x = window.FabExplain.compareOffer(E, state, decisions, ids);
    const S = x.sign;
    const D = x.decline;
    const sgn = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '±') + f(Math.abs(v));
    const row = (label, d, s, diff, good) => '<tr><th>' + label + '</th><td>' + d + '</td><td>' + s + '</td><td class="' +
      (good == null ? '' : good ? 'good' : 'bad') + '">' + diff + '</td></tr>';
    const rng = 'Q' + x.from + (x.to > x.from ? '–Q' + x.to : '');
    const scoreDiff = Math.round(x.diff / 1e6 + x.repDiff * 8);
    let h = '<h2 id="modal-title">' + esc(t('cmp.title')) + '</h2>' +
      '<p><b>' + esc(o.customer) + '</b> · ' + (offers.length > 1 ? t('ord.perQ', { q: cnt(o.qty), n: offers.length, total: cnt(offers.reduce((a, y) => a + y.qty, 0)) }) : cnt(o.qty)) +
      ' × ' + money(o.price) + (o.nre ? ' · ' + t('ord.nre', { v: money(o.nre) }) : '') + '</p>' +
      '<table class="cmp"><thead><tr><th></th><th>' + esc(t('cmp.decline')) + '</th><th>' + esc(t('cmp.sign')) + '</th><th>' + esc(t('cmp.diff')) + '</th></tr></thead><tbody>' +
      row(t('cmp.thisQ', { q: x.from }), money(D.firstNet), money(S.firstNet), sgn(S.firstNet - D.firstNet, money), S.firstNet >= D.firstNet) +
      row(t('cmp.revenue', { r: rng }), money(D.revenue), money(S.revenue), sgn(S.revenue - D.revenue, money), S.revenue >= D.revenue) +
      row(t('cmp.penalties'), money(D.penalties + D.rma), money(S.penalties + S.rma), sgn((S.penalties + S.rma) - (D.penalties + D.rma), money), (S.penalties + S.rma) <= (D.penalties + D.rma)) +
      row(t('cmp.delivered'), '—', cnt(S.delivered) + ' / ' + cnt(S.qty) + (S.missed ? ' <b class="bad">' + t('cmp.missed', { n: S.missed }) + '</b>' : ''), '', null) +
      row(t('cmp.stock', { q: x.to }), money(D.stock), money(S.stock), sgn(S.stock - D.stock, money), null) +
      row(t('cmp.rep', { q: x.to }), D.reputation.toFixed(1), S.reputation.toFixed(1), sgn(x.repDiff, (v) => v.toFixed(1)), x.repDiff >= 0) +
      row(t('cmp.cash', { q: x.to }), money(D.netCash), money(S.netCash), sgn(x.diff, money), x.diff >= 0) +
      row(t('cmp.score'), '', '', sgn(scoreDiff, (v) => String(v)), scoreDiff >= 0) +
      '</tbody></table>' +
      '<p class="cmp-verdict ' + (scoreDiff >= 0 ? 'good' : 'bad') + '">' + t(scoreDiff >= 0 ? 'cmp.better' : 'cmp.worse', { v: Math.abs(scoreDiff), q: x.to }) +
      (S.missed ? ' ' + t('cmp.cantDeliver', { n: S.missed }) : '') + '</p>' +
      '<p class="muted small">' + t('cmp.assume') + '</p>';
    const signed = decisions.acceptOrders.indexOf(ids[0]) >= 0;
    openModal(h, [
      { label: signed ? t('cmp.keep') : t('cmp.signIt'), primary: scoreDiff >= 0, onClick: () => { if (!signed) toggleOffer(o, true); } },
      { label: signed ? t('cmp.unsign') : t('cmp.leave'), primary: scoreDiff < 0, onClick: () => { if (signed) toggleOffer(o, false); } }
    ]);
  }

  function logText(e) {
    if (e.key) return t(e.key, e.params);
    return e.text || '';
  }

  function renderLog() {
    const items = state.log.slice(-150).reverse();
    $('#event-log').innerHTML = items.map((e) => '<li class="' + e.type + '"><span class="q">Q' + e.quarter + '</span>' + esc(logText(e)) + '</li>').join('');
  }

  function renderProjection() {
    const r = preview.report;
    const c = r.costs;
    const cashAfter = preview.state.cash;
    $('#proj-q').textContent = 'Q' + state.quarter;
    const line = (k, v, cls) => '<div class="kv"><span>' + k + '</span><b class="' + (cls || '') + '">' + v + '</b></div>';
    const prod = c.fab + c.packaging + c.testing + c.materials + c.design + c.engineers;
    $('#proj-body').innerHTML =
      line(t('ui.revenue'), money(r.revenue), 'good') + line(t('ui.production'), '−' + money(prod)) +
      line(t('ui.logistics'), '−' + money(c.logistics)) + line(t('ui.capex'), '−' + money(c.equipment + c.rd)) +
      line(t('ui.opexEtc'), '−' + money(c.opex + c.holding + c.interest)) +
      (c.rma + c.penalties > 0 ? line(t('ui.rmaPen'), '−' + money(c.rma + c.penalties), 'bad') : '') +
      '<div class="kv total"><span>' + t('ui.net') + '</span><b class="' + (r.profit >= 0 ? 'good' : 'bad') + '">' + (r.profit >= 0 ? '+' : '') + money(r.profit) + '</b></div>' +
      line(t('ui.cashAfter'), money(cashAfter), cashAfter < 0 ? 'bad' : '');

    const warns = [];
    if (state.orders.some((o) => o.status === 'offer') && !decisions.acceptOrders.length) warns.push(t('w.noAccept'));
    if (cashAfter < -C.creditLine) warns.push(t('w.bankrupt', { limit: money(C.creditLine) }));
    else if (cashAfter < 0) warns.push(t('w.credit', { rate: C.creditRate * 100 }));
    if (r.stats.market.failed) warns.push(t('w.failing', { n: r.stats.market.failed }));
    if (r.stats.packaging.gpu.hbmLimited) warns.push(t('w.hbm'));
    if (decisions.testMode === 'fast') {
      const n = r.stats.testing.gpu.escaped + r.stats.testing.mcu.escaped;
      if (n > 0) warns.push(t('w.escapes', { n: cnt(n) }));
    }
    $('#proj-warnings').innerHTML = warns.map((w) => '<div class="warn-line">⚠ ' + esc(w) + '</div>').join('');
    const label = state.quarter >= C.totalQuarters ? t('ui.closeFinal') : t('ui.endQuarter', { q: state.quarter });
    $('#btn-end').textContent = label;
    $('#btn-end-mobile').textContent = label;
    $('#bb-q').textContent = t('ui.net');
    const bn = $('#bb-net');
    bn.textContent = (r.profit >= 0 ? '+' : '') + money(r.profit) + (warns.length ? '  ⚠' + warns.length : '');
    bn.className = r.profit >= 0 ? 'good' : 'bad';
    renderSpark(cashAfter);
  }

  function renderSpark(projected) {
    const start = E.SCENARIOS[state.scenarioId].startCash || C.startCash;
    const pts = [start].concat(state.history.map((h) => h.cash)).concat([projected]);
    const lo = Math.min(0, Math.min.apply(null, pts));
    const hi = Math.max.apply(null, pts);
    const span = Math.max(1, hi - lo);
    const n = C.totalQuarters + 1;
    const xy = pts.map((v, i) => [(i / (n - 1)) * 236 + 2, 42 - ((v - lo) / span) * 38]);
    const solid = xy.slice(0, xy.length - 1).map((p) => p.join(',')).join(' ');
    const dash = xy.slice(xy.length - 2).map((p) => p.join(',')).join(' ');
    const zeroY = 42 - ((0 - lo) / span) * 38;
    const last = xy[xy.length - 1];
    $('#cash-spark').innerHTML =
      '<line x1="0" x2="240" y1="' + zeroY.toFixed(1) + '" y2="' + zeroY.toFixed(1) + '" class="zero"/>' +
      '<polyline points="' + solid + '" class="cash-line"/><polyline points="' + dash + '" class="cash-proj"/>' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3" class="cash-dot"/>';
  }

  function emptyCowork() {
    return Object.keys(E.COWORK_MAX).reduce((o, k) => { o[k] = 0; return o; }, {});
  }

  function coworkText() {
    const c = decisions.cowork || {};
    const parts = [];
    Object.keys(E.COWORK_MAX).forEach((k) => {
      if (!(c[k] > 0)) return;
      const pts = k === 'yield' || k === 'pkgYield' || k === 'yieldKR' || k === 'yieldUS';
      parts.push(t('cw.' + k, { v: pts ? (c[k] * 100).toFixed(1) : Math.round(c[k] * 100) }));
    });
    return parts.length ? '<b class="good">' + t('h.cowork', { list: parts.join(' · ') }) + '</b>' : t('ui.walkHint');
  }

  function renderHints() {
    const cwh = $('#cowork-hint');
    if (cwh) cwh.innerHTML = coworkText();
    ALL_FIELDS.forEach((f) => {
      const el = $('#hint-' + f.key);
      if (el && f.hint) el.innerHTML = f.hint();
      if (f.disabled) {
        const off = f.disabled();
        $('#in-' + f.key).disabled = off;
        $$('.step[data-for="' + f.key + '"]').forEach((b) => { b.disabled = off; });
      }
      if (f.site) {
        const box = $('#in-' + f.key).closest('.field');
        box.classList.toggle('site-hidden', !f.site() && !(Number(decisions[f.key]) > 0));
      }
    });
    const note = $('#sites-note');
    if (note) note.classList.toggle('hidden', ALL_FIELDS.every((f) => !f.site || !$('#in-' + f.key).closest('.field').classList.contains('site-hidden')));
    const grp = $('.field-group[data-group=sites]');
    if (grp && !grp.dataset.bound) { grp.dataset.bound = '1'; grp.addEventListener('toggle', () => { sitesOpen = grp.open; }); }
  }

  function applyStaticI18n() {
    document.documentElement.lang = I18N.getLang() === 'zh-TW' ? 'zh-Hant' : 'en';
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  }

  /* ================= flow ================= */
  function refreshPreview() {
    preview = E.previewQuarter(state, decisions);
    renderMap();
    renderHints();
    renderProjection();
    renderOrders();
    renderInspector();
    renderCrisisCard();
    if (state.quarter === 1 && $('#coach').classList.contains('q1')) renderCoach(); // live first-quarter checklist
    queueHint();
  }

  /** A new crisis waits for the player's response: options with cost, effect and this quarter's projected net. */
  function renderCrisisCard() {
    const box = $('#crisis-card');
    const pc = state.gameOver ? null : E.pendingCrisis(state);
    if (!pc) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const ev = pc.ev;
    const cur = pc.options.indexOf(decisions.crisisChoice) >= 0 ? decisions.crisisChoice : 'accept';
    const look = E.crisisOutlook(state, decisions);
    const base = look.accept;
    const opts = pc.options.map((k) => {
      const o = E.CRISIS_CHOICES[ev.id][k];
      const L = look[k];
      // compare with doing nothing: cash by the crisis's last quarter plus reputation worth 8 points each
      const vs = k === 'accept' ? null : Math.round((L.net - base.net) / 1e6 + (L.rep - base.rep) * 8);
      return '<button type="button" class="crisis-opt' + (k === cur ? ' on' : '') + '" data-choice="' + k + '" aria-pressed="' + (k === cur) + '">' +
        '<b>' + esc(t('ch.' + ev.id + '.' + k)) + '</b><span class="co-cost">' + (o.cost ? esc(t('ch.cost', { v: money(o.cost) })) : esc(t('ch.free'))) + '</span>' +
        '<small>' + esc(t('chd.' + ev.id + '.' + k)) + '</small>' +
        '<span class="co-net">' + esc(t('ch.through', { q: L.to, v: (L.net >= 0 ? '+' : '−') + money(Math.abs(L.net)) })) +
        (Math.abs(L.rep) >= 0.05 ? ' · ' + esc(t('ch.rep', { v: (L.rep > 0 ? '+' : '') + L.rep.toFixed(1) })) : '') + '</span>' +
        (vs == null ? '<span class="co-vs muted">' + esc(t('ch.baseline')) + '</span>' :
          '<span class="co-vs ' + (vs >= 0 ? 'good' : 'bad') + '">' + esc(t(vs >= 0 ? 'ch.better' : 'ch.worse', { v: Math.abs(vs) })) + '</span>') + '</button>';
    }).join('');
    box.innerHTML = '<div class="crisis-head"><span class="crisis-tag">⚠ ' + esc(t('ch.tag')) + '</span><h3 id="crisis-title">' +
      esc(t('ch.title', { name: t('ev.' + ev.id + '.name') })) + '</h3><p class="muted">' + esc(t('ch.pick')) + '</p></div>' +
      '<div class="crisis-opts">' + opts + '</div>';
    box.classList.remove('hidden');
    $$('.crisis-opt', box).forEach((b) => b.addEventListener('click', () => {
      decisions.crisisChoice = b.dataset.choice;
      save();
      refreshPreview();
    }));
  }

  /* ---------- layout controls: plan tabs, Orders/Log switch, map size ---------- */
  const LAYOUT_KEY = 'fabchain_layout';
  const layoutPrefs = (() => { try { return Object.assign({ ptab: 'all', stab: 'orders', map: 'small' }, JSON.parse(store.get(LAYOUT_KEY) || '{}')); } catch (e) { return { ptab: 'all', stab: 'orders', map: 'small' }; } })();
  function saveLayout() { store.set(LAYOUT_KEY, JSON.stringify(layoutPrefs)); }
  function renderLayoutControls() {
    const cards = $('#control-cards');
    ['all', 'prod', 'ops'].forEach((k) => cards.classList.toggle('show-' + k, layoutPrefs.ptab === k));
    $$('.ptab').forEach((b) => {
      b.textContent = t('lay.ptab.' + b.dataset.ptab);
      b.classList.toggle('on', b.dataset.ptab === layoutPrefs.ptab);
      b.setAttribute('aria-selected', b.dataset.ptab === layoutPrefs.ptab ? 'true' : 'false');
    });
    document.body.classList.toggle('stab-log', layoutPrefs.stab === 'log');
    const offers = state ? state.orders.filter((o) => o.status === 'offer').length : 0;
    $$('.stab').forEach((b) => {
      b.textContent = b.dataset.stab === 'orders' ? t('lay.orders') + (offers ? ' · ' + offers : '') : t('lay.log');
      b.classList.toggle('on', b.dataset.stab === layoutPrefs.stab);
    });
    document.body.classList.toggle('map-small', layoutPrefs.map === 'small');
    $('#btn-mapsize').textContent = layoutPrefs.map === 'small' ? t('lay.mapBig') : t('lay.mapSmall');
  }
  /** Bring a control into view: switch to the plan tab that holds it. */
  function revealCard(el) {
    const card = el && el.closest ? el.closest('.card[data-group]') : null;
    if (card && layoutPrefs.ptab !== 'all' && card.dataset.group !== layoutPrefs.ptab) { layoutPrefs.ptab = 'all'; saveLayout(); renderLayoutControls(); }
    if (el && el.closest && el.closest('.log') && layoutPrefs.stab !== 'log') { layoutPrefs.stab = 'log'; renderLayoutControls(); }
    return el;
  }

  function renderAll() {
    fillSelects();
    writeDecisions(decisions, true);
    renderSimple();
    renderLayoutControls();
    renderHud();
    renderCoach();
    renderLog();
    refreshPreview();
    const over = state.gameOver;
    $('#btn-end').disabled = over;
    $('#btn-end-mobile').disabled = over;
  }

  function playbackSteps(r) {
    const st = r.stats;
    const starts = E.SITES.reduce((a, k) => a + st.fab.gpu[k].started, 0) + st.fab.mcu.started;
    const good = st.fab.out.gpu.good + st.fab.out.mcu.good;
    const packed = st.packaging.gpu.processed + st.packaging.mcu.processed;
    const back = st.packaging.gpu.backlog;
    const passed = st.testing.gpu.passed + st.testing.mcu.passed;
    return [
      { node: 'materials', link: 'l1', text: t('pb.starts', { n: cnt(starts) }) },
      { node: 'fab', link: 'l2', text: t('pb.fab', { n: cnt(good) }) },
      { node: 'packaging', link: 'pkg', text: t('pb.pkg', { n: cnt(packed) }) + (back > 0 ? '  ' + t('pb.backlog', { n: cnt(back) }) : ''), cls: back > 0 ? 'warn' : '' },
      { node: 'testing', link: 'l3', text: t('pb.test', { n: cnt(passed) }) },
      { node: 'market', link: null, text: t('pb.rev', { v: money(r.revenue) }), cls: 'gold' }
    ];
  }

  function announce(list) {
    (list || []).forEach((a) => FX.toast(t('ui.achUnlocked'), a.icon + ' ' + t('ach.' + a.id + '.name'), 'ach'));
  }

  /** 10-second decision card; resolves with the chosen option (the default when time runs out or it is closed). */
  function askSurprise(sp) {
    return new Promise((resolve) => {
      let done = false;
      let left = 10;
      const finish = (k) => { if (done) return; done = true; clearInterval(timer); closeModal(); resolve(k); };
      const opts = sp.options.map((k) => {
        const o = E.SURPRISES[sp.id].options[k];
        return { label: t('sp.' + sp.id + '.' + k) + (o.cost ? ' (' + money(o.cost) + ')' : ''), primary: k !== sp.def, keepOpen: true, onClick: () => finish(k) };
      });
      openModal('<div class="surprise"><div class="sp-tag">⏱ ' + esc(t('sp.tag')) + '</div><h2 id="modal-title">' + esc(t('sp.' + sp.id + '.t')) + '</h2>' +
        '<p>' + esc(t('sp.' + sp.id + '.d')) + '</p>' +
        sp.options.map((k) => '<p class="sp-opt"><b>' + esc(t('sp.' + sp.id + '.' + k)) + '</b> — ' + esc(t('spd.' + sp.id + '.' + k)) + '</p>').join('') +
        '<div class="sp-timer"><i id="sp-bar"></i></div><p class="muted small" id="sp-left">' + esc(t('sp.left', { n: left, def: t('sp.' + sp.id + '.' + sp.def) })) + '</p></div>', opts);
      const timer = setInterval(() => {
        if (done) return;
        if ($('#modal').classList.contains('hidden')) { finish(sp.def); return; }
        left -= 0.1;
        const bar = $('#sp-bar');
        if (bar) bar.style.width = Math.max(0, left / 10 * 100) + '%';
        const l = $('#sp-left');
        if (l) l.textContent = t('sp.left', { n: Math.max(0, Math.ceil(left)), def: t('sp.' + sp.id + '.' + sp.def) });
        if (left <= 0) finish(sp.def);
      }, 100);
    });
  }

  async function endQuarter() {
    if (state.gameOver || busy) return;
    busy = true;
    $('#btn-end').disabled = true;
    $('#btn-end-mobile').disabled = true;
    decisions = readDecisions();
    // a surprise interrupts the replay halfway: the first half uses the projection, the answer feeds the real quarter
    const sp = E.pendingSurprise(state);
    let firstHalf = 0;
    if (sp && decisions.surpriseEarly && sp.options.indexOf(decisions.surpriseChoice) >= 0) {
      FX.toast('✅', t('sp.handledEarly', { what: t('sp.' + sp.id + '.t') }));
    } else if (sp) {
      decisions.surpriseEarly = false;
      const pre = playbackSteps(preview.report);
      firstHalf = 2;
      try { await FX.playQuarter(pre.slice(0, firstHalf), t('ui.skip')); } catch (e) { /* animation optional */ }
      decisions.surpriseChoice = await askSurprise(sp);
    }
    const report = E.resolveQuarter(state, decisions);
    decisions.surpriseChoice = '';
    decisions.surpriseEarly = false;
    E.ONE_SHOT_KEYS.forEach((k) => { decisions[k] = 0; });
    decisions.gpuNode = state.gpuNode;
    decisions.gpuArch = state.gpuArch;
    decisions.pkgTech = state.pkgTech || 'cowosS';
    decisions.hbmStack = state.hbmStack || 'mrmuf';
    decisions.optics = state.optics || 'none';
    decisions.rdProject = 'none';
    decisions.acceptOrders = [];
    decisions.cowork = emptyCowork();
    decisions.crisisChoice = '';
    coworkDone = [];
    decisions = simpleAuto(decisions);
    save();
    try {
      // replay the quarter on the (not yet refreshed) map, then show the new state
      await FX.playQuarter(playbackSteps(report).slice(firstHalf), t('ui.skip'));
      renderAll();
      if (report.event && !state.gameOver) await FX.crisis(report.event, t('ev.' + report.event.id + '.name'));
    } finally {
      busy = false;
      renderAll();
    }
    if (state.gameOver) { addRecord(state.outcome); showGameOver(); } else showQuarterReport(report);
    announce(META.evaluate({ state, report, over: state.gameOver }));
  }

  function floorFlow(st) {
    const lotN = (l) => l.good + l.bad;
    return {
      wafers: state.fab.rawWafers,
      maskCov: state.fab.coverage.gpu[decisions.gpuNode || state.gpuNode] || 0,
      fabOut: st.fab.out.gpu.good + st.fab.out.gpu.bad,
      pkgIn: lotN(state.packaging.queue.gpu),
      hbm: state.packaging.hbm,
      pkgOut: st.packaging.gpu.processed,
      testIn: lotN(state.testing.queue.gpu),
      shipped: st.testing.gpu.passed
    };
  }
  function floorSurprise() {
    const sp = E.pendingSurprise(state);
    if (!sp) return null;
    const where = E.SURPRISE_FLOOR[sp.id];
    return {
      id: sp.id, fac: where.fac, kind: where.kind, def: sp.def,
      handled: decisions.surpriseEarly ? decisions.surpriseChoice : null,
      options: sp.options.map((k) => ({ key: k, cost: (E.SURPRISES[sp.id].options[k].cost || 0) * C.surpriseEarlyCost })),
      onChoose: (k) => {
        decisions.surpriseChoice = k;
        decisions.surpriseEarly = true;
        save();
        renderHud();
      }
    };
  }

  /** Context for the first-person fab: machine counts, the plan's bottleneck and the active crisis. */
  function openFabWalk() {
    const st = preview.report.stats;
    const m = mods();
    const util = {
      cowos: st.packaging.gpu.load / Math.max(1, st.packaging.gpu.capacity),
      test: st.testing.hoursNeeded / Math.max(1, st.testing.hoursCap),
      fab: E.SITES.reduce((a, k) => (st.fab.gpu[k].capacity > 0 ? Math.max(a, st.fab.gpu[k].requested / st.fab.gpu[k].capacity) : a), 0)
    };
    let bn = null;
    let worst = 1.0001;
    Object.keys(util).forEach((k) => { if (util[k] > worst) { worst = util[k]; bn = k; } });
    if (!bn && st.packaging.gpu.hbmLimited) bn = 'hbm';
    const live = state.activeEvents.filter((e) => state.quarter >= e.startQuarter && state.quarter <= e.endQuarter);
    const siteUtil = (k) => (st.fab.gpu[k].capacity > 0 ? st.fab.gpu[k].requested / st.fab.gpu[k].capacity : null);
    const gpuPkgLoad = st.packaging.gpu.load;
    // mask coverage left for the GPU node after this quarter's new mask sets, and the wafers it must cover
    const maskCov = state.fab.coverage.gpu[decisions.gpuNode || state.gpuNode] + (decisions.gpuBlueprints || 0) * C.products.gpu.blueprintCoverage;
    const gpuReq = E.SITES.reduce((a, k) => a + (st.fab.gpu[k].requested || 0), 0);
    WALK.open({
      t,
      context: {
        quarter: state.quarter,
        euv: 1 + installedCount('euv'),
        duv: 2 + installedCount('duv'),
        yieldCrisis: E.hasYieldPenalty(m),
        crisisName: live.length ? t('ev.' + live[0].id + '.name') : '',
        bottleneck: bn ? t('an.bn.' + bn) : '',
        tip: t('fw.tipDefault'),
        sites: { KR: state.sites.KR.adv > 0, US: state.sites.US.adv > 0 },
        // live plan state the 3D floor reflects: queues, idle tools, crises, HBM stock and installs
        util: { fab: siteUtil('TW'), fabKR: siteUtil('KR'), fabUS: siteUtil('US'), cowos: util.cowos, test: util.test,
          mask: maskCov > 0 ? gpuReq / maskCov : (gpuReq > 0 ? 2 : 0), hbm: state.packaging.hbm > 0 ? gpuPkgLoad / state.packaging.hbm : (gpuPkgLoad > 0 ? 2 : 0) },
        maskCov,
        events: live.map((e) => e.id),
        eventNames: live.map((e) => t('ev.' + e.id + '.name')),
        hbmFill: gpuPkgLoad > 0 ? Math.min(1, state.packaging.hbm / gpuPkgLoad) : 1,
        hbmShort: !!st.packaging.gpu.hbmLimited,
        installs: state.pendingInstalls.map((i) => ({ type: i.type, qty: i.qty, ready: i.readyQuarter })),
        // the quarter's pending surprise, so the floor can show it early
        surprise: floorSurprise(),
        seed: state.seed,
        // live quantities for the docks that link the facilities
        flow: floorFlow(st)
      },
      done: coworkDone,
      onBonus: (key, amount, task) => {
        const c = decisions.cowork || (decisions.cowork = emptyCowork());
        c[key] = Math.min(E.COWORK_MAX[key], (c[key] || 0) + amount);
        if (coworkDone.indexOf(task) < 0) coworkDone.push(task);
        save();
        if (key === 'patrol') {
          const fac = String(task).split(':')[1];
          const n = coworkDone.filter((x) => String(x).indexOf('patrol:' + fac + ':') === 0).length;
          announce(META.evaluate({ state, patrolFound: n }));
        } else announce(META.evaluate({ state, cowork: true }));
      },
      onClose: () => { refreshPreview(); }
    });
  }

  function showExample() {
    const G = window.FabGuide.suggest(state, decisions, { cnt, money });
    const cardName = (card) => (card === 'orders' ? t('ui.ordersTitle') : t(CARD_TITLE[card] || ('card.' + card)));
    const fieldName = (key) => (key === 'orders' ? t('ex.orders') : t('f.' + key));
    const rows = G.notes.map((n) =>
      '<div class="ex-row"><div class="ex-head"><span class="ex-card">' + esc(cardName(n.card)) + '</span><b>' + esc(fieldName(n.key)) + '</b>' +
      (n.value !== '' ? '<span class="ex-val">' + esc(n.value) + '</span>' : '') + '</div><p>' + esc(t(n.why[0], n.why[1])) + '</p></div>').join('');
    const pr = G.projected;
    const h = '<h2 id="modal-title">' + t('ex.title', { q: state.quarter }) + '</h2><p class="muted">' + t('ex.intro') + '</p>' +
      '<details class="ex-how" open><summary>' + t('ex.how') + '</summary><ol>' + [1, 2, 3, 4, 5].map((i) => '<li>' + t('ex.step' + i) + '</li>').join('') + '</ol></details>' +
      '<div class="ex-list">' + rows + '</div>' +
      '<p class="ex-proj">' + t('ex.projected', { rev: money(pr.revenue), net: (pr.profit >= 0 ? '+' : '') + money(pr.profit), cash: money(pr.cash) }) + (pr.capex > 0 ? ' ' + t('ex.capex', { v: money(pr.capex) }) : '') + '</p>';
    openModal(h, [
      { label: t('ex.apply'), primary: true, onClick: () => {
        decisions = simpleAuto(Object.assign(G.d, { acceptOrders: G.d.acceptOrders }));
        planTouched = true;
        writeDecisions(decisions, true);
        refreshPreview();
        FX.toast('💡', t('ex.applied'));
      } },
      { label: t('ui.close') }
    ]);
  }

  function showCharts() {
    openModal('<h2 id="modal-title">' + t('ui.charts') + '</h2><div class="charts">' + META.chartsHtml(state, t, money) + '</div>', [{ label: t('ui.close'), primary: true }]);
  }

  function showAchievements() {
    openModal('<h2 id="modal-title">' + t('ui.achievements') + '</h2>' + META.achievementsHtml(t), [{ label: t('ui.close'), primary: true }]);
  }

  /* ================= modals ================= */
  function openModal(bodyHtml, actions) {
    yieldHint();
    $('#modal-body').innerHTML = bodyHtml;
    const host = $('#modal-actions');
    host.innerHTML = '';
    actions.forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (a.primary ? 'primary' : 'ghost');
      b.textContent = a.label;
      b.addEventListener('click', () => { if (!a.keepOpen) closeModal(); if (a.onClick) a.onClick(); });
      host.appendChild(b);
    });
    $('#modal').classList.remove('hidden');
    document.body.classList.add('modal-open');
    const first = $('button', host);
    if (first) first.focus({ preventScroll: true });
  }
  function closeModal() { $('#modal').classList.add('hidden'); document.body.classList.remove('modal-open'); queueHint(); }

  function costTable(r) {
    return Object.keys(r.costs).filter((k) => r.costs[k] > 0)
      .map((k) => '<div class="kv"><span>' + t('cost.' + k) + '</span><b class="' + (k === 'rma' || k === 'penalties' ? 'bad' : '') + '">−' + money(r.costs[k]) + '</b></div>').join('');
  }

  function eventCard(ev) {
    return '<div class="event-card"><div class="event-tag">' + t('ui.crisisTag', { q: ev.startQuarter }) + '</div><h3>' + esc(t('ev.' + ev.id + '.name')) + '</h3><p>' +
      esc(t('ev.' + ev.id + '.desc', { leg: ev.data.leg ? { t: 'leg.' + ev.data.leg } : '' })) + '</p>' +
      '<div class="note"><b>' + t('ui.industryNote') + '</b> ' + esc(t('ev.' + ev.id + '.ctx')) + '</div></div>';
  }

  /** Plain-language reasons for the quarter's result and one thing to try next. */
  function whyHtml(r) {
    if (!window.FabExplain) return '';
    const x = window.FabExplain.quarter(r, state, { money, cnt });
    return '<div class="why"><h3>' + esc(t('xp.title')) + '</h3><ul>' +
      x.lines.map((l) => '<li class="' + l.tone + '">' + t(l.key, l.params) + '</li>').join('') + '</ul>' +
      (x.tip ? '<p class="why-tip"><b>' + esc(t('xp.next')) + '</b> ' + t(x.tip.key, x.tip.params) + '</p>' : '') + '</div>';
  }

  /** Waterfall of the quarter's money and the GPU / MCU flow chart, with a product switch. */
  function chartsHtml(r) {
    if (!window.FabCharts) return '';
    const ctx = { t, cnt, money, w: window.innerWidth < 720 ? 400 : 560 };
    return '<div class="viz"><h3>' + esc(t('wf.title')) + '</h3>' + window.FabCharts.waterfall(r, ctx) + '</div>' +
      '<div class="viz"><div class="viz-head"><h3>' + esc(t('fcx.title')) + '</h3><div class="plan-tabs fc-tabs">' +
      ['gpu', 'mcu'].map((p, i) => '<button type="button" class="ptab' + (i === 0 ? ' on' : '') + '" data-fc="' + p + '">' + (p === 'gpu' ? 'GPU' : 'MCU') + '</button>').join('') +
      '</div></div><div class="fc-body" data-r="1">' + window.FabCharts.flow(r, 'gpu', ctx) + '</div></div>';
  }
  function bindCharts(r) {
    $$('[data-fc]').forEach((b) => b.addEventListener('click', () => {
      $$('[data-fc]').forEach((x) => x.classList.toggle('on', x === b));
      $('.fc-body').innerHTML = window.FabCharts.flow(r, b.dataset.fc, { t, cnt, money, w: window.innerWidth < 720 ? 400 : 560 });
    }));
  }

  function showQuarterReport(r) {
    let h = '<h2 id="modal-title">' + t('ui.qClosed', { q: r.quarter }) + '</h2>' +
      '<div class="summary-grid"><div><span>' + t('ui.revenue') + '</span><b class="good">' + money(r.revenue) + '</b></div>' +
      '<div><span>' + t('ui.costs') + '</span><b>' + money(r.totalCost) + '</b></div>' +
      '<div><span>' + t('ui.net') + '</span><b class="' + (r.profit >= 0 ? 'good' : 'bad') + '">' + (r.profit >= 0 ? '+' : '') + money(r.profit) + '</b></div>' +
      '<div><span>' + t('ui.cash') + '</span><b>' + money(state.cash) + '</b></div></div>' +
      whyHtml(r) + chartsHtml(r) +
      '<details><summary>' + t('ui.costBreakdown') + '</summary>' + costTable(r) + '</details>';
    if (r.event) h += eventCard(r.event) + (E.CRISIS_CHOICES[r.event.id] ? '<p class="crisis-hint">⚠ ' + esc(t('ch.hint')) + '</p>' : '');
    const offers = state.orders.filter((o) => o.status === 'offer').length;
    h += '<p class="muted">' + t('ui.offersWaiting', { n: offers }) + '</p>';
    openModal(h, [{ label: t('ui.planNext', { q: state.quarter }), primary: true }]);
    bindCharts(r);
  }

  function challengeLink(scenarioId, seed) {
    const base = EMBED ? (window.FABCHAIN_SHARE_BASE || '') : location.origin + location.pathname;
    return base + '#c-' + scenarioId + '-' + seed;
  }

  function copyLink(link) {
    const done = () => openModal('<h2 id="modal-title">' + t('ui.challengeTitle') + '</h2><p>' + t('ui.copied') + '</p><p class="mono-box">' + esc(link) + '</p>', [{ label: t('ui.close'), primary: true }]);
    const manual = () => openModal('<h2 id="modal-title">' + t('ui.challengeTitle') + '</h2><p>' + t('ui.copyManual') + '</p><p class="mono-box">' + esc(link) + '</p>', [{ label: t('ui.close'), primary: true }]);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, manual);
    else manual();
  }

  function recordsHtml(limit) {
    const recs = loadRecords().slice(0, limit || 10);
    if (!recs.length) return '<p class="muted">' + t('ui.noRecords') + '</p>';
    return '<ol class="records">' + recs.map((r) => '<li><b class="grade-' + r.grade + '">' + r.grade + '</b> ' + r.score + ' · ' +
      esc(t('scn.' + r.scenarioId + '.name')) + (r.difficulty && r.difficulty !== 'normal' ? ' · ' + esc(t('df.' + r.difficulty)) : '') + ' · seed ' + r.seed + ' <span class="muted">' + esc(r.date) + '</span></li>').join('') + '</ol>';
  }

  function showGameOver() {
    const o = state.outcome;
    const h = '<h2 id="modal-title">' + (o.reason === 'bankrupt' ? t('ui.bankruptTitle') : t('ui.completeTitle')) + '</h2>' +
      '<div class="grade grade-' + o.grade + '">' + o.grade + '</div>' +
      '<div class="summary-grid"><div><span>' + t('ui.finalCash') + '</span><b>' + money(o.netCash) + '</b></div>' +
      '<div><span>' + t('ui.reputation') + '</span><b>' + o.reputation.toFixed(0) + '</b></div>' +
      '<div><span>' + t('ui.totalRevenue') + '</span><b>' + money(o.totalRevenue) + '</b></div>' +
      '<div><span>' + t('ui.score') + '</span><b>' + o.score + '</b></div></div>' +
      (o.roic != null ? '<p>' + t('ui.roic') + ': <b>' + (o.roic * 100).toFixed(0) + '%</b></p>' : '') +
      '<p>' + t('ui.ordersSummary', { done: o.done, failed: o.failed }) + '</p>' +
      '<h2 class="an-title">' + t('ui.analysis') + '</h2>' + META.analysisHtml(state, t, money) +
      '<h3>' + t('ui.records') + '</h3>' + recordsHtml(5);
    openModal(h, [
      { label: t('ui.playAgain'), primary: true, onClick: showNewGame },
      { label: t('ui.charts'), onClick: showCharts },
      { label: t('ui.shareChallenge'), onClick: () => copyLink(challengeLink(o.scenarioId, o.seed)) },
      { label: t('ui.reviewBoard') }
    ]);
    META.hydrate($('#modal-body'));
  }

  function showHelp(tab) {
    const how = '<ol class="help">' + [1, 2, 3, 4, 5, 6, 7, 8].map((i) => '<li>' + t('help.' + i) + '</li>').join('') + '</ol>' +
      (EMBED ? '' : '<p class="muted">' + t('ui.version') + '</p>');
    const gl = '<dl class="glossary" data-noterms>' + I18N.glossaryTerms().map((k) => '<dt>' + esc(k) + '</dt><dd>' + esc(t('gl.' + k)) + '</dd>').join('') + '</dl>';
    const isGl = tab === 'glossary';
    openModal('<h2 id="modal-title">' + (isGl ? t('ui.glossary') : t('ui.howTo')) + '</h2>' + (isGl ? gl : how), [
      { label: t('ui.gotIt'), primary: true },
      { label: t('tour.replay'), onClick: startTour },
      { label: isGl ? t('ui.howTo') : t('ui.glossary'), onClick: () => showHelp(isGl ? 'how' : 'glossary') }
    ]);
  }

  function showNewGame() {
    const ids = Object.keys(E.SCENARIOS);
    const h = '<h2 id="modal-title">' + t('ui.newGameTitle') + '</h2><div class="scenarios">' +
      ids.map((id, i) => '<label class="scenario"><input type="radio" name="scn" value="' + id + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><b>' + esc(t('scn.' + id + '.name')) + '</b><small>' + esc(t('scn.' + id + '.desc')) + '</small></span></label>').join('') +
      '</div><h3 class="ng-sub">' + esc(t('df.title')) + '</h3><div class="difficulty">' + ['easy', 'normal', 'hard'].map((k) =>
        '<label class="scenario diff"><input type="radio" name="diff" value="' + k + '"' + (k === (store.get(DIFF_KEY) || 'normal') ? ' checked' : '') + '>' +
        '<span><b>' + esc(t('df.' + k)) + '</b><small>' + esc(t('dfd.' + k)) + '</small></span></label>').join('') +
      '</div><div class="field"><label for="ng-seed">' + t('ui.seed') + '</label><input id="ng-seed" type="number" inputmode="numeric" min="1" max="4294967295" step="1"></div>' +
      (state && !state.gameOver && state.history.length ? '<p class="muted">' + t('ui.confirmLose') + '</p>' : '');
    openModal(h, [
      { label: t('ui.start'), primary: true, onClick: () => {
        const scn = (($('input[name="scn"]:checked') || {}).value) || 'standard';
        const diff = (($('input[name="diff"]:checked') || {}).value) || 'normal';
        store.set(DIFF_KEY, diff);
        startNewGame(scn, Number($('#ng-seed').value) || null, diff);
      } },
      { label: t('ui.cancel') }
    ]);
    // the modal body is rebuilt on each open, so read values before closeModal clears nothing
  }

  function showMore() {
    const h = '<h2 id="modal-title">' + t('ui.more') + '</h2><div class="menu">' +
      '<button type="button" class="btn ghost" id="m-learn">🎓 ' + t('ln.menu') + '</button>' +
      '<button type="button" class="btn ghost" id="m-tour">' + t('tour.replay') + '</button>' +
      '<button type="button" class="btn ghost" id="m-hints" aria-pressed="' + !hintsOff() + '">💡 ' + t(hintsOff() ? 'hint.menuOff' : 'hint.menuOn') + '</button>' +
      '<button type="button" class="btn ghost" id="m-charts">' + t('ui.charts') + '</button>' +
      '<button type="button" class="btn ghost" id="m-ach">' + t('ui.achievements') + '</button>' +
      '<button type="button" class="btn ghost" id="m-records">' + t('ui.records') + '</button>' +
      '<button type="button" class="btn ghost" id="m-glossary">' + t('ui.glossary') + '</button>' +
      '<button type="button" class="btn ghost" id="m-share">' + t('ui.shareChallenge') + '</button>' +
      '<button type="button" class="btn ghost" id="m-export">' + t('ui.exportSave') + '</button>' +
      '<button type="button" class="btn ghost" id="m-import">' + t('ui.importSave') + '</button></div>';
    openModal(h, [{ label: t('ui.close'), primary: true }]);
    $('#m-records').addEventListener('click', () => openModal('<h2 id="modal-title">' + t('ui.records') + '</h2>' + recordsHtml(20), [{ label: t('ui.close'), primary: true }]));
    $('#m-glossary').addEventListener('click', () => showHelp('glossary'));
    $('#m-charts').addEventListener('click', showCharts);
    $('#m-tour').addEventListener('click', startTour);
    $('#m-hints').addEventListener('click', () => {
      // turning tips back on shows every tip again; turning them off silences them for good
      store.set(HINT_KEY, JSON.stringify(hintsOff() ? {} : Object.assign(hintsSeen(), { off: 1 })));
      showMore();
    });
    $('#m-learn').addEventListener('click', () => { closeModal(); if (window.FabLearn) window.FabLearn.open(t); });
    $('#m-ach').addEventListener('click', showAchievements);
    $('#m-share').addEventListener('click', () => copyLink(challengeLink(state.scenarioId, state.seed)));
    $('#m-export').addEventListener('click', exportSave);
    $('#m-import').addEventListener('click', () => { closeModal(); $('#import-file').click(); });
  }

  /* ================= persistence ================= */
  function save() { store.set(SAVE_KEY, JSON.stringify({ state, decisions, coworkDone })); }
  function validSave(data) {
    return data && data.state && data.state.version === C.version && Array.isArray(data.state.orders) && data.state.sites;
  }
  function load() {
    try {
      const raw = store.get(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return validSave(data) && !data.state.gameOver ? data : null;
    } catch (e) { return null; }
  }
  function loadRecords() {
    try { return JSON.parse(store.get(RECORDS_KEY) || '[]'); } catch (e) { return []; }
  }
  function addRecord(o) {
    const recs = loadRecords();
    recs.push({ score: o.score, grade: o.grade, scenarioId: o.scenarioId, seed: o.seed, difficulty: o.difficulty || 'normal', date: new Date().toISOString().slice(0, 10) });
    recs.sort((a, b) => b.score - a.score);
    store.set(RECORDS_KEY, JSON.stringify(recs.slice(0, 50)));
  }
  function exportSave() {
    if (EMBED) {
      // Downloads are blocked inside an artifact: show the JSON for copying instead
      const json = JSON.stringify({ state, decisions });
      openModal('<h2 id="modal-title">' + t('ui.exportSave') + '</h2><p>' + t('ui.exportCopy') + '</p><textarea id="export-json" class="mono-box export" readonly></textarea>',
        [{ label: t('ui.copy'), primary: true, keepOpen: true, onClick: () => {
          const ta = $('#export-json');
          const fallback = () => { ta.focus(); ta.select(); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(json).then(() => { ta.value = t('ui.copiedSave'); }, fallback);
          else fallback();
        } }, { label: t('ui.close') }]);
      $('#export-json').value = json;
      return;
    }
    const blob = new Blob([JSON.stringify({ state, decisions }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fabchain-' + state.scenarioId + '-Q' + state.quarter + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importSave(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!validSave(data)) throw new Error('invalid');
        state = data.state;
        decisions = E.normalizeDecisions(data.decisions);
        save();
        renderAll();
        openModal('<h2 id="modal-title">' + t('ui.importSave') + '</h2><p>' + t('ui.importOk') + '</p>', [{ label: t('ui.close'), primary: true }]);
      } catch (e) {
        openModal('<h2 id="modal-title">' + t('ui.importSave') + '</h2><p class="bad">' + t('ui.importFail') + '</p>', [{ label: t('ui.close'), primary: true }]);
      }
    };
    reader.readAsText(file);
  }

  function startNewGame(scenarioId, seed, difficulty) {
    if (!difficulty) difficulty = store.get(DIFF_KEY) || 'normal';
    if (scenarioId === 'daily') seed = META.dailySeed();
    const begin = (marketData) => {
      state = E.newGame({ scenario: scenarioId, seed, marketData, difficulty });
      coworkDone = [];
      planTouched = false;
      decisions = simpleAuto(E.suggestedDecisions());
      selectedNode = 'fab';
      save();
      renderAll();
      selectNode('fab', true);
      window.scrollTo(0, 0);
      if (store.get(TOUR_KEY) !== '1') setTimeout(startTour, 450);
    };
    if (E.SCENARIOS[scenarioId] && E.SCENARIOS[scenarioId].needsMarketData) {
      fetch('data/market.json', { cache: 'no-cache' })
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((md) => begin(md))
        .catch(() => {
          scenarioId = 'standard';
          begin(null);
          openModal('<p>' + t('ui.marketFail') + '</p>', [{ label: t('ui.close'), primary: true }]);
        });
    } else begin(null);
  }

  /* ================= boot ================= */
  function rebuildUi() {
    applyStaticI18n();
    buildMap();
    buildControls();
    renderAll();
    selectNode(selectedNode, true);
  }

  function handleUrlChallenge() {
    // Accept "#c-<scenario>-<seed>" (works everywhere) or "?scenario=…&seed=…" (self-hosted)
    let scn = null;
    let seed = 0;
    const hm = /^#c-([A-Za-z]+)-(\d+)$/.exec(location.hash || '');
    if (hm) { scn = hm[1]; seed = Number(hm[2]); } else {
      const params = new URLSearchParams(location.search);
      scn = params.get('scenario');
      seed = Number(params.get('seed'));
    }
    if (!scn || !E.SCENARIOS[scn]) return false;
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* sandboxed */ }
    const go = () => startNewGame(scn, seed || null);
    if (state && !state.gameOver && state.history.length) {
      openModal('<h2 id="modal-title">' + t('ui.challengeTitle') + '</h2><p>' + esc(t('ui.challengeBody', { scenario: t('scn.' + scn + '.name'), seed: seed || '—' })) + '</p>',
        [{ label: t('ui.start'), primary: true, onClick: go }, { label: t('ui.cancel') }]);
    } else go();
    return true;
  }

  function init() {
    document.body.insertAdjacentHTML('afterbegin', ART.sprite());
    if (window.FabTerms) window.FabTerms.init(t);
    applyStaticI18n();
    const saved = load();
    if (saved) {
      state = saved.state;
      decisions = E.normalizeDecisions(saved.decisions);
      decisions = simpleAuto(decisions);
      coworkDone = Array.isArray(saved.coworkDone) ? saved.coworkDone : [];
    } else {
      state = E.newGame({ scenario: 'standard' });
      decisions = E.suggestedDecisions();
    }
    buildMap();
    buildControls();
    renderAll();
    selectNode('fab', true);

    $('#btn-help').addEventListener('click', () => showHelp('how'));
    $('#btn-new').addEventListener('click', showNewGame);
    $('#btn-more').addEventListener('click', showMore);
    $('#btn-example').addEventListener('click', showExample);
    $('#btn-simple').addEventListener('click', () => setSimple(!isSimple()));
    $$('.ptab').forEach((b) => b.addEventListener('click', () => { layoutPrefs.ptab = b.dataset.ptab; saveLayout(); renderLayoutControls(); }));
    $$('.stab').forEach((b) => b.addEventListener('click', () => { layoutPrefs.stab = b.dataset.stab; saveLayout(); renderLayoutControls(); }));
    $('#btn-mapsize').addEventListener('click', () => { layoutPrefs.map = layoutPrefs.map === 'small' ? 'big' : 'small'; saveLayout(); renderLayoutControls(); });
    $('#btn-lang').addEventListener('click', () => { I18N.setLang(I18N.getLang() === 'zh-TW' ? 'en' : 'zh-TW'); rebuildUi(); });
    $('#btn-end-mobile').addEventListener('click', endQuarter);
    $('#coach-hide').addEventListener('click', () => { store.set(COACH_KEY, '1'); renderCoach(); });
    $('#import-file').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) importSave(f); e.target.value = ''; });
    $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (currentLayoutMode() !== layoutMode) { buildMap(); refreshPreview(); } }, 150);
    });

    if (!handleUrlChallenge() && !saved) showNewGame();
    if (!REDUCED_MOTION) requestAnimationFrame(animate);

    window.addEventListener('hashchange', handleUrlChallenge);
    if (!EMBED && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline mode unavailable */ });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
