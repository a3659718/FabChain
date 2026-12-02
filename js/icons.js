/*
 * FabChain icons — small hand-drawn SVG illustrations of the machines and materials.
 * All icons use a 48×48 viewBox and inherit color through currentColor; accent parts
 * use classes (.glow, .beam, .die, .si, .grid, .screen) styled in style.css.
 */
(function (root) {
  'use strict';

  const ICONS = {
    // EUV scanner: tin-plasma source, mirror-bounce beam, projection optics, wafer stage
    euv: '<rect x="3" y="25" width="42" height="16" rx="2"/>' +
      '<rect x="22" y="6" width="19" height="19" rx="2"/>' +
      '<rect x="4" y="11" width="13" height="14" rx="1.5"/>' +
      '<circle cx="10.5" cy="18" r="2.6" class="glow"/>' +
      '<path class="beam" d="M13 18 L25 13 L29 21 L35 11 L32 30"/>' +
      '<rect x="24" y="32" width="15" height="4" rx="1" class="die"/>' +
      '<path d="M7 41v4M41 41v4"/>',
    // DUV immersion scanner: laser box, single lens column, straight beam to the stage
    duv: '<rect x="5" y="28" width="38" height="13" rx="2"/>' +
      '<path d="M19 8h12l-2 18h-8z"/>' +
      '<rect x="34" y="8" width="10" height="8" rx="1.5"/>' +
      '<path class="beam" d="M34 12h-5M25 26v7"/>' +
      '<rect x="17" y="33" width="16" height="3.5" rx="1" class="die"/>' +
      '<path d="M8 41v4M40 41v4"/>',
    // CoWoS cross-section: substrate, interposer, GPU die between two HBM stacks
    cowos: '<rect x="3" y="35" width="42" height="6" rx="1"/>' +
      '<rect x="6" y="29" width="36" height="4" rx="1" class="si"/>' +
      '<rect x="18" y="17" width="12" height="11" rx="1" class="die"/>' +
      '<rect x="7" y="15" width="9" height="13" rx="1"/><path class="grid" d="M7 19h9M7 22h9M7 25h9"/>' +
      '<rect x="32" y="15" width="9" height="13" rx="1"/><path class="grid" d="M32 19h9M32 22h9M32 25h9"/>' +
      '<path class="grid" d="M9 44h0M15 44h0M21 44h0M27 44h0M33 44h0M39 44h0" stroke-width="2.6"/>',
    // ATE tester: cabinet with screen, manipulator arm, test head with pogo pins, device socket
    tester: '<rect x="4" y="7" width="18" height="35" rx="2"/>' +
      '<rect x="7" y="11" width="12" height="8" rx="1" class="screen"/>' +
      '<path class="grid" d="M7 24h12M7 28h12M7 32h8"/>' +
      '<path d="M22 15h10v10"/>' +
      '<rect x="25" y="25" width="18" height="7" rx="1.5"/>' +
      '<path d="M29 32v4M34 32v4M39 32v4"/>' +
      '<rect x="26" y="37" width="16" height="4" rx="1" class="die"/>',
    // Fab module: sawtooth-roof support building plus cleanroom tower
    fab: '<path d="M4 42V23l7-6v6l7-6v6l7-6v25z"/>' +
      '<rect x="27" y="11" width="17" height="31" rx="1"/>' +
      '<path class="grid" d="M31 17h9M31 23h9M31 29h9M31 35h9"/>' +
      '<path d="M33 11V5h5v6"/><path d="M2 42h44"/>',
    // 300mm wafer with die grid and notch
    wafer: '<circle cx="24" cy="24" r="19" class="si"/>' +
      '<path class="grid" d="M8 14h32M5.5 21h37M5.5 27h37M8 34h32M14 8v32M21 5.5v37M27 5.5v37M34 8v32"/>' +
      '<path d="M21.5 43a2.5 2.5 0 0 1 5 0"/>',
    // Photoresist bottle with a drop on the label
    resist: '<path d="M18 5h12v6l4 5v24a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V16l4-5z"/>' +
      '<rect x="17" y="23" width="14" height="12" rx="1" class="si"/>' +
      '<path class="glow" d="M24 25.5c-2.6 3.6-2.6 6.5 0 6.5s2.6-2.9 0-6.5z"/>',
    // HBM: stacked DRAM dies on a logic base die with through-silicon vias
    hbm: '<rect x="9" y="31" width="30" height="6" rx="1" class="die"/>' +
      '<rect x="11" y="24" width="26" height="5" rx="1"/>' +
      '<rect x="11" y="17" width="26" height="5" rx="1"/>' +
      '<rect x="11" y="10" width="26" height="5" rx="1"/>' +
      '<path class="beam" d="M18 10v21M30 10v21"/><path d="M5 41h38"/>',
    // Design blueprint: chip floorplan on grid paper
    blueprint: '<rect x="5" y="5" width="38" height="38" rx="3" class="si"/>' +
      '<path class="grid" d="M5 17h38M5 31h38M17 5v38M31 5v38"/>' +
      '<rect x="15" y="15" width="18" height="18" rx="2" class="die"/>' +
      '<path d="M20 20h8v8h-8z"/>',
    // Chiplet: four small dies on one package
    chiplet: '<rect x="4" y="4" width="40" height="40" rx="3" class="si"/>' +
      '<rect x="9" y="9" width="13" height="13" rx="1.5" class="die"/><rect x="26" y="9" width="13" height="13" rx="1.5" class="die"/>' +
      '<rect x="9" y="26" width="13" height="13" rx="1.5" class="die"/><rect x="26" y="26" width="13" height="13" rx="1.5" class="die"/>' +
      '<path class="beam" d="M22 15.5h4M22 32.5h4M15.5 22v4M32.5 22v4"/>',
    // Customers: globe
    globe: '<circle cx="24" cy="24" r="18"/>' +
      '<path class="grid" d="M6 24h36M9 15h30M9 33h30"/>' +
      '<path d="M24 6c-8 6-8 30 0 36M24 6c8 6 8 30 0 36"/>',
    // Field engineers: wrench
    wrench: '<path d="M31 5a9 9 0 0 0-8.4 12.2L7 32.8a4.2 4.2 0 0 0 6 6l15.6-15.6A9 9 0 0 0 40.8 15l-5.6 5.6-5.4-1.4-1.4-5.4L34 8.2A9 9 0 0 0 31 5z"/>',
    // Air freight
    plane: '<path d="M43 22.5c1.5 0 1.5 3 0 3H31L21 41h-5l5-15.5h-9l-4 5H5l2.5-6.5L5 17.5h3l4 5h9L16 7h5l10 15.5z"/>',
    // Sea freight
    ship: '<path d="M4 31h40l-5 9H9z"/><path d="M12 31V20h22v11M17 20v-6h12v6"/>' +
      '<path class="beam" d="M3 45c3 0 3-2 6-2s3 2 6 2 3-2 6-2 3 2 6 2 3-2 6-2 3 2 6 2"/>',
    // Finance: bank
    bank: '<path d="M5 17L24 7l19 10z"/><path d="M9 20v15M17 20v15M31 20v15M39 20v15"/><path d="M5 39h38"/>'
  };

  /** Icon name used for each map node / control card. */
  const NODE_ICON = {
    design: 'blueprint', materials: 'wafer', equipment: 'euv', fab: 'fab', packaging: 'cowos',
    testing: 'tester', market: 'globe', logistics: 'ship', finance: 'bank'
  };

  /** Icon name used beside each control field. */
  const FIELD_ICON = {
    gpuNode: 'blueprint', gpuArch: 'chiplet', rdProject: 'chiplet', gpuBlueprints: 'blueprint', mcuBlueprints: 'blueprint',
    waferOrder: 'wafer', resistOrder: 'resist', hbmOrder: 'hbm', hbmGen: 'hbm',
    euv: 'euv', duv: 'duv', cowos: 'cowos', tester: 'tester', fabKR: 'fab', fabUS: 'fab',
    gpuStartsTW: 'wafer', gpuStartsKR: 'wafer', gpuStartsUS: 'wafer', mcuStarts: 'wafer', mcuStartsJP: 'wafer', mcuStartsDE: 'wafer', mcuStartsIN: 'wafer', dispatchEngineers: 'wrench',
    pkgTech: 'cowos', hbmStack: 'hbm',
    testMode: 'tester', sampleCoverage: 'tester',
    leg_l1: 'ship', leg_l2: 'ship', leg_l3: 'plane', leg_l4: 'ship',
    borrow: 'bank', repay: 'bank', spotGpu: 'globe', spotMcu: 'globe'
  };

  /** HTML <svg> for use in the DOM. */
  function icon(name, cls) {
    const body = ICONS[name];
    if (!body) return '';
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  /** Nested <svg> positioned inside another SVG (map nodes). */
  function svgIcon(name, x, y, size, cls) {
    const body = ICONS[name];
    if (!body) return '';
    return '<svg class="ico ' + (cls || '') + '" x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">' + body + '</svg>';
  }

  root.FabIcons = { ICONS, NODE_ICON, FIELD_ICON, icon, svgIcon };
})(typeof self !== 'undefined' ? self : this);
