/* Run the project: schedule and cost model. No page code here.
   Time is in working days from day 0 (6-day week). Money is in thousand USD.
   Between two events every rate is constant, so the model jumps from event to event. */
(function (root) {
  const ACTS = [
    { id: 'A', name: 'Foundations', dur: 30, bud: 420, pre: [] },
    { id: 'B', name: 'Underground drains', dur: 24, bud: 160, pre: ['A'] },
    { id: 'C', name: 'Steel frame', dur: 30, bud: 520, pre: ['A'] },
    { id: 'D', name: 'Roof and wall panels', dur: 30, bud: 480, pre: ['C'], seq: { on: 'C', at: 0.5, text: 'Start panels when half the steel is up' } },
    { id: 'E', name: 'Floor slab', dur: 20, bud: 210, pre: ['B'] },
    { id: 'F', name: 'Chiller delivery', dur: 88, bud: 900, pre: [], supplier: true },
    { id: 'G', name: 'Chiller installation', dur: 26, bud: 180, pre: ['E', 'F'] },
    { id: 'H', name: 'Refrigerant piping', dur: 24, bud: 340, pre: ['G'], seq: { on: 'G', at: 0.5, text: 'Start piping when half the chillers are set' } },
    { id: 'I', name: 'Power and cabling', dur: 36, bud: 460, pre: ['D'], seq: { on: 'D', at: 0.5, text: 'Start cabling when half the panels are on' } },
    { id: 'J', name: 'Control panels', dur: 12, bud: 220, pre: ['I'], seq: { on: 'I', at: 0.6, text: 'Start control panels when cabling is 60% done' } },
    { id: 'K', name: 'Cooling tests', dur: 18, bud: 90, pre: ['D', 'G', 'H', 'I', 'J'] },
    { id: 'L', name: 'Handover', dur: 6, bud: 20, pre: ['K'] }
  ];
  const BY = Object.fromEntries(ACTS.map(a => [a.id, a]));
  const RULES = {
    pool: 2, turn: 24, start: 48, contract: 162, damages: 10,
    crewSpeed: [1, 1.3, 1.45], crewCost: [1, 1.5, 1.9],
    otSpeed: 1.15, otTired: 1.05, otCost: 1.3, otLimit: 24, overlapWork: 1.3
  };
  const BAC = ACTS.reduce((s, a) => s + a.bud, 0);
  const EPS = 1e-7;

  // Baseline dates, forward pass on the original logic.
  const BASE = {};
  ACTS.forEach(a => { const s = Math.max(0, ...a.pre.map(p => BASE[p].f)); BASE[a.id] = { s, f: s + a.dur }; });

  const clone = s => ({ ...s, a: Object.fromEntries(Object.entries(s.a).map(([k, v]) => [k, { ...v }])) });

  function create() {
    const a = {};
    ACTS.forEach(x => { a[x.id] = { p: 0, s: null, f: null, crew: 0, ot: false, otDays: 0, seq: false, w: 1, hold: 0 }; });
    Object.assign(a.A, { p: 1, s: 0, f: 40 });
    Object.assign(a.B, { p: 0.3, s: 40 });
    Object.assign(a.C, { p: 0.12, s: 40 });
    Object.assign(a.F, { p: 0.52, s: 0 });
    const s = { t: RULES.start, contract: RULES.contract, ac: 0, a, turn: 0 };
    s.ac = ev(s) * 1.03;
    return s;
  }

  const ev = s => ACTS.reduce((n, x) => n + x.bud * s.a[x.id].p, 0);
  const pv = t => ACTS.reduce((n, x) => n + x.bud * Math.min(1, Math.max(0, (t - BASE[x.id].s) / x.dur)), 0);
  const done = s => s.a.L.f !== null;

  function ready(s, x) {
    return x.pre.every(p => s.a[p].f !== null || (x.seq && s.a[x.id].seq && x.seq.on === p && s.a[p].p >= x.seq.at - EPS));
  }
  function speed(v) { return RULES.crewSpeed[v.crew] * (v.ot ? (v.otDays < RULES.otLimit - EPS ? RULES.otSpeed : RULES.otTired) : 1); }
  function costRate(v) { return RULES.crewCost[v.crew] * (v.ot ? RULES.otCost : 1); }

  /* Moves the state forward to day `until`, or to handover if that comes first. */
  function advance(s, until) {
    for (let guard = 0; guard < 500 && s.t < until - EPS && !done(s); guard++) {
      let dt = until - s.t;
      const run = [];
      ACTS.forEach(x => {
        const v = s.a[x.id];
        if (v.f !== null || (v.s === null && !ready(s, x))) return;
        if (v.hold > EPS) { dt = Math.min(dt, v.hold); run.push([x, v, 0]); return; }
        if (v.s === null) {
          v.s = s.t;
          if (x.seq && s.a[x.seq.on].f === null) v.w *= RULES.overlapWork;
        }
        const r = speed(v) / (x.dur * v.w);
        dt = Math.min(dt, (1 - v.p) / r);
        if (v.ot && v.otDays < RULES.otLimit - EPS) dt = Math.min(dt, RULES.otLimit - v.otDays);
        ACTS.forEach(y => { if (y.seq && y.seq.on === x.id && s.a[y.id].seq && v.p < y.seq.at - EPS) dt = Math.min(dt, (y.seq.at - v.p) / r); });
        run.push([x, v, r]);
      });
      s.t += dt;
      run.forEach(([x, v, r]) => {
        if (!r) { v.hold = Math.max(0, v.hold - dt); return; }
        v.p += r * dt;
        s.ac += x.bud / x.dur * costRate(v) * dt;
        if (v.ot) v.otDays += dt;
        if (v.p >= 1 - EPS) { v.p = 1; v.f = s.t; v.crew = 0; v.ot = false; }
      });
    }
    return s;
  }

  const finishOf = s => advance(clone(s), 2000).t;

  /* Working days an activity can slip before handover moves: found by delaying it and running again. */
  function floatOf(s, id, base) {
    const late = d => { const c = clone(s); c.a[id].hold += d; return advance(c, 2000).t > base + 0.01; };
    if (late(0.5)) return 0;
    let lo = 0.5, hi = 96;
    while (hi - lo > 0.25) { const m = (lo + hi) / 2; if (late(m)) hi = m; else lo = m; }
    return Math.max(1, Math.round(lo));
  }

  /* Everything the page shows: forecast bars, floats, critical path, finish, cost at finish. */
  function forecast(s, floats = true) {
    const end = advance(clone(s), 2000), out = { finish: end.t, eac: end.ac, late: end.t - s.contract, a: {} };
    ACTS.forEach(x => {
      const v = s.a[x.id], e = end.a[x.id];
      const fl = v.f !== null || !floats ? null : floatOf(s, x.id, end.t);
      out.a[x.id] = { s: e.s, f: e.f, float: fl, critical: fl === 0 };
    });
    return out;
  }

  const crewsUsed = s => ACTS.reduce((n, x) => n + s.a[x.id].crew, 0);

  // First activity in the list that is not finished.
  const open = (s, ids) => ids.find(i => s.a[i].f === null);

  const EVENTS = [
    { id: 'port', target: s => open(s, ['F']), title: 'The chillers are held at the port',
      text: 'Customs wants another document. Without help the delivery slips by 12 working days.',
      opts: [
        { label: 'Pay an agent $35,000', note: 'Released in 2 days.', log: 'You paid an agent and the chillers lost only 2 days.', go: (s, i) => { s.a[i].hold += 2; s.ac += 35; } },
        { label: 'Wait for customs', note: 'Costs nothing. Delivery is 12 days later.', log: 'You waited for customs and the chillers came 12 days later.', go: (s, i) => { s.a[i].hold += 12; } }
      ] },
    { id: 'storm', target: s => open(s, ['D', 'I', 'J', 'K']), title: 'A dust storm stops work',
      text: 'Nobody can work safely for 5 days on the activity below.',
      opts: [
        { label: 'Stand down for 5 days', note: 'No extra cost.', log: 'You stood down for the storm and lost 5 days.', go: (s, i) => { s.a[i].hold += 5; } },
        { label: 'Win it back on rest days, $40,000', note: 'Only 1 day lost.', log: 'You worked rest days after the storm and lost only 1 day.', go: (s, i) => { s.a[i].hold += 1; s.ac += 40; } }
      ] },
    { id: 'change', target: s => open(s, ['I', 'J', 'K']), title: 'The client asks for extra power points',
      text: 'It is 6 more days of work on the activity below. The client will pay for the work, and wants to know today.',
      opts: [
        { label: 'Say yes on the phone', note: 'Work carries on at once. The contract date stays.', log: 'You agreed the extra work by phone, so the contract date did not move.', go: (s, i) => { s.a[i].hold += 6; } },
        { label: 'Send a written notice first', note: 'You wait 2 more days for approval. The contract date moves by 8 days.', log: 'You gave written notice and earned 8 more days on the contract.', go: (s, i) => { s.a[i].hold += 8; s.contract += 8; } }
      ] },
    { id: 'inspect', target: s => open(s, ['H', 'J', 'K']), title: 'The inspector rejects some joints',
      text: 'They have to be opened and done again before the activity below can go on.',
      opts: [
        { label: 'Repair with the same crew', note: '5 days lost, no extra cost.', log: 'Your own crew repaired the rejected joints in 5 days.', go: (s, i) => { s.a[i].hold += 5; } },
        { label: 'Bring in a specialist, $30,000', note: '1 day lost.', log: 'A specialist repaired the rejected joints in 1 day.', go: (s, i) => { s.a[i].hold += 1; s.ac += 30; } }
      ] }
  ];

  /* Event at the end of a turn, or null. */
  function eventFor(s) {
    const e = EVENTS[s.turn - 1];
    if (!e || done(s)) return null;
    const id = e.target(s);
    return id ? { e, id } : null;
  }

  /* Time is worth 65 and cost 35. */
  function score(s) {
    const late = Math.max(0, Math.round(s.t - s.contract)), cpi = BAC / s.ac;
    const time = Math.round(Math.max(0, 65 - late * 3));
    const cost = Math.round(35 * Math.min(1, Math.max(0, (cpi - 0.82) / 0.14)));
    return { late, early: Math.max(0, Math.round(s.contract - s.t)), cpi, time, cost, total: time + cost, damages: late * RULES.damages, over: s.ac - BAC };
  }

  const START = Date.UTC(2027, 0, 2); // a Saturday; Friday is the rest day
  function dateOf(day) {
    const n = Math.max(0, Math.ceil(day - 0.01) - 1);
    return new Date(START + (Math.floor(n / 6) * 7 + n % 6) * 864e5);
  }

  const api = { ACTS, BY, BASE, RULES, BAC, EVENTS, create, clone, advance, forecast, finishOf, ev, pv, done, eventFor, score, dateOf, crewsUsed };
  if (typeof module !== 'undefined') module.exports = api; else root.Play = api;
})(typeof self !== 'undefined' ? self : this);
