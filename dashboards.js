/* ============================================================
   PLAN AND CONTROL, interactive dashboards, Rev 5
   One state object per tab. Every figure, chart and sentence is
   computed from the data and that state. No libraries.
   Portfolio holds real projects and contract values from the CV.
   The other datasets are anonymised samples.
   ============================================================ */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var MA = '#4E0401', OR = '#E88C2B', BU = '#A64B14', LI = '#F6CB95', MU = '#7C4335', GR = 'rgba(78,4,1,.15)';

  /* ================= Data ================= */
  var MON18 = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'].map(function (m, i) { return m + (i < 12 ? ' Y1' : ' Y2'); });
  var WEEKS16 = []; for (var w = 1; w <= 16; w++) WEEKS16.push('W' + w);

  var DATA = {
    /* Real projects and contract values from the CV. PKR values are shown
       in USD at ~Rs 280 per USD; value: null = no contract value stated. */
    portfolio: [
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
    ],

    evm: {
      labels: MON18,
      pv: [2, 5, 9, 14, 20, 27, 35, 44, 53, 62, 70, 77, 83, 88, 92, 95, 98, 100],
      ev: [1.5, 4, 7.5, 12, 17, 23, 30, 38, 46, 54, 62, 69, 75, 81, 86, 90, 93, 96],
      ac: [1.4, 3.8, 7.2, 11.5, 16.4, 22.3, 29.2, 37, 45, 52.8, 60.7, 67.6, 73.5, 79.4, 84.2, 88.1, 91, 94.1]
    },

    progress: {
      labels: WEEKS16,
      planned: [3, 7, 12, 18, 25, 33, 41, 50, 58, 66, 74, 81, 87, 92, 96, 100],
      actual:  [2.5, 6, 10.5, 16, 22, 29, 37, 45, 53, 61, 68, 75, 81, 87, 92, 96]
    },

    manpower: {
      labels: WEEKS16,
      civil:    [18, 24, 30, 36, 40, 44, 46, 48, 46, 42, 38, 32, 26, 20, 16, 12],
      mech:     [6, 8, 12, 16, 22, 28, 32, 36, 38, 38, 34, 30, 24, 18, 12, 8],
      eni:      [4, 5, 6, 8, 10, 14, 18, 24, 28, 32, 34, 32, 28, 22, 16, 10],
      finish:   [0, 0, 0, 2, 4, 6, 8, 10, 14, 18, 22, 26, 28, 26, 22, 16],
      peak: 140
    },

    productivity: [0.86, 0.9, 0.93, 0.95, 0.92, 0.96, 0.99, 1.01, 0.98, 1.02, 1.04, 1.01, 0.99, 1.03, 1.05, 1.02],

    cost: {
      wbs: ['Civil', 'Structural', 'Mechanical', 'Piping', 'Electrical', 'Instrument', 'Finishes', 'HSE & Temp'],
      budget:    [820, 610, 540, 480, 660, 320, 290, 180],
      committed: [790, 585, 500, 430, 640, 260, 210, 150],
      actual:    [740, 540, 430, 350, 560, 205, 150, 130]
    },

    cashflow: {
      labels: ['M1','M2','M3','M4','M5','M6','M7','M8','M9','M10','M11','M12'],
      planned: [90, 210, 380, 590, 850, 1150, 1480, 1830, 2190, 2540, 2860, 3120],
      actual:  [80, 190, 350, 545, 800, 1090, 1400, 1740, 2080, 2410, 2720, 2980]
    },

    procurement: [
      ['PO-1042', 'Reinforcement steel', '120 t', 'Received', 'Wk 12', ['ok', 'Delivered']],
      ['PO-1051', 'LV switchgear', '4 set', 'Partial', 'Wk 16', ['warn', 'In transit']],
      ['PO-1055', 'Structural steel sections', '85 t', 'Received', 'Wk 13', ['ok', 'Delivered']],
      ['PO-1063', 'HVAC air-handling units', '6 no.', '', 'Wk 19', ['info', 'Ordered']],
      ['PO-1067', 'MV cables (11kV)', '2.4 km', 'Partial', 'Wk 17', ['warn', 'In transit']],
      ['PO-1071', 'Instrument control panels', '3 no.', '', 'Wk 20', ['info', 'Ordered']],
      ['PO-1078', 'Fire-rated doors', '38 no.', '', 'Wk 21', ['bad', 'Pending']],
      ['PO-1082', 'Piping spools (CS)', '410 m', 'Received', 'Wk 14', ['ok', 'Delivered']],
      ['PO-1085', 'Fire pumps & skids', '2 set', '', 'Wk 22', ['bad', 'Pending']],
      ['PO-1090', 'Cable trays & supports', '900 m', 'Received', 'Wk 13', ['ok', 'Delivered']],
      ['PO-1094', 'Paint & coating systems', '1 lot', 'Partial', 'Wk 18', ['warn', 'In transit']],
      ['PO-1098', 'Lighting fixtures (Ex-rated)', '260 no.', '', 'Wk 23', ['info', 'Ordered']]
    ],

    delays: [
      ['C-01', 'PTW window reduced by unit turnaround', 'Permit', 'Critical', ['bad', 'Open']],
      ['C-02', 'IFC drawings, substation layout rev.', 'Design', 'High', ['warn', 'Mitigating']],
      ['C-03', 'Switchgear delivery slipped 3 weeks', 'Material', 'High', ['warn', 'Mitigating']],
      ['C-04', 'Skilled E&I labour shortfall', 'Manpower', 'Medium', ['info', 'Monitoring']],
      ['C-05', 'Client decision, cutover sequence', 'Client', 'Medium', ['ok', 'Closed']],
      ['C-06', 'H₂S alarm evacuations (3 events)', 'Site', 'Medium', ['info', 'Monitoring']],
      ['C-07', 'Road closure for crane mobilisation', 'Logistics', 'Low', ['ok', 'Closed']],
      ['C-08', 'Concrete supply quality hold', 'Material', 'Medium', ['ok', 'Closed']],
      ['C-09', 'Design clash, cable tray routing', 'Design', 'Low', ['ok', 'Closed']],
      ['C-10', 'Extended summer heat-stress regime', 'Weather', 'Medium', ['info', 'Monitoring']]
    ]
  };

  var LINKS = { 'Refinery Substation Upgrade': 'case-substation.html', 'Training Building, Lump Sum': 'case-building.html', 'Gilgit-Shandoor Road Pkg-III': 'case-gilgit.html', 'Mechanical and Electrical Erection': 'projects.html#industrial', 'Structural Steel Package': 'projects.html#industrial', 'Fabrication and Supply Package': 'projects.html#industrial' };
  /* Discipline each sample order belongs to, so a WBS selection can filter orders */
  var PO_WBS = { 'PO-1042': 'Civil', 'PO-1051': 'Electrical', 'PO-1055': 'Structural', 'PO-1063': 'Mechanical', 'PO-1067': 'Electrical', 'PO-1071': 'Instrument', 'PO-1078': 'Finishes', 'PO-1082': 'Piping', 'PO-1085': 'Mechanical', 'PO-1090': 'Electrical', 'PO-1094': 'Finishes', 'PO-1098': 'Electrical' };

  var SAMPLE = { labels: DATA.evm.labels, pv: DATA.evm.pv, ev: DATA.evm.ev, ac: DATA.evm.ac, bac: 3900, name: '', own: false };
  var EV = SAMPLE;

  /* ================= State, kept in the address so a view can be shared ================= */
  var S = {
    tab: 'evm', dd: 12, pace: 'trend', cost: 'trend', real: false,
    wk: 10, cap: 140, on: { civil: 1, mech: 1, eni: 1, finish: 1 },
    sort: 'b', unit: 'usd', wbs: '', cf: 'cum', po: 'All', q: '', pw: 16, poS: [4, 1], cell: '',
    emp: 'All', sel: '', pfS: [3, -1]
  };
  (function () {
    var h = decodeURIComponent(location.hash.slice(1)).split('/');
    if (['evm', 'progress', 'cost', 'portfolio'].indexOf(h[0]) < 0) return;
    S.tab = h[0]; var n = function (v, a, b, d) { return v === undefined || v === '' || isNaN(+v) ? d : clamp(Math.round(+v), a, b); };
    if (h[0] === 'evm') { S.dd = n(h[1], 1, 18, 12); S.pace = h[2] && !isNaN(+h[2]) ? n(h[2], 60, 150) : 'trend'; S.cost = h[3] && !isNaN(+h[3]) ? n(h[3], 70, 130) : 'trend'; }
    if (h[0] === 'progress') { S.wk = n(h[1], 1, 16, 10); S.cap = n(h[2], 90, 160, 140); }
    if (h[0] === 'cost') { S.pw = n(h[1], 12, 23, 16); if (DATA.cost.wbs.indexOf(h[2]) >= 0) S.wbs = h[2]; }
    if (h[0] === 'portfolio' && h[1]) S.emp = h[1];
  })();
  function hash() {
    var h = S.tab;
    if (h === 'evm') h += '/' + S.dd + '/' + S.pace + '/' + S.cost;
    if (h === 'progress') h += '/' + S.wk + '/' + S.cap;
    if (h === 'cost') h += '/' + S.pw + (S.wbs ? '/' + S.wbs : '');
    if (h === 'portfolio' && S.emp !== 'All') h += '/' + S.emp;
    return '#' + encodeURIComponent(h).replace(/%2F/g, '/');
  }
  var ht; function save() { clearTimeout(ht); ht = setTimeout(function () { try { history.replaceState(null, '', hash()); } catch (e) { /* previews without history */ } }, 250); }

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
  var money = function (k) { var a = Math.abs(k); return (k < 0 ? '-' : '') + (a >= 1000 ? '$' + (a / 1000).toFixed(2) + 'M' : '$' + Math.round(a) + 'k'); };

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

  /* ================= 1. Earned value ================= */
  function known() { var n = 0; while (n < EV.ev.length && EV.ev[n] != null) n++; return n; }
  function at(a, x) { /* cumulative curve through (0,0), month ends at 1..n */
    if (x <= 0) return 0; var i = Math.floor(x), v0 = i ? a[Math.min(i, a.length) - 1] : 0, v1 = a[Math.min(i, a.length - 1)];
    return i >= a.length ? a[a.length - 1] : v0 + (v1 - v0) * (x - i);
  }
  function earnedSchedule(ev) { /* planned time at which this much should have been earned */
    var n = EV.pv.length, i = 0; if (ev <= 0) return 0;
    while (i < n && EV.pv[i] < ev) i++;
    if (i >= n) return n; var a = i ? EV.pv[i - 1] : 0; return i + (EV.pv[i] === a ? 1 : (ev - a) / (EV.pv[i] - a));
  }
  function model(dd, pace, cost) {
    var pv = at(EV.pv, dd), ev = at(EV.ev, dd), ac = at(EV.ac, dd), es = earnedSchedule(ev), n = EV.pv.length;
    var spit = dd ? es / dd : 1, cpi = ac ? ev / ac : 1;
    var p = pace === 'trend' ? spit : pace / 100, c = cost === 'trend' ? cpi : cost / 100;
    var done = ev >= 99.95, fin = done ? dd : dd + (n - es) / Math.max(0.05, p);
    return { dd: dd, pv: pv, ev: ev, ac: ac, es: es, spi: pv ? ev / pv : 1, cpi: cpi, spit: spit, pace: p, cost: c, fin: fin, eac: ac + (100 - ev) / Math.max(0.05, c), done: done, n: n };
  }
  function evmDraw() {
    var m = model(S.dd, S.pace, S.cost), n = m.n, k = known(), dd = $('#evDD');
    dd.max = k; dd.value = S.dd; fill(dd); $('#evDDv').textContent = EV.labels[S.dd - 1] + ', month ' + S.dd + ' of ' + n;
    var ps = $('#evPace'), cs = $('#evCost'); ps.value = Math.round(m.pace * 100); cs.value = Math.round(m.cost * 100); fill(ps); fill(cs);
    $('#evPacev').textContent = Math.round(m.pace * 100) + '% of plan'; $('#evCostv').textContent = m.cost.toFixed(2);
    $$('#evPreset button').forEach(function (b) { b.setAttribute('aria-pressed', String(S.pace) === b.dataset.p); });
    $('#evCostT').setAttribute('aria-pressed', S.cost === 'trend');
    $('#evRealW').hidden = S.dd >= k; $('#evReal').checked = S.real;
    var late = m.fin - n, vac = 100 - m.eac, base = model(S.dd, 'trend', 'trend');
    var name = EV.name || 'the project', L = Math.abs(late) < 0.05 ? 'on the planned date' : Math.abs(late).toFixed(1) + ' months ' + (late > 0 ? 'late' : 'early');
    $('#evSay').innerHTML = m.done ? 'At month ' + S.dd + ', ' + esc(name) + ' is complete, at a cost of <b>' + money(m.ac / 100 * EV.bac) + '</b>.' :
      'At month ' + S.dd + ', ' + esc(name) + ' is ' + m.ev.toFixed(0) + '% earned against ' + m.pv.toFixed(0) + '% planned. ' + (S.pace === 'trend' ? 'At its current pace' : 'At ' + S.pace + '% of planned pace') + ' it finishes <b>' + L + '</b>, ' +
      (Math.abs(vac) < 0.5 ? 'on budget.' : Math.abs(vac).toFixed(0) + '% ' + (vac > 0 ? 'under' : 'over') + ' budget.');
    tween('ev', { dd: S.dd, pace: m.pace, cost: m.cost, xm: Math.max(n + 1, Math.ceil(m.fin) + 0.6), fin: m.fin, eac: m.eac }, function (v) {
      var q = model(v.dd, v.pace * 100, v.cost * 100), hh = innerWidth < 700 ? 320 : 430;
      set('kSPI', q.spi.toFixed(2), q.spi >= 1 ? 'On or ahead of plan' : 'Behind plan'); set('kCPI', q.cpi.toFixed(2), q.cpi >= 1 ? 'On or under budget' : 'Over budget');
      set('kSV', sgn(q.ev - q.pv), 'points of budget'); set('kEAC', money(v.eac / 100 * EV.bac), 'Budget ' + money(EV.bac)); set('kFIN', v.fin.toFixed(1), 'months, planned ' + n);
      var tc = (100 - q.ev) / Math.max(0.01, 100 - q.ac); set('kTCPI', q.ev >= 99.95 || q.ac >= 99.95 ? 'n/a' : tc.toFixed(2), 'needed to hit budget');
      var top = Math.max(100, Math.ceil(v.eac / 10) * 10);
      plot($('#cEV'), { h: hh, mt: 34, x0: 0, x1: v.xm, y0: 0, y1: top, yt: [0, 25, 50, 75, 100], yf: function (z) { return z + '%'; }, xt: every(Math.floor(v.xm), function (i) { return [i + 1, String(i + 1)]; }), gap: 26 }, function (X, Y, W, H, mm) {
        var g = '', pt = function (a, to) { var o = [[X(0), Y(0)]]; for (var i = 1; i <= Math.floor(to); i++) o.push([X(i), Y(at(a, i))]); if (to % 1) o.push([X(to), Y(at(a, to))]); return o; };
        var up = pt(EV.pv, v.dd), dn = pt(EV.ev, v.dd).reverse();
        g += '<polygon points="' + up.concat(dn).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="' + OR + '" fill-opacity=".25"/>';
        g += l(X(n), Y(0), X(n), Y(top), MA, 1.5, '2 5') + t(X(n) - 6, Y(0) - 10, innerWidth < 700 ? 'Plan' : 'Planned finish', 'end', MA);
        if (S.real && S.dd < k) { var rl = function (a, c) { var o = []; for (var i = 0; i <= 20; i++) { var x = v.dd + (k - v.dd) * i / 20; o.push([X(x), Y(at(a, x))]); } return poly(o, c, 9); }; g += '<g opacity=".32">' + rl(EV.ev, OR) + '</g>'; }
        g += poly(pt(EV.pv, n), MA, 2.5);
        if (v.fin > v.dd + 0.05) { var fe = [], fa = []; for (var i = 0; i <= 40; i++) { var x = v.dd + (v.fin - v.dd) * i / 40, e = i === 40 ? 100 : at(EV.pv, q.es + (x - v.dd) * v.pace); e = Math.max(e, q.ev); fe.push([X(x), Y(e)]); fa.push([X(x), Y(q.ac + (e - q.ev) / v.cost)]); } g += poly(fa, BU, 2.5, '1 7') + poly(fe, OR, 5, '1 9'); }
        g += poly(pt(EV.ac, v.dd), BU, 2.5) + poly(pt(EV.ev, v.dd), OR, 6);
        g += l(X(v.dd), Y(0), X(v.dd), mm.t - 4, MA, 2);
        var right = v.dd / v.xm > 0.55;
        g += t(X(v.dd) + (right ? -8 : 8), mm.t + 8, 'Data date', right ? 'end' : 'start', MA, 650);
        g += '<circle cx="' + X(v.dd) + '" cy="' + Y(q.pv) + '" r="5" fill="' + MA + '" stroke="#FEFBF3" stroke-width="2"/><circle cx="' + X(v.dd) + '" cy="' + Y(q.ev) + '" r="9" fill="' + OR + '" stroke="' + MA + '" stroke-width="2.5"/>';
        if (v.fin > v.dd + 0.05) g += '<path d="M' + X(v.fin) + ',' + (Y(100) - 10) + 'l10,10l-10,10l-10,-10z" fill="' + OR + '" stroke="' + MA + '" stroke-width="2"/>' + t(Math.min(X(v.fin) + 24, W - 2), Y(100) - 18, 'Month ' + v.fin.toFixed(1), 'end', MA, 650);
        return g;
      });
      var small = innerWidth < 700 ? 230 : 270, xt = every(k, function (i) { return [i + 1, String(i + 1)]; });
      var lo = 0.7, hi = 1.2; for (var z = 0; z < k; z++) { var a1 = EV.ev[z] / EV.pv[z], a2 = EV.ev[z] / EV.ac[z]; if (isFinite(a1)) { lo = Math.min(lo, Math.floor(a1 * 10) / 10); hi = Math.max(hi, Math.ceil(a1 * 10) / 10); } if (isFinite(a2)) { lo = Math.min(lo, Math.floor(a2 * 10) / 10); hi = Math.max(hi, Math.ceil(a2 * 10) / 10); } }
      plot($('#cIX'), { h: small, x0: 0.5, x1: k + 0.5, y0: lo, y1: hi, zero: 1, yt: [lo, (lo + 1) / 2, 1, hi].filter(function (z, i, a) { return a.indexOf(z) === i; }), yf: function (z) { return z.toFixed(2); }, xt: xt, gap: 26 }, function (X, Y) {
        var a = [], b = []; for (var i = 1; i <= k; i++) { if (EV.pv[i - 1]) a.push([X(i), Y(EV.ev[i - 1] / EV.pv[i - 1])]); if (EV.ac[i - 1]) b.push([X(i), Y(EV.ev[i - 1] / EV.ac[i - 1])]); }
        return l(X(v.dd), Y(lo), X(v.dd), Y(hi), MA, 2) + poly(a, MA, 3) + poly(b, OR, 5);
      });
      var sv = every(k, function (i) { return EV.ev[i] - EV.pv[i]; }), mx = Math.max(4, Math.ceil(Math.max.apply(null, sv.map(Math.abs)) / 2) * 2);
      plot($('#cSV'), { h: small, x0: 0.5, x1: k + 0.5, y0: -mx * 1.14, y1: Math.max(2, Math.ceil(Math.max.apply(null, sv.concat(0)) / 2) * 2), zero: 0, yt: [-mx, -mx / 2, 0], yf: function (z) { return z.toFixed(0); }, xt: xt, gap: 26 }, function (X, Y) {
        var bw = (X(2) - X(1)) * 0.68; return sv.map(function (d, i) { var on = Math.abs(i + 1 - v.dd) < 0.5; return '<g opacity="' + (i + 1 <= v.dd + 0.4 ? 1 : 0.3) + '">' + r(X(i + 1) - bw / 2, d >= 0 ? Y(d) : Y(0), bw, Math.abs(Y(d) - Y(0)), d >= 0 ? OR : MA) + '</g>' + (on ? t(X(i + 1), Y(d) + (d < 0 ? 17 : -6), sgn(d), 'middle', MA, 650) : ''); }).join('');
      });
    });
    $('#evR1').textContent = m.done ? 'Complete' : 'Month ' + m.fin.toFixed(1);
    var df = base.fin - m.fin, dc = (base.eac - m.eac) / 100 * EV.bac;
    $('#evR2').textContent = m.done ? 'Nothing left to forecast.' : Math.abs(df) < 0.05 && Math.abs(dc) < 1 ? 'Forecast finish if nothing changes. Cost at completion ' + money(m.eac / 100 * EV.bac) + '.' :
      (Math.abs(df) < 0.05 ? 'Same finish' : Math.abs(df).toFixed(1) + ' months ' + (df > 0 ? 'sooner' : 'later')) + ' than the current trend, and ' + (Math.abs(dc) < 1 ? 'the same cost.' : money(Math.abs(dc)) + (dc > 0 ? ' cheaper.' : ' dearer.'));
    $('#tEV tbody').innerHTML = EV.labels.map(function (lb, i) {
      var h = i < k, e = EV.ev[i], p = EV.pv[i], a = EV.ac[i], c = function (x) { return '<td class="num">' + x + '</td>'; };
      return '<tr class="' + (h ? 'pick' : 'later') + (i + 1 === S.dd ? ' sel' : i + 1 > S.dd ? ' later' : '') + '" data-i="' + (i + 1) + '"><td>' + esc(lb) + '</td>' + c(p.toFixed(1)) + (h ? c(e.toFixed(1)) + c(a.toFixed(1)) + c(sgn(e - p)) + c(sgn(e - a)) + c(p ? (e / p).toFixed(2) : '') + c(a ? (e / a).toFixed(2) : '') : c('') + c('') + c('') + c('') + c('') + c('')) + '</tr>';
    }).join('');
  }
  function setDD(v) { S.dd = clamp(Math.round(v), 1, known()); evmDraw(); save(); }

  /* ================= 2. Progress and manpower ================= */
  var TR = [['civil', 'Civil', MA], ['mech', 'Mechanical', BU], ['eni', 'E&I', OR], ['finish', 'Finishes', LI]];
  function pgDraw() {
    var M = DATA.manpower, P = DATA.progress, i = S.wk - 1, crew = function (j) { return TR.reduce(function (a, x) { return a + (S.on[x[0]] ? M[x[0]][j] : 0); }, 0); };
    var tot = every(16, crew), over = tot.filter(function (x) { return x > S.cap; }).length, peak = Math.max.apply(null, tot), pw = tot.indexOf(peak) + 1, v = P.actual[i] - P.planned[i];
    var sl = $('#pgW'), sc = $('#pgCap'); sl.value = S.wk; sc.value = S.cap; fill(sl); fill(sc); $('#pgWv').textContent = S.wk + ' of 16'; $('#pgCapv').textContent = S.cap + ' people';
    var allOn = TR.every(function (x) { return S.on[x[0]]; });
    $('#pgSay').innerHTML = 'In week ' + S.wk + ', ' + tot[i] + ' people ' + (allOn ? '' : 'in the selected trades ') + 'are on site and the job is <b>' + Math.abs(v).toFixed(1) + ' points ' + (v < 0 ? 'behind' : 'ahead of') + ' plan</b>. The crew peaks at ' + peak + ' in week ' + pw + (over ? ', and ' + over + (over === 1 ? ' week goes' : ' weeks go') + ' over site capacity.' : ', within site capacity.');
    $('#trades').innerHTML = TR.map(function (x) { return '<button type="button" class="chipb" data-t="' + x[0] + '" aria-pressed="' + !!S.on[x[0]] + '"><i style="background:' + x[2] + '"></i>' + esc(x[1]) + '</button>'; }).join('');
    $('#mixH').textContent = 'Week ' + S.wk + ' crew';
    $('#mix').innerHTML = TR.map(function (x) { var n = M[x[0]][i]; return '<div style="display:grid;grid-template-columns:96px 1fr 34px;gap:10px;align-items:center;padding:5px 0;opacity:' + (S.on[x[0]] ? 1 : .35) + '"><span>' + esc(x[1]) + '</span><span style="height:18px;width:' + n / 48 * 100 + '%;background:' + x[2] + ';border:1px solid ' + MA + ';transition:width .4s"></span><b style="text-align:right;color:' + MA + '">' + n + '</b></div>'; }).join('');
    $('#pgR1').textContent = Math.abs(S.cap - tot[i]); $('#pgR2').textContent = S.cap >= tot[i] ? 'more people could be on site this week before you reach capacity.' : 'people over capacity this week. Level the crew or open a second work front.';
    tween('pg', { wk: S.wk, cap: S.cap, civil: S.on.civil, mech: S.on.mech, eni: S.on.eni, finish: S.on.finish, a: P.actual[i], v: v, c: tot[i], p: DATA.productivity[i] }, function (z) {
      set('kP1', z.a.toFixed(1) + '%', 'Plan ' + P.planned[i].toFixed(0) + '%'); set('kP2', sgn(z.v), 'points'); set('kP3', Math.round(z.c), 'Peak ' + peak + ', week ' + pw); set('kP4', Math.round(z.c / z.cap * 100) + '%', 'of ' + S.cap); set('kP5', z.p.toFixed(2), DATA.productivity[i] >= 1 ? 'At or above norm' : 'Below norm'); set('kP6', over, 'of 16');
      var xt = every(16, function (q) { return [q + 1, String(q + 1)]; }), xo = { x0: 0.4, x1: 16.6, xt: xt, gap: 26 };
      plot($('#cMP'), Object.assign({ h: innerWidth < 700 ? 300 : 400, y0: 0, y1: 170, yt: [0, 40, 80, 120, 160], yf: String }, xo), function (X, Y, W, H, mm) {
        var bw = (X(2) - X(1)) * 0.76, g = '';
        for (var q = 0; q < 16; q++) { var y = 0, sel = q === i; g += '<g opacity="' + (sel ? 1 : 0.72) + '">'; TR.forEach(function (x) { var hgt = M[x[0]][q] * z[x[0]]; if (hgt > 0.4) g += r(X(q + 1) - bw / 2, Y(y + hgt) + 1, bw, Y(y) - Y(y + hgt) - 2, x[2], x[2] === LI); y += hgt; }); g += '</g>'; if (sel) g += r(X(q + 1) - bw / 2, Y(0) + 3, bw, 6, OR) + t(X(q + 1), Y(y) - 7, String(Math.round(y)), 'middle', MA, 700); }
        g += l(mm.l, Y(z.cap), W - mm.r, Y(z.cap), MA, 3) + t(mm.l + 4, Y(z.cap) - 8, 'Site capacity ' + Math.round(z.cap), 'start', MA, 650); return g;
      });
      var sm = innerWidth < 700 ? 230 : 270;
      plot($('#cPG'), Object.assign({ h: sm, y0: 0, y1: 100, yt: [0, 50, 100], yf: function (q) { return q + '%'; } }, xo), function (X, Y) {
        var a = P.planned.map(function (q, j) { return [X(j + 1), Y(q)]; }), b = P.actual.slice(0, S.wk).map(function (q, j) { return [X(j + 1), Y(q)]; });
        return l(X(z.wk), Y(0), X(z.wk), Y(100), MA, 2) + poly(a, MA, 3) + poly(b, OR, 6) + '<circle cx="' + X(S.wk) + '" cy="' + Y(P.actual[i]) + '" r="8" fill="' + OR + '" stroke="' + MA + '" stroke-width="2.5"/>';
      });
      plot($('#cPI'), Object.assign({ h: sm, y0: 0.8, y1: 1.1, zero: 1, yt: [0.8, 0.9, 1, 1.1], yf: function (q) { return q.toFixed(2); } }, xo), function (X, Y) {
        return l(X(z.wk), Y(0.8), X(z.wk), Y(1.1), MA, 2) + DATA.productivity.map(function (q, j) { return l(X(j + 1), Y(1), X(j + 1), Y(q), q >= 1 ? OR : MA, 6) + '<circle cx="' + X(j + 1) + '" cy="' + Y(q) + '" r="' + (j === i ? 9 : 6) + '" fill="' + (q >= 1 ? OR : MA) + '" stroke="' + MA + '" stroke-width="2"/>'; }).join('');
      });
    });
    $('#tPG tbody').innerHTML = WEEKS16.map(function (k, j) { var d = P.actual[j] - P.planned[j]; return '<tr class="pick' + (j === i ? ' sel' : '') + '" data-i="' + (j + 1) + '"><td>Week ' + (j + 1) + '</td><td class="num">' + P.planned[j].toFixed(1) + '</td><td class="num">' + P.actual[j].toFixed(1) + '</td><td class="num">' + sgn(d) + '</td><td class="num">' + tot[j] + (tot[j] > S.cap ? ' (over)' : '') + '</td><td class="num">' + DATA.productivity[j].toFixed(2) + '</td></tr>'; }).join('');
  }
  function setWk(v) { S.wk = clamp(Math.round(v), 1, 16); pgDraw(); save(); }

  /* ================= 3. Cost and procurement ================= */
  var ST = { ok: 0, warn: 1, info: 2, bad: 3 };
  function pill(p) { return '<span class="pill ' + p[0] + '">' + esc(p[1]) + '</span>'; }
  function heads(tbl, cols, sort) {
    $('thead tr', tbl).innerHTML = cols.map(function (c, i) { return '<th' + (c[1] ? ' class="num"' : '') + (sort[0] === i ? ' aria-sort="' + (sort[1] > 0 ? 'ascending' : 'descending') + '"' : '') + '><button type="button" data-c="' + i + '">' + esc(c[0]) + '</button></th>'; }).join('');
  }
  var wk = function (o) { return +o[4].replace(/\D/g, ''); }, late = function (o) { return o[5][0] !== 'ok' && wk(o) < S.pw; };
  function poRows() {
    var q = S.q.toLowerCase(), a = DATA.procurement.filter(function (o) {
      return (!S.wbs || PO_WBS[o[0]] === S.wbs) && (S.po === 'All' || (S.po === 'Overdue' ? late(o) : o[5][1] === S.po)) && (!q || (o[0] + ' ' + o[1]).toLowerCase().indexOf(q) >= 0);
    });
    var k = [function (o) { return o[0]; }, function (o) { return o[1]; }, function (o) { return PO_WBS[o[0]]; }, function (o) { return parseFloat(o[2]); }, wk, function (o) { return ST[o[5][0]]; }][S.poS[0]];
    return a.sort(function (x, y) { var p = k(x), z = k(y); return (p < z ? -1 : p > z ? 1 : 0) * S.poS[1]; });
  }
  function ctDraw() {
    var C = DATA.cost, idx = C.wbs.map(function (_, i) { return i; }), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, si = C.wbs.indexOf(S.wbs);
    var b = si >= 0 ? C.budget[si] : sum(C.budget), c = si >= 0 ? C.committed[si] : sum(C.committed), a = si >= 0 ? C.actual[si] : sum(C.actual);
    var key = { b: function (i) { return -C.budget[i]; }, p: function (i) { return -C.actual[i] / C.budget[i]; }, r: function (i) { return -(C.budget[i] - C.actual[i]); } }[S.sort];
    var rank = {}; idx.slice().sort(function (x, y) { return key(x) - key(y); }).forEach(function (i, n) { rank[i] = n; });
    var box = $('#wbs'); if (!box.children.length) box.innerHTML = C.wbs.map(function (n, i) { return '<button type="button" data-w="' + esc(n) + '"><span class="n">' + esc(n) + '</span><span class="t"><i class="c"></i><i class="a"></i><i class="b"></i></span><span class="v"></span></button>'; }).join('');
    box.style.height = C.wbs.length * 56 + 'px'; var mx = Math.max.apply(null, C.budget);
    $$('button', box).forEach(function (el, i) {
      var f = S.unit === 'pct' ? 100 / C.budget[i] : 100 / mx; el.style.transform = 'translateY(' + rank[i] * 56 + 'px)'; el.setAttribute('aria-pressed', S.wbs === C.wbs[i]);
      $('.b', el).style.width = C.budget[i] * f + '%'; $('.c', el).style.width = C.committed[i] * f + '%'; $('.a', el).style.width = C.actual[i] * f + '%';
      $('.v', el).innerHTML = S.unit === 'pct' ? (C.actual[i] / C.budget[i] * 100).toFixed(0) + '%<em> spent</em>' : '$' + C.actual[i] + 'k<em> of ' + C.budget[i] + 'k</em>';
      el.setAttribute('aria-label', C.wbs[i] + ': budget $' + C.budget[i] + 'k, committed $' + C.committed[i] + 'k, spent $' + C.actual[i] + 'k');
    });
    var scope = DATA.procurement.filter(function (o) { return !S.wbs || PO_WBS[o[0]] === S.wbs; }), open = scope.filter(function (o) { return o[5][0] !== 'ok'; }), od = scope.filter(late);
    $('#ctSay').innerHTML = (S.wbs ? esc(S.wbs === 'Instrument' ? 'Instrumentation' : S.wbs) + ' has' : 'The project has') + ' spent ' + (a / b * 100).toFixed(0) + '% of its ' + money(b) + ' budget and committed ' + (c / b * 100).toFixed(0) + '%. ' + (scope.length ? 'In week ' + S.pw + ', <b>' + (od.length ? od.length + (od.length === 1 ? ' order is' : ' orders are') + ' overdue' : 'no order is overdue') + '</b> out of ' + open.length + ' still open.' : 'It has no purchase orders in this sample.');
    tween('ct', { b: b, c: c, a: a }, function (z) { set('kC1', money(z.b), S.wbs || '8 disciplines'); set('kC2', money(z.c), (c / b * 100).toFixed(0) + '% of budget'); set('kC3', money(z.a), (a / b * 100).toFixed(0) + '% of budget'); set('kC4', money(z.b - z.c), 'budget still free'); });
    set('kC5', open.length, 'of ' + scope.length); set('kC6', od.length, 'at week ' + S.pw);
    [['#ctSort', S.sort], ['#ctUnit', S.unit], ['#cfMode', S.cf]].forEach(function (p) { $$(p[0] + ' button').forEach(function (e) { e.setAttribute('aria-pressed', e.dataset.v === p[1]); }); });
    /* cash flow */
    var F = DATA.cashflow, cum = S.cf === 'cum', ser = function (x) { return cum ? x : x.map(function (v, i) { return v - (i ? x[i - 1] : 0); }); }, p = ser(F.planned), q = ser(F.actual), to = {};
    p.forEach(function (v, i) { to['p' + i] = v; to['q' + i] = q[i]; }); to.top = cum ? 3200 : 400;
    tween('cf', to, function (z) {
      plot($('#cCF'), { h: innerWidth < 700 ? 290 : 410, ml: 56, x0: 0.4, x1: 12.6, y0: 0, y1: z.top, yt: [0, .25, .5, .75, 1].map(function (f) { return f * z.top; }), yf: function (v) { return '$' + Math.round(v) + 'k'; }, xt: every(12, function (i) { return [i + 1, 'M' + (i + 1)]; }), gap: 34 }, function (X, Y) {
        if (cum) return poly(every(12, function (i) { return [X(i + 1), Y(z['p' + i])]; }), MA, 3) + poly(every(12, function (i) { return [X(i + 1), Y(z['q' + i])]; }), OR, 6);
        var bw = (X(2) - X(1)) * 0.38; return every(12, function (i) { return r(X(i + 1) - bw - 1, Y(z['p' + i]), bw, Y(0) - Y(z['p' + i]), MA) + r(X(i + 1) + 1, Y(z['q' + i]), bw, Y(0) - Y(z['q' + i]), OR); }).join('');
      });
    });
    poDraw(); dlDraw();
  }
  function poDraw() {
    var scope = DATA.procurement.filter(function (o) { return !S.wbs || PO_WBS[o[0]] === S.wbs; }), cnt = function (f) { return scope.filter(f).length; };
    $('#poSt').innerHTML = ['All', 'Delivered', 'In transit', 'Ordered', 'Pending', 'Overdue'].map(function (s) { return '<button type="button" data-v="' + s + '" aria-pressed="' + (S.po === s) + '">' + s + ' ' + cnt(function (o) { return s === 'All' || (s === 'Overdue' ? late(o) : o[5][1] === s); }) + '</button>'; }).join('');
    var sl = $('#poW'); sl.value = S.pw; fill(sl); $('#poWv').textContent = 'Week ' + S.pw;
    heads($('#tPO'), [['PO'], ['Material'], ['Discipline'], ['Quantity', 1], ['Due'], ['Status']], S.poS);
    var x = function (k) { return (k - 12) / 11 * 100; }, rows = poRows();
    $('#tPO tbody').innerHTML = rows.length ? rows.map(function (o) { var L = late(o); return '<tr><td>' + o[0] + '</td><td>' + esc(o[1]) + '</td><td>' + esc(PO_WBS[o[0]]) + '</td><td class="num">' + esc(o[2]) + '</td><td><span style="display:flex;gap:14px;align-items:center;white-space:nowrap">Week ' + wk(o) + '<span class="due" aria-hidden="true"><em style="left:' + x(S.pw) + '%"></em><i class="' + (L ? 'late' : '') + '" style="left:' + x(wk(o)) + '%"></i></span></span></td><td>' + pill(o[5]) + (L ? ' <b style="color:' + MA + '">' + (S.pw - wk(o)) + ' wk late</b>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="6">No order matches. Clear the search or choose All.</td></tr>';
  }
  var IMP = ['Critical', 'High', 'Medium', 'Low'], STA = ['Open', 'Mitigating', 'Monitoring', 'Closed'];
  function dlDraw() {
    var g = '<span></span>' + STA.map(function (s) { return '<span class="h">' + s + '</span>'; }).join('');
    IMP.forEach(function (i) { g += '<span>' + i + '</span>'; STA.forEach(function (s) { var n = DATA.delays.filter(function (d) { return d[3] === i && d[4][1] === s; }).length, k = i + '/' + s; g += '<button type="button" data-k="' + k + '" data-n="' + n + '"' + (n ? '' : ' disabled') + ' aria-pressed="' + (S.cell === k) + '" aria-label="' + i + ' impact, ' + s.toLowerCase() + ': ' + n + '">' + n + '</button>'; }); });
    $('#mx').innerHTML = g; var c = S.cell.split('/'), rows = DATA.delays.filter(function (d) { return !S.cell || (d[3] === c[0] && d[4][1] === c[1]); });
    $('#dlNote').textContent = S.cell ? rows.length + ' of 10 shown: ' + c[0].toLowerCase() + ' impact, ' + c[1].toLowerCase() + '. Select the square again to clear.' : 'All 10 constraints.';
    $('#tDL thead tr').innerHTML = '<th>Ref</th><th>Constraint</th><th>Category</th><th>Impact</th><th>Status</th>';
    $('#tDL tbody').innerHTML = rows.map(function (d) { return '<tr><td>' + d[0] + '</td><td>' + esc(d[1]) + '</td><td>' + d[2] + '</td><td>' + d[3] + '</td><td>' + pill(d[4]) + '</td></tr>'; }).join('');
  }

  /* ================= 4. Portfolio ================= */
  var emp = function (p) { return p.employer.split(',')[0]; };
  function tree(items, x, y, w, h, out) { /* squarified: keeps blocks close to square */
    if (!items.length) return; var tot = items.reduce(function (a, b) { return a + b.a; }, 0), row = [], best = 1e9, side = Math.min(w, h);
    for (var i = 0; i < items.length; i++) {
      var t2 = row.concat(items[i]), s = t2.reduce(function (a, b) { return a + b.a; }, 0) / tot * w * h, wd = s / side, worst = Math.max.apply(null, t2.map(function (q) { var o = q.a / tot * w * h / wd; return Math.max(o / wd, wd / o); }));
      if (worst > best) break; best = worst; row = t2;
    }
    var rs = row.reduce(function (a, b) { return a + b.a; }, 0) / tot, off = 0, vert = w >= h, th = vert ? w * rs : h * rs;
    row.forEach(function (q) { var f = q.a / (rs * tot), len = (vert ? h : w) * f; out[q.k] = vert ? [x, y + off, th, len] : [x + off, y, len, th]; off += len; });
    if (vert) tree(items.slice(row.length), x + th, y, w - th, h, out); else tree(items.slice(row.length), x, y + th, w, h - th, out);
  }
  function pfDraw() {
    var all = DATA.portfolio, rows = all.filter(function (p) { return S.emp === 'All' || emp(p) === S.emp; }), val = rows.filter(function (p) { return p.value != null; }), sum = val.reduce(function (a, p) { return a + p.value; }, 0), liveN = rows.filter(function (p) { return p.status[0] === 'ok'; }).length;
    var big = val.slice().sort(function (a, b) { return b.value - a.value; })[0], M = function (v) { return v < 1 ? '$' + Math.round(v * 1000) + 'k' : '$' + v.toFixed(1) + 'M'; };
    if (S.sel && !rows.some(function (p) { return p.name === S.sel; })) S.sel = '';
    var emps = ['All']; all.forEach(function (p) { if (emps.indexOf(emp(p)) < 0) emps.push(emp(p)); }); if (emps.indexOf(S.emp) < 0) { S.emp = 'All'; return pfDraw(); }
    $('#pfSay').innerHTML = (S.emp === 'All' ? 'I have planned and controlled' : 'With ' + esc(S.emp) + ' I ' + (liveN ? 'plan and control' : 'planned and controlled')) + ' <b>' + rows.length + (rows.length === 1 ? ' project' : ' projects') + '</b>' + (sum ? ' with ' + M(sum) + ' in stated contract value' : '') + (S.emp === 'All' ? ', across ' + (emps.length - 1) + ' employers. ' + liveN + ' are live now.' : '.');
    tween('pf', { s: sum }, function (z) { set('kF1', sum ? '$' + z.s.toFixed(1) + 'M' : 'Not stated', val.length + ' of ' + rows.length + ' have a stated value'); });
    set('kF2', rows.length, S.emp === 'All' ? emps.length - 1 + ' employers' : S.emp); set('kF3', liveN, liveN ? 'At MCSC Bahrain' : 'Past role'); set('kF4', big ? M(big.value) : 'n/a', big ? big.name : '');
    $('#emps').innerHTML = emps.map(function (e) { return '<button type="button" class="chipb keep" data-e="' + esc(e) + '" aria-pressed="' + (S.emp === e) + '">' + esc(e) + ' ' + (e === 'All' ? all.length : all.filter(function (p) { return emp(p) === e; }).length) + '</button>'; }).join('');
    var box = $('#tree'), W = box.clientWidth, H = box.clientHeight, out = {};
    if (W) {
      tree(val.slice().sort(function (a, b) { return b.value - a.value; }).map(function (p) { return { k: p.name, a: p.value }; }), 0, 0, W, H, out);
      if (!box.children.length) box.innerHTML = all.filter(function (p) { return p.value != null; }).map(function (p) { return '<button type="button" data-p="' + esc(p.name) + '" title="' + esc(p.name) + ', ' + M(p.value) + '" aria-label="' + esc(p.name) + ', ' + M(p.value) + '" class="' + (p.status[0] === 'ok' ? 'live' : '') + '"><b>' + esc(p.name) + '</b><span>' + M(p.value) + '</span></button>'; }).join('');
      $$('button', box).forEach(function (el) { var q = out[el.dataset.p]; el.style.opacity = q ? 1 : 0; el.style.pointerEvents = q ? '' : 'none'; el.tabIndex = q ? 0 : -1; el.setAttribute('aria-hidden', !q); if (!q) { el.style.width = el.style.height = '0px'; el.style.padding = 0; return; } el.style.padding = ''; el.style.left = q[0] + 'px'; el.style.top = q[1] + 'px'; el.style.width = Math.max(4, q[2] - 4) + 'px'; el.style.height = Math.max(4, q[3] - 4) + 'px'; el.classList.toggle('s', q[2] < 260 || q[3] < 120); el.classList.toggle('xs', q[2] < 92 || q[3] < 58); el.setAttribute('aria-pressed', S.sel === el.dataset.p); });
    }
    var d = all.filter(function (p) { return p.name === S.sel; })[0];
    $('#pfDetail').innerHTML = d ? '<b>' + esc(d.name) + '</b><span>' + esc(d.employer) + '</span><span>' + esc(d.orig) + '</span><span>' + esc(d.period) + '</span>' + (LINKS[d.name] ? '<a class="card-link" style="margin:0" href="' + LINKS[d.name] + '">Open the project</a>' : '') : '<span>Select a block or a row to see the project.</span>';
    var k = [function (p) { return p.name; }, function (p) { return p.employer; }, function (p) { return p.orig; }, function (p) { return p.value == null ? -1 : p.value; }, function (p) { return p.period; }, function (p) { return p.status[1]; }][S.pfS[0]];
    heads($('#tPF'), [['Project'], ['Employer and client'], ['Contract value'], ['USD', 1], ['Period'], ['Status']], S.pfS);
    $('#tPF tbody').innerHTML = rows.slice().sort(function (a, b) { var p = k(a), z = k(b); return (p < z ? -1 : p > z ? 1 : 0) * S.pfS[1]; }).map(function (p) { return '<tr class="pick' + (p.name === S.sel ? ' sel' : '') + '" data-p="' + esc(p.name) + '"><td>' + esc(p.name) + '</td><td>' + esc(p.employer) + '</td><td>' + esc(p.orig) + '</td><td class="num">' + (p.value == null ? 'Not stated' : M(p.value)) + '</td><td style="padding-left:14px">' + esc(p.period) + '</td><td>' + pill(p.status) + '</td></tr>'; }).join('');
  }

  /* ================= Tabs, tools and wiring ================= */
  var DRAW = { evm: evmDraw, progress: pgDraw, cost: ctDraw, portfolio: pfDraw };
  function open(tab, user) {
    S.tab = tab; $$('.dtabs button').forEach(function (b) { var on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && user) b.scrollIntoView({ block: 'nearest', inline: 'center' }); $('#v-' + b.dataset.tab).hidden = !on; });
    DRAW[tab](); save();
    if (user) { var top = $('#board').getBoundingClientRect().top + scrollY - $('.dtabs').offsetHeight - 68; if (scrollY > top) scrollTo({ top: top, behavior: 'instant' }); if (typeof window.gtag === 'function') window.gtag('event', 'dashboard_tab', { tab: tab }); }
  }
  $$('.dtabs button').forEach(function (b, i, a) {
    b.addEventListener('click', function () { open(b.dataset.tab, true); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); var n = a[(i + d + a.length) % a.length]; open(n.dataset.tab, true); n.focus(); } });
  });
  var on = function (sel, ev, fn) { $(sel).addEventListener(ev, fn); };
  var stopEV = player($('#evPlay'), $('#evDD'), setDD); player($('#pgPlay'), $('#pgW'), setWk);
  on('#evDD', 'input', function (e) { setDD(+e.target.value); });
  on('#evPace', 'input', function (e) { S.pace = +e.target.value; evmDraw(); save(); });
  on('#evCost', 'input', function (e) { S.cost = +e.target.value; evmDraw(); save(); });
  on('#evPreset', 'click', function (e) { var p = e.target.dataset.p; if (p) { S.pace = p === 'trend' ? p : +p; evmDraw(); save(); } });
  on('#evCostT', 'click', function () { S.cost = 'trend'; evmDraw(); save(); });
  on('#evReal', 'change', function (e) { S.real = e.target.checked; evmDraw(); });
  on('#tEV', 'click', function (e) { var x = e.target.closest('tr.pick'); if (x) setDD(+x.dataset.i); });
  on('#pgW', 'input', function (e) { setWk(+e.target.value); });
  on('#pgCap', 'input', function (e) { S.cap = +e.target.value; pgDraw(); save(); });
  on('#trades', 'click', function (e) { var b = e.target.closest('button'); if (!b) return; var k = b.dataset.t; S.on[k] = S.on[k] ? 0 : 1; if (!TR.some(function (x) { return S.on[x[0]]; })) S.on[k] = 1; pgDraw(); $('#trades [data-t=' + k + ']').focus(); });
  on('#tPG', 'click', function (e) { var x = e.target.closest('tr.pick'); if (x) setWk(+x.dataset.i); });
  on('#wbs', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.wbs = S.wbs === b.dataset.w ? '' : b.dataset.w; ctDraw(); save(); } });
  [['#ctSort', 'sort'], ['#ctUnit', 'unit'], ['#cfMode', 'cf']].forEach(function (p) { on(p[0], 'click', function (e) { if (e.target.dataset.v) { S[p[1]] = e.target.dataset.v; ctDraw(); } }); });
  on('#poSt', 'click', function (e) { var v = e.target.dataset.v; if (v) { S.po = v; poDraw(); $('#poSt [data-v="' + v + '"]').focus(); } });
  on('#poQ', 'input', function (e) { S.q = e.target.value; poDraw(); });
  on('#poW', 'input', function (e) { S.pw = +e.target.value; ctDraw(); save(); });
  on('#mx', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.cell = S.cell === b.dataset.k ? '' : b.dataset.k; dlDraw(); $('#mx [data-k="' + b.dataset.k + '"]').focus(); } });
  on('#emps', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.emp = b.dataset.e; pfDraw(); save(); $('#emps [data-e="' + b.dataset.e + '"]').focus(); } });
  on('#tree', 'click', function (e) { var b = e.target.closest('button'); if (b) { S.sel = S.sel === b.dataset.p ? '' : b.dataset.p; pfDraw(); } });
  [['#tPO', 'poS', poDraw], ['#tPF', 'pfS', pfDraw]].forEach(function (p) {
    on(p[0], 'click', function (e) {
      var b = e.target.closest('th button'), x = e.target.closest('tr.pick');
      if (b) { var c = +b.dataset.c; S[p[1]] = [c, S[p[1]][0] === c ? -S[p[1]][1] : 1]; p[2](); $(p[0] + ' [data-c="' + c + '"]').focus(); }
      else if (x) { S.sel = S.sel === x.dataset.p ? '' : x.dataset.p; pfDraw(); }
    });
  });

  var near = function (n) { return function (v) { var i = clamp(Math.round(v), 1, n()); return { x: i, i: i }; }; };
  live($('#cEV'), near(function () { return EV.pv.length; }), function (i) { var k = i <= known(); return '<b>' + esc(EV.labels[i - 1]) + '</b>' + tipRow('Planned', EV.pv[i - 1].toFixed(1) + '%') + (k && i <= S.dd ? tipRow('Earned', EV.ev[i - 1].toFixed(1) + '%') + tipRow('Actual cost', EV.ac[i - 1].toFixed(1) + '%') : ''); }, setDD);
  live($('#cIX'), near(known), function (i) { return '<b>' + esc(EV.labels[i - 1]) + '</b>' + tipRow('SPI', (EV.ev[i - 1] / EV.pv[i - 1]).toFixed(2)) + tipRow('CPI', (EV.ev[i - 1] / EV.ac[i - 1]).toFixed(2)); }, setDD);
  live($('#cSV'), near(known), function (i) { return '<b>' + esc(EV.labels[i - 1]) + '</b>' + tipRow('Variance', sgn(EV.ev[i - 1] - EV.pv[i - 1]) + ' pts'); }, setDD);
  var w16 = near(function () { return 16; });
  live($('#cMP'), w16, function (i) { return '<b>Week ' + i + '</b>' + TR.filter(function (x) { return S.on[x[0]]; }).map(function (x) { return tipRow(x[1], DATA.manpower[x[0]][i - 1]); }).join(''); }, setWk);
  live($('#cPG'), w16, function (i) { return '<b>Week ' + i + '</b>' + tipRow('Planned', DATA.progress.planned[i - 1] + '%') + tipRow('Actual', DATA.progress.actual[i - 1] + '%'); }, setWk);
  live($('#cPI'), w16, function (i) { return '<b>Week ' + i + '</b>' + tipRow('Index', DATA.productivity[i - 1].toFixed(2)); }, setWk);
  live($('#cCF'), near(function () { return 12; }), function (i) { var F = DATA.cashflow, f = function (a) { return '$' + (S.cf === 'cum' ? a[i - 1] : a[i - 1] - (i > 1 ? a[i - 2] : 0)) + 'k'; }; return '<b>Month ' + i + '</b>' + tipRow('Planned', f(F.planned)) + tipRow('Actual', f(F.actual)); });

  /* ---- Tools ---- */
  var tt; function toast(m) { var e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2600); }
  function csv() {
    var tb = { evm: '#tEV', progress: '#tPG', cost: '#tPO', portfolio: '#tPF' }[S.tab], rows = $$(tb + ' tr').map(function (x) { return $$('th,td', x).map(function (c) { var v = c.textContent.trim(); if (/^[=+\-@]/.test(v) && isNaN(+v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv' })); a.download = 'Plan-and-Control-' + { evm: 'Earned-Value', progress: 'Manpower', cost: 'Purchase-Orders', portfolio: 'Portfolio' }[S.tab] + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast('CSV downloaded');
  }
  $$('[data-act]').forEach(function (b) {
    if (b.dataset.act === 'full' && !document.fullscreenEnabled) b.hidden = true;
    b.addEventListener('click', function () {
      if (b.dataset.act === 'csv') csv();
      if (b.dataset.act === 'full') $('#board').requestFullscreen().catch(function () { toast('This browser does not allow full screen'); });
      if (b.dataset.act === 'link') { var u = location.origin + location.pathname + hash(); if (EV.own && S.tab === 'evm') return toast('Your pasted numbers stay in this browser, so a link cannot carry them'); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast('Link copied. It opens this exact view'); }, function () { toast('Copy the address bar: it holds this view'); }); }
    });
  });
  document.addEventListener('fullscreenchange', function () { setTimeout(function () { DRAW[S.tab](); }, 60); });

  /* ---- Your own numbers ---- */
  var own = $('#own');
  function sampleText() { return 'Month\tPlanned\tEarned\tActual cost\n' + EV.labels.map(function (m, i) { return [m, EV.pv[i], EV.ev[i] == null ? '' : EV.ev[i], EV.ac[i] == null ? '' : EV.ac[i]].join('\t'); }).join('\n'); }
  function parseOwn(text, bacText) {
    var rows = text.split(/\r?\n/).filter(function (x) { return x.trim(); }).map(function (x) { return (x.indexOf('\t') >= 0 ? x.split('\t') : x.split(/[,;]/)).map(function (c) { return c.trim(); }); });
    var n = function (c) { if (c === undefined || c === '' || c === '-') return null; var v = parseFloat(c.replace(/[%$\s,]/g, '')); return isNaN(v) ? NaN : v; };
    if (rows.length && isNaN(n(rows[0][1]))) rows.shift();
    if (rows.length < 3) throw 'Paste at least three months, each with a month name and a planned value.';
    if (rows.length > 120) throw 'That is more than 120 months. Paste a shorter period.';
    var d = { labels: [], pv: [], ev: [], ac: [], own: true }, last = { pv: 0, ev: 0, ac: 0 }, gap = false;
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
    var bac = n(bacText || ''), k = 100 / last.pv, isPct = Math.abs(last.pv - 100) < 0.5;
    ['pv', 'ev', 'ac'].forEach(function (s) { d[s] = d[s].map(function (v) { return v === null ? null : v * k; }); });
    d.bac = bac > 0 ? bac : isPct ? 3900 : last.pv; return d;
  }
  function use(d) { stopEV(); EV = d; T.ev = null; S.pace = S.cost = 'trend'; S.real = false; S.dd = d.own ? known() : 12; evmDraw(); save(); }
  on('#ownOpen', 'click', function () { $('#ownT').value = sampleText(); $('#ownB').value = EV.own ? EV.bac : ''; $('#ownE').textContent = ''; own.showModal(); });
  on('#ownX', 'click', function () { own.close(); });
  on('#ownReset', 'click', function () { use(SAMPLE); own.close(); toast('Back to the sample project'); });
  on('#ownF', 'submit', function (e) {
    e.preventDefault();
    try { var d = parseOwn($('#ownT').value, $('#ownB').value); d.name = $('#ownN').value.trim(); use(d); own.close(); toast('Dashboard drawn from your ' + d.labels.length + ' months'); } catch (m) { $('#ownE').textContent = typeof m === 'string' ? m : 'That could not be read. Check the four columns.'; }
  });

  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { DRAW[S.tab](); }, 120); });
  open(S.tab, false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { DRAW[S.tab](); });
  addEventListener('hashchange', function () { location.reload(); });
})();
