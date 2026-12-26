/* The street on the landing page. Every number comes from the same engine as the planner. */
(function () {
  const $ = s => document.querySelector(s), plan = Lib.sample(), svg = $('#scene'), rng = $('#yr');
  const usd = n => '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
  const today = Engine.project(plan, plan.contribution), funded = Engine.project(plan, Engine.solveAll(plan).threshold.contribution);
  const KEY = { s1: 'roof', s2: 'road', s3: 'seal', s4: 'paint', s5: 'fence', s6: 'mail', s7: 'lamp', s8: 'sign' };
  const lerp = (a, b, t) => 'rgb(' + [0, 2, 4].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t)).join() + ')';
  const COL = { roof: ['5a4038', 'b3a69d'], road: ['3f484d', 'a7afb1'], paint: ['5f9db3', 'd3d2c6'], trim: ['ffffff', 'dcd8cc'], fence: ['a86a34', 'b5b1a9'], mail: ['00664f', '8fa39b'], lamp: ['17252b', '8c7d73'], sign: ['00664f', '9db0a6'] };
  function wear(c, y, broke) { /* 0 new, 1 worn out. Once the money is gone, what comes due stays worn. */
    const p = Engine.dueYears(c).filter(d => d <= y), last = p.length ? p[p.length - 1] : null;
    if (last !== null && broke !== null && p.some(d => d >= broke)) return 1;
    const age = last === null ? c.ul - c.rul + y : y - last; return Math.min(1, age / c.ul);
  }
  function draw() {
    const y = +rng.value, mode = $('input[name=mode]:checked').value, p = mode === 'plan' ? funded : today, r = p.rows[y], broke = p.firstNegative ? p.firstNegative.y : null;
    const st = {}; plan.components.forEach(c => { st[KEY[c.id]] = wear(c, y, broke); });
    const set = (k, v) => svg.style.setProperty('--' + k, v), hi = t => Math.max(0, (t - .72) / .28);
    for (const k in COL) set(k, lerp(COL[k][0], COL[k][1], Math.pow(st[k === 'trim' ? 'paint' : k], 1.5)));
    set('roofw', hi(st.roof)); set('paintw', hi(st.paint)); set('roadw', hi(st.road)); set('stripe', 1 - st.seal * .75); svg.classList.toggle('lean', st.fence > .9); svg.classList.toggle('dim', st.lamp > .92);
    svg.querySelectorAll('[data-flag]').forEach(g => { const c = plan.components.find(c => KEY[c.id] === g.dataset.flag); g.setAttribute('visibility', r.items.some(i => i.id === c.id) ? 'visible' : 'hidden'); });
    $('#yo').textContent = r.year; rng.setAttribute('aria-valuetext', r.year);
    const work = r.items.map(i => i.name.split(',')[0].toLowerCase()), list = work.length > 1 ? work.slice(0, -1).join(', ') + ' and ' + work[work.length - 1] : work[0];
    const money = r.end < -.5 ? `The reserve is <b>${usd(r.end)} short</b>` : `The reserve ends the year with <b>${usd(r.end)}</b>`;
    $('#say').innerHTML = work.length ? `Due this year: ${list}, <b>${usd(r.expense)}</b>. ${money}${broke !== null && y >= broke ? ', so the work waits or owners get a special assessment.' : '.'}` : `Nothing big is due this year. ${money}.`;
  }
  rng.addEventListener('input', draw); document.querySelectorAll('input[name=mode]').forEach(m => m.addEventListener('change', draw)); draw();
})();
