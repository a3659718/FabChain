/*
 * FabChain i18n — quarter-report charts (flow and waterfall), map gauges and transit icons, mid-quarter surprises.
 */
(function (root) {
  'use strict';
  const S = root.FabI18n.STRINGS;

  Object.assign(S.en, {
    'fc.title': 'Where the chips went this quarter', 'fc.aria': 'Flow of chips from fab to shipment',
    'fc.st.fab': 'Fab output (dies)', 'fc.st.pkg': 'Packaging queue', 'fc.st.pkgOut': 'Packaged', 'fc.st.test': 'Final test',
    'fc.seg.sent': 'sent to packaging', 'fc.seg.cp': 'removed at wafer sort', 'fc.seg.packaged': 'packaged', 'fc.seg.pkgWait': 'waiting for packaging',
    'fc.seg.good': 'good', 'fc.seg.pkgBad': 'damaged in packaging', 'fc.seg.knownBad': 'bad dies that slipped past sort',
    'fc.seg.shipped': 'shipped good', 'fc.seg.escaped': 'shipped defective', 'fc.seg.caught': 'caught by test', 'fc.seg.testWait': 'waiting for test',
    'fc.lg.go': 'continues', 'fc.lg.wait': 'waiting (bottleneck)', 'fc.lg.loss': 'lost', 'fc.lg.escape': 'defects that reach customers',
    'fc.biggest': 'Biggest leak: <b>{what}</b> — {n} ({pct}% of that stage).',
    'wf.title': 'Money this quarter', 'wf.aria': 'Waterfall from revenue through costs to net profit',
    'wf.revenue': 'Revenue', 'wf.production': 'Wafers', 'wf.backend': 'Pkg + test', 'wf.logistics': 'Freight', 'wf.invest': 'Invest',
    'wf.overhead': 'Overhead', 'wf.leaks': 'Losses', 'wf.net': 'Net',
    'gg.wafers': 'Raw wafers in stock', 'gg.pkg': 'GPUs waiting for packaging', 'gg.test': 'Chips waiting for test', 'gg.market': 'Finished chips vs open orders',
    'gg.q': '{q} × one quarter', 'gg.sea': '{n} units at sea on {leg}', 'gg.air': '{n} units flown on {leg} this quarter',
    'sp.tag': 'DURING THE QUARTER · DECIDE NOW', 'sp.left': '{n} s left — then: {def}',
    'log.sp': '{what}: {choice}.', 'log.sp.pullIn': 'The customer thanks you for the pull-in: reputation +2.',
    'sp.toolDown.t': 'A litho tool just went down', 'sp.toolDown.d': 'An EUV stage fault stopped a scanner in the Taiwan fab.',
    'sp.toolDown.dispatch': 'Send the vendor engineer', 'sp.toolDown.wait': 'Let it wait for the next shift',
    'spd.toolDown.dispatch': 'Back up within hours.', 'spd.toolDown.wait': 'Taiwan capacity −15% this quarter.',
    'sp.hbmTruck.t': 'The HBM truck is stuck at customs', 'sp.hbmTruck.d': 'Today’s HBM delivery will miss the packaging shift.',
    'sp.hbmTruck.expedite': 'Pay to expedite', 'sp.hbmTruck.wait': 'Wait for it',
    'spd.hbmTruck.expedite': 'Kits arrive on time.', 'spd.hbmTruck.wait': '20% of HBM stock is unavailable to packaging this quarter.',
    'sp.cpExcursion.t': 'Wafer sort shows a yield dip', 'sp.cpExcursion.d': 'A lot came out of CP with more failing dies than usual.',
    'sp.cpExcursion.hold': 'Hold the lot and investigate', 'sp.cpExcursion.ship': 'Keep running',
    'spd.cpExcursion.hold': 'The root cause is fixed before it spreads.', 'spd.cpExcursion.ship': 'Yield −3 pts across the fab this quarter.',
    'sp.pullIn.t': 'A customer asks to pull in a delivery', 'sp.pullIn.d': 'They need chips a few weeks early and will remember who helped.',
    'sp.pullIn.accept': 'Air-freight it early', 'sp.pullIn.decline': 'Keep the schedule',
    'spd.pullIn.accept': 'Reputation +2.', 'spd.pullIn.decline': 'Reputation −1.',
    'sp.powerDip.t': 'Voltage dip on the grid', 'sp.powerDip.d': 'A short power dip hit the Taiwan site; some tools tripped.',
    'sp.powerDip.ups': 'Switch to backup power', 'sp.powerDip.ride': 'Restart and carry on',
    'spd.powerDip.ups': 'No wafers lost.', 'spd.powerDip.ride': 'Taiwan yield −4 pts this quarter.'
  });

  Object.assign(S['zh-TW'], {
    'fc.title': '本季晶片流向', 'fc.aria': '從晶圓廠到出貨的晶片流向',
    'fc.st.fab': '晶圓廠產出（晶粒）', 'fc.st.pkg': '封裝排隊', 'fc.st.pkgOut': '完成封裝', 'fc.st.test': '成品測試',
    'fc.seg.sent': '送往封裝', 'fc.seg.cp': '針測剔除', 'fc.seg.packaged': '已封裝', 'fc.seg.pkgWait': '等待封裝',
    'fc.seg.good': '良品', 'fc.seg.pkgBad': '封裝損壞', 'fc.seg.knownBad': '漏過針測的不良晶粒',
    'fc.seg.shipped': '良品出貨', 'fc.seg.escaped': '不良品流出', 'fc.seg.caught': '測試攔下', 'fc.seg.testWait': '等待測試',
    'fc.lg.go': '繼續往下', 'fc.lg.wait': '排隊（瓶頸）', 'fc.lg.loss': '損失', 'fc.lg.escape': '會流到客戶手上的不良品',
    'fc.biggest': '最大漏損：<b>{what}</b>——{n}（占該階段 {pct}%）。',
    'wf.title': '本季的錢', 'wf.aria': '從營收經過各項成本到淨利的瀑布圖',
    'wf.revenue': '營收', 'wf.production': '晶圓', 'wf.backend': '封測', 'wf.logistics': '運費', 'wf.invest': '投資',
    'wf.overhead': '固定費', 'wf.leaks': '損失', 'wf.net': '淨利',
    'gg.wafers': '空白晶圓庫存', 'gg.pkg': '等待封裝的 GPU', 'gg.test': '等待測試的晶片', 'gg.market': '成品庫存對照未交訂單',
    'gg.q': '約 {q} 季用量', 'gg.sea': '{leg}：{n} 件在海上', 'gg.air': '{leg}：本季空運 {n} 件',
    'sp.tag': '季中突發・立即決定', 'sp.left': '剩 {n} 秒——逾時：{def}',
    'log.sp': '{what}：{choice}。', 'log.sp.pullIn': '客戶感謝你提前交貨：商譽 +2。',
    'sp.toolDown.t': '黃光區機台當機', 'sp.toolDown.d': '台灣廠一台 EUV 載台故障停機。',
    'sp.toolDown.dispatch': '派原廠工程師', 'sp.toolDown.wait': '等下一班處理',
    'spd.toolDown.dispatch': '幾小時內恢復。', 'spd.toolDown.wait': '本季台灣產能 −15%。',
    'sp.hbmTruck.t': 'HBM 貨車卡在海關', 'sp.hbmTruck.d': '今天的 HBM 會趕不上封裝班次。',
    'sp.hbmTruck.expedite': '付費加急通關', 'sp.hbmTruck.wait': '等它到',
    'spd.hbmTruck.expedite': '準時到貨。', 'spd.hbmTruck.wait': '本季 20% 的 HBM 庫存無法用於封裝。',
    'sp.cpExcursion.t': '晶圓針測良率突降', 'sp.cpExcursion.d': '一批晶圓的針測不良晶粒比平常多。',
    'sp.cpExcursion.hold': '扣住這批並調查', 'sp.cpExcursion.ship': '繼續生產',
    'spd.cpExcursion.hold': '在擴散前找到原因。', 'spd.cpExcursion.ship': '本季全廠良率 −3 點。',
    'sp.pullIn.t': '客戶要求提前交貨', 'sp.pullIn.d': '對方需要提早幾週拿到晶片，會記得誰幫了忙。',
    'sp.pullIn.accept': '空運提前交', 'sp.pullIn.decline': '照原排程',
    'spd.pullIn.accept': '商譽 +2。', 'spd.pullIn.decline': '商譽 −1。',
    'sp.powerDip.t': '電網電壓驟降', 'sp.powerDip.d': '台灣廠區短暫電壓驟降，部分機台跳機。',
    'sp.powerDip.ups': '切換備用電源', 'sp.powerDip.ride': '重新開機繼續',
    'spd.powerDip.ups': '沒有晶圓報廢。', 'spd.powerDip.ride': '本季台灣良率 −4 點。'
  });
})(typeof self !== 'undefined' ? self : this);
