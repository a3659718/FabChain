/*
 * FabChain i18n — crisis decision cards (one response per new crisis) and difficulty levels.
 */
(function (root) {
  'use strict';
  const S = root.FabI18n.STRINGS;

  Object.assign(S.en, {
    'ch.tag': 'CRISIS RESPONSE', 'ch.title': 'How do you respond to: {name}?',
    'ch.pick': 'Pick one before ending the quarter. Each option plays out until the crisis ends, with your current plan, and is compared with doing nothing extra.',
    'ch.cost': 'Costs {v}', 'ch.free': 'No upfront cost', 'ch.through': 'Cash by Q{q}: {v}', 'ch.rep': 'reputation {v}',
    'ch.baseline': 'Baseline for comparison', 'ch.better': 'About +{v} points vs doing nothing', 'ch.worse': 'About −{v} points vs doing nothing',
    'ch.hint': 'Choose your response on the red card at the top of the Quarter Plan.',
    'cost.crisis': 'Crisis response', 'xp.cost.crisis': 'Crisis response {v} ({share}%): what you paid to soften the crisis.',
    'log.choice': 'Response to {crisis}: {choice} ({cost}).',
    'log.choice.partner': 'A partner foundry delivered {n} GPU dies to packaging.',
    'log.choice.caught': 'The transshipment was caught by customs: fine {fine} and reputation −5.',
    'log.choice.priceUp': 'Customers resent the price hike: reputation −4.',
    'log.choice.airlift': '{n} shipment(s) stuck at sea were flown in.',
    'log.choice.bmcRush': 'Server makers thank you for the BMC rush: reputation +4.',

    'ch.earthquake.overtime': 'Overtime repair crews', 'chd.earthquake.overtime': 'Teams work round the clock: Taiwan’s yield loss is cut by 70% for both quarters.',
    'ch.earthquake.partner': 'Buy dies from a partner fab', 'chd.earthquake.partner': '5,000 good GPU dies arrive at packaging now, so deliveries keep flowing.',
    'ch.earthquake.accept': 'Absorb the loss', 'chd.earthquake.accept': 'Save the money. Taiwan yield −15 pts, then −6 pts (field engineers can still help).',
    'ch.exportBlock.license': 'Apply for an export license', 'chd.exportBlock.license': 'The route reopens after one quarter instead of two.',
    'ch.exportBlock.transship': 'Reroute via a third country', 'chd.exportBlock.transship': 'The route works now, but there is a 25% chance customs catches it: $40M fine and reputation −5.',
    'ch.exportBlock.accept': 'Pay for air charters', 'chd.exportBlock.accept': 'Two quarters of blocked route: cargo flies at ×2.5, tools arrive late.',
    'ch.resistShortage.spotBuy': 'Buy resist on the spot market', 'chd.resistShortage.spotBuy': 'No order cap and half the yield loss, at price ×3.',
    'ch.resistShortage.altSupplier': 'Qualify a second supplier', 'chd.resistShortage.altSupplier': 'Price ×1.6 instead of ×3 and a 6,000 cap, but the full yield loss.',
    'ch.resistShortage.accept': 'Ration what you have', 'chd.resistShortage.accept': 'Price ×3, orders capped at 2,000, yield −8 pts.',
    'ch.cowosCrunch.reserve': 'Prepay to reserve capacity', 'chd.cowosCrunch.reserve': 'Keep 85% of your CoWoS capacity instead of 60%.',
    'ch.cowosCrunch.outsource': 'Outsource to an OSAT', 'chd.cowosCrunch.outsource': 'Keep 90% of capacity, but each GPU package costs $500 more.',
    'ch.cowosCrunch.accept': 'Live with the crunch', 'chd.cowosCrunch.accept': 'CoWoS capacity −40% for two quarters.',
    'ch.aiBoom.rush': 'Pay to keep your CoWoS slots', 'chd.aiBoom.rush': 'Keep 95% of your CoWoS allocation instead of 70%, to ship into the boom.',
    'ch.aiBoom.priceUp': 'Raise prices', 'chd.aiBoom.priceUp': 'GPU prices +40% instead of +25%, but customers remember: reputation −4.',
    'ch.aiBoom.accept': 'Ride the wave', 'chd.aiBoom.accept': 'Demand ×3, prices +25%, your CoWoS allocation −30%.',
    'ch.autoCorrection.discount': 'Discount to keep volume', 'chd.autoCorrection.discount': 'MCU orders −20% instead of −50%, but prices −25% instead of −15%.',
    'ch.autoCorrection.accept': 'Let orders fall', 'chd.autoCorrection.accept': 'MCU orders −50%, prices −15%.',
    'ch.typhoon.airlift': 'Fly in the stuck cargo', 'chd.typhoon.airlift': 'Everything at sea arrives this quarter.',
    'ch.typhoon.accept': 'Wait it out', 'chd.typhoon.accept': 'Cargo at sea arrives a quarter late.',
    'ch.euEnergy.hedge': 'Hedge power prices', 'chd.euEnergy.hedge': 'Dresden wafer cost ×1.15 instead of ×1.5, and Taiwan is unaffected.',
    'ch.euEnergy.accept': 'Pay spot power prices', 'chd.euEnergy.accept': 'Dresden wafer cost ×1.5, Taiwan ×1.05 for two quarters.',
    'ch.monsoonGrid.generators': 'Rent backup generators', 'chd.monsoonGrid.generators': 'Indian sites run at 85% instead of 50%.',
    'ch.monsoonGrid.accept': 'Wait for the grid', 'chd.monsoonGrid.accept': 'Indian fab, test and packaging at 50% this quarter.',
    'ch.bmcCrunch.rush': 'Rush BMCs for server makers', 'chd.bmcCrunch.rush': 'Taiwan 28 nm capacity −20% (fewer car chips), but GPU demand is unharmed and reputation +4.',
    'ch.bmcCrunch.accept': 'Stay on plan', 'chd.bmcCrunch.accept': 'GPU demand −15% while servers wait for BMCs.',

    'df.title': 'Difficulty', 'df.easy': 'Easy', 'df.normal': 'Normal', 'df.hard': 'Hard',
    'dfd.easy': '+25% starting cash, calmer demand, crises hit 40% softer.',
    'dfd.normal': 'The standard game.',
    'dfd.hard': '−10% starting cash, wilder demand, crises hit 40% harder.'
  });

  Object.assign(S['zh-TW'], {
    'ch.tag': '危機應對', 'ch.title': '要怎麼應對「{name}」？',
    'ch.pick': '結束本季前選一個。每個選項都會用你目前的計畫一路算到危機結束，並和「照原狀承受」比較。',
    'ch.cost': '花費 {v}', 'ch.free': '不需先付錢', 'ch.through': '到 Q{q} 現金：{v}', 'ch.rep': '商譽 {v}',
    'ch.baseline': '比較基準', 'ch.better': '比照原狀承受約多 {v} 分', 'ch.worse': '比照原狀承受約少 {v} 分',
    'ch.hint': '請在「本季計畫」最上方的紅色卡片選擇應對方式。',
    'cost.crisis': '危機應對', 'xp.cost.crisis': '危機應對 {v}（{share}%）：為了減輕危機付出的成本。',
    'log.choice': '應對「{crisis}」：{choice}（{cost}）。',
    'log.choice.partner': '合作晶圓廠送來 {n} 顆 GPU 晶粒到封裝廠。',
    'log.choice.caught': '轉運被海關查獲：罰款 {fine}，商譽 −5。',
    'log.choice.priceUp': '客戶不滿漲價：商譽 −4。',
    'log.choice.airlift': '{n} 批卡在海上的貨改用空運送達。',
    'log.choice.bmcRush': '伺服器廠感謝你趕工 BMC：商譽 +4。',

    'ch.earthquake.overtime': '加班搶修', 'chd.earthquake.overtime': '團隊日夜輪班：兩季的台灣良率損失都減少 70%。',
    'ch.earthquake.partner': '向同業買晶粒', 'chd.earthquake.partner': '5,000 顆好的 GPU 晶粒馬上送到封裝廠，交貨不中斷。',
    'ch.earthquake.accept': '先吸收損失', 'chd.earthquake.accept': '省下這筆錢。台灣良率 −15 點、下一季 −6 點（仍可派工程師）。',
    'ch.exportBlock.license': '申請出口許可', 'chd.exportBlock.license': '航線一季後就重新開放，不用等兩季。',
    'ch.exportBlock.transship': '改走第三地轉運', 'chd.exportBlock.transship': '航線馬上能用，但有 25% 機率被海關查獲：罰款 $40M、商譽 −5。',
    'ch.exportBlock.accept': '包機空運', 'chd.exportBlock.accept': '航線封鎖兩季：貨物空運 ×2.5，設備延遲到貨。',
    'ch.resistShortage.spotBuy': '現貨市場高價搶光阻', 'chd.resistShortage.spotBuy': '沒有訂購上限、良率損失減半，價格 ×3。',
    'ch.resistShortage.altSupplier': '導入第二家供應商', 'chd.resistShortage.altSupplier': '價格 ×1.6（不是 ×3）、上限 6,000，但良率損失不變。',
    'ch.resistShortage.accept': '配給現有庫存', 'chd.resistShortage.accept': '價格 ×3、訂購上限 2,000、良率 −8 點。',
    'ch.cowosCrunch.reserve': '預付訂金保留產能', 'chd.cowosCrunch.reserve': 'CoWoS 產能保留 85%，不是 60%。',
    'ch.cowosCrunch.outsource': '外包給封測廠', 'chd.cowosCrunch.outsource': '產能保留 90%，但每顆 GPU 封裝多 $500。',
    'ch.cowosCrunch.accept': '接受產能緊縮', 'chd.cowosCrunch.accept': 'CoWoS 產能 −40%，持續兩季。',
    'ch.aiBoom.rush': '付費保住 CoWoS 配額', 'chd.aiBoom.rush': 'CoWoS 配額保留 95%（不是 70%），趁熱潮多出貨。',
    'ch.aiBoom.priceUp': '趁機漲價', 'chd.aiBoom.priceUp': 'GPU 價格 +40%（不是 +25%），但客戶會記得：商譽 −4。',
    'ch.aiBoom.accept': '順勢而為', 'chd.aiBoom.accept': '需求 ×3、價格 +25%，你的 CoWoS 配額 −30%。',
    'ch.autoCorrection.discount': '降價保量', 'chd.autoCorrection.discount': 'MCU 訂單 −20%（不是 −50%），但價格 −25%（不是 −15%）。',
    'ch.autoCorrection.accept': '接受訂單下滑', 'chd.autoCorrection.accept': 'MCU 訂單 −50%、價格 −15%。',
    'ch.typhoon.airlift': '海上的貨改空運', 'chd.typhoon.airlift': '所有在海上的貨本季就到。',
    'ch.typhoon.accept': '等颱風過去', 'chd.typhoon.accept': '海上的貨晚一季到。',
    'ch.euEnergy.hedge': '鎖定電價', 'chd.euEnergy.hedge': '德勒斯登晶圓成本 ×1.15（不是 ×1.5），台灣不受影響。',
    'ch.euEnergy.accept': '照現貨電價付', 'chd.euEnergy.accept': '兩季內德勒斯登晶圓成本 ×1.5、台灣 ×1.05。',
    'ch.monsoonGrid.generators': '租備用發電機', 'chd.monsoonGrid.generators': '印度廠區維持 85% 運轉（不是 50%）。',
    'ch.monsoonGrid.accept': '等電網恢復', 'chd.monsoonGrid.accept': '本季印度晶圓廠、測試與封裝只剩 50%。',
    'ch.bmcCrunch.rush': '幫伺服器廠趕工 BMC', 'chd.bmcCrunch.rush': '台灣 28nm 產能 −20%（車用晶片變少），但 GPU 需求不受影響，商譽 +4。',
    'ch.bmcCrunch.accept': '照原計畫', 'chd.bmcCrunch.accept': '伺服器等 BMC，GPU 需求 −15%。',

    'df.title': '難度', 'df.easy': '簡單', 'df.normal': '一般', 'df.hard': '困難',
    'dfd.easy': '起始資金 +25%、需求較平穩、危機影響減輕 40%。',
    'dfd.normal': '標準遊戲。',
    'dfd.hard': '起始資金 −10%、需求波動更大、危機影響加重 40%。'
  });
})(typeof self !== 'undefined' ? self : this);
