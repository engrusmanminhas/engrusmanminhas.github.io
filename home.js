/* Home page scenes. Scroll position is the only clock: nothing plays by itself, and everything runs backwards when you scroll back. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };

  /* The sample project on this page: cumulative % at each month end, 2026. After September it is the forecast. */
  var PLAN = [0, 2, 6, 12, 20, 30, 42, 55, 67, 78, 87, 95, 100, 100];
  var ACT  = [0, 1.5, 5, 10.5, 18, 27, 38, 50, 61.5, 72, 81.5, 90, 96, 100];
  var DD = 9, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Monotone cubic through the month ends: smooth, never overshoots a reported value */
  function curve(ys) {
    var n = ys.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = ys[i + 1] - ys[i];
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return function (t) {
      t = clamp(t, 0, n - 1); var k = Math.min(n - 2, Math.floor(t)), u = t - k, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * ys[k] + (u3 - 2 * u2 + u) * m[k] + (-2 * u3 + 3 * u2) * ys[k + 1] + (u3 - u2) * m[k + 1];
    };
  }
  var plan = curve(PLAN), act = curve(ACT);
  function line(fn, a, b, X, Y) {
    if (b - a < 0.001) return '';
    var n = Math.max(2, Math.ceil((b - a) * 8)), s = '';
    for (var i = 0; i <= n; i++) { var t = a + (b - a) * i / n; s += (i ? 'L' : 'M') + X(t).toFixed(1) + ',' + Y(fn(t)).toFixed(1); }
    return s;
  }

  /* ---------- Scene runner: eases each scene towards the scroll position ---------- */
  var scenes = [], ticking = false;
  function scene(el, measure, draw) {
    if (!el) return;
    var s = { el: el, measure: measure, draw: draw, cur: null };
    scenes.push(s); return s;
  }
  function frame() {
    var busy = false;
    scenes.forEach(function (s) {
      var goal = s.measure();
      if (s.cur === null || reduce) s.cur = goal;
      var gap = goal - s.cur;
      if (Math.abs(gap) < 0.0004) { if (s.last !== goal) { s.cur = s.last = goal; s.draw(goal); } return; }
      s.cur += gap * 0.16; s.last = null; s.draw(s.cur); busy = true;
    });
    ticking = busy;
    if (busy) requestAnimationFrame(frame);
  }
  function wake() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', wake, { passive: true });

  /* ---------- 1. Hero ---------- */
  var pin = $('.hero-pin'), hero = $('#hero'), hs = $('.hero-curve'), photo = $('.hero-photo'), key = $('.hero-key');
  var intro = reduce ? 1 : 0, heroP = 0;
  function drawHero() {
    var W = hero.clientWidth, H = hero.clientHeight, wide = innerWidth > 860, p = heroP;
    hs.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var e = p * p * (3 - 2 * p);
    var base = mix(wide ? 0.035 : 0.05, 1.12, e), amp = mix(wide ? 0.42 : 0.2, 0.06, e) * intro;
    var from = (wide ? 0.33 : 0.12) * (1 - e), X = function (t) { return (from + (1 - from) * t / 13) * W; };
    var Ya = function (v) { return H - (base + amp * v / 100) * H; };
    var Yp = function (v) { return Ya(v) - (1 - e) * 6 - H * 0.008; };
    $('.fill', hs).setAttribute('d', 'M0,' + Ya(0) + line(act, 0, 13, X, Ya).replace('M', 'L') + 'L' + W + ',' + (H + 2) + 'L0,' + (H + 2) + 'Z');
    $('.plan', hs).setAttribute('d', 'M0,' + Yp(0) + line(function (t) { return plan(t) * 1.06; }, 0, 13, X, Yp).replace('M', 'L'));
    $('.plan', hs).style.opacity = clamp(1 - p * 1.6, 0, 1) * intro;
    key.style.opacity = clamp(1 - p * 4, 0, 1) * intro;
    if (wide) photo.style.transform = 'translateY(' + (e * 16).toFixed(2) + '%)';
    else photo.style.transform = '';
    hero.style.opacity = wide ? 1 - clamp((p - 0.86) / 0.13, 0, 1) : 1;
    hero.style.visibility = wide && p > 0.99 ? 'hidden' : '';
  }
  scene(pin, function () {
    var r = pin.getBoundingClientRect();
    if (innerWidth > 860) return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    return clamp((innerHeight * 0.45 - r.bottom + innerHeight * 0.2) / (innerHeight * 0.65), 0, 1) * 0.6;
  }, function (p) { heroP = p; drawHero(); });
  if (!reduce && hero) {
    var t0 = null;
    var rise = function (now) {
      if (t0 === null) t0 = now;
      var u = clamp((now - t0) / 1300, 0, 1); intro = 1 - Math.pow(1 - u, 4); drawHero();
      if (u < 1) requestAnimationFrame(rise);
    };
    requestAnimationFrame(rise);
  }

  /* ---------- 2. Run the project ---------- */
  var run = $('.run'), box = $('.run-chart'), svg = $('.run-chart svg'), logs = $$('.run-log li');
  var out = { plan: $('#kPlan'), act: $('#kAct'), gap: $('#kGap'), spi: $('#kSpi') };
  function txt(x, y, s, a, extra) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || 'start') + '" ' + (extra || 'fill="#E3BFA3"') + '>' + s + '</text>'; }
  function drawRun(p) {
    var W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    var small = W < 560, m = { l: small ? 46 : 52, r: small ? 10 : 24, t: 30, b: 30 };
    /* first 70% of the scroll is January to September, the rest is the forecast */
    var t = clamp(p / 0.66, 0, 1) * DD, f = clamp((p - 0.72) / 0.22, 0, 1), fe = DD + f * (13 - DD);
    var X = function (k) { return m.l + k / 13 * (W - m.l - m.r); }, Y = function (v) { return H - m.b - v / 100 * (H - m.t - m.b); };
    var g = '', i;
    [0, 25, 50, 75, 100].forEach(function (v) {
      g += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#FEFBF3" stroke-opacity="' + (v ? .16 : .6) + '"/>' + txt(m.l - 8, Y(v) + 5, v + '%', 'end');
    });
    for (i = 0; i < 13; i++) if (!small || i % 3 === 0) g += txt(X(i) + 4, H - 8, MON[i % 12] + (i === 12 ? ' 27' : ''), 'start');
    /* the gap between plan and actual is the story, so it is filled */
    if (t > 0.05) {
      var back = '', n = Math.ceil(t * 8);
      for (i = n; i >= 0; i--) back += 'L' + X(t * i / n).toFixed(1) + ',' + Y(act(t * i / n)).toFixed(1);
      g += '<path d="' + line(plan, 0, t, X, Y) + back + 'Z" fill="#E88C2B" fill-opacity=".28"/>';
    }
    g += '<path d="' + line(plan, 0, 12, X, Y) + '" fill="none" stroke="#FEFBF3" stroke-width="2.5"/>';
    g += '<path d="' + line(act, 0, t, X, Y) + '" fill="none" stroke="#E88C2B" stroke-width="' + (small ? 5 : 7) + '" stroke-linecap="round"/>';
    if (f > 0) g += '<path d="' + line(act, DD, fe, X, Y) + '" fill="none" stroke="#E88C2B" stroke-width="' + (small ? 4 : 5) + '" stroke-dasharray="3 9" stroke-linecap="round"/>';
    if (f > 0.25) g += '<line x1="' + X(12) + '" x2="' + X(12) + '" y1="' + Y(100) + '" y2="' + Y(0) + '" stroke="#FEFBF3" stroke-width="2" stroke-dasharray="2 6"/>' + txt(X(12) - 8, Y(0) - 12, small ? 'Contract' : 'Contract finish', 'end', 'fill="#FEFBF3"');
    if (f > 0.98) g += '<path d="M' + X(13) + ',' + (Y(100) - 10) + 'l10,10l-10,10l-10,-10z" fill="#E88C2B"/>';
    var x = X(t), a = act(t), b = plan(t), right = t > 6.4;
    g += '<line x1="' + x + '" x2="' + x + '" y1="' + (m.t - 6) + '" y2="' + Y(0) + '" stroke="#FEFBF3" stroke-width="2"/>';
    g += '<circle cx="' + x + '" cy="' + Y(a) + '" r="' + (small ? 7 : 10) + '" fill="#E88C2B" stroke="#4E0401" stroke-width="3"/><circle cx="' + x + '" cy="' + Y(b) + '" r="' + (small ? 5 : 6) + '" fill="#FEFBF3" stroke="#4E0401" stroke-width="3"/>';
    var mo = Math.min(8, Math.floor(t)), day = t >= DD ? 30 : 1 + Math.floor((t - mo) * new Date(2026, mo + 1, 0).getDate());
    g += txt(x + (right ? -10 : 10), m.t + 6, 'Data date ' + day + ' ' + MON[mo], right ? 'end' : 'start', 'fill="#FEFBF3" font-weight="650"');
    if (t > 2.2) {
      g += txt(x + (small ? 12 : 18), Y(a) + (small ? 20 : 24), 'Actual', 'start', 'fill="#E88C2B" font-weight="650"');
      g += txt(x - 14, Y(b) - 8, 'Planned', 'end', 'fill="#FEFBF3" font-weight="650"');
    }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = g;
    out.plan.textContent = b.toFixed(1) + '%'; out.act.textContent = a.toFixed(1) + '%';
    out.gap.textContent = (b - a).toFixed(1); out.spi.textContent = (t < 0.15 ? ACT[1] / PLAN[1] : a / b).toFixed(2);
    var at = f > 0.05 ? 4 : t >= 8.95 ? 3 : t >= 7.8 ? 2 : t >= 4.8 ? 1 : 0;
    logs.forEach(function (li, k) { li.classList.toggle('on', reduce || k === at); });
  }
  scene(run, function () {
    if (reduce) return 1;
    var r = run.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
  }, drawRun);

  /* ---------- 3. Career Gantt ---------- */
  var G0 = 2018.75, now = new Date(), NOW = now.getFullYear() + (now.getMonth() + now.getDate() / 31) / 12, G1 = Math.max(2027.45, NOW + 0.45);
  var gx = function (y) { return (y - G0) / (G1 - G0) * 100; };
  var axis = $('.g-axis'), lines = $('.g-lines');
  if (axis) {
    for (var y = 2019; y <= Math.floor(G1); y++) {
      if (gx(y) < 95) axis.insertAdjacentHTML('beforeend', '<span style="left:' + gx(y) + '%">' + y + '</span>');
      lines.insertAdjacentHTML('beforeend', '<i style="left:' + gx(y) + '%"></i>');
    }
    lines.insertAdjacentHTML('beforeend', '<i class="now" style="left:' + gx(NOW) + '%"></i>');
    $$('.g-row').forEach(function (row) {
      var bar = $('.g-bar i', row), a = +row.dataset.from, b = row.dataset.to === 'now' ? NOW : +row.dataset.to;
      bar.style.left = gx(a) + '%'; bar.style.width = (gx(b) - gx(a)) + '%';
      scene(row, function () { return reduce ? 1 : clamp((innerHeight * 0.92 - row.getBoundingClientRect().top) / (innerHeight * 0.5), 0, 1); },
        function (p) { bar.style.setProperty('--p', p.toFixed(3)); });
    });
  }

  /* ---------- 4. Photo drift and stacking blocks ---------- */
  var ph = $('.about-img'), im = $('.about-img img');
  if (!reduce) scene(ph, function () { var r = ph.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1); },
    function (p) { im.style.transform = 'translateY(' + (-13.5 * p).toFixed(2) + '%)'; });
  /* A block taller than the screen must scroll normally, or its lower half could never be read */
  function fitPiles() { $$('.pile').forEach(function (el) { el.classList.toggle('free', el.offsetHeight > innerHeight - 76); }); }
  fitPiles(); addEventListener('resize', fitPiles); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPiles);
  if (!reduce) $$('.pile').forEach(function (el, i, all) {
    var next = all[i + 1]; if (!next) return;
    scene(el, function () { var a = el.getBoundingClientRect(), b = next.getBoundingClientRect(); return el.classList.contains('free') ? 0 : clamp((a.top + el.offsetHeight - b.top) / el.offsetHeight, 0, 1); },
      function (p) { el.style.transform = 'scale(' + (1 - 0.06 * p).toFixed(4) + ')'; });
  });

  /* ---------- 5. Report tabs ---------- */
  var tabs = $$('.tabs [role=tab]');
  function pick(t, focus) {
    tabs.forEach(function (b) { var on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* ---------- 6. A working piece of the dashboard: recovery pace against forecast finish ---------- */
  var mini = $('#miniBars');
  if (mini && window.DashEngine) {
    /* The same sample project as the dashboards page, at month 12 */
    var E = window.DashEngine, AT = 12;
    mini.innerHTML = '<p class="mini-big"><b id="mFin"></b><span id="mTxt" role="status"></span></p><div class="mini-track" aria-hidden="true"><i class="d"></i><i class="r"></i><em></em></div><label for="mPace">Pace of the remaining work <b id="mVal"></b></label><input type="range" class="rng" id="mPace" min="70" max="140" step="1" value="90">';
    var rng = $('#mPace');
    var upd = function () {
      var v = +rng.value, fin = E.forecast(AT * E.MONTH, { pace: v / 100 }).fin / E.MONTH, late = fin - 18, span = 24;
      $('#mFin').textContent = 'Month ' + fin.toFixed(1);
      $('#mTxt').textContent = Math.abs(late) < 0.05 ? 'On the planned finish' : Math.abs(late).toFixed(1) + (late > 0 ? ' months late' : ' months early');
      $('#mVal').textContent = v + '% of plan';
      $('.d', mini).style.width = AT / span * 100 + '%';
      $('.r', mini).style.left = AT / span * 100 + '%'; $('.r', mini).style.width = (fin - AT) / span * 100 + '%';
      $('em', mini).style.left = 18 / span * 100 + '%';
      rng.style.setProperty('--v', (v - 70) / 70 * 100 + '%');
    };
    rng.addEventListener('input', upd); upd();
  }

  addEventListener('resize', function () { scenes.forEach(function (s) { s.last = null; s.cur = null; }); wake(); });
  wake();
})();
