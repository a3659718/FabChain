/*
 * FabChain term tips — finds technical terms in rendered text (CoWoS, HBM, EUV, RMA, FOUP…),
 * marks them with a dotted underline and shows a small explanation box on hover (desktop)
 * or tap (touch). Explanations come from the glossary (gl.* keys in i18n).
 *
 * Works on any text the UI renders later: a MutationObserver decorates new content.
 */
(function (root) {
  'use strict';

  // [pattern, glossary key]; order matters when patterns overlap (longer first)
  const RULES = [
    [/CoWoS-[SRL]\b/, 'CoWoS-S / R / L'],
    [/CoWoS/, 'CoWoS'],
    [/MR-MUF|TC-NCF/, 'MR-MUF / TC-NCF'],
    [/\bHBM3E\b|\bHBM3\b|\bHBM\b/, 'HBM'],
    [/\bEUV\b|\bDUV\b/, 'EUV / DUV'],
    [/\bSoIC\b|Foveros/, 'SoIC / Foveros'],
    [/[Hh]ybrid[- ]bond(?:ing|ed)?|混合鍵合/, 'Hybrid bonding'],
    [/[Cc]hiplets?/, 'Chiplet'],
    [/[Ii]nterposers?|中介層/, 'Interposer'],
    [/\bTSVs?\b|矽穿孔/, 'TSV'],
    [/\bInFO\b/, 'InFO'],
    [/\bEMIB\b/, 'EMIB'],
    [/\bABF\b/, 'ABF substrate'],
    [/\bFOPLP\b/, 'FOPLP'],
    [/\bCPO\b/, 'CPO'],
    [/\bNPO\b/, 'NPO'],
    [/\bASICs?\b/, 'ASIC'],
    [/\bBMCs?\b/, 'BMC'],
    [/\bNRE\b/, 'NRE'],
    [/\bOSAT\b/, 'OSAT'],
    [/\bCP\b/, 'CP'],
    [/\bFT\b|[Bb]urn-in/, 'FT / Burn-in'],
    [/\bRMA\b/, 'RMA'],
    [/\bD0\b/, 'D0'],
    [/\bLTAs?\b|長約/, 'LTA'],
    [/\bROIC\b/, 'ROIC'],
    [/\bEDA\b/, 'EDA'],
    [/[Tt]ape-out/, 'Tape-out'],
    [/\bATE\b/, 'ATE'],
    [/\bAMHS\b|\bOHT\b|天車/, 'AMHS / OHT'],
    [/\bFOUPs?\b/, 'FOUP'],
    [/[Bb]in map/, 'Bin map'],
    [/[Ss]tocker|倉儲/, 'Stocker'],
    [/\bFFUs?\b/, 'FFU'],
    [/[Ll]oad [Pp]orts?/, 'Load port'],
    [/\b[357] ?nm\b/, 'Process node'],
    [/[Ss]pot (?:market|price)s?|現貨/, 'Spot'],
    [/[Ww]afer starts?|投片/, 'Wafer start']
  ];
  const COMBINED = new RegExp(RULES.map((r) => '(' + r[0].source + ')').join('|'), 'g');
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|BUTTON|CANVAS|svg|SVG|CODE)$/;

  let t = (k) => k;
  let tip = null;
  let current = null;

  function keyFor(match) {
    for (const r of RULES) { if (new RegExp('^(?:' + r[0].source + ')$').test(match)) return r[1]; }
    return null;
  }

  function skipNode(el) {
    for (let n = el; n && n !== document.body; n = n.parentNode) {
      if (n.nodeType === 1) {
        if (SKIP.test(n.nodeName) || n.classList.contains('term') || n.id === 'termtip' || n.hasAttribute('data-noterms')) return true;
        if (n.namespaceURI === 'http://www.w3.org/2000/svg') return true;
      }
    }
    return false;
  }

  /** Wrap glossary terms found in text nodes under `rootEl`. */
  function decorate(rootEl) {
    if (!rootEl || (rootEl.nodeType !== 1 && rootEl.nodeType !== 3)) return;
    const texts = [];
    if (rootEl.nodeType === 3) texts.push(rootEl);
    else {
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) texts.push(n);
    }
    texts.forEach((node) => {
      const text = node.nodeValue;
      if (!text || text.length < 2 || !node.parentNode || skipNode(node.parentNode)) return;
      COMBINED.lastIndex = 0;
      if (!COMBINED.test(text)) return;
      COMBINED.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = COMBINED.exec(text))) {
        const key = keyFor(m[0]);
        if (!key || t('gl.' + key) === 'gl.' + key) continue;
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const span = document.createElement('span');
        span.className = 'term';
        span.dataset.term = key;
        span.tabIndex = 0;
        span.textContent = m[0];
        frag.appendChild(span);
        last = m.index + m[0].length;
      }
      if (last === 0) return;
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  /* ---------- tooltip box ---------- */
  function ensureTip() {
    if (tip) return tip;
    tip = document.createElement('div');
    tip.id = 'termtip';
    tip.setAttribute('role', 'tooltip');
    tip.className = 'hidden';
    document.body.appendChild(tip);
    return tip;
  }

  function show(el) {
    const box = ensureTip();
    current = el;
    const key = el.dataset.term;
    box.innerHTML = '<b></b><span></span>';
    box.querySelector('b').textContent = key;
    box.querySelector('span').textContent = t('gl.' + key);
    box.classList.remove('hidden');
    const r = el.getBoundingClientRect();
    const w = Math.min(300, innerWidth - 32);
    box.style.maxWidth = w + 'px';
    const bw = box.offsetWidth;
    const bh = box.offsetHeight;
    let left = Math.min(Math.max(16, r.left + r.width / 2 - bw / 2), innerWidth - bw - 16);
    let top = r.top - bh - 8;
    box.classList.toggle('below', top < 8);
    if (top < 8) top = r.bottom + 8;
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    el.setAttribute('aria-describedby', 'termtip');
  }

  function hide() {
    if (tip) tip.classList.add('hidden');
    if (current) current.removeAttribute('aria-describedby');
    current = null;
  }

  function init(translate) {
    t = translate;
    decorate(document.body);
    let pending = [];
    let scheduled = false;
    const flush = () => {
      scheduled = false;
      const list = pending;
      pending = [];
      list.forEach((n) => { if (n.isConnected) decorate(n); });
    };
    new MutationObserver((muts) => {
      muts.forEach((mu) => mu.addedNodes.forEach((n) => {
        if (n.nodeType === 1 && (n.classList.contains('term') || n.id === 'termtip')) return;
        pending.push(n);
      }));
      // microtask batching: runs even in background tabs, where animation frames are paused
      if (pending.length && !scheduled) { scheduled = true; Promise.resolve().then(flush); }
    }).observe(document.body, { childList: true, subtree: true });

    // hover for mouse and pen; touch uses tap (handled in the click listener below)
    const onHover = (e) => {
      if (e.pointerType && e.pointerType === 'touch') return;
      const el = e.target.closest && e.target.closest('.term');
      if (el && el !== current) show(el);
      else if (!el && current) hide();
    };
    if ('onpointerover' in root) document.addEventListener('pointerover', onHover);
    else document.addEventListener('mouseover', onHover);
    document.addEventListener('focusin', (e) => { if (e.target.classList && e.target.classList.contains('term')) show(e.target); });
    document.addEventListener('focusout', (e) => { if (e.target === current) hide(); });
    document.addEventListener('click', (e) => {
      const el = e.target.closest && e.target.closest('.term');
      if (el) {
        // a tap on a term only explains it (no label focus, no button action)
        e.preventDefault();
        e.stopPropagation();
        if (current === el) hide(); else show(el);
      } else if (current) hide();
    }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
    root.addEventListener('scroll', hide, true);
    root.addEventListener('resize', hide);
  }

  root.FabTerms = { init, decorate, hide };
})(typeof self !== 'undefined' ? self : this);
