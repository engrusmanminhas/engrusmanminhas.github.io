/* ============================================================
   PLAN AND CONTROL, interactive dashboards, Rev 6
   One state for all tabs. The sample project comes from
   dashboards-engine.js, so every tab shows the same project at
   the same data date with the same delays. No libraries.
   Portfolio holds real projects. Values of live jobs are not published.
   ============================================================ */
(function () {
  'use strict';
  var E = window.DashEngine, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var css = getComputedStyle(document.documentElement), ink = function (n, d) { return css.getPropertyValue(n).trim() || d; };
  var MA = ink('--maroon', '#4E0401'), OR = ink('--orange', '#E88C2B'), BU = ink('--burnt', '#A64B14'), LI = ink('--amber-light', '#F3BC82'), CR = ink('--cream', '#FEFBF3'), MU = ink('--muted', '#7C4335'), GR = 'rgba(78,4,1,.15)';
  var DAY = 864e5, M = E.MONTH, NET = E.MONTHS;

    /* Real projects and contract values from the CV. PKR values are shown
       in USD at ~Rs 280 per USD; value: null = no contract value stated. */
  var PORTFOLIO = [
      { name: 'Refinery Substation Upgrade',   employer: 'MCSC, BAPCO Energies', orig: 'Not published', value: null,   period: '2025 to now', status: ['ok', 'Live'] },
      { name: 'Training Building, Lump Sum',   employer: 'MCSC, BAPCO Energies', orig: 'Not published', value: null,   period: '2025 to now', status: ['ok', 'Live'] },
      { name: 'Mechanical and Electrical Erection', employer: 'MCSC, ALBA', orig: 'Not published', value: null, period: '2025 to now', status: ['ok', 'Live'] },
      { name: 'Structural Steel Package',      employer: 'MCSC, ALBA',        orig: 'Not published', value: null, period: '2025 to now', status: ['ok', 'Live'] },
      { name: 'Fabrication and Supply Package', employer: 'MCSC, ALBA',        orig: 'Not published', value: null, period: '2025 to now', status: ['ok', 'Live'] },
      { name: 'Gilgit-Shandoor Road Pkg-III',  employer: 'NLC',                   orig: 'Rs 15,053M',     value: 53.8,  period: '2022 to 2024',    status: ['info', 'Past role'] },
      { name: 'Sewage Collection Pkg-I',       employer: 'NLC',                   orig: 'Rs 1,945M',      value: 6.9,   period: '2022 to 2024',    status: ['info', 'Past role'] },
      { name: '50-Bed Cardiac Hospital, GB',   employer: 'NLC',                   orig: 'Rs 740M',        value: 2.6,   period: '2022 to 2024',    status: ['info', 'Past role'] },
      { name: 'Sewerage Treatment Plant Pkg-5', employer: 'NLC',                  orig: 'Rs 640M',        value: 2.3,   period: '2022 to 2024',    status: ['info', 'Past role'] },
      { name: 'Capital Smart City',            employer: 'Habib Rafiq',           orig: 'Multi-bn PKR',   value: null,  period: '2021 to 2022',    status: ['info', 'Past role'] },
      { name: 'Jaglot-Skardu Road + 20 Bridges', employer: 'FWO',                 orig: 'Rs 31,000M',     value: 110.7, period: '2019 to 2021',    status: ['info', 'Past role'] },
      { name: 'KKH Maintenance (600 km)',      employer: 'FWO',                   orig: 'KPI-based',      value: null,  period: '2019 to 2021',    status: ['info', 'Past role'] },
      { name: 'Bahria Town Lahore Works',      employer: 'Awais Construction',    orig: 'Rs 20M',         value: 0.07,  period: '2018 to 2019',    status: ['info', 'Past role'] }
  ];
  var LINKS = { 'Refinery Substation Upgrade': 'case-substation.html', 'Training Building, Lump Sum': 'case-building.html', 'Gilgit-Shandoor Road Pkg-III': 'case-gilgit.html', 'Mechanical and Electrical Erection': 'projects.html#industrial', 'Structural Steel Package': 'projects.html#industrial', 'Fabrication and Supply Package': 'projects.html#industrial' };

  /* ================= State ================= */
  var S = {
    tab: 'evm', dd: 12, pace: 'trend', cost: 'trend', delays: {}, cause: {}, real: false, why: '', plans: {},
    act: 'P2020', sf: 'all', sq: '', xsf: 'all', more: 60, risk: 'mid', cap: 150, on: { civil: 1, mech: 1, elec: 1, finish: 1 },
    sort: 'b', unit: 'usd', wbs: '', cf: 'cum', po: 'All', q: '', poS: [4, 1], cell: '', emp: 'All', sel: '', pfS: [3, -1], cur: 'USD'
  };
  var OWN = null;                                /* pasted monthly numbers: {labels, pv, ev, ac, bac, cur, name, dd} */
  var XER = null, XD = {}, XACT = '';            /* a P6 file, the delays added to it, the selected activity */
  var TABS = ['evm', 'schedule', 'progress', 'cost', 'portfolio'];
  var RATE = { USD: 1, BHD: 0.376, SAR: 3.75, AED: 3.6725 }, SIGN = { USD: '$', BHD: 'BHD ', SAR: 'SAR ', AED: 'AED ' };
  var ownOn = function () { return !!OWN && S.tab === 'evm'; };

  /* Every control is kept in the address: #tab/key=value&key=value. Links from before Rev 6 (#evm/12/trend/trend) still open. */
  var KEYS = [['dd', 'dd', 'n', 1, NET], ['p', 'pace', 'p', 60, 150], ['c', 'cost', 'p', 70, 130], ['cap', 'cap', 'n', 90, 200], ['a', 'act', 'id'], ['f', 'sf', ['all', 'open', 'crit']], ['r', 'risk', ['low', 'mid', 'high']], ['so', 'sort', ['b', 'p', 'r']], ['u', 'unit', ['usd', 'pct']], ['w', 'wbs', E.DISC], ['cf', 'cf', ['cum', 'mon']], ['po', 'po', ['All', 'Delivered', 'In transit', 'Ordered', 'Not ordered', 'Overdue']], ['cu', 'cur', ['USD', 'BHD', 'SAR', 'AED']], ['x', 'cell', 't'], ['e', 'emp', 't'], ['s', 'sel', 't'], ['q', 'q', 't'], ['sq', 'sq', 't']];
  var FRESH = {}; KEYS.forEach(function (k) { FRESH[k[1]] = S[k[1]]; });
  function readHash() {
    var h; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    var i = h.indexOf('/'), tab = i < 0 ? h : h.slice(0, i), rest = i < 0 ? '' : h.slice(i + 1); if (TABS.indexOf(tab) < 0) return; S.tab = tab;
    var num = function (v, a, b) { return v === '' || v === undefined || isNaN(+v) ? null : clamp(Math.round(+v), a, b); };
    if (rest && rest.indexOf('=') < 0) { var o = rest.split('/'); if (tab === 'evm') { S.dd = num(o[0], 1, NET) || 12; S.pace = num(o[1], 60, 150) || 'trend'; S.cost = num(o[2], 70, 130) || 'trend'; } return; }
    KEYS.forEach(function (k) { S[k[1]] = FRESH[k[1]]; }); S.delays = {}; S.cause = {}; S.real = false; S.on = { civil: 1, mech: 1, elec: 1, finish: 1 };
    rest.split('&').forEach(function (p) {
      var j = p.indexOf('='), n = p.slice(0, j), v = p.slice(j + 1); if (j < 0) return;
      KEYS.forEach(function (k) {
        if (k[0] !== n) return; var ty = k[2], z;
        if (ty === 'n' || ty === 'p') { z = num(v, k[3], k[4]); if (z !== null) S[k[1]] = z; } else if (ty === 'id') { if (E.BY[v]) S[k[1]] = v; } else if (ty === 't') S[k[1]] = v.slice(0, 60); else if (ty.indexOf(v) >= 0) S[k[1]] = v;
      });
      if (n === 'd') v.split(',').forEach(function (q) { var b = q.split('.'), z = num(b[1], 1, 120); if (E.BY[b[0]] && z) { S.delays[b[0]] = z; if (CAUSES.indexOf(b[2]) >= 0) S.cause[b[0]] = b[2]; } });
      if (n === 't') { E.TRADES.forEach(function (t) { S.on[t] = v.split('.').indexOf(t) >= 0 ? 1 : 0; }); if (!E.TRADES.some(function (t) { return S.on[t]; })) S.on.civil = 1; }
      if (n === 'real') S.real = v === '1';
      if (n === 'ps' || n === 'fs') { var b = v.split('.').map(Number); if (b.length === 2 && b[0] >= 0 && b[0] < 7 && Math.abs(b[1]) === 1) S[n === 'ps' ? 'poS' : 'pfS'] = b; }
    });
  }
  function hash() {
    var o = []; KEYS.forEach(function (k) { if (S[k[1]] !== FRESH[k[1]]) o.push(k[0] + '=' + S[k[1]]); });
    var d = Object.keys(S.delays); if (d.length) o.push('d=' + d.map(function (k) { return k + '.' + S.delays[k] + (S.cause[k] ? '.' + S.cause[k] : ''); }).join(','));
    if (!E.TRADES.every(function (t) { return S.on[t]; })) o.push('t=' + E.TRADES.filter(function (t) { return S.on[t]; }).join('.'));
    if (S.real) o.push('real=1'); if (S.poS.join() !== '4,1') o.push('ps=' + S.poS.join('.')); if (S.pfS.join() !== '3,-1') o.push('fs=' + S.pfS.join('.'));
    return '#' + S.tab + (o.length ? '/' + o.map(function (x) { return encodeURIComponent(x).replace(/%3D/, '=').replace(/%2C/g, ','); }).join('&') : '');
  }
  var ht, mine = ''; function save() { clearTimeout(ht); ht = setTimeout(function () { try { mine = hash(); history.replaceState(null, '', mine); } catch (e) { /* previews without history */ } }, 200); }

  /* ================= Tween: every number eases to its new value ================= */
  var T = {};
  function tween(key, to, draw) {
    var s = T[key];
    if (!s || reduce) { T[key] = { v: Object.assign({}, to) }; draw(T[key].v); return; }
    s.from = Object.assign({}, s.v); s.to = to; s.draw = draw; s.t0 = performance.now();
    if (!s.raf) s.raf = requestAnimationFrame(function step(now) {
      var u = clamp((now - s.t0) / 420, 0, 1), e = 1 - Math.pow(1 - u, 3);
      for (var k in s.to) s.v[k] = s.from[k] === undefined ? s.to[k] : s.from[k] + (s.to[k] - s.from[k]) * e;
      s.draw(s.v);
      s.raf = u < 1 ? requestAnimationFrame(step) : 0;
    });
  }

  /* ================= Chart helpers ================= */
  function set(id, big, small) { var e = $('#' + id); if (e) e.textContent = big; var s = $('#' + id + 's'); if (s) s.textContent = small || ''; }
  function t(x, y, s, a, fill, w) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || 'start') + '" fill="' + (fill || MU) + '"' + (w ? ' font-weight="' + w + '"' : '') + '>' + esc(s) + '</text>'; }
  function l(x1, y1, x2, y2, c, w, d) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + c + '" stroke-width="' + (w || 1) + '"' + (d ? ' stroke-dasharray="' + d + '"' : '') + '/>'; }
  function r(x, y, w, h, f, st) { return h <= 0 || w <= 0 ? '' : '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + f + '"' + (st ? ' stroke="' + MA + '" stroke-width="1"' : '') + '/>'; }
  function poly(pts, c, w, d) { return pts.length < 2 ? '' : '<polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"' + (d ? ' stroke-dasharray="' + d + '"' : '') + '/>'; }

  /* Plot frame. o: h, x0, x1, y0, y1, yt (ticks), yf (format), xt [[x,label]] */
  function plot(host, o, inner) {
    var W = host.clientWidth; if (!W) return;
    var m = { l: o.ml || 48, r: o.mr || 14, t: o.mt || 18, b: 28 }, H = o.h;
    var X = function (v) { return m.l + (v - o.x0) / (o.x1 - o.x0) * (W - m.l - m.r); }, Y = function (v) { return H - m.b - (v - o.y0) / (o.y1 - o.y0) * (H - m.t - m.b); };
    var g = '';
    o.yt.forEach(function (v) { g += l(m.l, Y(v), W - m.r, Y(v), v === (o.zero === undefined ? o.y0 : o.zero) ? MA : GR, v === (o.zero === undefined ? o.y0 : o.zero) ? 1.5 : 1) + t(m.l - 8, Y(v) + 5, o.yf(v), 'end'); });
    var lastX = -1e9; o.xt.forEach(function (p) { var x = X(p[0]); if (x - lastX > (o.gap || 46) && x < W - 6) { g += t(x, H - 8, p[1], 'middle'); lastX = x; } });
    var svg = host.firstElementChild;
    if (!svg || svg.tagName !== 'svg') { host.insertAdjacentHTML('afterbegin', '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"></svg><div class="hv"></div><div class="tip"></div>'); svg = host.firstElementChild; }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px'; svg.innerHTML = g + inner(X, Y, W, H, m);
    host._inv = function (px) { return o.x0 + (px - m.l) / (W - m.l - m.r) * (o.x1 - o.x0); }; host._X = X; host._H = [m.t, H - m.b];
  }
  /* Hover reads the nearest point; click or tap selects it */
  function live(host, near, tip, click) {
    function move(e) {
      if (!host._inv) return;
      var b = host.getBoundingClientRect(), i = near(host._inv(e.clientX - b.left)); if (i === null) { host.classList.remove('hot'); return; }
      var x = host._X(i.x), hv = $('.hv', host), tp = $('.tip', host);
      hv.style.left = x + 'px'; hv.style.top = host._H[0] + 'px'; hv.style.height = (host._H[1] - host._H[0]) + 'px';
      tp.innerHTML = tip(i.i); host.classList.add('hot');
      var w = tp.offsetWidth; tp.style.left = (x + 14 + w > b.width ? Math.max(0, x - w - 14) : x + 14) + 'px'; tp.style.top = '22px';
      return i;
    }
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', function () { host.classList.remove('hot'); });
    if (click) host.addEventListener('click', function (e) { var i = move(e); if (i) click(i.i); });
  }
  function tipRow(a, b) { return '<span>' + esc(a) + '<i style="font-style:normal">' + esc(b) + '</i></span>'; }
  function every(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }
  var sgn = function (v, d) { return (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v).toFixed(d === undefined ? 1 : d); };

  function player(btn, slider, go) {
    var tm = 0, PLAY = '<path d="M4 2l14 8-14 8z"/>', STOP = '<path d="M3 2h5v16H3zM12 2h5v16h-5z"/>', label = btn.getAttribute('aria-label');
    function stop() { clearInterval(tm); tm = 0; $('svg', btn).innerHTML = PLAY; btn.setAttribute('aria-label', label); }
    btn.addEventListener('click', function () {
      if (tm) return stop();
      if (+slider.value >= +slider.max) go(+slider.min);
      $('svg', btn).innerHTML = STOP; btn.setAttribute('aria-label', 'Pause');
      tm = setInterval(function () { if (+slider.value >= +slider.max) return stop(); go(+slider.value + 1); if (+slider.value >= +slider.max) stop(); }, 620);
    });
    slider.addEventListener('pointerdown', stop); return stop;
  }
  function fill(s) { s.style.setProperty('--v', (s.value - s.min) / (s.max - s.min) * 100 + '%'); }


  function money(k, own) { /* thousands in, text out. The sample is in USD and is converted at the pegged rates; pasted money is not converted. */
    var c = own ? OWN.cur : S.cur, v = own ? k : k * RATE[c], a = Math.abs(v), s = v < 0 ? '-' : '';
    return s + SIGN[c] + (a >= 1000 ? (a / 1000).toFixed(2) + 'M' : (a >= 100 || a < 0.05 ? Math.round(a) : a.toFixed(a < 10 ? 1 : 0)) + 'k');
  }
  var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  var short = function (m) { var p = E.fmt(m).split(' '); return +p[0] + ' ' + p[1] + ' ' + p[2].slice(2); };
  var long = function (m) { var p = E.fmt(m).split(' '); return +p[0] + ' ' + p[1] + ' ' + p[2]; };
  var dEnd = function (d) { return E.ms(d); };
  function track(n, o) { if (typeof window.gtag === 'function') window.gtag('event', n, o || {}); }
  var paceOf = function () { return S.pace === 'trend' ? 0 : S.pace / 100; };
  /* The one forecast that every tab reads */
  function net() { return E.forecast(S.dd * M, { pace: paceOf(), cost: S.cost === 'trend' ? 0 : S.cost / 100, delays: S.delays }); }

  /* ================= Shared bar ================= */
  function stripDraw() {
    var own = ownOn(), sl = $('#dd'), max = own ? known() : NET, v = own ? OWN.dd : S.dd, n = Object.keys(S.delays).length;
    $('#strip').hidden = S.tab === 'portfolio' || (S.tab === 'schedule' && !!XER);
    sl.max = max; sl.value = v; fill(sl);
    $('#ddv').textContent = own ? OWN.labels[v - 1] + ', month ' + v + ' of ' + OWN.pv.length : long(dEnd(v * M)) + ', month ' + v + (v <= 18 ? ' of 18' : ', after the planned finish');
    var c = []; if (n && !own) c.push(plural(n, 'delay') + ' added'); if (S.pace !== 'trend') c.push('pace ' + S.pace + '%'); if (S.cost !== 'trend') c.push('cost efficiency ' + (S.cost / 100).toFixed(2));
    $('#chg').textContent = c.length ? 'What if: ' + c.join(', ') : ''; $('#reset').hidden = !c.length; $('.cur').hidden = own; $('#cur').value = S.cur;
  }
  function setDD(v) { if (ownOn()) OWN.dd = clamp(Math.round(v), 1, known()); else S.dd = clamp(Math.round(v), 1, NET); draw(); save(); }

  /* ================= 1. Earned value ================= */
  var NETA = { pv: every(NET, function (i) { return E.pv((i + 1) * M) / E.BAC * 100; }).slice(0, 18), ev: every(NET, function (i) { return E.ev((i + 1) * M) / E.BAC * 100; }), ac: every(NET, function (i) { return E.ac((i + 1) * M) / E.BAC * 100; }), labels: every(NET, E.monthName) };
  function src() { return ownOn() ? OWN : NETA; }
  function known() { var n = 0; while (n < OWN.ev.length && OWN.ev[n] != null) n++; return n; }
  function at(a, x) { /* cumulative curve through (0,0), month ends at 1..n */
    if (x <= 0) return 0; var i = Math.floor(x), v0 = i ? a[Math.min(i, a.length) - 1] : 0, v1 = a[Math.min(i, a.length - 1)];
    return i >= a.length ? a[a.length - 1] : v0 + (v1 - v0) * (x - i);
  }
  function earnedSchedule(ev) { /* planned time at which this much should have been earned */
    var n = OWN.pv.length, i = 0; if (ev <= 0) return 0;
    while (i < n && OWN.pv[i] < ev) i++;
    if (i >= n) return n; var a = i ? OWN.pv[i - 1] : 0; return i + (OWN.pv[i] === a ? 1 : (ev - a) / (OWN.pv[i] - a));
  }

  function ownModel(dd, pace, cost) {
    var pv = at(OWN.pv, dd), ev = at(OWN.ev, dd), ac = at(OWN.ac, dd), es = earnedSchedule(ev), n = OWN.pv.length, cpi = ac ? ev / ac : 1;
    var p = pace || Math.max(0.05, dd ? es / dd : 1), c = cost || Math.max(0.05, cpi), done = ev >= 99.95, fin = done ? dd : dd + (n - es) / p;
    return { dd: dd, n: n, pv: pv, ev: ev, ac: ac, spi: pv ? ev / pv : 1, cpi: cpi, pace: p, cost: c, fin: fin, eac: ac + (100 - ev) / c, done: done, bac: OWN.bac,
      at: function (x) { return Math.max(ev, x >= fin ? 100 : at(OWN.pv, es + (x - dd) * p)); } };
  }
  function netModel(dd, pace, cost, delays) {
    var f = E.forecast(dd * M, { pace: pace, cost: cost, delays: delays }), k = 100 / E.BAC;
    return { dd: dd, n: 18, pv: f.pv * k, ev: f.ev * k, ac: f.ac * k, spi: f.spi, cpi: f.cpi, pace: f.pace, cost: f.cost, fin: f.fin / M, eac: f.eac * k, done: f.ev >= E.BAC - 0.01, bac: E.BAC, net: f, at: function (x) { return f.at(x * M) * k; } };
  }
  function evModel(o) { o = o || {}; var p = o.trend ? 0 : paceOf(), c = o.trend || S.cost === 'trend' ? 0 : S.cost / 100; return ownOn() ? ownModel(OWN.dd, p, c) : netModel(S.dd, p, c, o.trend ? {} : S.delays); }
  function finText(m) { return ownOn() ? 'Month ' + m.fin.toFixed(1) : long(dEnd(m.fin * M)); }
  function gapText(late) { return Math.abs(late) < 0.05 ? 'on the planned date' : Math.abs(late).toFixed(1) + ' months ' + (late > 0 ? 'late' : 'early'); }

  function evmDraw() {
    var own = ownOn(), A = src(), m = evModel(), n = m.n, k = own ? known() : NET, dd = m.dd, base = evModel({ trend: true });
    var ps = $('#evPace'), cs = $('#evCost'); ps.value = Math.round(m.pace * 100); cs.value = Math.round(m.cost * 100); fill(ps); fill(cs);
    $('#evPacev').textContent = Math.round(m.pace * 100) + '% of plan'; $('#evCostv').textContent = m.cost.toFixed(2);
    $$('#evPreset button').forEach(function (b) { b.setAttribute('aria-pressed', String(S.pace) === b.dataset.p); });
    $('#evCostT').setAttribute('aria-pressed', S.cost === 'trend');
    $('#evRealW').hidden = dd >= k; $('#evReal').checked = S.real; $('#ownOpen').textContent = own ? 'Change your numbers' : 'Use your own numbers';
    var late = m.fin - n, vac = 100 - m.eac, name = own ? OWN.name || 'the project' : 'the project', B = function (x) { return money(x / 100 * m.bac, own); };
    $('#evSay').innerHTML = m.done ? 'At month ' + dd + ', ' + esc(name) + ' is complete, at a cost of <b>' + B(m.ac) + '</b>.' :
      'At month ' + dd + ', ' + esc(name) + ' is ' + m.ev.toFixed(0) + '% earned against ' + m.pv.toFixed(0) + '% planned. ' + (S.pace === 'trend' ? 'At its current pace' : 'At ' + S.pace + '% of planned pace') + ' it finishes <b>' + gapText(late) + '</b>, ' +
      (Math.abs(vac) < 0.5 ? 'on budget.' : Math.abs(vac).toFixed(0) + '% ' + (vac > 0 ? 'under' : 'over') + ' budget.');
    $('#evNote').textContent = own ? 'Finish uses earned schedule: data date plus the planned time still to earn, divided by pace. EAC is actual cost plus the remaining budget divided by cost efficiency.' : 'Finish comes from the schedule: the remaining work is run forward through its links at the chosen pace. EAC is actual cost plus the remaining budget divided by cost efficiency, plus ' + money(E.SITE) + ' of site cost for each working day after the contract date.';
    var key = own ? 'own' : 'net', to = { dd: dd, pace: m.pace, cost: m.cost, xm: Math.max(n + 1, Math.ceil(m.fin) + 0.6), fin: m.fin, eac: m.eac };
    E.ACTS.forEach(function (a) { to['d' + a.id] = own ? 0 : S.delays[a.id] || 0; });
    tween(key, to, function (v) {
      if (own !== ownOn()) return;
      var dl = {}; if (!own) E.ACTS.forEach(function (a) { if (v['d' + a.id]) dl[a.id] = v['d' + a.id]; });
      var q = own ? ownModel(v.dd, v.pace, v.cost) : netModel(v.dd, v.pace, v.cost, dl), hh = innerWidth < 700 ? 320 : 430;
      set('kSPI', q.spi.toFixed(2), q.spi >= 0.995 ? 'On or ahead of plan' : 'Behind plan'); set('kCPI', q.cpi.toFixed(2), q.cpi >= 0.995 ? 'On or under budget' : 'Over budget');
      set('kSV', sgn(q.ev - q.pv), 'points of budget'); set('kEAC', money(v.eac / 100 * m.bac, own), 'Budget ' + money(m.bac, own));
      set('kFIN', own ? v.fin.toFixed(1) : short(dEnd(v.fin * M)), own ? 'months, planned ' + n : 'Contract ' + short(dEnd(E.CONTRACT)));
      set('kTCPI', q.ev >= 99.95 || q.ac >= 99.95 ? 'n/a' : ((100 - q.ev) / Math.max(0.01, 100 - q.ac)).toFixed(2), 'needed to hit budget');
      var top = Math.max(100, Math.ceil(v.eac / 10) * 10);
      plot($('#cEV'), { h: hh, mt: 34, x0: 0, x1: v.xm, y0: 0, y1: top, yt: [0, 25, 50, 75, 100], yf: function (z) { return z + '%'; }, xt: every(Math.floor(v.xm), function (i) { return [i + 1, String(i + 1)]; }), gap: 26 }, function (X, Y, W, H, mm) {
        var g = '', pt = function (a, to) { var o = [[X(0), Y(0)]]; for (var i = 1; i <= Math.floor(to); i++) o.push([X(i), Y(at(a, i))]); if (to % 1) o.push([X(to), Y(at(a, to))]); return o; };
        var up = pt(A.pv, v.dd), dn = pt(A.ev, v.dd).reverse();
        g += '<polygon points="' + up.concat(dn).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="' + OR + '" fill-opacity=".25"/>';
        g += l(X(n), Y(0), X(n), Y(top), MA, 1.5, '2 5') + t(X(n) - 6, Y(0) - 10, innerWidth < 700 ? 'Plan' : 'Planned finish', 'end', MA);
        if (S.real && dd < k) { var o = []; for (var i = 0; i <= 20; i++) { var x = v.dd + (k - v.dd) * i / 20; o.push([X(x), Y(at(A.ev, x))]); } g += '<g opacity=".32">' + poly(o, OR, 9) + '</g>'; }
        g += poly(pt(A.pv, n), MA, 2.5);
        if (v.fin > v.dd + 0.05) { var fe = [], fa = []; for (var j = 0; j <= 48; j++) { var z = v.dd + (v.fin - v.dd) * j / 48, e = Math.max(q.ev, j === 48 ? 100 : q.at(z)); fe.push([X(z), Y(e)]); fa.push([X(z), Y(q.ac + (e - q.ev) / (100 - q.ev || 1) * (v.eac - q.ac))]); } g += poly(fa, BU, 2.5, '1 7') + poly(fe, OR, 5, '1 9'); }
        g += poly(pt(A.ac, v.dd), BU, 2.5) + poly(pt(A.ev, v.dd), OR, 6) + l(X(v.dd), Y(0), X(v.dd), mm.t - 4, MA, 2);
        var right = v.dd / v.xm > 0.55;
        g += t(X(v.dd) + (right ? -8 : 8), mm.t + 8, 'Data date', right ? 'end' : 'start', MA, 650);
        g += '<circle cx="' + X(v.dd) + '" cy="' + Y(q.pv) + '" r="5" fill="' + MA + '" stroke="' + CR + '" stroke-width="2"/><circle cx="' + X(v.dd) + '" cy="' + Y(q.ev) + '" r="9" fill="' + OR + '" stroke="' + MA + '" stroke-width="2.5"/>';
        if (v.fin > v.dd + 0.05) g += '<path d="M' + X(v.fin) + ',' + (Y(100) - 10) + 'l10,10l-10,10l-10,-10z" fill="' + OR + '" stroke="' + MA + '" stroke-width="2"/>' + t(Math.min(X(v.fin) + 24, W - 2), Y(100) - 18, own ? 'Month ' + v.fin.toFixed(1) : short(dEnd(v.fin * M)), 'end', MA, 650);
        return g;
      });
      var small = innerWidth < 700 ? 230 : 270, last = Math.max(A.pv.length, k), xt = every(last, function (i) { return [i + 1, String(i + 1)]; }), P = function (i) { return A.pv[Math.min(i, A.pv.length - 1)]; }, see = S.real ? k : Math.floor(v.dd + 0.01);
      var lo = 0.7, hi = 1.2; for (var z = 0; z < k; z++) [A.ev[z] / P(z), A.ev[z] / A.ac[z]].forEach(function (a) { if (isFinite(a)) { lo = Math.min(lo, Math.floor(a * 10) / 10); hi = Math.max(hi, Math.ceil(a * 10) / 10); } });
      plot($('#cIX'), { h: small, x0: 0.5, x1: last + 0.5, y0: lo, y1: hi, zero: 1, yt: [lo, (lo + 1) / 2, 1, hi].filter(function (z, i, a) { return a.indexOf(z) === i; }), yf: function (z) { return z.toFixed(2); }, xt: xt, gap: 26 }, function (X, Y) {
        var ser = function (from, to, d) { var o = []; for (var i = from; i <= to; i++) if (d[i - 1]) o.push([X(i), Y(A.ev[i - 1] / d[i - 1])]); return o; }, PV = every(k, P), now = Math.floor(v.dd + 0.01), g = l(X(v.dd), Y(lo), X(v.dd), Y(hi), MA, 2);
        if (see > now) g += '<g opacity=".32">' + poly(ser(now, see, PV), MA, 3) + poly(ser(now, see, A.ac), OR, 5) + '</g>';
        g += poly(ser(1, now, PV), MA, 3) + poly(ser(1, now, A.ac), OR, 5);
        if (now >= 1 && PV[now - 1] && A.ac[now - 1]) g += '<circle cx="' + X(now) + '" cy="' + Y(A.ev[now - 1] / PV[now - 1]) + '" r="5" fill="' + MA + '"/><circle cx="' + X(now) + '" cy="' + Y(A.ev[now - 1] / A.ac[now - 1]) + '" r="6" fill="' + OR + '" stroke="' + MA + '" stroke-width="2"/>';
        return g;
      });
      var sv = every(k, function (i) { return A.ev[i] - P(i); }), mx = Math.max(4, Math.ceil(Math.max.apply(null, sv.map(Math.abs)) / 2) * 2);
      plot($('#cSV'), { h: small, x0: 0.5, x1: last + 0.5, y0: -mx * 1.14, y1: Math.max(2, Math.ceil(Math.max.apply(null, sv.concat(0)) / 2) * 2), zero: 0, yt: [-mx, -mx / 2, 0], yf: function (z) { return z.toFixed(0); }, xt: xt, gap: 26 }, function (X, Y) {
        var bw = (X(2) - X(1)) * 0.68; return sv.map(function (d, i) { if (i + 1 > see) return ''; var on = i + 1 === Math.round(v.dd); return '<g opacity="' + (i + 1 <= v.dd + 0.4 ? 1 : 0.3) + '">' + r(X(i + 1) - bw / 2, d >= 0 ? Y(d) : Y(0), bw, Math.abs(Y(d) - Y(0)), d >= 0 ? OR : MA) + '</g>' + (on ? t(X(i + 1), Y(d) + (d < 0 ? 17 : -6), sgn(d), 'middle', MA, 650) : ''); }).join('');
      });
    });
    $('#evR1').textContent = m.done ? 'Complete' : own ? 'Month ' + m.fin.toFixed(1) : short(dEnd(m.fin * M));
    var df = base.fin - m.fin, dc = (base.eac - m.eac) / 100 * m.bac, same = Math.abs(df) < 0.05;
    $('#evR2').textContent = m.done ? 'Nothing left to forecast.' : same && Math.abs(dc) < 1 ? 'Forecast finish if nothing changes. Cost at completion ' + B(m.eac) + '.' :
      (same ? 'Same finish' : Math.abs(df).toFixed(1) + ' months ' + (df > 0 ? 'sooner' : 'later')) + ' than the current trend, and ' + (Math.abs(dc) < 1 ? 'the same cost.' : money(Math.abs(dc), own) + (dc > 0 ? ' cheaper.' : ' dearer.'));
    $$('#v-evm [data-keep]').forEach(function (b) { b.disabled = m.done; });
    var P2 = function (i) { return A.pv[Math.min(i, A.pv.length - 1)]; }, rows = Math.max(A.labels.length, A.pv.length);
    $('#tEV tbody').innerHTML = every(rows, function (i) {
      var h = i < k && (i < dd || S.real), e = A.ev[i], p = P2(i), a = A.ac[i], c = function (x) { return '<td class="num">' + x + '</td>'; };
      return '<tr class="' + (i < k ? 'pick' : '') + (i + 1 === dd ? ' sel' : i + 1 > dd ? ' later' : '') + '" data-i="' + (i + 1) + '"><td>' + (i < k ? '<button type="button" class="cellb">' + esc(A.labels[i]) + '</button>' : esc(A.labels[i])) + '</td>' + c(p.toFixed(1)) + (h ? c(e.toFixed(1)) + c(a.toFixed(1)) + c(sgn(e - p)) + c(sgn(e - a)) + c(p ? (e / p).toFixed(2) : '') + c(a ? (e / a).toFixed(2) : '') : c('') + c('') + c('') + c('') + c('') + c('')) + '</tr>';
    }).join('');
    $$('#evK dl > div').forEach(function (d) { d.classList.toggle('can', !own); }); whyDraw(m); plansDraw();
  }

  /* Select a figure to see the work behind it */
  var WHY = [['spi', 'SPI'], ['cpi', 'CPI'], ['spi', 'Schedule variance'], ['eac', 'Estimate at completion'], ['fin', 'Forecast finish'], ['tcpi', 'TCPI']];
  $$('#evK dl > div').forEach(function (d, i) { var dt = $('dt', d); dt.innerHTML = '<button type="button" class="whyb" data-why="' + WHY[i][0] + '" data-n="' + i + '" aria-expanded="false" aria-controls="why">' + dt.textContent + '</button>'; });
  function whyDraw(m) {
    var box = $('#why'), w = S.why, own = ownOn(); $$('.whyb').forEach(function (b) { b.disabled = own; b.setAttribute('aria-expanded', !own && w === b.dataset.n); b.closest('div').classList.toggle('on', !own && w === b.dataset.n); });
    box.hidden = own || w === ''; if (box.hidden) return;
    var kind = WHY[+w][0], f = m.net, tt = S.dd * M, head = '', rows = [], sh = function (d) { return d.f <= d.s ? 1 : clamp((tt - d.s) / (d.f - d.s), 0, 1); };
    if (kind === 'spi') {
      rows = E.ACTS.map(function (a) { var p = sh(E.BASE[a.id]), q = f.a[a.id].pct; return { a: a, v: (p - q) * a.bud, t: Math.round(q * 100) + '% done, ' + Math.round(p * 100) + '% planned' }; }).filter(function (x) { return x.v > 0.5; }).sort(function (x, y) { return y.v - x.v; });
      var all = rows.reduce(function (n, x) { return n + x.v; }, 0); head = rows.length ? 'The project is ' + money(all) + ' of work behind plan. These activities hold most of it.' : 'No activity is behind plan at this data date.';
      rows = rows.slice(0, 5).map(function (x) { return [x.a, x.t, money(x.v) + ' behind']; });
    } else if (kind === 'cpi') {
      rows = E.ACTS.map(function (a) { return { a: a, v: a.bud * f.a[a.id].pct * (1 - a.cf) }; }).filter(function (x) { return Math.abs(x.v) >= 0.5; }).sort(function (x, y) { return Math.abs(y.v) - Math.abs(x.v); }).slice(0, 5).map(function (x) { return [x.a, x.v > 0 ? 'Cost less than it earned' : 'Cost more than it earned', money(Math.abs(x.v)) + (x.v > 0 ? ' under' : ' over')]; });
      head = 'Cost to date is ' + money(Math.abs(f.ev - f.ac)) + (f.ev >= f.ac ? ' below' : ' above') + ' the value of the work done. The largest differences:';
    } else if (kind === 'fin') {
      rows = E.ACTS.filter(function (a) { return f.a[a.id].crit && !a.ms; }).map(function (a) { var v = f.a[a.id]; return [a, v.state === 'active' ? Math.round(v.pct * 100) + '% done' : 'Starts ' + short(E.ms(v.s, 1)), 'Finishes ' + short(dEnd(v.f))]; });
      head = rows.length ? 'These activities set the finish date. A day lost on any of them moves handover by a day.' : 'The work is complete.';
    } else if (kind === 'eac') {
      var site = E.SITE * Math.max(0, f.fin - E.CONTRACT), rest = (E.BAC - f.ev) / f.cost;
      head = 'Spent to date ' + money(f.ac) + ', plus ' + money(rest) + ' for the remaining work at a cost efficiency of ' + f.cost.toFixed(2) + (site > 0.5 ? ', with ' + money(site) + ' of site cost for ' + Math.round(f.fin - E.CONTRACT) + ' working days after the contract date.' : '.');
    } else head = 'The remaining work has to be done at this cost efficiency to finish on budget. Efficiency so far is ' + f.cpi.toFixed(2) + '.';
    box.innerHTML = '<p>' + esc(head) + '</p>' + (rows.length ? '<ul>' + rows.map(function (x) { return '<li><button type="button" data-go="' + x[0].id + '"><b>' + esc(x[0].name) + '</b><span>' + esc(x[1]) + '</span><span>' + esc(x[2]) + '</span></button></li>'; }).join('') + '</ul><p class="sub">Select an activity to open it in the schedule.</p>' : '');
  }
  function keep(k) { var m = evModel(), own = ownOn(); S.plans[k] = { own: own, dd: S.dd, odd: own ? OWN.dd : 0, pace: S.pace, cost: S.cost, delays: Object.assign({}, S.delays), cause: Object.assign({}, S.cause), row: [own ? OWN.labels[OWN.dd - 1] : long(dEnd(S.dd * M)), Math.round(m.pace * 100) + '% of plan', m.cost.toFixed(2), own ? 'n/a' : plural(Object.keys(S.delays).reduce(function (n, x) { return n + S.delays[x]; }, 0), 'day'), finText(m), gapText(m.fin - m.n)], eac: m.eac / 100 * m.bac, fin: m.fin }; plansDraw(); toast('Kept as plan ' + k); }
  function plansDraw() {
    var box = $('#plans'), own = ownOn(), P = ['A', 'B'].map(function (k) { var p = S.plans[k]; return p && p.own === !!own ? p : null; }); box.hidden = !P[0] && !P[1]; if (box.hidden) return;
    var names = ['Data date', 'Pace of remaining work', 'Cost efficiency', 'Delay added', 'Forecast finish', 'Against plan'], c = function (p, i) { return '<td>' + (p ? esc(p.row[i]) : '') + '</td>'; }, say = 'Change the sliders and keep a second plan to compare the two.';
    if (P[0] && P[1]) { var d = P[0].fin - P[1].fin, e = P[0].eac - P[1].eac, w = Math.abs(d) < 0.05 ? 0 : d > 0 ? 2 : 1; say = (w ? 'Plan ' + (w === 1 ? 'A' : 'B') + ' finishes ' + Math.abs(d).toFixed(1) + ' months sooner' : 'Both plans finish at the same time') + ', and ' + (Math.abs(e) < 1 ? 'both cost the same.' : 'plan ' + (e < 0 ? 'A' : 'B') + ' costs ' + money(Math.abs(e), own) + ' less.'); }
    box.innerHTML = '<h3>Two plans side by side</h3><p class="sub">' + esc(say) + '</p><div class="table-wrap"><table class="data"><thead><tr><th></th><th>Plan A</th><th>Plan B</th></tr></thead><tbody>' + names.map(function (n, i) { return '<tr><td>' + n + '</td>' + c(P[0], i) + c(P[1], i) + '</tr>'; }).join('') + '<tr><td>Cost at completion</td>' + P.map(function (p) { return '<td>' + (p ? money(p.eac, own) : '') + '</td>'; }).join('') + '</tr></tbody></table></div><div class="btn-pair">' + P.map(function (p, i) { return p ? '<button type="button" data-load="' + 'AB'[i] + '">Go back to plan ' + 'AB'[i] + '</button>' : ''; }).join('') + '</div>';
  }

  /* ================= 2. Schedule: the sample network or a P6 file ================= */
  var CAUSES = ['Client', 'Contractor', 'Supplier', 'Weather'];
  function SC(delays, bare) { /* one shape for both sources; dates in milliseconds */
    if (XER) {
      var x = XER.run(delays || XD), acts = XER.acts.map(function (a) { var v = x.a[a.id]; return { id: a.id, code: a.code, name: a.name, ms: a.ms, state: a.state, pct: a.pct, s: v.s, f: v.f, bs: a.bs, bf: a.bf, tf: v.tf, crit: v.crit, add: v.add, on: a.on, tf0: a.tf }; });
      return { own: true, acts: acts, fin: x.fin, fin0: XER.fin0, dd: XER.dd, plan: null, moved: E.work(XER.fin0, x.fin, [1, 1, 1, 1, 1, 1, 1]), unit: 'calendar day' };
    }
    var f = E.forecast(S.dd * M, { pace: paceOf(), delays: delays || S.delays }), f0 = bare ? f : E.forecast(S.dd * M, { pace: paceOf() });
    return { net: f, fin: dEnd(f.fin), fin0: dEnd(f0.fin), dd: dEnd(S.dd * M), plan: dEnd(E.CONTRACT), moved: Math.round(f.fin - f0.fin), unit: 'working day', late: f.fin - E.CONTRACT, acts: E.ACTS.map(function (a) {
      var v = f.a[a.id], b = E.BASE[a.id]; return { id: a.id, code: a.id, name: a.name, disc: a.disc, ms: a.ms, state: v.state, pct: v.pct, s: E.ms(v.s, !a.ms), f: dEnd(v.f), bs: E.ms(b.s, !a.ms), bf: dEnd(b.f), tf: v.tf === null ? null : Math.round(v.tf), crit: v.crit, add: v.add, tf0: f0.a[a.id].tf };
    }) };
  }
  var curD = function () { return XER ? XD : S.delays; }, selId = function () { return XER ? XACT : S.act; }, range = null;
  var filt = function () { return XER ? S.xsf : S.sf; };
  function scDraw() {
    var c = SC(), D = curD(), open = c.acts.filter(function (a) { return a.state !== 'done'; }), crit = open.filter(function (a) { return a.crit && !a.ms; }), nearC = open.filter(function (a) { return !a.crit && !a.ms && a.tf !== null && a.tf <= 12; }), done = c.acts.filter(function (a) { return a.state === 'done'; }).length;
    var add = Object.keys(D).reduce(function (n, k) { var a = c.acts.filter(function (z) { return z.id === k; })[0]; return n + (a && a.state !== 'done' ? D[k] : 0); }, 0), cd = c.own ? 0 : Math.round(c.late);
    var driver = crit.slice().sort(function (a, b) { return a.s - b.s; })[0];
    $('#scSay').innerHTML = !open.length ? 'Every activity is finished.' : (c.own ? esc(XER.name) + ' finishes on ' : 'Handover is forecast for ') + '<b>' + long(c.fin) + '</b>' + (c.own ? '' : cd ? ', ' + plural(Math.abs(cd), 'working day') + (cd > 0 ? ' after' : ' before') + ' the contract date' : ', on the contract date') + '. ' + (driver ? 'The critical path starts with ' + esc(driver.name) + '.' : 'No open activity is critical.');
    set('kS1', short(c.fin), c.own ? 'Latest finish in the file' : 'Contract ' + short(c.plan));
    var lowF = c.own ? Math.min.apply(null, [999].concat(open.map(function (a) { return a.tf === null ? 999 : a.tf; }))) : 0; $('#kS2').parentNode.firstElementChild.textContent = c.own ? 'Lowest float' : 'Against plan';
    if (c.own) set('kS2', lowF === 999 ? 'n/a' : Math.round(lowF) + ' d', lowF < 0 ? 'behind a date in the file' : 'working days'); else set('kS2', cd ? sgn(cd, 0) + ' d' : 'On plan', 'working days');
    set('kS3', crit.length, 'of ' + open.length + ' still open'); set('kS4', nearC.length, 'with 12 days of float or less'); set('kS5', done, 'of ' + c.acts.length); set('kS6', add ? add + ' d' : 'None', add ? 'handover moves ' + plural(c.moved, 'day') : 'try one below');
    $('#tryIt').hidden = c.own; if (!c.own) $('#tryIt').innerHTML = '<span class="lbl">Try it:</span>' + TRY.map(function (x, i) { var st = c.net.a[x[1]].state; return '<button type="button" class="chipb keep" data-try="' + i + '" aria-pressed="' + (S.delays[x[1]] === x[2]) + '"' + (st === 'done' ? ' disabled' : '') + '>' + x[0] + '</button>'; }).join('');
    $$('#scF button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === filt()); });
    ganttDraw(c); panelDraw(c); tiaDraw(c); $('#riskB').hidden = c.own || !open.length; if (!$('#riskB').hidden) riskDraw(c);
    var xb = $('#xerBar'); xb.hidden = !c.own; $('#xerOpen').textContent = c.own ? 'Open another P6 file' : 'Open your P6 file';
    if (c.own) xb.innerHTML = '<p><b>' + esc(XER.name) + '</b>, data date ' + (XER.dd ? long(XER.dd) : 'not in the file') + '. The file was read on this device and was not uploaded. Dates and float come from the file. Added delays are passed along its links; holidays are not included, so confirm in P6.</p>' + (XER.projects.length > 1 ? '<label>Project <select id="xerP">' + XER.projects.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === XER.pid ? ' selected' : '') + '>' + esc(p.name) + ' (' + p.count + ')</option>'; }).join('') + '</select></label>' : '') + '<button type="button" id="xerClose">Back to the sample project</button>';
  }
  var TRY = [['Switchgear 3 weeks late', 'P2020', 18, 'Supplier'], ['Cooling units 5 weeks slower', 'A4010', 30, 'Contractor'], ['Client changes the lighting, 24 days', 'A5030', 24, 'Client']];
  function rowsFor(c) { var q = S.sq.toLowerCase(), m = filt(); return c.acts.filter(function (a) { return (m === 'all' || (a.state !== 'done' && (m === 'open' || a.crit))) && (!q || (a.code + ' ' + a.name).toLowerCase().indexOf(q) >= 0); }).sort(c.own ? function (a, b) { return a.s - b.s || a.f - b.f; } : function () { return 0; }); }
  function ganttDraw(c) {
    var rows = rowsFor(c), cut = rows.slice(0, c.own ? S.more : 999), lo = 1e15, hi = 0; rows.forEach(function (a) { lo = Math.min(lo, a.s, a.bs || a.s); hi = Math.max(hi, a.f, a.bf || a.f); }); if (!rows.length) { lo = c.dd; hi = c.fin; }
    if (!range) range = { lo: lo - 6 * DAY, hi: Math.max(hi, c.own ? 0 : E.ms(560)) + 12 * DAY }; else if (!drag) range = { lo: lo - 6 * DAY, hi: Math.max(hi, c.own ? 0 : E.ms(560)) + 12 * DAY };
    var x = function (m) { return (m - range.lo) / (range.hi - range.lo) * 100; }, months = (range.hi - range.lo) / DAY / 30.4, wide = $('#gantt').clientWidth > 700, step = Math.max(1, Math.ceil(months / (wide ? 11 : 6))), ax = '', d = new Date(range.lo), y = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, i = 0;
    for (;; i++, mo++) { var z = Date.UTC(y, mo, 1); if (z > range.hi) break; if (i % step === 0 && x(z) < 95) ax += '<span style="left:' + x(z).toFixed(2) + '%">' + E.fmt(z).slice(3, 6) + (new Date(z).getUTCMonth() === 0 || i === 0 ? ' ' + E.fmt(z).slice(9) : '') + '</span>'; }
    var body = cut.map(function (a) {
      var l0 = x(a.s), r0 = x(a.f + (a.ms ? 0 : DAY)), sel = a.id === selId(), pc = a.state === 'done' ? 100 : a.pct * 100, bar;
      if (a.ms) bar = '<i class="ms' + (a.crit ? ' crit' : '') + '" style="left:' + r0.toFixed(2) + '%"></i>';
      else { var split = a.state === 'done' ? r0 : a.state === 'open' ? l0 : c.dd ? clamp(x(c.dd + DAY), l0, r0) : l0 + (r0 - l0) * pc / 100; bar = (split > l0 ? '<i class="dn" style="left:' + l0.toFixed(2) + '%;width:' + (split - l0).toFixed(2) + '%"></i>' : '') + (a.state === 'done' ? '' : '<i class="rm' + (a.crit ? ' crit' : '') + '" data-drag="' + esc(a.id) + '" style="left:' + split.toFixed(2) + '%;width:' + Math.max(0.6, r0 - split).toFixed(2) + '%"></i>'); }
      return '<div class="gr' + (sel ? ' sel' : '') + '" data-id="' + esc(a.id) + '"><button type="button" class="gn" aria-pressed="' + sel + '"><b>' + esc(a.name) + '</b><span>' + esc(a.code) + ', ' + (a.state === 'done' ? 'finished ' + short(a.f) : (a.ms ? '' : 'to ') + short(a.f) + ', ' + (a.tf === null ? 'no float given' : a.crit ? 'critical' + (a.tf < 0 ? ', float ' + Math.round(a.tf) : '') : 'float ' + Math.round(a.tf) + ' d')) + (a.add ? ', +' + a.add + ' d added' : '') + '</span></button><div class="gt">' + (a.bs && a.bf ? '<i class="bl" style="left:' + x(a.bs).toFixed(2) + '%;width:' + Math.max(0.3, x(a.bf + (a.ms ? 0 : DAY)) - x(a.bs)).toFixed(2) + '%"></i>' : '') + bar + '</div></div>';
    }).join('');
    var g = $('#gantt'); g.style.setProperty('--dd', x((c.dd || 0) + DAY).toFixed(2) + '%'); g.style.setProperty('--ct', x((c.plan || 0) + DAY).toFixed(2) + '%'); g.classList.toggle('no-ct', !c.plan); g.classList.toggle('no-dd', !c.dd);
    g.innerHTML = '<div class="gh"><span class="gk"><i></i>Data date' + (c.plan ? '<i class="c"></i>Contract date' : '') + '</span><div class="gt">' + ax + '</div></div>' + (body || '<p class="sub" style="padding:18px 0">No activity matches. Clear the search or choose All.</p>');
    $('#scMore').innerHTML = rows.length > cut.length ? cut.length + ' of ' + rows.length + ' activities shown. <button type="button" class="linkb" id="moreB">Show 100 more</button>' : '';
  }
  function panelDraw(c) {
    var a = c.acts.filter(function (z) { return z.id === selId(); })[0], box = $('#scPanel'), keepFocus = document.activeElement && document.activeElement.id === 'dly';
    if (!a) { box.innerHTML = '<h3>Selected activity</h3><p>Select an activity in the chart to see its dates and float, and to test a delay.</p>'; return; }
    var D = curD(), v = D[a.id] || 0, li = function (k, z) { return '<div><dt>' + k + '</dt><dd>' + z + '</dd></div>'; }, extra = '';
    if (!c.own) {
      var od = E.orders(c.net).filter(function (o) { return o.act === a.id || o.feed === a.id; }), is = E.issues(S.dd * M).filter(function (z) { return z.act === a.id && z.status !== 'Closed'; });
      extra = li('Budget', money(E.BY[a.id].bud)) + (od.length ? li('Orders', od.map(function (o) { return esc(o.item) + ', ' + o.status.toLowerCase(); }).join('<br>')) : '') + (is.length ? li('Constraint', is.map(function (z) { return esc(z.text) + ', ' + z.status.toLowerCase(); }).join('<br>')) : '');
    }
    var can = a.state !== 'done', one = null; if (can && v) { var without = Object.assign({}, D); delete without[a.id]; var w = SC(without, 1); one = c.own ? Math.round((c.fin - w.fin) / DAY) : Math.round(c.net.fin - w.net.fin); }
    if (!keepFocus || !$('#dly') || $('#dly').dataset.id !== a.id) {
      box.innerHTML = '<h3>' + esc(a.name) + '</h3><dl class="facts" id="pf"></dl>' + (can ? '<div class="ctl"><label for="dly">Delay <b id="dlyv"></b></label><input type="range" class="rng" id="dly" data-id="' + esc(a.id) + '" min="0" max="120" step="1"><div class="links"><button type="button" data-set="6">1 week</button><button type="button" data-set="18">3 weeks</button><button type="button" data-set="0">No delay</button></div></div><div class="result"><b id="dR1"></b><span id="dR2"></span></div>' : '<p class="sub" style="margin:12px 0 0">Finished by the data date, so it can no longer be delayed.' + (c.own ? '' : ' Move the data date back to test it.') + '</p>');
    }
    $('#pf').innerHTML = li('Planned', a.bs && a.bf ? (a.ms ? '' : short(a.bs) + ' to ') + short(a.bf) : 'n/a') + li(can ? 'Forecast' : 'Actual', (a.ms ? '' : short(a.s) + ' to ') + short(a.f)) + li('Done', Math.round(a.pct * 100) + '%') + (can ? li('Float left', a.tf === null ? 'Not in the file' : a.crit ? (a.tf < 0 ? Math.round(a.tf) + ' days, critical' : 'None, critical') : plural(Math.round(a.tf), 'working day')) : '') + extra;
    if (can) { var s = $('#dly'); s.value = v; fill(s); $('#dlyv').textContent = v ? plural(v, 'working day') : 'None'; $('#dR1').textContent = v ? (one ? '+' + one + ' days' : 'No change') : short(c.fin); $('#dR2').textContent = v ? (one ? 'Handover moves by ' + plural(one, c.unit) + ', to ' + long(c.fin) + '.' : 'The float takes all of it. Handover stays on ' + long(c.fin) + '.') : 'Finish date now. Add a delay to see what it does.'; }
  }
  function tiaDraw(c) {
    var D = curD(), box = $('#tia'), ids = Object.keys(D).filter(function (k) { var a = c.acts.filter(function (z) { return z.id === k; })[0]; return a && a.state !== 'done'; }); box.hidden = !ids.length; if (!ids.length) return;
    if (box.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
    var run = {}, prev = SC({}, 1), by = {}, val = function (z) { return c.own ? z.fin / DAY : z.net.fin; }, rows = ids.map(function (k) { run[k] = D[k]; var n = SC(run, 1), mv = Math.max(0, Math.round(val(n) - val(prev))); prev = n; var a = c.acts.filter(function (z) { return z.id === k; })[0], cs = S.cause[k] || 'Contractor'; by[cs] = (by[cs] || 0) + mv;
      return '<tr><td>' + esc(a.name) + '</td><td class="num">' + D[k] + ' d</td><td class="num">' + mv + ' d</td><td><select data-cause="' + esc(k) + '" aria-label="Cause of the delay to ' + esc(a.name) + '">' + CAUSES.map(function (q) { return '<option' + (q === cs ? ' selected' : '') + '>' + q + '</option>'; }).join('') + '</select></td><td><button type="button" class="linkb" data-del="' + esc(k) + '">Remove</button></td></tr>'; });
    var tot = Object.keys(by).filter(function (k) { return by[k]; }).map(function (k) { return by[k] + ' ' + k.toLowerCase(); });
    box.innerHTML = '<h3>Delay view: before and after</h3><p class="sub">Delays are added one at a time, in the order listed, and the schedule is run again after each one.</p><div class="ba"><div><span>Before</span><b>' + short(c.fin0) + '</b></div><div><span>After</span><b>' + short(c.fin) + '</b></div><div><span>Handover moves</span><b>' + (c.moved > 0 ? plural(c.moved, c.unit) : 'No change') + '</b></div><div><span>By cause</span><b>' + (tot.length ? esc(tot.join(', ')) : 'Float took it all') + '</b></div></div><div class="table-wrap"><table class="data"><thead><tr><th>Activity</th><th class="num">Delay</th><th class="num">Handover moves</th><th>Cause</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div><p class="sub" style="margin-top:12px">This follows the idea of a time impact analysis. Extension of time also depends on the contract, the notices and the records.</p>';
  }
  var rk = {};
  function riskDraw(c) {
    var key = [S.dd, S.pace, JSON.stringify(S.delays), S.risk].join(); if (rk.key !== key) rk = { key: key, r: E.risk(S.dd * M, { pace: paceOf(), delays: S.delays }, S.risk, 1000) };
    var q = rk.r, lo = q.all[0], hi = q.all[q.all.length - 1], n = 24, w = Math.max(1, (hi - lo) / n), bins = every(n, function () { return 0; }); q.all.forEach(function (f) { bins[Math.min(n - 1, Math.floor((f - lo) / w))]++; });
    $$('#rkL button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.risk); });
    var mx = Math.max.apply(null, bins), top = Math.ceil(mx / 50) * 50; rk.bins = bins; rk.lo = lo; rk.w = w; rk.n = n;
    plot($('#cRK'), { h: innerWidth < 700 ? 230 : 270, mt: 40, x0: 0, x1: n, y0: 0, y1: top, yt: [0, top / 2, top], yf: function (z) { return String(Math.round(z)); }, xt: every(n, function (i) { return [i + 0.5, short(dEnd(lo + (i + 0.5) * w)).slice(0, -3)]; }), gap: 74 }, function (X, Y) {
      var g = bins.map(function (b, i) { return r(X(i) + 1, Y(b), X(i + 1) - X(i) - 2, Y(0) - Y(b), lo + (i + 0.5) * w <= q.p80 ? OR : MA); }).join(''), mk = function (f, s, y, a) { var x = X((f - lo) / w); return l(x, Y(0), x, y, MA, 2) + t(x + (a === 'end' ? -6 : 6), y + 11, s, a, MA, 650); };
      return g + mk(q.p50, 'P50', 4, 'end') + mk(q.p80, 'P80', 4, 'start');
    });
    var ch = Math.round(q.onTime * 100);
    $('#rkT').innerHTML = '<h3>' + (ch < 1 ? 'The contract date is out of reach' : ch > 99 ? 'The contract date is safe' : ch + '% chance of meeting the contract date') + '</h3><dl class="facts"><div><dt>Contract date</dt><dd>' + long(dEnd(E.CONTRACT)) + '</dd></div><div><dt>Forecast</dt><dd>' + long(c.fin) + '</dd></div><div><dt>P50, half of the runs finish by</dt><dd>' + long(dEnd(q.p50)) + '</dd></div><div><dt>P80, a safe date to promise</dt><dd>' + long(dEnd(q.p80)) + '</dd></div></dl><p class="sub" style="margin-top:14px">Delays spread to one side, because work rarely finishes much earlier than planned. That is why P50 falls after the forecast.</p>';
  }
  var paint = 0; function setDelay(id, v, cause) { var D = curD(); v = clamp(Math.round(v), 0, 120); if (v) D[id] = v; else delete D[id]; if (cause) S.cause[id] = cause; if (!v) delete S.cause[id]; if (paint) return; paint = requestAnimationFrame(function () { paint = 0; draw(); save(); }); }
  var drag = null;

  /* ================= 3. Progress and manpower ================= */
  var TR = [['civil', 'Civil', MA], ['mech', 'Mechanical', BU], ['elec', 'Electrical', OR], ['finish', 'Finishes', LI]];
  function pgDraw() {
    var f = net(), i = S.dd - 1, C = E.crews(f), n = C.civil.length, plan = NETA.pv, act = NETA.ev, crew = function (j) { return TR.reduce(function (a, x) { return a + (S.on[x[0]] ? C[x[0]][j] : 0); }, 0); };
    var tot = every(n, crew), R0 = function (z) { return Math.round(z); }, over = tot.filter(function (x) { return R0(x) > S.cap; }).length, peak = Math.max.apply(null, tot), pw = tot.indexOf(peak), P = plan[Math.min(i, 17)], v = act[i] - P, PI = every(NET, E.productivity), pi = PI[i];
    var sc = $('#pgCap'); sc.value = S.cap; fill(sc); $('#pgCapv').textContent = S.cap + ' people'; var allOn = TR.every(function (x) { return S.on[x[0]]; });
    $('#pgSay').innerHTML = 'In ' + E.monthName(i) + ', ' + R0(tot[i]) + ' people ' + (allOn ? '' : 'in the selected trades ') + 'are on site and the job is <b>' + (Math.abs(v) < 0.05 ? 'on plan' : Math.abs(v).toFixed(1) + ' points ' + (v < 0 ? 'behind' : 'ahead of') + ' plan') + '</b>. The crew ' + (pw > i ? 'will peak' : 'peaked') + ' at ' + R0(peak) + ' in ' + E.monthName(pw) + (over ? ', and ' + plural(over, 'month') + (over === 1 ? ' goes' : ' go') + ' over site capacity.' : ', within site capacity.');
    $('#trades').innerHTML = TR.map(function (x) { return '<button type="button" class="chipb" data-t="' + x[0] + '" aria-pressed="' + !!S.on[x[0]] + '"><i style="background:' + x[2] + '"></i>' + esc(x[1]) + '</button>'; }).join('');
    $('#mixH').textContent = E.monthName(i) + ' crew'; var mxT = 1; TR.forEach(function (x) { C[x[0]].forEach(function (z) { mxT = Math.max(mxT, z); }); });
    $('#mix').innerHTML = TR.map(function (x) { var z = C[x[0]][i]; return '<div class="mixr" style="opacity:' + (S.on[x[0]] ? 1 : .35) + '"><span>' + esc(x[1]) + '</span><span style="height:18px;width:' + z / mxT * 100 + '%;background:' + x[2] + ';border:1px solid ' + MA + ';transition:width .4s"></span><b>' + R0(z) + '</b></div>'; }).join('');
    $('#pgR1').textContent = Math.abs(S.cap - R0(tot[i])); $('#pgR2').textContent = S.cap >= R0(tot[i]) ? 'more people could be on site this month before you reach capacity.' : 'people over capacity this month. Level the crew or open a second work front.';
    var to = { dd: S.dd, cap: S.cap, a: act[i], v: v, c: tot[i], p: pi || 0, n: n }; TR.forEach(function (x) { for (var j = 0; j < 30; j++) to[x[0] + j] = S.on[x[0]] && j < n ? C[x[0]][j] : 0; });
    tween('pg', to, function (z) {
      set('kP1', z.a.toFixed(1) + '%', 'Plan ' + P.toFixed(0) + '%'); set('kP2', sgn(z.v), 'points'); set('kP3', Math.round(z.c), 'Peak ' + R0(peak) + ', ' + E.monthName(pw)); set('kP4', Math.round(z.c / z.cap * 100) + '%', 'of ' + S.cap); set('kP5', pi ? z.p.toFixed(2) : 'n/a', pi ? pi >= 0.995 ? 'At or above norm' : 'Below norm' : 'No site work'); set('kP6', over, 'of ' + n);
      var xt = every(n, function (q) { return [q + 1, E.monthName(q).slice(0, 3)]; }), xo = { x0: 0.4, x1: n + 0.6, xt: xt, gap: 34 }, top = Math.max(200, Math.ceil(peak * 1.12 / 40) * 40);
      plot($('#cMP'), Object.assign({ h: innerWidth < 700 ? 300 : 400, y0: 0, y1: top, yt: every(Math.floor(top / 40) + 1, function (q) { return q * 40; }), yf: String }, xo), function (X, Y, W, H, mm) {
        var bw = (X(2) - X(1)) * 0.76, g = '';
        for (var q = 0; q < n; q++) { var y = 0, sel = q === i; g += '<g opacity="' + (q <= i ? 1 : 0.42) + '">'; TR.forEach(function (x) { var h = z[x[0] + q]; if (h > 0.4) g += r(X(q + 1) - bw / 2, Y(y + h) + 1, bw, Y(y) - Y(y + h) - 2, x[2], x[2] === LI); y += h; }); g += '</g>'; if (sel) g += r(X(q + 1) - bw / 2, Y(0) + 3, bw, 6, OR) + t(X(q + 1), Y(y) - 7, String(Math.round(y)), 'middle', MA, 700); }
        return g + l(mm.l, Y(z.cap), W - mm.r, Y(z.cap), MA, 3) + t(mm.l + 4, Y(z.cap) - 8, 'Site capacity ' + Math.round(z.cap), 'start', MA, 650);
      });
      var sm = innerWidth < 700 ? 230 : 270;
      plot($('#cPG'), Object.assign({ h: sm, y0: 0, y1: 100, yt: [0, 50, 100], yf: function (q) { return q + '%'; } }, xo), function (X, Y) {
        var a = plan.map(function (q, j) { return [X(j + 1), Y(q)]; }), b = act.slice(0, S.dd).map(function (q, j) { return [X(j + 1), Y(q)]; }), fc = [[X(S.dd), Y(act[i])]]; for (var j = S.dd + 1; j <= n; j++) fc.push([X(j), Y(f.at(j * M) / E.BAC * 100)]);
        return l(X(z.dd), Y(0), X(z.dd), Y(100), MA, 2) + poly(a, MA, 3) + poly(fc, OR, 5, '1 9') + poly(b, OR, 6) + '<circle cx="' + X(S.dd) + '" cy="' + Y(act[i]) + '" r="8" fill="' + OR + '" stroke="' + MA + '" stroke-width="2.5"/>';
      });
      plot($('#cPI'), Object.assign({ h: sm, y0: 0.8, y1: 1.1, zero: 1, yt: [0.8, 0.9, 1, 1.1], yf: function (q) { return q.toFixed(2); } }, xo), function (X, Y) {
        return l(X(z.dd), Y(0.8), X(z.dd), Y(1.1), MA, 2) + PI.slice(0, S.dd).map(function (q, j) { return q ? l(X(j + 1), Y(1), X(j + 1), Y(q), q >= 0.995 ? OR : MA, 6) + '<circle cx="' + X(j + 1) + '" cy="' + Y(q) + '" r="' + (j === i ? 9 : 6) + '" fill="' + (q >= 0.995 ? OR : MA) + '" stroke="' + MA + '" stroke-width="2"/>' : ''; }).join('');
      });
    });
    $('#tPG tbody').innerHTML = every(n, function (j) { var h = j <= i, p = plan[Math.min(j, 17)], c = function (x) { return '<td class="num">' + x + '</td>'; }; return '<tr class="' + (j < NET ? 'pick' : '') + (j === i ? ' sel' : h ? '' : ' later') + '" data-i="' + (j + 1) + '"><td>' + (j < NET ? '<button type="button" class="cellb">' + E.monthName(j) + '</button>' : E.monthName(j)) + '</td>' + c(p.toFixed(1)) + c(h ? act[j].toFixed(1) : '') + c(h ? sgn(act[j] - p) : '') + c(R0(tot[j]) + (R0(tot[j]) > S.cap ? ' (over)' : '') + (h ? '' : ' forecast')) + c(h && PI[j] ? PI[j].toFixed(2) : '') + '</tr>'; }).join('');
  }

  /* ================= 4. Cost and procurement ================= */
  function pill(p) { return '<span class="pill ' + p[0] + '">' + esc(p[1]) + '</span>'; }
  var PO_P = { Delivered: 'ok', 'In transit': 'warn', Ordered: 'info', 'Not ordered': 'info' }, PO_R = { Delivered: 0, 'In transit': 1, Ordered: 2, 'Not ordered': 3 };
  function heads(tbl, cols, sort) {
    $('thead tr', tbl).innerHTML = cols.map(function (c, i) { return '<th' + (c[1] ? ' class="num"' : '') + (sort[0] === i ? ' aria-sort="' + (sort[1] > 0 ? 'ascending' : 'descending') + '"' : '') + '><button type="button" data-c="' + i + '">' + esc(c[0]) + '</button></th>'; }).join('');
  }
  function scoped() { return E.orders(net()).filter(function (o) { return !S.wbs || o.disc === S.wbs; }); }
  var poIs = function (o) { return S.po === 'All' || (S.po === 'Overdue' ? o.late > 0 : o.status === S.po); };
  function poRows() {
    var q = S.q.toLowerCase(), k = ['id', 'item', 'disc', 'qty', 'due', 'date', 'status'][S.poS[0]], g = function (o) { return k === 'qty' ? parseFloat(o.qty.replace(/,/g, '')) : k === 'status' ? PO_R[o.status] : o[k]; };
    return scoped().filter(function (o) { return poIs(o) && (!q || (o.id + ' ' + o.item).toLowerCase().indexOf(q) >= 0); }).sort(function (x, y) { var p = g(x), z = g(y); return (p < z ? -1 : p > z ? 1 : 0) * S.poS[1]; });
  }
  function ctDraw() {
    var C = E.costs(S.dd * M), sum = function (k) { return C.reduce(function (x, y) { return x + y[k]; }, 0); }, one = C.filter(function (c) { return c.disc === S.wbs; })[0];
    var b = one ? one.bud : sum('bud'), c = one ? one.com : sum('com'), a = one ? one.act : sum('act');
    var key = { b: function (x) { return -x.bud; }, p: function (x) { return -x.act / x.bud; }, r: function (x) { return -(x.bud - x.act); } }[S.sort], rank = {}; C.slice().sort(function (x, y) { return key(x) - key(y); }).forEach(function (x, n) { rank[x.disc] = n; });
    var box = $('#wbs'); if (!box.children.length) box.innerHTML = C.map(function (x) { return '<button type="button" data-w="' + esc(x.disc) + '"><span class="n">' + esc(x.disc) + '</span><span class="t"><i class="c"></i><i class="a"></i><i class="b"></i></span><span class="v"></span></button>'; }).join('');
    box.style.height = C.length * 56 + 'px'; var mx = Math.max.apply(null, C.map(function (x) { return Math.max(x.bud, x.act); }));
    $$('button', box).forEach(function (el, i) {
      var x = C[i], f = S.unit === 'pct' ? 100 / Math.max(x.bud, x.act) : 100 / mx; el.style.transform = 'translateY(' + rank[x.disc] * 56 + 'px)'; el.setAttribute('aria-pressed', S.wbs === x.disc);
      $('.b', el).style.width = x.bud * f + '%'; $('.c', el).style.width = x.com * f + '%'; $('.a', el).style.width = x.act * f + '%';
      $('.v', el).innerHTML = S.unit === 'pct' ? (x.act / x.bud * 100).toFixed(0) + '%<em> spent</em>' : money(x.act) + '<em> of ' + money(x.bud) + '</em>';
      el.setAttribute('aria-label', x.disc + ': budget ' + money(x.bud) + ', committed ' + money(x.com) + ', spent ' + money(x.act));
    });
    var sc = scoped(), open = sc.filter(function (o) { return o.status !== 'Delivered'; }), od = sc.filter(function (o) { return o.late > 0; });
    $('#ctSay').innerHTML = (one ? esc(S.wbs) + ' has' : 'The project has') + ' spent ' + (a / b * 100).toFixed(0) + '% of its ' + money(b) + ' budget and committed ' + (c / b * 100).toFixed(0) + '%. ' + (sc.length ? open.length ? 'On ' + long(dEnd(S.dd * M)) + ', <b>' + (od.length ? od.length + (od.length === 1 ? ' order is' : ' orders are') + ' overdue' : 'no order is overdue') + '</b> out of ' + open.length + ' still open.' : 'Every order has been delivered.' : 'It has no purchase orders in this sample.');
    tween('ct', { b: b, c: c, a: a }, function (z) { set('kC1', money(z.b), S.wbs || plural(C.length, 'discipline')); set('kC2', money(z.c), (c / b * 100).toFixed(0) + '% of budget'); set('kC3', money(z.a), (a / b * 100).toFixed(0) + '% of budget'); set('kC4', money(z.b - z.c), 'budget still free'); });
    set('kC5', open.length, 'of ' + sc.length); set('kC6', od.length, 'at the data date');
    [['#ctSort', S.sort], ['#ctUnit', S.unit], ['#cfMode', S.cf]].forEach(function (p) { $$(p[0] + ' button').forEach(function (e) { e.setAttribute('aria-pressed', e.dataset.v === p[1]); }); });
    $('#cfSub').textContent = 'Whole project, ' + S.cur + ' thousands. Actual stops at the data date.';
    var cum = S.cf === 'cum', to = { dd: S.dd }, CF = cash(); CF.p.forEach(function (v, i) { to['p' + i] = v; to['q' + i] = CF.q[i]; }); to.top = cum ? 4800 : 480;
    tween('cf' + S.cur, to, function (z) {
      var R = RATE[S.cur];
      plot($('#cCF'), { h: innerWidth < 700 ? 290 : 380, ml: 62, x0: 0.4, x1: NET + 0.6, y0: 0, y1: z.top, yt: [0, .25, .5, .75, 1].map(function (f) { return f * z.top; }), yf: function (v) { return Math.round(v * R).toLocaleString('en-US'); }, xt: every(NET, function (i) { return [i + 1, E.monthName(i).slice(0, 3)]; }), gap: 34 }, function (X, Y) {
        var g = l(X(z.dd), Y(0), X(z.dd), Y(z.top), MA, 2);
        if (cum) return g + poly(every(NET, function (i) { return [X(i + 1), Y(z['p' + i])]; }), MA, 3) + poly(every(S.dd, function (i) { return [X(i + 1), Y(z['q' + i])]; }), OR, 6);
        var bw = (X(2) - X(1)) * 0.38; return every(NET, function (i) { return r(X(i + 1) - bw - 1, Y(z['p' + i]), bw, Y(0) - Y(z['p' + i]), MA) + (i < S.dd ? r(X(i + 1) + 1, Y(z['q' + i]), bw, Y(0) - Y(z['q' + i]), OR) : ''); }).join('');
      });
    });
    poDraw(); dlDraw();
  }
  function cash() { var k = E.BAC / 100, p = every(NET, function (i) { return NETA.pv[Math.min(i, 17)] * k; }), q = NETA.ac.map(function (v) { return v * k; }), d = function (x) { return S.cf === 'cum' ? x : x.map(function (v, i) { return v - (i ? x[i - 1] : 0); }); }; return { p: d(p), q: d(q) }; }
  function poDraw() {
    var sc = scoped();
    $('#poSt').innerHTML = ['All', 'Delivered', 'In transit', 'Ordered', 'Not ordered', 'Overdue'].map(function (s) { return '<button type="button" data-v="' + s + '" aria-pressed="' + (S.po === s) + '">' + s + ' ' + sc.filter(function (o) { return s === 'All' || (s === 'Overdue' ? o.late > 0 : o.status === s); }).length + '</button>'; }).join(''); if ($('#poQ').value !== S.q) $('#poQ').value = S.q;
    heads($('#tPO'), [['PO'], ['Material'], ['Discipline'], ['Quantity', 1], ['Needed'], ['Expected'], ['Status']], S.poS);
    var rows = poRows();
    $('#tPO tbody').innerHTML = rows.length ? rows.map(function (o) { return '<tr class="pick" data-go="' + (o.feed || o.act) + '"><td><button type="button" class="cellb">' + o.id + '</button></td><td>' + esc(o.item) + '</td><td>' + esc(o.disc) + '</td><td class="num">' + esc(o.qty) + '</td><td>' + short(dEnd(o.due)) + '</td><td>' + (o.status === 'Delivered' ? 'Arrived ' + short(dEnd(o.date)) : o.late ? 'Not confirmed' : short(dEnd(o.date))) + '</td><td>' + pill([PO_P[o.status], o.status]) + (o.late ? ' <b style="color:' + MA + '">' + plural(Math.round(o.late), 'day') + ' overdue</b>' : o.status !== 'Delivered' && o.date > o.due + 1 ? ' <b style="color:' + MA + '">' + plural(Math.round(o.date - o.due), 'day') + ' late</b>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7">No order matches. Clear the search or choose All.</td></tr>';
  }
  /* The shade follows urgency: impact first, then how far the constraint is from closed */
  var IMP = ['Critical', 'High', 'Medium', 'Low'], STA = ['Open', 'Being solved', 'Closed'], SHADE = { Critical: ['s5', 's4'], High: ['s4', 's3'], Medium: ['s3', 's2'], Low: ['s2', 's1'] };
  function dlDraw() {
    var L = E.issues(S.dd * M), g = '<span></span>' + STA.map(function (s) { return '<span class="h">' + s + '</span>'; }).join('');
    IMP.forEach(function (i) { g += '<span>' + i + '</span>'; STA.forEach(function (s, j) { var n = L.filter(function (d) { return d.imp === i && d.status === s; }).length, k = i + '/' + s; g += '<button type="button" class="' + (n ? j < 2 ? SHADE[i][j] : 's0' : '') + '" data-k="' + k + '"' + (n ? '' : ' disabled') + ' aria-pressed="' + (S.cell === k) + '" aria-label="' + i + ' impact, ' + s.toLowerCase() + ': ' + n + '">' + n + '</button>'; }); });
    $('#mx').innerHTML = g; var c = S.cell.split('/'), rows = L.filter(function (d) { return !S.cell || (d.imp === c[0] && d.status === c[1]); });
    $('#dlNote').textContent = !L.length ? 'No constraint raised yet at this data date.' : S.cell ? rows.length + ' of ' + L.length + ' shown: ' + c[0].toLowerCase() + ' impact, ' + (c[1] || '').toLowerCase() + '. Select the square again to clear.' : plural(L.length, 'constraint') + ' raised by the data date.';
    $('#tDL thead tr').innerHTML = '<th>Ref</th><th>Constraint</th><th>Impact</th><th>Status</th>';
    $('#tDL tbody').innerHTML = rows.map(function (d) { return '<tr class="pick" data-go="' + d.act + '"><td><button type="button" class="cellb">' + d.id + '</button></td><td>' + esc(d.text) + '</td><td>' + d.imp + '</td><td>' + pill([d.status === 'Open' ? 'bad' : d.status === 'Closed' ? 'ok' : 'warn', d.status]) + '</td></tr>'; }).join('');
  }

  /* ================= 5. Portfolio ================= */
  var emp = function (p) { return p.employer.split(',')[0]; };
  function pfDraw() {
    var all = PORTFOLIO, rows = all.filter(function (p) { return S.emp === 'All' || emp(p) === S.emp; }), val = rows.filter(function (p) { return p.value != null; }).sort(function (a, b) { return b.value - a.value; }), sum = val.reduce(function (a, p) { return a + p.value; }, 0), liveN = rows.filter(function (p) { return p.status[0] === 'ok'; }).length;
    var big = val[0], D = function (v) { return v < 1 ? '$' + Math.round(v * 1000) + 'k' : '$' + v.toFixed(1) + 'M'; };
    if (S.sel && !rows.some(function (p) { return p.name === S.sel; })) S.sel = '';
    var emps = ['All']; all.forEach(function (p) { if (emps.indexOf(emp(p)) < 0) emps.push(emp(p)); }); if (emps.indexOf(S.emp) < 0) { S.emp = 'All'; return pfDraw(); }
    $('#pfSay').innerHTML = (S.emp === 'All' ? 'I have planned and controlled' : 'With ' + esc(S.emp) + ' I ' + (liveN ? 'plan and control' : 'planned and controlled')) + ' <b>' + rows.length + (rows.length === 1 ? ' project' : ' projects') + '</b>' + (sum ? ' with ' + D(sum) + ' in published contract value' : '') + (S.emp === 'All' ? ', across ' + (emps.length - 1) + ' employers. ' + liveN + ' are live now.' : '.');
    tween('pf', { s: sum }, function (z) { set('kF1', sum ? '$' + z.s.toFixed(1) + 'M' : 'Not published', val.length + ' of ' + rows.length + ' projects'); });
    set('kF2', rows.length, S.emp === 'All' ? emps.length - 1 + ' employers' : S.emp); set('kF3', liveN, liveN ? 'At MCSC Bahrain' : 'Past role'); set('kF4', big ? D(big.value) : 'n/a', big ? big.name : '');
    $('#emps').innerHTML = emps.map(function (e) { return '<button type="button" class="chipb keep" data-e="' + esc(e) + '" aria-pressed="' + (S.emp === e) + '">' + esc(e) + ' ' + (e === 'All' ? all.length : all.filter(function (p) { return emp(p) === e; }).length) + '</button>'; }).join('');
    $('#vals').innerHTML = val.length ? val.map(function (p) { return '<button type="button" data-p="' + esc(p.name) + '" aria-pressed="' + (S.sel === p.name) + '"><span class="n">' + esc(p.name) + '</span><span class="v">' + D(p.value) + '</span><span class="t"><i style="width:' + Math.max(0.4, p.value / big.value * 100) + '%"></i></span></button>'; }).join('') : '<p class="sub">No contract value is published for these projects.</p>';
    var d = all.filter(function (p) { return p.name === S.sel; })[0];
    $('#pfDetail').innerHTML = d ? '<b>' + esc(d.name) + '</b><span>' + esc(d.employer) + '</span><span>' + esc(d.orig === 'Not published' ? 'Value not published' : d.orig) + '</span><span>' + esc(d.period) + '</span>' + (LINKS[d.name] ? '<a class="card-link" style="margin:0" href="' + LINKS[d.name] + '">Open the project</a>' : '') : '<span>Select a bar or a row to see the project.</span>';
    var k = [function (p) { return p.name; }, function (p) { return p.employer; }, function (p) { return p.orig; }, function (p) { return p.value == null ? -1 : p.value; }, function (p) { return p.period; }, function (p) { return p.status[1]; }][S.pfS[0]];
    heads($('#tPF'), [['Project'], ['Employer and client'], ['Contract value'], ['USD', 1], ['Period'], ['Status']], S.pfS);
    $('#tPF tbody').innerHTML = rows.slice().sort(function (a, b) { var p = k(a), z = k(b); return (p < z ? -1 : p > z ? 1 : 0) * S.pfS[1]; }).map(function (p) { return '<tr class="pick' + (p.name === S.sel ? ' sel' : '') + '" data-p="' + esc(p.name) + '"><td><button type="button" class="cellb">' + esc(p.name) + '</button></td><td>' + esc(p.employer) + '</td><td>' + esc(p.orig) + '</td><td class="num">' + (p.value == null ? '' : D(p.value)) + '</td><td style="padding-left:14px">' + esc(p.period) + '</td><td>' + pill(p.status) + '</td></tr>'; }).join('');
  }

  /* ================= Tabs, tools and wiring ================= */
  var DRAW = { evm: evmDraw, schedule: scDraw, progress: pgDraw, cost: ctDraw, portfolio: pfDraw };
  function draw() { stripDraw(); DRAW[S.tab](); }
  function open(tab, user) {
    if (user && tab !== S.tab) stopPlay();
    S.tab = tab; $$('.dtabs button').forEach(function (b) { var on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && user) b.scrollIntoView({ block: 'nearest', inline: 'center' }); $('#v-' + b.dataset.tab).hidden = !on; });
    draw(); save();
    if (user) { var top = $('#board').getBoundingClientRect().top + scrollY - $('.dtabs').offsetHeight - 68; if (scrollY > top) scrollTo({ top: top, behavior: 'instant' }); track('dashboard_tab', { tab: tab }); }
  }
  function go(id) { S.act = id; S.sf = 'all'; S.sq = ''; $('#scQ').value = ''; if (XER) closeXer(true); open('schedule', true); var g = $('#gantt .sel .gn'); if (g) { g.focus({ preventScroll: true }); $('#scPanel').scrollIntoView({ block: 'nearest' }); g.scrollIntoView({ block: 'center' }); } }
  $$('.dtabs button').forEach(function (b, i, a) {
    b.addEventListener('click', function () { open(b.dataset.tab, true); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); var n = a[(i + d + a.length) % a.length]; open(n.dataset.tab, true); n.focus(); } });
  });
  var on = function (sel, ev, fn) { $(sel).addEventListener(ev, fn); };
  var stopPlay = player($('#ddPlay'), $('#dd'), setDD);
  on('#dd', 'input', function (e) { setDD(+e.target.value); });
  on('#reset', 'click', function () { S.pace = S.cost = 'trend'; S.delays = {}; S.cause = {}; draw(); save(); $('#dd').focus({ preventScroll: true }); toast('Back to the current trend'); });
  on('#cur', 'change', function (e) { S.cur = e.target.value; draw(); save(); });
  on('#evPace', 'input', function (e) { S.pace = +e.target.value; draw(); save(); });
  on('#evCost', 'input', function (e) { S.cost = +e.target.value; draw(); save(); });
  on('#evPreset', 'click', function (e) { var p = e.target.dataset.p; if (p) { S.pace = p === 'trend' ? p : +p; draw(); save(); } });
  on('#evCostT', 'click', function () { S.cost = 'trend'; draw(); save(); });
  on('#evReal', 'change', function (e) { S.real = e.target.checked; draw(); save(); });
  on('#evK', 'click', function (e) { var d = e.target.closest('dl > div'), b = d && $('.whyb', d); if (b && !b.disabled) { S.why = S.why === b.dataset.n ? '' : b.dataset.n; evmDraw(); } });
  on('#v-evm', 'click', function (e) { var k = e.target.closest('[data-keep]'), l2 = e.target.closest('[data-load]'), g = e.target.closest('[data-go]'); if (k) keep(k.dataset.keep); if (l2) { var p = S.plans[l2.dataset.load]; S.pace = p.pace; S.cost = p.cost; if (p.own) OWN.dd = p.odd; else { S.dd = p.dd; S.delays = Object.assign({}, p.delays); S.cause = Object.assign({}, p.cause); } draw(); save(); } if (g) go(g.dataset.go); });
  ['#tEV', '#tPG'].forEach(function (q) { on(q, 'click', function (e) { var x = e.target.closest('tr.pick'), f = document.activeElement.classList.contains('cellb'); if (x) { setDD(+x.dataset.i); if (f) $(q + ' [data-i="' + x.dataset.i + '"] .cellb').focus({ preventScroll: true }); } }); });

  /* Schedule */
  on('#gantt', 'click', function (e) { var g = e.target.closest('.gr'); if (e.target.id === 'moreB' || !g || g.dataset.moved) return; pickAct(g.dataset.id, !!e.target.closest('.gn')); });
  function pickAct(id, focus) { if (XER) XACT = id; else S.act = id; scDraw(); save(); if (focus) $$('#gantt .gr').forEach(function (z) { if (z.dataset.id === id) $('.gn', z).focus({ preventScroll: true }); }); if (innerWidth <= 1040 && focus) $('#scPanel').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
  on('#gantt', 'pointerdown', function (e) {
    var d = e.target.closest('[data-drag]'); if (!d || e.button) return; e.preventDefault(); var id = d.dataset.drag, w = d.parentNode.clientWidth;
    drag = { id: id, x: e.clientX, was: curD()[id] || 0, day: (range.hi - range.lo) / DAY / w * (XER ? XER.by[id].on.reduce(function (a, b) { return a + b; }, 0) / 7 : 6 / 7) }; if (XER) XACT = id; else S.act = id;
    this.setPointerCapture(e.pointerId); this.classList.add('drag'); scDraw();
  });
  on('#gantt', 'pointermove', function (e) { if (drag) setDelay(drag.id, Math.min(120, drag.was + (e.clientX - drag.x) * drag.day)); });
  ['pointerup', 'pointercancel'].forEach(function (n) { on('#gantt', n, function () { if (!drag) return; drag = null; this.classList.remove('drag'); draw(); }); });
  on('#scPanel', 'input', function (e) { if (e.target.id === 'dly') setDelay(e.target.dataset.id, +e.target.value); });
  on('#scPanel', 'click', function (e) { var b = e.target.closest('[data-set]'); if (b) setDelay($('#dly').dataset.id, +b.dataset.set); });
  on('#tryIt', 'click', function (e) { var b = e.target.closest('[data-try]'); if (!b) return; var x = TRY[+b.dataset.try], had = S.delays[x[1]] === x[2]; S.act = x[1]; setDelay(x[1], had ? 0 : x[2], had ? '' : x[3]); });
  on('#tia', 'click', function (e) { var b = e.target.closest('[data-del]'); if (b) setDelay(b.dataset.del, 0); });
  on('#tia', 'change', function (e) { var k = e.target.dataset.cause; if (k) { S.cause[k] = e.target.value; e.target.blur(); scDraw(); save(); } });
  on('#scF', 'click', function (e) { var v = e.target.dataset.v; if (v) { if (XER) S.xsf = v; else S.sf = v; S.more = 60; scDraw(); save(); } });
  on('#scQ', 'input', function (e) { S.sq = e.target.value; S.more = 60; scDraw(); save(); });
  on('#scMore', 'click', function (e) { if (e.target.id === 'moreB') { S.more += 100; scDraw(); } });
  on('#rkL', 'click', function (e) { if (e.target.dataset.v) { S.risk = e.target.dataset.v; scDraw(); save(); } });
  live($('#cRK'), function (v) { var i = clamp(Math.floor(v), 0, rk.n - 1); return { x: i + 0.5, i: i }; }, function (i) { return '<b>' + short(dEnd(rk.lo + i * rk.w)) + ' to ' + short(dEnd(rk.lo + (i + 1) * rk.w)) + '</b>' + tipRow('Runs', rk.bins[i]); });

  /* A P6 file: read here in the browser, never sent anywhere */
  var XT = null;
  on('#xerOpen', 'click', function () { $('#xerFile').click(); });
  on('#xerFile', 'change', async function (e) {
    var f = e.target.files[0]; e.target.value = ''; if (!f) return; $('#xerErr').textContent = '';
    try { var buf = await f.arrayBuffer(), txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (x) { txt = new TextDecoder('windows-1252').decode(buf); }
      XT = window.PlanCheck.parseXER(txt); useXer(window.PlanCheck.listProjects(XT)[0].id); track('dashboard_xer'); } catch (x) { $('#xerErr').textContent = x.message || 'That file could not be read.'; }
  });
  function useXer(pid) { var x = E.fromXER(XT, pid); x.pid = pid; x.projects = window.PlanCheck.listProjects(XT); XER = x; XD = {}; S.xsf = x.acts.length > 150 ? 'crit' : 'all'; S.more = 60; S.sq = ''; $('#scQ').value = ''; range = null; var c = SC({}, 1).acts.filter(function (a) { return a.crit && !a.ms; }).sort(function (a, b) { return a.s - b.s; })[0]; XACT = c ? c.id : x.acts[0].id; draw(); }
  function closeXer(quiet) { XER = XT = null; XD = {}; range = null; if (!quiet) { S.sq = ''; $('#scQ').value = ''; draw(); } }
  on('#xerBar', 'click', function (e) { if (e.target.id === 'xerClose') closeXer(); });
  on('#xerBar', 'change', function (e) { if (e.target.id === 'xerP') try { useXer(e.target.value); } catch (x) { $('#xerErr').textContent = x.message; } });

  /* Progress, cost, portfolio */
  on('#pgCap', 'input', function (e) { S.cap = +e.target.value; pgDraw(); save(); });
  on('#trades', 'click', function (e) { var b = e.target.closest('button'); if (!b) return; var k = b.dataset.t; S.on[k] = S.on[k] ? 0 : 1; if (!TR.some(function (x) { return S.on[x[0]]; })) S.on[k] = 1; pgDraw(); save(); $('#trades [data-t=' + k + ']').focus(); });
  on('#wbs', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.wbs = S.wbs === b.dataset.w ? '' : b.dataset.w; ctDraw(); save(); } });
  [['#ctSort', 'sort'], ['#ctUnit', 'unit'], ['#cfMode', 'cf']].forEach(function (p) { on(p[0], 'click', function (e) { if (e.target.dataset.v) { S[p[1]] = e.target.dataset.v; ctDraw(); save(); } }); });
  on('#poSt', 'click', function (e) { var v = e.target.dataset.v; if (v) { S.po = v; poDraw(); save(); $('#poSt [data-v="' + v + '"]').focus(); } });
  on('#poQ', 'input', function (e) { S.q = e.target.value; poDraw(); save(); });
  on('#mx', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.cell = S.cell === b.dataset.k ? '' : b.dataset.k; dlDraw(); save(); $('#mx [data-k="' + b.dataset.k + '"]').focus(); } });
  on('#emps', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.emp = b.dataset.e; pfDraw(); save(); $('#emps [data-e="' + b.dataset.e + '"]').focus(); } });
  on('#vals', 'click', function (e) { var b = e.target.closest('button'); if (b) { var p = b.dataset.p; S.sel = S.sel === p ? '' : p; pfDraw(); save(); $$('#vals button').forEach(function (z) { if (z.dataset.p === p) z.focus(); }); } });
  [['#tPO', 'poS', poDraw], ['#tPF', 'pfS', pfDraw], ['#tDL', '', null]].forEach(function (p) {
    on(p[0], 'click', function (e) {
      var b = e.target.closest('th button'), x = e.target.closest('tr.pick');
      if (b) { var c = +b.dataset.c; S[p[1]] = [c, S[p[1]][0] === c ? -S[p[1]][1] : 1]; p[2](); save(); $(p[0] + ' [data-c="' + c + '"]').focus(); }
      else if (x && x.dataset.go) go(x.dataset.go);
      else if (x) { S.sel = S.sel === x.dataset.p ? '' : x.dataset.p; pfDraw(); save(); }
    });
  });

  var near = function (n) { return function (v) { var i = clamp(Math.round(v), 1, n()); return { x: i, i: i }; }; };
  var kn = function () { return ownOn() ? known() : NET; }, ddNow = function () { return ownOn() ? OWN.dd : S.dd; }, seen = function (i) { return i <= ddNow() || S.real; }, pvAt = function (i) { var a = src().pv; return a[Math.min(i, a.length) - 1]; };
  live($('#cEV'), near(function () { return Math.max(src().pv.length, kn()); }), function (i) { var A = src(), k = i <= kn() && seen(i); return '<b>' + esc(A.labels[i - 1]) + '</b>' + tipRow('Planned', pvAt(i).toFixed(1) + '%') + (k ? tipRow('Earned', A.ev[i - 1].toFixed(1) + '%') + tipRow('Actual cost', A.ac[i - 1].toFixed(1) + '%') : tipRow('Forecast', evModel().at(i).toFixed(1) + '%')); }, setDD);
  live($('#cIX'), near(kn), function (i) { var A = src(); return '<b>' + esc(A.labels[i - 1]) + '</b>' + (seen(i) ? tipRow('SPI', (A.ev[i - 1] / pvAt(i)).toFixed(2)) + tipRow('CPI', (A.ev[i - 1] / A.ac[i - 1]).toFixed(2)) : 'After the data date'); }, setDD);
  live($('#cSV'), near(kn), function (i) { var A = src(); return '<b>' + esc(A.labels[i - 1]) + '</b>' + (seen(i) ? tipRow('Variance', sgn(A.ev[i - 1] - pvAt(i)) + ' pts') : 'After the data date'); }, setDD);
  var mN = near(function () { return Math.max(18, Math.ceil(net().fin / M)); }), nm = function (i) { return '<b>' + E.monthName(i - 1) + (i > S.dd ? ', forecast' : '') + '</b>'; };
  live($('#cMP'), mN, function (i) { var C = E.crews(net()); return nm(i) + TR.filter(function (x) { return S.on[x[0]]; }).map(function (x) { return tipRow(x[1], Math.round(C[x[0]][i - 1])); }).join(''); }, setDD);
  live($('#cPG'), mN, function (i) { return nm(i) + tipRow('Planned', NETA.pv[Math.min(i, 18) - 1].toFixed(1) + '%') + tipRow(i <= S.dd ? 'Actual' : 'Forecast', (i <= S.dd ? NETA.ev[i - 1] : net().at(i * M) / E.BAC * 100).toFixed(1) + '%'); }, setDD);
  live($('#cPI'), near(function () { return S.dd; }), function (i) { var p = E.productivity(i - 1); return nm(i) + tipRow('Index', p ? p.toFixed(2) : 'n/a'); }, setDD);
  live($('#cCF'), near(function () { return NET; }), function (i) { var F = cash(); return nm(i).replace(', forecast', '') + tipRow('Planned', money(F.p[i - 1])) + (i <= S.dd ? tipRow('Actual', money(F.q[i - 1])) : ''); }, setDD);

  /* ---- Tools ---- */
  var tt; function toast(m) { var e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2800); }
  function table(q) { return $$(q + ' tr').map(function (x) { return $$('th,td', x).map(function (c) { return c.textContent.trim(); }); }); }
  function csvRows() {
    if (S.tab === 'schedule') return [['ID', 'Activity', 'Status', 'Done %', 'Planned start', 'Planned finish', 'Start', 'Finish', 'Total float', 'Critical', 'Delay added']].concat(SC().acts.map(function (a) { return [a.code, a.name, { done: 'Finished', active: 'In progress', open: 'Not started' }[a.state], Math.round(a.pct * 100), a.bs ? E.fmt(a.bs) : '', a.bf ? E.fmt(a.bf) : '', E.fmt(a.s), E.fmt(a.f), a.tf === null ? '' : Math.round(a.tf), a.crit ? 'Yes' : 'No', a.add || 0]; }));
    if (S.tab === 'cost') { var k = function (v) { return (v * RATE[S.cur]).toFixed(1); }; return [['Discipline', 'Budget, ' + S.cur + ' thousands', 'Committed', 'Spent']].concat(E.costs(S.dd * M).map(function (c) { return [c.disc, k(c.bud), k(c.com), k(c.act)]; }), [[]], table('#tPO'), [[]], table('#tDL')); }
    return table({ evm: '#tEV', progress: '#tPG', portfolio: '#tPF' }[S.tab]);
  }
  function csv() {
    var rows = csvRows().map(function (x) { return x.map(function (v) { v = String(v); if (/^[=+\-@]/.test(v) && isNaN(+v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv' })); a.download = 'PlanControl-' + { evm: 'Earned-Value', schedule: 'Schedule', progress: 'Manpower', cost: 'Cost-and-Orders', portfolio: 'Portfolio' }[S.tab] + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast('CSV downloaded');
  }
  $$('[data-act]').forEach(function (b) {
    if (b.dataset.act === 'full' && !document.fullscreenEnabled) b.hidden = true;
    b.addEventListener('click', function () {
      if (b.dataset.act === 'csv') csv();
      if (b.dataset.act === 'pdf') { track('dashboard_pdf', { tab: S.tab }); window.print(); }
      if (b.dataset.act === 'full') $('#board').requestFullscreen().catch(function () { toast('This browser does not allow full screen'); });
      if (b.dataset.act === 'link') { if (ownOn()) return toast('Your numbers stay in this browser, so a link cannot carry them'); if (S.tab === 'schedule' && XER) return toast('Your P6 file stays on this device, so a link cannot carry it'); var u = location.origin + location.pathname + hash(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast('Link copied. It opens this exact view'); }, function () { toast('Copy the address bar: it holds this view'); }); }
    });
  });
  document.addEventListener('fullscreenchange', function () { setTimeout(draw, 60); });

  /* ---- One-page report, built just before printing ---- */
  function report() {
    var xer = S.tab === 'schedule' && XER, own = !xer && ownOn(), m = xer ? null : evModel(), c = own ? null : SC(), kpi, title, note, A = src(), body = '';
    var cell = function (k, v) { return '<div><span>' + k + '</span><b>' + v + '</b></div>'; }, tb = function (h, rows) { return '<table><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r2) { return '<tr>' + r2.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; };
    if (xer) { var op = c.acts.filter(function (a) { return a.state !== 'done'; }), cr = op.filter(function (a) { return a.crit && !a.ms; }); title = XER.name; note = 'Dates and float from the P6 file. Added delays are an estimate without holidays.'; kpi = cell('Data date', XER.dd ? short(XER.dd) : 'n/a') + cell('Forecast finish', short(c.fin)) + cell('Activities', c.acts.length) + cell('Still open', op.length) + cell('Critical', cr.length) + cell('Delay added', c.moved ? 'Finish +' + c.moved + ' d' : 'None'); }
    else { title = own ? OWN.name || 'Project report' : 'Sample project, distribution centre'; note = own ? 'Figures entered by the user.' : 'Invented sample data.'; kpi = cell('SPI', m.spi.toFixed(2)) + cell('CPI', m.cpi.toFixed(2)) + cell('Earned / planned', m.ev.toFixed(0) + '% / ' + m.pv.toFixed(0) + '%') + cell('Forecast finish', own ? 'Month ' + m.fin.toFixed(1) : short(dEnd(m.fin * M))) + cell('Against plan', gapText(m.fin - m.n)) + cell('Cost at completion', money(m.eac / 100 * m.bac, own)); }
    var say = $({ evm: '#evSay', schedule: '#scSay', progress: '#pgSay', cost: '#ctSay' }[S.tab] || '#evSay').textContent;
    if (m) {
      var W = 700, H = 230, xm = Math.max(m.n, Math.ceil(m.fin)) + 0.4, X = function (v) { return 40 + v / xm * (W - 50); }, Y = function (v) { return H - 24 - v / 105 * (H - 40); }, pts = function (a, to) { return every(to + 1, function (i) { return [X(i), Y(at(a, i))]; }), every(Math.floor(to) + 1, function (i) { return [X(i), Y(at(a, i))]; }); }, fc = every(31, function (i) { var x = m.dd + (m.fin - m.dd) * i / 30; return [X(x), Y(i === 30 ? 100 : m.at(x))]; });
      body += '<h2>Progress curve</h2><p class="rk">Thin dark line: planned. Thick orange line: earned. Dotted line: forecast. Vertical line: data date.</p><svg viewBox="0 0 ' + W + ' ' + H + '" font-size="11">' + [0, 25, 50, 75, 100].map(function (v) { return l(40, Y(v), W - 10, Y(v), v ? GR : MA, 1) + t(34, Y(v) + 4, v + '%', 'end'); }).join('') + every(Math.floor(xm), function (i) { return t(X(i + 1), H - 8, String(i + 1), 'middle'); }).join('') + l(X(m.dd), Y(0), X(m.dd), 8, MA, 1.5) + poly(pts(A.pv, m.n), MA, 2) + (m.done ? '' : poly(fc, OR, 4, '1 7')) + poly(pts(A.ev, m.dd), OR, 5) + '</svg>';
    }
    if (c) {
      var crit = c.acts.filter(function (a) { return a.crit && !a.ms && a.state !== 'done'; }).sort(function (a, b) { return a.s - b.s; }).slice(0, xer ? 18 : 7);
      if (crit.length) body += '<h2>Critical path</h2>' + tb(['ID', 'Activity', 'Done', 'Start', 'Finish', 'Planned finish'], crit.map(function (a) { return [a.code, a.name, Math.round(a.pct * 100) + '%', short(a.s), short(a.f), a.bf ? short(a.bf) : '']; }));
      var D = curD(), ids = Object.keys(D); if (ids.length) body += '<h2>Delays tested</h2>' + tb(['Activity', 'Delay, working days', 'Cause'], ids.slice(0, 8).map(function (k) { var a = c.acts.filter(function (z) { return z.id === k; })[0]; return [a ? a.name : k, D[k], S.cause[k] || 'Contractor']; }));
      if (!xer) { var is = E.issues(S.dd * M).filter(function (z) { return z.status !== 'Closed'; }), od = E.orders(c.net).filter(function (o) { return o.late > 0; }); if (is.length) body += '<h2>Open constraints</h2>' + tb(['Ref', 'Constraint', 'Impact', 'Status'], is.map(function (z) { return [z.id, z.text, z.imp, z.status]; })); if (od.length) body += '<h2>Overdue orders</h2>' + tb(['PO', 'Material', 'Needed', 'Days overdue'], od.map(function (o) { return [o.id, o.item, short(dEnd(o.due)), Math.round(o.late)]; })); }
    }
    var when = xer ? XER.dd ? long(XER.dd) : 'n/a' : own ? OWN.labels[OWN.dd - 1] : long(dEnd(S.dd * M));
    $('#report').innerHTML = '<header><img src="logo/logo-primary.svg" alt="Plan&amp;Control"><p>Project status report, Rev 00<br>Data date: ' + esc(when) + '<br>Printed: ' + long(Date.now()) + '</p></header><h1>' + esc(title) + '</h1><p class="rs">' + esc(say) + '</p><div class="rkpi">' + kpi + '</div>' + body + '<footer><span>' + note + '</span><span>Prepared with planandcontrol.com/dashboards.html</span></footer>';
  }
  addEventListener('beforeprint', report);

  /* ---- Your own numbers ---- */
  var own = $('#own'), KEY = 'pc-own-numbers', agreed = '';
  function sampleText() { var k = OWN ? OWN.raw : null; if (k) return k; return 'Month\tPlanned\tEarned\tActual cost\n' + every(18, function (i) { return [E.monthName(i), NETA.pv[i].toFixed(1), i < 12 ? NETA.ev[i].toFixed(1) : '', i < 12 ? NETA.ac[i].toFixed(1) : ''].join('\t'); }).join('\n'); }
  function parseOwn(text, bacText, unit) {
    var rows = text.split(/\r?\n/).filter(function (x) { return x.trim(); }).map(function (x) { return (x.indexOf('\t') >= 0 ? x.split('\t') : x.split(x.indexOf(';') >= 0 ? ';' : ',')).map(function (c) { return c.trim(); }); });
    var n = function (c) { if (c === undefined || c === '' || c === '-') return null; var v = parseFloat(c.replace(/[^0-9.\-]/g, '')); return isNaN(v) ? NaN : v; };
    if (rows.length && isNaN(n(rows[0][1]))) rows.shift();
    if (rows.length < 3) throw 'Paste at least three months, each with a month name and a planned value.';
    if (rows.length > 120) throw 'That is more than 120 months. Paste a shorter period.';
    var d = { labels: [], pv: [], ev: [], ac: [] }, last = { pv: 0, ev: 0, ac: 0 }, gap = false;
    rows.forEach(function (c, i) {
      var L = i + 1, p = n(c[1]), e = n(c[2]), a = n(c[3]);
      if (p === null || isNaN(p)) throw 'Row ' + L + ' has no planned value.';
      if ((e !== null && isNaN(e)) || (a !== null && isNaN(a))) throw 'Row ' + L + ' has text where a number should be.';
      if ((e === null) !== (a === null)) throw 'Row ' + L + ' needs both earned and actual cost, or neither.';
      if (e !== null && gap) throw 'Row ' + L + ' has actuals after an empty month. Fill the gap first.'; if (e === null) gap = true;
      if (p < last.pv || (e !== null && (e < last.ev || a < last.ac))) throw 'Row ' + L + ' is lower than the row before it. Use cumulative values.';
      last.pv = p; if (e !== null) { last.ev = e; last.ac = a; }
      d.labels.push(c[0] || 'Month ' + L); d.pv.push(p); d.ev.push(e); d.ac.push(a);
    });
    if (d.ev[0] === null) throw 'The first month needs earned and actual cost values.';
    if (!last.pv) throw 'The planned values are all zero.';
    var bac = n(bacText || ''), div = unit === 'full' ? 1000 : 1, fmtN = function (v) { return v.toLocaleString('en-US'); }; if (bac !== null && (isNaN(bac) || bac <= 0)) throw 'The budget has to be a number above zero.';
    if (unit === 'pct') {
      if (Math.abs(last.pv - 100) > 0.5) throw 'The plan ends at ' + fmtN(last.pv) + ', not 100. Choose money if these are not percent.';
      if (!bac) throw 'Enter the total budget, so that percent can be shown as money.';
      d.bac = bac / (bac >= 100000 ? 1000 : 1); if (bac < 100000 && agreed !== 'b' + bac) { agreed = 'b' + bac; throw 'A budget of ' + fmtN(bac) + ' is read as thousands, so ' + fmtN(bac * 1000) + ' in total. Press Draw again if that is right, or type the full amount.'; }
    } else {
      if (bac && Math.abs(bac - last.pv) / last.pv > 0.01 && agreed !== last.pv + '/' + bac) { agreed = last.pv + '/' + bac; throw 'Your plan ends at ' + fmtN(last.pv) + ' but the budget is ' + fmtN(bac) + '. Correct one of them, or press Draw again to use the plan total.'; }
      d.bac = last.pv / div;
    }
    var k = 100 / last.pv; ['pv', 'ev', 'ac'].forEach(function (s) { d[s] = d[s].map(function (v) { return v === null ? null : v * k; }); });
    d.raw = text; d.unit = unit; d.bacText = bacText; return d;
  }
  function use(d) { stopPlay(); OWN = d; T.own = null; S.pace = S.cost = 'trend'; S.real = false; S.why = ''; delete S.plans.A; delete S.plans.B; if (d && !d.dd) d.dd = known(); draw(); save(); }
  function store(d) { try { if (d) localStorage.setItem(KEY, JSON.stringify(d)); else localStorage.removeItem(KEY); } catch (e) { /* private window: the numbers last until the page closes */ } }
  on('#ownOpen', 'click', function () { agreed = ''; $('#ownT').value = sampleText(); $('#ownU').value = OWN ? OWN.unit : 'pct'; $('#ownC').value = OWN ? OWN.cur : S.cur; $('#ownB').value = OWN ? OWN.bacText : '4,400,000'; $('#ownN').value = OWN ? OWN.name : ''; $('#ownE').textContent = ''; $('#ownReset').hidden = !OWN; own.showModal(); });
  on('#ownX', 'click', function () { own.close(); });
  on('#ownReset', 'click', function () { store(null); use(null); own.close(); toast('Back to the sample project'); });
  on('#ownF', 'submit', function (e) {
    e.preventDefault();
    try { var d = parseOwn($('#ownT').value, $('#ownB').value, $('#ownU').value); d.name = $('#ownN').value.trim(); d.cur = $('#ownC').value; store(d); use(d); own.close(); toast('Dashboard drawn from your ' + d.labels.length + ' months'); track('dashboard_own'); } catch (m) { $('#ownE').textContent = typeof m === 'string' ? m : 'That could not be read. Check the four columns.'; }
  });
  (function () { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return; var p = parseOwn(d.raw, d.unit === 'pct' ? String(d.bac * 1000) : '', d.unit); p.bacText = d.bacText; p.name = d.name || ''; p.cur = RATE[d.cur] ? d.cur : 'USD'; OWN = p; OWN.dd = known(); } catch (e) { OWN = null; } })();

  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(draw, 120); });
  readHash(); $('#scQ').value = S.sq; if (location.hash.indexOf('evm/') === 1) OWN = null; /* a shared sample view wins over kept numbers */
  open(S.tab, false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  addEventListener('hashchange', function () { if (location.hash === mine) return; readHash(); open(S.tab, false); });
})();
