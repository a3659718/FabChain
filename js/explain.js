/*
 * FabChain explain — turns a resolved quarter report into a few plain-language reasons for the result
 * ("why did I make / lose money?") plus one suggestion for next quarter. Pure: no DOM.
 *
 * FabExplain.quarter(report, state, fmt) → { lines: [{ key, params, tone }], tip: { key, params } | null }
 *   fmt = { money(v), cnt(n) }; keys are i18n keys under 'xp.*'.
 */
(function (root) {
  'use strict';

  const COST_KEYS = ['fab', 'materials', 'equipment', 'packaging', 'testing', 'rd', 'design', 'logistics', 'opex', 'holding', 'interest', 'penalties', 'rma', 'engineers', 'crisis'];

  function quarter(r, state, fmt) {
    const money = fmt.money;
    const cnt = fmt.cnt;
    const st = r.stats || {};
    const mk = st.market || { delivered: { gpu: 0, mcu: 0 }, spot: { revenue: 0 }, failed: 0, completed: 0 };
    const lines = [];
    const add = (key, params, tone) => lines.push({ key, params: params || {}, tone: tone || 'info' });

    // 1. where the money came from
    const del = mk.delivered || { gpu: 0, mcu: 0 };
    if (r.revenue <= 0) {
      const active = state.orders.filter((o) => o.status === 'active').length;
      add(active ? 'xp.noDeliveries' : 'xp.noOrders', {}, 'bad');
    } else {
      const spot = mk.spot ? mk.spot.revenue : 0;
      add(spot > 0 ? 'xp.revenueSpot' : 'xp.revenue', { rev: money(r.revenue), g: cnt(del.gpu), m: cnt(del.mcu), spot: money(spot) }, 'good');
    }

    // 2. the two biggest costs, each with what it pays for
    const costs = COST_KEYS.map((k) => [k, (r.costs && r.costs[k]) || 0]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 2);
    costs.forEach((c) => add('xp.cost.' + c[0], { v: money(c[1]), share: Math.round(c[1] / Math.max(1, r.totalCost) * 100) }));

    // 3. investment and the one-quarter pipeline lag explain most early losses
    const invest = ((r.costs && r.costs.equipment) || 0) + ((r.costs && r.costs.rd) || 0);
    if (invest > 0 && r.profit < 0 && r.opProfit > r.profit) add('xp.invest', { inv: money(invest), op: (r.opProfit >= 0 ? '+' : '') + money(r.opProfit) });
    if (r.quarter <= 2 && r.opProfit < 0) add('xp.lag', {});

    // 4. what held output back
    let tip = null;
    const pk = st.packaging && st.packaging.gpu;
    const ts = st.testing;
    const fab = st.fab;
    const startLimit = fab ? Object.keys(fab.gpu || {}).map((k) => fab.gpu[k].limitedBy).concat([fab.mcu && fab.mcu.limitedBy]).find((x) => x) : null;
    if (pk && pk.hbmLimited && pk.backlog > 0) {
      add('xp.bn.hbm', { n: cnt(pk.backlog) }, 'bad');
      tip = tip || { key: 'xp.tip.hbm', params: {} };
    } else if (pk && pk.backlog > 0) {
      add('xp.bn.cowos', { n: cnt(pk.backlog) }, 'bad');
      tip = tip || { key: 'xp.tip.cowos', params: {} };
    }
    if (ts && ts.hoursNeeded > ts.hoursCap + 1e-6) {
      add('xp.bn.test', { need: cnt(Math.round(ts.hoursNeeded)), cap: cnt(ts.hoursCap) }, 'bad');
      tip = tip || { key: 'xp.tip.test', params: {} };
    }
    if (startLimit) {
      add('xp.bn.starts', { limit: { t: 'limit.' + startLimit } }, 'bad');
      tip = tip || { key: 'xp.tip.' + startLimit, params: {} };
    }

    // 5. promises broken and quality escapes
    if (mk.failed > 0) {
      add('xp.failed', { n: mk.failed, pen: money((r.costs && r.costs.penalties) || 0) }, 'bad');
      tip = tip || { key: 'xp.tip.failed', params: {} };
    }
    if (r.costs && r.costs.rma > 0) {
      add('xp.rma', { v: money(r.costs.rma) }, 'bad');
      tip = tip || { key: 'xp.tip.rma', params: {} };
    }
    if (mk.completed > 0) add('xp.completed', { n: mk.completed }, 'good');

    if (!tip) {
      if (r.revenue <= 0 && !state.orders.some((o) => o.status === 'active')) tip = { key: 'xp.tip.orders', params: {} };
      else if (r.profit >= 0) tip = { key: 'xp.tip.good', params: {} };
      else tip = { key: 'xp.tip.patience', params: {} };
    }
    return { lines, tip };
  }

  /**
   * "What if": play the coming quarters twice on copies of the game, once signing the offer(s) `ids` and once
   * declining them. This quarter uses the player's plan; later quarters repeat it with one-shot inputs (equipment,
   * loans, spot sales…) cleared and new offers declined, so the only difference between the two runs is this decision.
   * Runs until the last due quarter of the offer (at least one quarter, at most the end of the game).
   */
  function compareOffer(E, state, decisions, ids) {
    const T = E.CONFIG.totalQuarters;
    const offers = state.orders.filter((o) => ids.indexOf(o.id) >= 0);
    const horizon = Math.min(T, Math.max(state.quarter, Math.max.apply(null, offers.map((o) => o.dueQuarter))));
    const run = (sign) => {
      const s = E.cloneState(state);
      const base = JSON.parse(JSON.stringify(decisions));
      const keep = base.acceptOrders.filter((id) => ids.indexOf(id) < 0);
      base.acceptOrders = sign ? keep.concat(ids) : keep;
      const later = JSON.parse(JSON.stringify(base));
      E.ONE_SHOT_KEYS.forEach((k) => { later[k] = 0; });
      later.acceptOrders = [];
      later.rdProject = 'none';
      const startCash = s.cash - s.loan;
      let first = null;
      let revenue = 0;
      let penalties = 0;
      let rma = 0;
      let quarters = 0;
      // later quarters sell surplus chips on the spot market (keeping what open orders need), as the example plan does
      const withSpot = () => {
        const d = JSON.parse(JSON.stringify(later));
        const owed = { gpu: 0, mcu: 0 };
        s.orders.filter((o) => o.status === 'active').forEach((o) => { owed[o.product] += o.qty - o.delivered; });
        const inv = s.market.inventory;
        d.spotGpu = Math.max(0, inv.gpu.good + inv.gpu.bad - owed.gpu - 2000);
        d.spotMcu = Math.max(0, inv.mcu.good + inv.mcu.bad - owed.mcu - 500000);
        return d;
      };
      while (!s.gameOver && s.quarter <= horizon) {
        const r = E.resolveQuarter(s, quarters === 0 ? base : withSpot());
        if (first === null) first = r.profit;
        revenue += r.revenue;
        penalties += r.costs.penalties;
        rma += r.costs.rma;
        quarters++;
      }
      const mine = s.orders.filter((o) => ids.indexOf(o.id) >= 0);
      // chips still in the warehouse are worth their spot price
      const m = E.getModifiers(s, s.quarter);
      const stock = ['gpu', 'mcu'].reduce((a, p) => a + (s.market.inventory[p].good + s.market.inventory[p].bad) * E.spotPrice(s, m, p), 0);
      return {
        firstNet: first || 0, revenue, penalties, rma, reputation: s.reputation, stock,
        netCash: s.cash - s.loan + stock, cashChange: s.cash - s.loan + stock - startCash,
        delivered: mine.reduce((a, o) => a + o.delivered, 0), qty: mine.reduce((a, o) => a + o.qty, 0),
        missed: mine.filter((o) => o.status === 'failed').length, tranches: mine.length, quarters
      };
    };
    const sign = run(true);
    const decline = run(false);
    return { sign, decline, from: state.quarter, to: horizon, diff: sign.netCash - decline.netCash, repDiff: sign.reputation - decline.reputation };
  }

  root.FabExplain = { quarter, compareOffer };
})(typeof self !== 'undefined' ? self : this);
