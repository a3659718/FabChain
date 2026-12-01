/*
 * FabChain i18n — round 3 (cycle times, demand forecast, rival foundry, EUV queue) and the
 * packaging glossary. Merged into FabI18n.STRINGS (loaded after i18n.js).
 */
(function (root) {
  'use strict';
  const S = root.FabI18n.STRINGS;

  Object.assign(S.en, {
    'h.cycle': '{n}-quarter fab cycle',
    'h.euvQueue': 'global EUV queue +{n}Q',
    'fc.title': 'Demand forecast', 'fc.note': 'Expected order volume. Real orders can land outside the range; unannounced crises are not included.',
    'rv.behind': 'Rival foundry on {node}: your GPU demand −15%, prices −8%',
    'rv.ahead': 'Your node leads the rival: GPU demand +12%, prices +6%',
    'rv.priceWar': 'Rival price war: GPU prices −10%, spot −15%',
    'rv.soon': 'Rival foundry ramps 3nm next quarter',
    'i.rival': 'Rival foundry', 'i.rivalNode': 'Rival node', 'i.rivalPlan': 'Rival 3nm ramp', 'i.forecast': 'Forecast Q{q}',
    'i.rivalLevel': 'level with you', 'i.rivalAhead': 'ahead of you', 'i.rivalBehind': 'behind you',

    'pkgts.cowosS': 'CoWoS-S', 'pkgts.cowosR': 'CoWoS-R', 'pkgts.cowosL': 'CoWoS-L', 'pkgts.soic': 'SoIC',
    'card.packaging': 'Advanced Packaging', 'f.pkgTech': 'GPU packaging technology', 'f.hbmStack': 'HBM stacking method',
    'log.ramp.fast': '{project}: the ramp is going FAST. Yields will be better than planned.', 'log.ramp.normal': '{project}: the ramp is on plan.',
    'log.ramp.slow': '{project}: the ramp is SLOW. Yields will lag for quarters; consider staying on the proven option for now.',
    'pkgt.cowosS': 'CoWoS-S (silicon interposer)', 'pkgt.cowosR': 'CoWoS-R (RDL interposer)', 'pkgt.cowosL': 'CoWoS-L (silicon bridges)', 'pkgt.soic': 'SoIC + CoWoS (3D hybrid bond)',
    'pkgtd.cowosS': 'One large silicon interposer with TSVs. The proven default.',
    'pkgtd.cowosR': 'Organic RDL interposer: cheaper and easier to ramp, but coarser wiring lowers bandwidth and chip value.',
    'pkgtd.cowosL': 'Small silicon bridges inside an RDL interposer allow much larger packages with more HBM (Blackwell class). Fewer packages per line.',
    'pkgtd.soic': 'Logic dies stacked in 3D with hybrid bonding, then placed on CoWoS. Highest value, lowest throughput. Its ramp is drawn when the R&D completes: a slow ramp costs a lot of packaging yield.',
    'hbms.mrmuf': 'MR-MUF (mass reflow)', 'hbms.tcncf': 'TC-NCF (thermo-compression)', 'hbms.hybrid': 'Hybrid-bonded 16-Hi',
    'hbmsd.mrmuf': 'Mass reflow with molded underfill: good heat dissipation and throughput (SK hynix approach).',
    'hbmsd.tcncf': 'Thermo-compression with non-conductive film: cheaper kits, slightly more stacking loss (Samsung and Micron approach).',
    'hbmsd.hybrid': 'Bumpless copper-to-copper stacking for 16-high HBM: more bandwidth and value, expensive and still maturing.',
    'h.pkgTech': 'Packages per CoWoS line {cap} · yield {y} pts · cost {cost} · chip value {v}',
    'h.hbmStack': 'HBM kit price {price} · yield {y} pts · chip value {v}',
    'h.rdPkg': 'CoWoS-L: {l} · 1Q   Hybrid bonding (SoIC, 16-Hi HBM): {hb} · 2Q',
    'rd.cowosL': 'CoWoS-L packaging', 'rd.hybrid': 'Hybrid bonding',
    'i.pkgTech': 'Packaging technology', 'i.hbmStack': 'HBM stacking',
    'log.pkgSwitch': 'Packaging route switched to {tech} with {stack} HBM.',

    'gl.Wire bond': 'Thin gold or copper wires connect the die pads to a leadframe or substrate. The classic low-cost package.',
    'gl.Flip chip': 'The die is flipped and joined face-down through solder bumps or copper pillars: shorter paths and more I/O.',
    'gl.ABF substrate': 'Multilayer build-up substrate made with Ajinomoto Build-up Film; the base under GPUs and CPUs.',
    'gl.Interposer': 'A thin silicon or RDL layer with very fine wiring that links chips side by side in a 2.5D package.',
    'gl.TSV': 'Through-silicon via: a vertical copper connection through a thinned die or interposer.',
    'gl.InFO': 'TSMC Integrated Fan-Out: wafer-level fan-out packaging without a substrate core, used for phone processors.',
    'gl.CoWoS-S / R / L': 'TSMC 2.5D variants: S uses a full silicon interposer, R an organic RDL interposer, L small silicon bridges inside an RDL interposer.',
    'gl.EMIB': 'Intel Embedded Multi-die Interconnect Bridge: a small silicon bridge buried in the substrate links neighbouring dies.',
    'gl.SoIC / Foveros': '3D stacking of logic dies (TSMC SoIC, Intel Foveros). The newest versions use hybrid bonding.',
    'gl.Hybrid bonding': 'Direct copper-to-copper and oxide-to-oxide bonding without solder bumps, allowing micron-scale connection pitch.',
    'gl.MR-MUF / TC-NCF': 'Two ways to stack HBM dies: mass reflow with molded underfill (SK hynix) versus thermo-compression with non-conductive film (Samsung, Micron).',
    'gl.FOPLP': 'Fan-out panel-level packaging: processing on large rectangular panels instead of round wafers to lower cost per chip.',
    'gl.CPO': 'Co-packaged optics: optical engines in the same package as a switch or GPU, cutting the power per bit of data.'
  });

  Object.assign(S['zh-TW'], {
    'h.cycle': '晶圓廠週期 {n} 季',
    'h.euvQueue': '全球 EUV 排隊 +{n} 季',
    'fc.title': '需求預測', 'fc.note': '預估訂單量。實際訂單可能落在範圍外；尚未公布的危機不在預測內。',
    'rv.behind': '競爭對手已進入 {node}：你的 GPU 需求 −15%、價格 −8%',
    'rv.ahead': '你的製程領先對手：GPU 需求 +12%、價格 +6%',
    'rv.priceWar': '競爭對手發動價格戰：GPU 價格 −10%、現貨 −15%',
    'rv.soon': '競爭對手下季量產 3nm',
    'i.rival': '競爭晶圓廠', 'i.rivalNode': '對手製程', 'i.rivalPlan': '對手 3nm 量產', 'i.forecast': '第 {q} 季預測',
    'i.rivalLevel': '與你相同', 'i.rivalAhead': '領先你', 'i.rivalBehind': '落後你',

    'card.packaging': '先進封裝', 'f.pkgTech': 'GPU 封裝技術', 'f.hbmStack': 'HBM 堆疊方式',
    'log.ramp.fast': '{project}：量產爬坡很順利，良率會比預期好。', 'log.ramp.normal': '{project}：量產爬坡符合計畫。',
    'log.ramp.slow': '{project}：量產爬坡不順，良率會落後好幾季；可以考慮先留在成熟的選項。',
    'pkgts.cowosS': 'CoWoS-S', 'pkgts.cowosR': 'CoWoS-R', 'pkgts.cowosL': 'CoWoS-L', 'pkgts.soic': 'SoIC',
    'pkgt.cowosS': 'CoWoS-S（矽中介層）', 'pkgt.cowosR': 'CoWoS-R（RDL 中介層）', 'pkgt.cowosL': 'CoWoS-L（矽橋）', 'pkgt.soic': 'SoIC + CoWoS（3D 混合鍵合）',
    'pkgtd.cowosS': '一整片帶 TSV 的矽中介層，最成熟的預設方案。',
    'pkgtd.cowosR': '有機 RDL 中介層：較便宜、好擴產，但線路較粗，頻寬與晶片價值較低。',
    'pkgtd.cowosL': '在 RDL 中介層裡嵌入小塊矽橋，能做更大的封裝、放更多 HBM（Blackwell 等級），但每條產線能做的數量較少。',
    'pkgtd.soic': '先用混合鍵合把邏輯晶片 3D 堆疊，再放上 CoWoS。價值最高、產出最低。研發完成時會抽出爬坡快慢，爬坡慢時封裝良率會大幅下降。',
    'hbms.mrmuf': 'MR-MUF（批次回焊）', 'hbms.tcncf': 'TC-NCF（熱壓）', 'hbms.hybrid': '混合鍵合 16 層',
    'hbmsd.mrmuf': '批次回焊加模壓底部填充：散熱好、產出快（SK 海力士的做法）。',
    'hbmsd.tcncf': '熱壓加非導電膜：套件較便宜，但堆疊損失略高（三星、美光的做法）。',
    'hbmsd.hybrid': '無凸塊的銅對銅堆疊做出 16 層 HBM：頻寬與價值更高，但昂貴且仍在成熟中。',
    'h.pkgTech': '每條 CoWoS 產線產出 {cap}・良率 {y} 點・成本 {cost}・晶片價值 {v}',
    'h.hbmStack': 'HBM 套件價格 {price}・良率 {y} 點・晶片價值 {v}',
    'h.rdPkg': 'CoWoS-L：{l}・1 季　混合鍵合（SoIC、16 層 HBM）：{hb}・2 季',
    'rd.cowosL': 'CoWoS-L 封裝', 'rd.hybrid': '混合鍵合',
    'i.pkgTech': '封裝技術', 'i.hbmStack': 'HBM 堆疊',
    'log.pkgSwitch': '封裝路線改為 {tech}，HBM 採 {stack}。',

    'gl.Wire bond': '打線：用細金線或銅線把晶片焊墊接到導線架或載板，是最經典的低成本封裝。',
    'gl.Flip chip': '覆晶：晶片翻面朝下，透過錫球或銅柱凸塊接合，路徑更短、I/O 更多。',
    'gl.ABF substrate': 'ABF 載板：用味之素 ABF 增層膜做的多層載板，是 GPU、CPU 底下的基板。',
    'gl.Interposer': '中介層：佈有極細線路的矽或 RDL 薄層，讓多顆晶片在 2.5D 封裝中並排互連。',
    'gl.TSV': '矽穿孔：穿過薄化晶片或中介層的垂直銅導通孔。',
    'gl.InFO': '台積電整合型扇出封裝：免載板核心的晶圓級扇出封裝，用在手機處理器。',
    'gl.CoWoS-S / R / L': '台積電 2.5D 封裝三種版本：S 用整片矽中介層、R 用有機 RDL 中介層、L 在 RDL 中介層裡嵌入小塊矽橋。',
    'gl.EMIB': '英特爾嵌入式多晶片互連橋：把小塊矽橋埋在載板裡，連接相鄰的晶片。',
    'gl.SoIC / Foveros': '邏輯晶片的 3D 堆疊（台積電 SoIC、英特爾 Foveros），最新版本使用混合鍵合。',
    'gl.Hybrid bonding': '混合鍵合：不用錫球，直接銅對銅、氧化層對氧化層接合，接點間距可到微米級。',
    'gl.MR-MUF / TC-NCF': 'HBM 堆疊的兩種做法：批次回焊加模壓底部填充（SK 海力士）與熱壓加非導電膜（三星、美光）。',
    'gl.FOPLP': '面板級扇出封裝：在大片方形面板上加工，取代圓形晶圓以降低單顆成本。',
    'gl.CPO': '共同封裝光學：把光引擎和交換器或 GPU 放在同一個封裝裡，降低每位元傳輸的功耗。'
  });
})(typeof self !== 'undefined' ? self : this);
