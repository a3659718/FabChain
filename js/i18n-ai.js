/*
 * FabChain i18n — AI data-centre chips: custom ASIC contracts, near-/co-packaged optics (NPO/CPO),
 * BMC server-management chips, the BMC crunch and the AI Server Rush scenario.
 */
(function (root) {
  'use strict';
  const S = root.FabI18n.STRINGS;

  Object.assign(S.en, {
    'rd.npo': 'Near-packaged optics (NPO)', 'rd.cpo': 'Co-packaged optics (CPO)',
    'h.rdOptics': 'NPO: {npo} · 1Q   CPO (ramp risk): {cpo} · 2Q',
    'f.optics': 'Optical I/O for GPU packages',
    'fh.optics': 'AI clusters move huge amounts of data between GPUs. NPO puts optical engines next to the package; CPO puts them inside it. Optics raise the chip value but cost more per package and lower packaging yield. CPO has ramp risk like hybrid bonding. Custom ASIC contracts are priced flat, so optics do not raise their price.',
    'h.optics': 'Per package {cost} · yield {y} pts · value {v}',
    'optics.none': 'Copper only (pluggable optics)', 'optics.npo': 'NPO — near-packaged optics', 'optics.cpo': 'CPO — co-packaged optics',
    'opticsd.none': 'Electrical I/O to pluggable transceivers at the front of the switch. Proven and cheap, but power-hungry at high speed.',
    'opticsd.npo': 'Optical engines on the same board right next to the package: shorter copper, easier to service, a smaller gain.',
    'opticsd.cpo': 'Optical engines inside the package beside the GPU: the lowest power per bit and the highest value, but hard to assemble and repair.',
    'i.optics': 'Optical I/O',
    'log.opticsSwitch': 'Optical I/O switched to {optics}.',
    'log.nre': '{id}: {customer} paid {nre} in design fees (NRE) on signing.',
    'ord.asicTip': 'Custom AI accelerator for one cloud customer: made on your GPU line (needs CoWoS and HBM), flat price, design fee on signing.',
    'ord.bmcTip': 'Baseboard management controller: one per AI server, made on your 28nm line. Demand follows your GPU deliveries.',
    'ord.contract': 'Contract {k}/{n}', 'ord.nre': 'NRE {v} on signing', 'ord.flat': '(flat)',
    'ev.bmcCrunch.name': 'BMC Shortage Stalls Servers',
    'ev.bmcCrunch.desc': 'Server makers cannot finish boards without BMC chips: GPU demand −15%, BMC orders ×2 at prices +50% for 2 quarters.',
    'ev.bmcCrunch.ctx': 'In 2021–22 a $10 mature-node chip — the BMC that lets data-centre staff manage a server remotely — held back shipments of servers worth hundreds of thousands of dollars.',
    'scn.aiServer.name': '2024 AI Server Rush',
    'scn.aiServer.desc': 'GPU demand grows 8% a quarter, cloud customers offer custom ASIC contracts almost every quarter, and the BMC shortage hits twice.',
    'gl.NPO': 'Near-packaged optics: optical engines placed on the board right next to the switch or GPU package instead of at the front panel.',
    'gl.ASIC': 'Application-specific integrated circuit: a chip designed for one job or one customer, such as a cloud company’s own AI accelerator.',
    'gl.BMC': 'Baseboard management controller: a small chip on every server board that lets operators power, monitor and repair it remotely.',
    'gl.NRE': 'Non-recurring engineering: a one-time fee a customer pays for design, masks and bring-up before volume production.',
    'kiosk.cpo.t': 'Co-packaged optics bench',
    'kiosk.cpo.d': 'Optical engines are attached around the GPU and fibre ribbons are aligned to them with micron accuracy; a laser source feeds them light. The data then leaves the package as light instead of over copper. Players: TSMC COUPE, Broadcom, NVIDIA, Ayar Labs.',
    'in.cpo.t': 'Inside a co-packaged optics module',
    'in.cpo.d': 'The GPU sends data a few millimetres over copper to optical engines in the same package; they turn it into light pulses that travel out through the fibres.',
    'in.cpo.gpu': 'GPU / switch die', 'in.cpo.hbm': 'HBM', 'in.cpo.engine': 'Optical engine', 'in.cpo.fibre': 'Fibre ribbon',
    'in.cpo.laser': 'External laser source', 'in.cpo.substrate': 'Package substrate'
  });

  Object.assign(S['zh-TW'], {
    'rd.npo': '近封裝光學（NPO）', 'rd.cpo': '共同封裝光學（CPO）',
    'h.rdOptics': 'NPO：{npo}・1 季　CPO（有爬坡風險）：{cpo}・2 季',
    'f.optics': 'GPU 封裝的光學 I/O',
    'fh.optics': 'AI 叢集的 GPU 之間要傳大量資料。NPO 把光引擎放在封裝旁邊，CPO 直接放進封裝裡。光學 I/O 會提高晶片價值，但每顆封裝更貴、封裝良率也下降。CPO 和混合鍵合一樣有爬坡風險。客製 ASIC 長約是固定價格，光學 I/O 不會提高它的售價。',
    'h.optics': '每顆封裝 {cost}・良率 {y} 點・價值 {v}',
    'optics.none': '只用銅線（插拔式光模組）', 'optics.npo': 'NPO — 近封裝光學', 'optics.cpo': 'CPO — 共同封裝光學',
    'opticsd.none': '電訊號走到交換器前面板的插拔式光模組。成熟又便宜，但高速時很耗電。',
    'opticsd.npo': '光引擎放在同一片電路板上、緊鄰封裝：銅線變短，好維修，好處較小。',
    'opticsd.cpo': '光引擎直接放進封裝、在 GPU 旁邊：每位元功耗最低、價值最高，但組裝和維修都很難。',
    'i.optics': '光學 I/O',
    'log.opticsSwitch': '光學 I/O 改為 {optics}。',
    'log.nre': '{id}：{customer} 簽約時支付設計費（NRE）{nre}。',
    'ord.asicTip': '為單一雲端客戶做的客製 AI 加速器：在你的 GPU 產線生產（要用 CoWoS 和 HBM），固定價格，簽約時先付設計費。',
    'ord.bmcTip': '基板管理控制器：每台 AI 伺服器一顆，在 28nm 產線生產。需求跟著你的 GPU 出貨量走。',
    'ord.contract': '合約 {k}/{n}', 'ord.nre': '簽約先收 NRE {v}', 'ord.flat': '（固定價）',
    'ev.bmcCrunch.name': 'BMC 缺貨卡住伺服器',
    'ev.bmcCrunch.desc': '伺服器廠缺 BMC 晶片、主機板做不完：GPU 需求 −15%，BMC 訂單 ×2、價格 +50%，持續 2 季。',
    'ev.bmcCrunch.ctx': '2021～22 年，一顆約 10 美元的成熟製程晶片——讓機房人員遠端管理伺服器的 BMC——卡住了價值數十萬美元的伺服器出貨。',
    'scn.aiServer.name': '2024 AI 伺服器搶貨潮',
    'scn.aiServer.desc': 'GPU 需求每季成長 8%，雲端客戶幾乎每季都來談客製 ASIC 長約，BMC 缺貨會來兩次。',
    'gl.NPO': '近封裝光學：把光引擎放在電路板上、緊鄰交換器或 GPU 封裝，而不是放在前面板。',
    'gl.ASIC': '特殊應用積體電路：為單一用途或單一客戶設計的晶片，例如雲端公司自己的 AI 加速器。',
    'gl.BMC': '基板管理控制器：每片伺服器主機板上的小晶片，讓維運人員遠端開關機、監控和維修。',
    'gl.NRE': '一次性工程費用：量產前客戶為設計、光罩和試產支付的一次性費用。',
    'kiosk.cpo.t': '共同封裝光學組裝台',
    'kiosk.cpo.d': '光引擎被貼在 GPU 周圍，光纖排線以微米精度對準，外部雷射提供光源。資料改用光而不是銅線離開封裝。相關廠商：台積電 COUPE、Broadcom、NVIDIA、Ayar Labs。',
    'in.cpo.t': '共同封裝光學模組內部',
    'in.cpo.d': 'GPU 只用幾毫米的銅線把資料送到同一個封裝裡的光引擎，光引擎把它轉成光脈衝，從光纖送出去。',
    'in.cpo.gpu': 'GPU／交換器晶粒', 'in.cpo.hbm': 'HBM', 'in.cpo.engine': '光引擎', 'in.cpo.fibre': '光纖排線',
    'in.cpo.laser': '外部雷射光源', 'in.cpo.substrate': '封裝載板'
  });
})(typeof self !== 'undefined' ? self : this);
