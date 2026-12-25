/* ============================================================
   PLAN AND CONTROL, dashboard engine. No page code, no network.
   One invented project feeds every dashboard tab, so the figures
   always agree. Time is in working days from day 0 on a 6-day
   week (Friday off). One reporting month is 26 working days.
   Money is in thousand USD. Works in the browser and in Node.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DashEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MONTH = 26, CONTRACT = 468, SITE = 1.5, DAY = 864e5, EPS = 1e-6;
  var START = Date.UTC(2026, 0, 3); /* a Saturday */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* id, name, discipline, trade, crew, planned days, budget, links [id, type, lag], actual days, days held before start, cost factor */
  var ACTS = [
    ['A1010', 'Design and approvals', 'Design', '', 0, 60, 170, [], 66, 0, 1.02],
    ['A1020', 'Site set-up', 'Site and testing', 'civil', 14, 26, 90, [], 28, 0, 0.98],
    ['A2010', 'Excavation and foundations', 'Civil', 'civil', 38, 84, 430, [['A1020', 'FS', 0], ['A1010', 'SS', 30]], 98, 0, 1.0],
    ['A2020', 'Ground slab', 'Civil', 'civil', 30, 48, 250, [['A2010', 'FS', 0]], 54, 0, 0.97],
    ['P1010', 'Steel order and delivery', 'Structural', '', 0, 78, 400, [['A1010', 'SS', 34]], 92, 0, 0.98],
    ['A3010', 'Steel frame', 'Structural', 'mech', 30, 70, 260, [['A2010', 'FS', 0], ['P1010', 'FS', 0]], 77, 0, 0.97],
    ['A3020', 'Roof and wall panels', 'Structural', 'mech', 26, 66, 320, [['A3010', 'SS', 40]], 74, 6, 0.96],
    ['P2010', 'Cooling units order and delivery', 'Mechanical', '', 0, 170, 340, [['A1010', 'FS', 0]], 182, 0, 0.98],
    ['P2020', 'Switchgear order and delivery', 'Electrical', '', 0, 262, 350, [['A1010', 'FS', 0]], 300, 0, 0.99],
    ['A4010', 'Cooling units and ductwork', 'Mechanical', 'mech', 28, 110, 230, [['A3020', 'FS', 0], ['P2010', 'FS', 0]], 120, 0, 1.0],
    ['A4020', 'Fire pumps and sprinklers', 'Mechanical', 'mech', 18, 130, 210, [['A3020', 'SS', 36]], 142, 0, 0.98],
    ['A5010', 'Cable trays and cabling', 'Electrical', 'elec', 26, 124, 270, [['A3020', 'SS', 44]], 136, 0, 0.97],
    ['A5020', 'Switchgear installation', 'Electrical', 'elec', 16, 44, 90, [['P2020', 'FS', 0], ['A2020', 'FS', 0]], 46, 0, 1.0],
    ['A5030', 'Lighting and controls', 'Electrical', 'elec', 20, 96, 170, [['A5010', 'SS', 72]], 104, 0, 0.99],
    ['A6010', 'Internal walls and doors', 'Finishes', 'finish', 22, 100, 180, [['A3020', 'FS', 0]], 110, 0, 0.99],
    ['A6020', 'Floor finish and painting', 'Finishes', 'finish', 22, 84, 140, [['A6010', 'SS', 60]], 90, 0, 1.0],
    ['A2030', 'Roads and drainage', 'Civil', 'civil', 22, 130, 320, [['A2020', 'FS', 0], ['A3020', 'FS', 0]], 140, 0, 0.98],
    ['A7010', 'Testing and commissioning', 'Site and testing', 'elec', 18, 72, 130, [['A4010', 'FS', 0], ['A4020', 'FS', 0], ['A5010', 'FS', 0], ['A5020', 'FS', 0], ['A5030', 'FS', 0]], 74, 0, 1.0],
    ['A7020', 'Snagging and handover file', 'Site and testing', 'finish', 14, 30, 50, [['A7010', 'FS', 0], ['A6010', 'FS', 0], ['A6020', 'FS', 0], ['A2030', 'FS', 0]], 30, 0, 1.0],
    ['M9010', 'Handover to client', 'Site and testing', '', 0, 0, 0, [['A7020', 'FS', 0]], 0, 0, 1]
  ].map(function (r) { return { id: r[0], name: r[1], disc: r[2], trade: r[3], crew: r[4], dur: r[5], bud: r[6], links: r[7], ad: r[8], hold: r[9], cf: r[10], ms: r[5] === 0 }; });
  var BY = {}; ACTS.forEach(function (a) { BY[a.id] = a; });
  var DISC = ['Design', 'Civil', 'Structural', 'Mechanical', 'Electrical', 'Finishes', 'Site and testing'];
  var TRADES = ['civil', 'mech', 'elec', 'finish'];
  var BAC = ACTS.reduce(function (s, a) { return s + a.bud; }, 0);

  function pass(dur, hold) {
    var d = {};
    ACTS.forEach(function (a) {
      var s = 0; a.links.forEach(function (l) { s = Math.max(s, (l[1] === 'SS' ? d[l[0]].s : d[l[0]].f) + l[2]); });
      s += hold(a); d[a.id] = { s: s, f: s + dur(a) };
    }); return d;
  }
  /* Planned dates, and the dates as the work really went */
  var BASE = pass(function (a) { return a.dur; }, function () { return 0; });
  var REAL = pass(function (a) { return a.ad; }, function (a) { return a.hold; });
  var END = REAL.M9010.f, MONTHS = Math.ceil(END / MONTH - EPS);

  function share(d, t) { return d.f <= d.s ? (t >= d.f ? 1 : 0) : Math.min(1, Math.max(0, (t - d.s) / (d.f - d.s))); }
  function pv(t) { return ACTS.reduce(function (n, a) { return n + a.bud * share(BASE[a.id], t); }, 0); }
  function ev(t) { return ACTS.reduce(function (n, a) { return n + a.bud * share(REAL[a.id], t); }, 0); }
  function late(t) { return SITE * Math.max(0, Math.min(t, END) - CONTRACT); }
  function ac(t) { return ACTS.reduce(function (n, a) { return n + a.bud * a.cf * share(REAL[a.id], t); }, 0) + late(t); }

  /* Pace so far: planned days earned for each day worked on the activities that have started */
  function pace(t) {
    var e = 0, w = 0; ACTS.forEach(function (a) { var r = REAL[a.id]; if (r.s < t && a.dur) { e += share(r, t) * a.dur; w += Math.min(t, r.f) - r.s; } });
    return w ? e / w : 1;
  }

  /* Forecast from the data date. o: pace (1 = planned), cost (CPI of the rest), delays {id: days}, mul(a) for risk runs */
  function forecast(t, o) {
    o = o || {}; var p = o.pace || pace(t), dl = o.delays || {}, x = {};
    ACTS.forEach(function (a) {
      var r = REAL[a.id], q = share(r, t), z, add = dl[a.id] || 0, m = o.mul ? o.mul(a) : 1;
      if (r.f <= t + EPS) { x[a.id] = { s: r.s, f: r.f, pct: 1, rem: 0, state: 'done', add: 0 }; return; }
      if (r.s < t - EPS) { z = (1 - q) * a.dur / p * m; x[a.id] = { s: r.s, f: t + z + add, pct: q, rem: z + add, state: 'active', add: add }; return; }
      var s = t; a.links.forEach(function (l) { s = Math.max(s, (l[1] === 'SS' ? x[l[0]].s : x[l[0]].f) + l[2]); });
      z = a.dur / p * m; x[a.id] = { s: s + add, f: s + add + z, pct: 0, rem: z, state: 'open', add: add };
    });
    var fin = x.M9010.f;
    if (!o.mul) { /* backward pass: how far each finish can slip before handover moves */
      var lf = {}; ACTS.forEach(function (a) { lf[a.id] = fin; });
      ACTS.slice().reverse().forEach(function (a) {
        var v = x[a.id]; if (v.state === 'done') { v.tf = null; v.crit = false; return; }
        v.tf = Math.max(0, lf[a.id] - v.f); v.crit = v.tf < 0.5;
        var ls = v.s + v.tf;
        if (v.state === 'open') a.links.forEach(function (l) {
          var pr = x[l[0]]; if (pr.state === 'done') return;
          if (l[1] === 'SS') { if (pr.state === 'open') lf[l[0]] = Math.min(lf[l[0]], ls - v.add - l[2] + (pr.f - pr.s)); }
          else lf[l[0]] = Math.min(lf[l[0]], ls - v.add - l[2]);
        });
      });
    }
    var EVt = ev(t), ACt = ac(t), cpi = ACt ? EVt / ACt : 1, c = o.cost || cpi;
    return { t: t, a: x, fin: fin, late: fin - CONTRACT, ev: EVt, ac: ACt, pv: pv(t), cpi: cpi, spi: pv(t) ? EVt / pv(t) : 1, pace: p, cost: c,
      eac: ACt + (BAC - EVt) / c + SITE * Math.max(0, fin - Math.max(t, CONTRACT)),
      at: function (d) { return ACTS.reduce(function (n, a) { var v = x[a.id]; if (d <= t) return n + a.bud * share(REAL[a.id], d); return n + a.bud * (v.state === 'done' ? 1 : v.pct + (1 - v.pct) * share({ s: v.state === 'active' ? t : v.s, f: v.f }, d)); }, 0); } };
  }

  /* Average crew by month and trade: actual to the data date, forecast after it */
  function crews(f, plan) {
    var n = Math.max(18, Math.ceil(f.fin / MONTH - EPS)), out = {};
    TRADES.forEach(function (k) { out[k] = []; for (var i = 0; i < n; i++) out[k].push(0); });
    ACTS.forEach(function (a) {
      if (!a.crew) return; var v = plan ? BASE[a.id] : f.a[a.id];
      for (var i = 0; i < n; i++) out[a.trade][i] += a.crew * Math.max(0, Math.min(v.f, (i + 1) * MONTH) - Math.max(v.s, i * MONTH)) / MONTH;
    });
    return out;
  }
  /* Earned hours over spent hours in one month */
  function productivity(i) {
    var e = 0, s = 0; ACTS.forEach(function (a) {
      if (!a.crew) return; var r = REAL[a.id], d = Math.max(0, Math.min(r.f, (i + 1) * MONTH) - Math.max(r.s, i * MONTH));
      s += a.crew * d; e += a.crew * d / (r.f - r.s) * a.dur;
    }); return s ? e / s : null;
  }

  function costs(t) {
    return DISC.map(function (d) {
      var o = { disc: d, bud: 0, com: 0, act: 0, ev: 0 };
      ACTS.forEach(function (a) {
        if (a.disc !== d) return; var q = share(REAL[a.id], t), spent = a.bud * a.cf * q;
        o.bud += a.bud; o.act += spent; o.ev += a.bud * q; o.com += Math.max(spent, t >= BASE[a.id].s - 40 ? a.bud * Math.min(a.cf, 1) * 0.97 : 0);
      });
      if (d === 'Site and testing') { o.act += late(t); o.com = Math.max(o.com, o.act); }
      return o;
    });
  }

  /* Orders: ordered, shipped, needed on site, arrived (working days). act = the activity that waits for it. */
  var ORDERS = [
    ['PO-1042', 'Reinforcement steel', 'Civil', '120 t', 'A2010', 8, 22, 28, 30],
    ['PO-1051', 'Structural steel', 'Structural', '185 t', 'A3010', 34, 100, BASE.P1010.f, REAL.P1010.f],
    ['PO-1055', 'Roof and wall panels', 'Structural', '4,200 m2', 'A3020', 80, 150, BASE.A3020.s, 162],
    ['PO-1063', 'Fire pumps', 'Mechanical', '2 sets', 'A4020', 96, 220, 236, 262],
    ['PO-1067', 'Cable trays', 'Electrical', '900 m', 'A5010', 120, 184, 192, 190],
    ['PO-1071', 'Cooling units', 'Mechanical', '6 no.', 'A4010', 66, 236, BASE.P2010.f, REAL.P2010.f],
    ['PO-1078', 'Power cables', 'Electrical', '11 km', 'A5010', 130, 214, 222, 238],
    ['PO-1082', 'Switchgear', 'Electrical', '4 panels', 'A5020', 70, 286, BASE.P2020.f, REAL.P2020.f],
    ['PO-1085', 'Fire-rated doors', 'Finishes', '38 no.', 'A6010', 210, 292, 300, 322],
    ['PO-1090', 'Kerbs and drain covers', 'Civil', '1 lot', 'A2030', 190, 222, 232, 230],
    ['PO-1094', 'Floor coating', 'Finishes', '5,600 m2', 'A6020', 280, 326, 336, 344],
    ['PO-1098', 'Light fittings', 'Electrical', '260 no.', 'A5030', 236, 300, 310, 330]
  ];
  var FEED = { 'PO-1051': 'P1010', 'PO-1071': 'P2010', 'PO-1082': 'P2020' };
  function orders(f) {
    return ORDERS.map(function (o) {
      var t = f.t, st = o[8] <= t ? 'Delivered' : o[6] <= t ? 'In transit' : o[5] <= t ? 'Ordered' : 'Not ordered', feed = FEED[o[0]];
      var fc = st === 'Delivered' ? o[8] : feed ? f.a[feed].f : Math.max(o[7], t);
      return { id: o[0], item: o[1], disc: o[2], qty: o[3], act: o[4], feed: feed || '', due: o[7], date: fc, status: st, late: st !== 'Delivered' && t > o[7] + EPS ? t - o[7] : 0, was: st === 'Delivered' ? o[8] - o[7] : 0 };
    });
  }

  /* Constraints: raised, being solved, watched only, closed */
  var ISSUES = [
    ['C-01', 'Foundation drawings changed after approval', 'Design', 'High', 'A2010', 34, 44, 84],
    ['C-02', 'Rock found in the pump pit', 'Site', 'High', 'A2010', 60, 66, 118],
    ['C-03', 'Mill delay on structural steel', 'Material', 'High', 'P1010', 82, 90, 128],
    ['C-04', 'High wind stops panel lifting', 'Weather', 'Medium', 'A3020', 168, 176, 214],
    ['C-05', 'Factory test of switchgear failed', 'Material', 'Critical', 'P2020', 226, 320, 356],
    ['C-06', 'Too few electricians on site', 'Manpower', 'Medium', 'A5010', 232, 262, 330],
    ['C-07', 'Client to confirm cooling set points', 'Client', 'Medium', 'A4010', 262, 340, 368],
    ['C-08', 'Road access shared with next plot', 'Site', 'Low', 'A2030', 252, 258, 290],
    ['C-09', 'Sprinkler pipes clash with cable trays', 'Design', 'High', 'A4020', 248, 266, 318],
    ['C-10', 'Door delivery at risk', 'Material', 'Medium', 'A6010', 296, 316, 332]
  ];
  function issues(t) {
    return ISSUES.filter(function (c) { return c[5] <= t; }).map(function (c) {
      return { id: c[0], text: c[1], cat: c[2], imp: c[3], act: c[4], raised: c[5], status: c[7] <= t ? 'Closed' : c[6] <= t ? 'Being solved' : 'Open' };
    });
  }

  /* Risk runs: remaining durations vary, best / likely / worst as a share of the forecast */
  var SPREAD = { low: [0.95, 1, 1.15], mid: [0.9, 1, 1.3], high: [0.85, 1, 1.6] };
  function risk(t, o, level, n) {
    var seed = 7, z = SPREAD[level] || SPREAD.mid, out = [];
    function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var q = Math.imul(seed ^ seed >>> 15, 1 | seed); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }
    function tri() { var u = rnd(), c = (z[1] - z[0]) / (z[2] - z[0]); return u < c ? z[0] + Math.sqrt(u * (z[2] - z[0]) * (z[1] - z[0])) : z[2] - Math.sqrt((1 - u) * (z[2] - z[0]) * (z[2] - z[1])); }
    for (var i = 0; i < (n || 1000); i++) out.push(forecast(t, { pace: o.pace, delays: o.delays, mul: tri }).fin);
    out.sort(function (a, b) { return a - b; });
    var at = function (q) { return out[Math.min(out.length - 1, Math.ceil(out.length * q) - 1)]; };
    return { all: out, p10: at(0.1), p50: at(0.5), p80: at(0.8), onTime: out.filter(function (f) { return f <= CONTRACT + 0.5; }).length / out.length };
  }

  /* Dates */
  function ms(d, start) { var n = start ? Math.floor(d + 0.01) : Math.max(0, Math.ceil(d - 0.01) - 1); return START + (Math.floor(n / 6) * 7 + n % 6) * DAY; }
  function fmt(m) { var d = new Date(m); return ('0' + d.getUTCDate()).slice(-2) + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function date(d, start) { return fmt(ms(d, start)); }
  function monthName(i) { return MON[i % 12] + ' ' + String(2026 + Math.floor(i / 12)).slice(2); }

  /* ================= A schedule read from a P6 XER file =================
     The file's own dates are kept. An added delay is passed along the links:
     each link absorbs the working days of gap between the two activities.
     Working days come from the weekly pattern of each calendar; holidays are left out. */
  function week(c) {
    var on = [0, 0, 0, 0, 0, 0, 0], txt = (c && c.clndr_data) || '', i = txt.indexOf('DaysOfWeek');
    if (i >= 0) {
      var part = txt.slice(i), end = part.search(/\(0\|\|(VIEW|Exceptions)/); if (end > 0) part = part.slice(0, end);
      var re = /\(0\|\|([1-7])\(\)/g, m, pos = [];
      while ((m = re.exec(part))) pos.push([+m[1], m.index]);
      pos.forEach(function (p, k) { if (/s\|/.test(part.slice(p[1], k + 1 < pos.length ? pos[k + 1][1] : undefined))) on[p[0] - 1] = 1; });
    }
    if (!on.some(Boolean)) { var h = c ? +c.day_hr_cnt || 8 : 8, w = Math.round(c ? (+c.week_hr_cnt || h * 5) / h : 5); on = w >= 7 ? [1, 1, 1, 1, 1, 1, 1] : w === 6 ? [1, 1, 1, 1, 1, 0, 1] : [0, 1, 1, 1, 1, 1, 0]; }
    return on;
  }
  function work(a, b, on) { /* working days that start at a or later and end by b */
    if (b < a) return -work(b, a, on); var n = 0, d = Math.floor(a / DAY), z = Math.floor(b / DAY), per = on.reduce(function (x, y) { return x + y; }, 0), full = Math.floor((z - d) / 7);
    n = full * per; for (var k = d + full * 7; k < z; k++) if (on[(k + 4) % 7]) n++; return n;
  }
  function move(m, days, on) { var n = Math.round(days), g = 0; while (n > 0 && g++ < 20000) { m += DAY; if (on[(Math.floor(m / DAY) + 4) % 7]) n--; } return m; }
  function dt(s) { var m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/.exec(s || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; }

  function fromXER(tb, projId) {
    var proj = tb.PROJECT.filter(function (p) { return p.proj_id === projId; })[0], cal = {}, by = {}, dd = dt(proj.last_recalc_date);
    (tb.CALENDAR || []).forEach(function (c) { cal[c.clndr_id] = { on: week(c), h: +c.day_hr_cnt || 8 }; });
    var acts = tb.TASK.filter(function (r) { return r.proj_id === projId && r.task_type !== 'TT_LOE' && r.task_type !== 'TT_WBS'; }).map(function (r) {
      var c = cal[r.clndr_id] || { on: [0, 1, 1, 1, 1, 1, 0], h: 8 }, st = r.status_code === 'TK_Complete' ? 'done' : r.status_code === 'TK_Active' ? 'active' : 'open';
      var od = (+r.target_drtn_hr_cnt || 0) / c.h, rd = r.remain_drtn_hr_cnt === '' || r.remain_drtn_hr_cnt === undefined ? null : +r.remain_drtn_hr_cnt / c.h;
      var s = st === 'open' ? dt(r.early_start_date) || dt(r.restart_date) || dt(r.target_start_date) : dt(r.act_start_date) || dt(r.early_start_date);
      var f = st === 'done' ? dt(r.act_end_date) : dt(r.early_end_date) || dt(r.reend_date) || dt(r.target_end_date);
      var pct = st === 'done' ? 1 : st === 'open' ? 0 : r.phys_complete_pct && r.complete_pct_type === 'CP_Phys' ? +r.phys_complete_pct / 100 : od && rd !== null ? Math.min(0.99, Math.max(0, 1 - rd / od)) : 0;
      return { id: r.task_id, code: r.task_code, name: r.task_name, ms: r.task_type === 'TT_Mile' || r.task_type === 'TT_FinMile', state: st, dur: od, s: s, f: f, bs: dt(r.target_start_date), bf: dt(r.target_end_date), pct: pct, tf: r.total_float_hr_cnt === '' || r.total_float_hr_cnt === undefined ? null : +r.total_float_hr_cnt / c.h, on: c.on, h: c.h, ins: [], outs: [] };
    }).filter(function (a) { return a.s !== null && a.f !== null; });
    if (!acts.length) throw new Error('No activity in this project has dates. Schedule it in P6 (F9) and export again.');
    acts.forEach(function (a) { by[a.id] = a; });
    (tb.TASKPRED || []).forEach(function (l) {
      var s = by[l.task_id], p = by[l.pred_task_id]; if (!s || !p) return;
      var ty = (l.pred_type || 'PR_FS').replace('PR_', ''), lag = (+l.lag_hr_cnt || 0) / s.h, from = ty[0] === 'S' ? p.s : p.f, to = ty[1] === 'S' ? s.s : s.f;
      /* An evening finish and a next-morning start have no gap */
      var a0 = ty[0] === 'F' && !p.ms ? Math.floor((from - 1) / DAY) * DAY + DAY : from, k = { p: p, s: s, type: ty, gap: Math.max(0, work(a0, to, s.on) - lag) }; s.ins.push(k); p.outs.push(k);
    });
    var order = [], mark = {}; /* links first, without recursion so that long chains are safe */
    acts.forEach(function (r) { var st = [[r, 0]]; while (st.length) { var top = st[st.length - 1], a = top[0]; if (mark[a.id] === 2) { st.pop(); continue; } mark[a.id] = 1; if (top[1] < a.ins.length) { var p = a.ins[top[1]++].p; if (!mark[p.id]) st.push([p, 0]); } else { mark[a.id] = 2; order.push(a); st.pop(); } } });
    var fin0 = 0; acts.forEach(function (a) { fin0 = Math.max(fin0, a.f); });
    return { own: true, name: proj.proj_short_name || projId, dd: dd, acts: acts, by: by, fin0: fin0, links: (tb.TASKPRED || []).length,
      run: function (delays) {
        var x = {}, fin = 0; order.forEach(function (a) {
          var ds = 0, df = 0, add = a.state === 'done' ? 0 : delays[a.id] || 0;
          if (a.state !== 'done') a.ins.forEach(function (l) { var v = x[l.p.id]; if (!v) return; var n = (l.type[0] === 'S' ? v.ds : v.df) - l.gap; if (n > 0) { if (l.type[1] === 'S') { if (a.state === 'open') ds = Math.max(ds, n); } else df = Math.max(df, n); } });
          if (a.state === 'open') { ds += add; df = Math.max(df, ds); } else df += add;
          var v = { ds: ds, df: df, add: add, pct: a.pct, state: a.state, s: ds ? move(a.s, ds, a.on) : a.s, f: df ? move(a.f, df, a.on) : a.f, tf: a.state === 'done' || a.tf === null ? null : a.tf - df };
          v.crit = v.tf !== null && v.tf < 0.5; x[a.id] = v; fin = Math.max(fin, v.f);
        });
        return { a: x, fin: fin };
      } };
  }

  return { ACTS: ACTS, BY: BY, DISC: DISC, TRADES: TRADES, BAC: BAC, BASE: BASE, REAL: REAL, END: END, MONTHS: MONTHS, MONTH: MONTH, CONTRACT: CONTRACT, SITE: SITE,
    pv: pv, ev: ev, ac: ac, pace: pace, forecast: forecast, crews: crews, productivity: productivity, costs: costs, orders: orders, issues: issues, risk: risk, ms: ms, date: date, fmt: fmt, monthName: monthName, fromXER: fromXER, work: work };
});
