/* Roofyear engine. Pure functions, no DOM. Works in the browser and in Node. */
(function (root) {
  'use strict';
  const YEARS = 30;
  const num = (v, d) => { const n = typeof v === 'string' ? parseFloat(v.replace(/[$,\s%]/g, '')) : Number(v); return Number.isFinite(n) ? n : (d === undefined ? 0 : d); };
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  function cost(c) { return Math.max(0, num(c.qty, 1)) * Math.max(0, num(c.unitCost)); }

  /* Years (offsets from the first fiscal year) in which a component comes due. */
  function dueYears(c, years) {
    const n = years || YEARS, ul = Math.max(1, Math.round(num(c.ul, 1))), out = [];
    let y = Math.max(0, Math.round(num(c.rul)));
    for (; y < n; y += ul) { out.push(y); if (c.oneTime) break; }
    return out;
  }

  /* Remaining life at the START of year y. RUL 0 means "due this year". Null: one-time job already done. */
  function rulAt(c, y) {
    const ul = Math.max(1, Math.round(num(c.ul, 1))), r = Math.max(0, Math.round(num(c.rul)));
    if (y <= r) return r - y;
    if (c.oneTime) return null;
    return (ul - ((y - r) % ul)) % ul;
  }

  /* Fully funded balance of one component: current cost x effective age / useful life. */
  function ffbOf(c, y, inflation) {
    const r = rulAt(c, y); if (r === null) return 0;
    const ul = Math.max(1, Math.round(num(c.ul, 1)));
    const age = clamp(ul - r, 0, ul);
    return cost(c) * Math.pow(1 + num(inflation), y) * age / ul;
  }

  function schedule(plan, opts) {
    const o = opts || {}, inf = num(o.inflation === undefined ? plan.inflation : o.inflation);
    const f = o.costFactor || 1, rows = [];
    for (let y = 0; y < YEARS; y++) rows.push({ y, items: [], expense: 0, ffb: 0 });
    for (const c0 of plan.components) {
      const early = o.earlyId && c0.id === o.earlyId ? Math.max(0, num(c0.rul) - (o.earlyYears || 0)) : null;
      const c = early === null ? c0 : Object.assign({}, c0, { rul: early });
      for (const y of dueYears(c)) {
        const amt = cost(c) * f * Math.pow(1 + inf, y);
        if (amt > 0) { rows[y].items.push({ id: c.id, name: c.name, amount: amt }); rows[y].expense += amt; }
      }
      for (let y = 0; y < YEARS; y++) rows[y].ffb += ffbOf(c, y, inf) * f;
    }
    return rows;
  }

  /* 30-year cash flow. Contributions and spending are treated as spread through the year, so
     interest is earned on the average balance, and never on a negative one. */
  function project(plan, firstYear, opts) {
    const o = opts || {}, sch = o.schedule || schedule(plan, o);
    const inc = num(o.increase === undefined ? plan.increase : o.increase);
    const rate = num(o.interest === undefined ? plan.interest : o.interest);
    const specials = plan.specials || [];
    let bal = num(plan.startBalance); const rows = [];
    for (let y = 0; y < YEARS; y++) {
      const s = sch[y], contribution = firstYear * Math.pow(1 + inc, y);
      const special = specials.reduce((t, a) => t + (Math.round(num(a.year)) - num(plan.startYear) === y ? num(a.amount) : 0), 0);
      const start = bal, flow = contribution + special - s.expense;
      const interest = Math.max(0, start + flow / 2) * rate;
      bal = start + flow + interest;
      rows.push({ y, year: num(plan.startYear) + y, start, contribution, special, interest, expense: s.expense, items: s.items,
        end: bal, ffb: s.ffb, percent: s.ffb > 0 ? start / s.ffb * 100 : null });
    }
    return summarize(rows);
  }

  function summarize(rows) {
    let low = rows[0], firstNegative = null;
    for (const r of rows) { if (r.end < low.end) low = r; if (firstNegative === null && r.end < -0.5) firstNegative = r; }
    const sum = k => rows.reduce((t, r) => t + r[k], 0);
    return { rows, low, firstNegative, totalExpense: sum('expense'), totalContribution: sum('contribution'), totalInterest: sum('interest'), endBalance: rows[rows.length - 1].end };
  }

  /* Smallest first-year contribution for which test(projection) holds. Every test used here gets
     easier as the contribution grows, so bisection is safe. */
  function solve(plan, test, opts) {
    const sch = schedule(plan, opts), run = x => project(plan, x, Object.assign({}, opts, { schedule: sch }));
    if (test(run(0))) return 0;
    let hi = 1000, i = 0;
    while (!test(run(hi)) && i++ < 60) hi *= 2;
    if (i >= 60) return null;
    let lo = 0;
    for (let k = 0; k < 80 && hi - lo > 0.005; k++) { const m = (lo + hi) / 2; if (test(run(m))) hi = m; else lo = m; }
    return Math.ceil(hi);
  }

  const goals = {
    baseline: () => p => p.rows.every(r => r.end >= 0),
    threshold: plan => p => p.rows.every(r => r.end >= num(plan.threshold)),
    full: plan => p => {
      const by = clamp(Math.round(num(plan.fullBy, 15)), 1, YEARS - 1);
      return p.rows.every(r => r.end >= 0 && (r.y < by || r.ffb <= 0 || r.start >= r.ffb));
    }
  };

  function solveAll(plan) {
    const out = {};
    for (const k of Object.keys(goals)) { const c = solve(plan, goals[k](plan)); out[k] = { contribution: c, projection: c === null ? null : project(plan, c) }; }
    out.current = { contribution: num(plan.contribution), projection: project(plan, num(plan.contribution)) };
    const custom = num(plan.custom, NaN);
    if (Number.isFinite(custom) && plan.custom !== '' && plan.custom !== null) out.custom = { contribution: custom, projection: project(plan, custom) };
    return out;
  }

  /* What one home pays per month. Groups let homes pay different shares (condo percentages). */
  function perHome(plan, annual) {
    const units = Math.max(1, Math.round(num(plan.units, 1)));
    const groups = (plan.groups || []).filter(g => num(g.count) > 0 && num(g.share) > 0);
    return { average: annual / units / 12,
      groups: groups.map(g => ({ name: g.name || 'Homes', count: num(g.count), share: num(g.share), monthly: annual * num(g.share) / 100 / 12 })),
      shareTotal: groups.reduce((t, g) => t + num(g.count) * num(g.share), 0),
      countTotal: groups.reduce((t, g) => t + num(g.count), 0) };
  }

  /* Reserve contribution as a share of budgeted assessment income. */
  function lenderCheck(plan, annual) {
    const income = num(plan.budget); if (income <= 0) return null;
    return { share: annual / income * 100, need10: income * 0.10, need15: income * 0.15, gap15: Math.max(0, income * 0.15 - annual) };
  }

  function stress(plan, annual) {
    const tests = [];
    const add = (id, label, detail, o) => { const p = project(plan, annual, o); tests.push({ id, label, detail, low: p.low, firstNegative: p.firstNegative }); };
    add('base', 'Everything goes to plan', 'Your own assumptions', {});
    add('cost', 'Every job costs 20% more', 'All component costs raised by 20%', { costFactor: 1.2 });
    add('inflation', 'Costs rise 2 points faster', 'Inflation set to ' + pct(num(plan.inflation) + 0.02), { inflation: num(plan.inflation) + 0.02 });
    const big = plan.components.filter(c => num(c.rul) > 0).sort((a, b) => cost(b) - cost(a))[0];
    if (big) { const k = Math.min(5, num(big.rul)); add('early', big.name + ': due ' + k + (k === 1 ? ' year' : ' years') + ' early', 'Your most expensive component still to come', { earlyId: big.id, earlyYears: k }); }
    add('interest', 'The reserve account earns nothing', 'Interest set to 0%', { interest: 0 });
    return tests;
  }
  function pct(x) { return (Math.round(x * 1000) / 10) + '%'; }

  function percentFunded(plan) {
    const ffb = plan.components.reduce((t, c) => t + ffbOf(c, 0, 0), 0);
    return { ffb, balance: num(plan.startBalance), percent: ffb > 0 ? num(plan.startBalance) / ffb * 100 : null };
  }

  /* Problems a board should fix before printing. level: error stops the math being meaningful, warn is worth a look. */
  function check(plan) {
    const out = [], add = (level, id, msg) => out.push({ level, id, msg });
    if (!plan.components.length) add('error', null, 'Add at least one component.');
    if (num(plan.units) < 1) add('error', 'units', 'Enter how many homes share the cost.');
    for (const c of plan.components) {
      const n = c.name || 'Unnamed component';
      if (!c.name) add('warn', c.id, 'One component has no name.');
      if (cost(c) <= 0) add('warn', c.id, n + ' has no cost, so it is left out of the math.');
      if (num(c.ul) < 1) add('error', c.id, n + ' needs a useful life of at least 1 year.');
      if (num(c.rul) > num(c.ul)) add('warn', c.id, n + ' has more years left than its whole useful life.');
      if (!c.source) add('note', c.id, n + ' has no source for its cost.');
    }
    if (plan.groups && plan.groups.length) {
      const h = perHome(plan, 0);
      if (Math.abs(h.shareTotal - 100) > 0.5) add('warn', 'groups', 'Home shares add up to ' + h.shareTotal.toFixed(1) + '%, not 100%.');
      if (h.countTotal !== num(plan.units)) add('warn', 'groups', 'Home groups list ' + h.countTotal + ' homes, but the association has ' + num(plan.units) + '.');
    }
    return out;
  }

  const api = { YEARS, num, cost, dueYears, rulAt, ffbOf, schedule, project, solve, solveAll, goals, perHome, lenderCheck, stress, percentFunded, check };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
