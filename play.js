/* Run the project: the page. The model is in play-engine.js. */
{
const P = window.Play, R = P.RULES, $ = id => document.getElementById(id);
const SITE = 'https://planandcontrol.com/';
const PLAY_URL = 'https://planandcontrol.com/play.html';
const SAVE = 'pc-run-the-project-1';
const SPAN = 212; // working days across the chart
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
const day = d => { const x = P.dateOf(d); return x.getUTCDate() + ' ' + MON[x.getUTCMonth()]; };
const days = n => n + (n === 1 ? ' day' : ' days');
const money = k => (k < 0 ? '-' : '') + '$' + Math.round(Math.abs(k)) + 'k';
const pct = d => Math.min(100, d / SPAN * 100) + '%';

let s, turnStart, history, log, openId, busy = false, view = 'start', pendingEvent = false;

function fresh() {
  s = P.create();
  history = [];
  // Actual progress before the player arrives, as a straight run for each started activity.
  for (let d = 0; d <= R.start; d += 4) {
    let v = 0;
    P.ACTS.forEach(x => { const a = s.a[x.id]; if (a.s !== null) v += x.bud * a.p * Math.min(1, Math.max(0, (d - a.s) / ((a.f ?? R.start) - a.s))); });
    history.push([d, v]);
  }
  log = [[R.start, 'You took over. The foundations finished 10 days late and the steel started late behind them.']];
  openId = 'C';
  turnStart = P.forecast(s, false).finish;
  pendingEvent = false;
}

/* ---------- saving ---------- */
function save() { try { localStorage.setItem(SAVE, JSON.stringify({ s, turnStart, history, log, openId, view, pendingEvent })); } catch (e) { /* private mode */ } }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE));
    if (!d || !d.s || !d.s.a || !d.s.a.L) return false;
    ({ s, turnStart, history, log, openId, view, pendingEvent } = d);
    return view !== 'start';
  } catch (e) { return false; }
}

/* ---------- the site drawing ---------- */
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
function drawSite() {
  const M = '#4E0401', C = '#FEFBF3', B = '#A64B14', S = '#F9E4C8';
  $('site').innerHTML = `<svg viewBox="0 0 800 300" preserveAspectRatio="xMidYMax ${innerWidth < 700 ? 'slice' : 'meet'}">
  <path d="M-900 236H1700V310H-900Z" fill="${M}"/>
  <g data-g="crane"><path d="M430 236V24M424 236V24M424 60l6-14-6-14M250 24H560M250 24l177-14 133 14M540 24v16h16V24" stroke="${M}" stroke-width="3" fill="none"/>
    <g class="hook"><path d="M330 24V84" stroke="${M}" stroke-width="2"/><path d="M316 84h28v7h-28z" fill="${C}"/></g></g>
  <g data-g="B">${range(8, i => `<path class="up" d="M${184 + i * 54} 274h50v9h-50z" fill="${B}"/>`)}</g>
  <g data-g="A">${range(8, i => `<path class="up" d="M${190 + i * 56} 236h28v26h-28z" fill="${S}"/>`)}</g>
  <g data-g="E">${range(8, i => `<path class="up" d="M${184 + i * 54.5} 229h55v8h-55z" fill="${C}"/>`)}</g>
  <g data-g="C">${range(8, i => `<g class="up"><path d="M${200 + i * 56} 120h8v112h-8z" fill="${M}"/>${i < 7 ? `<path d="M${204 + i * 56} 122h56M${204 + i * 56} 142h56M${204 + i * 56} 142l28-20 28 20" stroke="${M}" stroke-width="4" fill="none"/>` : ''}</g>`)}</g>
  <g data-g="D">${range(14, i => `<path class="up" d="M${196 + i * 29.2} 112h28.4v118h-28.4z" fill="${i % 2 ? C : '#FCF1E0'}"/>`)}</g>
  <g data-g="Dx" class="fade"><path d="M190 106h420v8H190z" fill="${M}"/>${[0, 1, 2].map(i => `<path d="M${318 + i * 88} 176h54v54h-54z" fill="${M}"/><path d="M${318 + i * 88} 190h54M${318 + i * 88} 203h54M${318 + i * 88} 216h54" stroke="${B}" stroke-width="2"/>`).join('')}</g>
  <g data-g="G">${range(4, i => `<g class="up"><path d="M${236 + i * 88} 80h62v26h-62z" fill="${S}" stroke="${M}" stroke-width="3"/><circle cx="${252 + i * 88}" cy="93" r="8" fill="${M}"/><circle cx="${282 + i * 88}" cy="93" r="8" fill="${M}"/></g>`)}</g>
  <g data-g="H">${range(9, i => i < 7 ? `<path class="up" d="M${222 + i * 54} 97h54" stroke="${B}" stroke-width="5"/>` : `<path class="up" d="M600 ${97 + (i - 7) * 66}v66" stroke="${B}" stroke-width="6"/>`)}</g>
  <g data-g="I">${range(7, i => `<g class="up"><path d="M${222 + i * 56} 130h30" stroke="${M}" stroke-width="3"/><path d="M${228 + i * 56} 133h18v8h-18z" fill="#E88C2B"/></g>`)}</g>
  <g data-g="J">${range(3, i => `<g class="up"><path d="M${622 + i * 28} 188h24v44h-24z" fill="${C}" stroke="${M}" stroke-width="3"/><path d="M${628 + i * 28} 197h12M${628 + i * 28} 205h12" stroke="${M}" stroke-width="3"/></g>`)}</g>
  <g data-g="K">${range(3, i => `<g class="up"><path transform="translate(${345 + i * 88} 203)" d="M0-16V16M-14-8L14 8M-14 8L14-8" stroke="${C}" stroke-width="4"/></g>`)}</g>
  <g data-g="L" class="fade"><path d="M206 106V48" stroke="${M}" stroke-width="4"/><path d="M208 48h50l-10 12 10 12h-50z" fill="${C}"/></g>
  <g data-g="truck"><path d="M0 196h74v32H0z" fill="${S}" stroke="${M}" stroke-width="3"/><path d="M78 206h20l10 12v10H78z" fill="${M}"/><circle cx="18" cy="230" r="7" fill="${M}" stroke="${C}" stroke-width="2"/><circle cx="56" cy="230" r="7" fill="${M}" stroke="${C}" stroke-width="2"/><circle cx="94" cy="230" r="7" fill="${M}" stroke="${C}" stroke-width="2"/></g>
  <g data-g="men"></g></svg>`;
}
let menKey = '';
function paintSite() {
  const g = n => $('site').querySelector(`[data-g="${n}"]`);
  'ABCDEGHIJK'.split('').forEach(id => {
    const k = g(id).children, p = s.a[id].p;
    for (let i = 0; i < k.length; i++) k[i].classList.toggle('on', p > 0 && p * k.length >= i + 0.5);
  });
  g('Dx').classList.toggle('on', s.a.D.p >= 1);
  g('L').classList.toggle('on', s.a.L.p >= 1);
  g('crane').style.display = s.a.G.p >= 1 && s.a.D.p >= 1 ? 'none' : '';
  g('truck').style.display = s.a.G.p >= 1 ? 'none' : '';
  g('truck').setAttribute('transform', `translate(${-120 + 185 * s.a.F.p} 0)`);
  // One worker for each normal crew, two more for each extra crew, near their work.
  const at = { A: 230, B: 270, C: 520, D: 470, E: 340, G: 300, H: 590, I: 400, J: 660, K: 380, L: 200 };
  const men = [];
  P.ACTS.forEach(x => { const a = s.a[x.id]; if (!x.supplier && a.f === null && a.s !== null) for (let i = 0; i < 2 + a.crew * 2; i++) men.push(at[x.id] + i * 17); });
  if (men.join() !== menKey) {
    menKey = men.join();
    g('men').innerHTML = men.map(x => `<g class="man"><path d="M${x} 214h9v13h-9z" fill="#A64B14" stroke="#4E0401" stroke-width="1.5"/><path d="M${x + 1} 227h3v9h-3zM${x + 5} 227h3v9h-3z" fill="#4E0401"/><circle cx="${x + 4.5}" cy="209" r="4.5" fill="#F9E4C8"/><path d="M${x - 2} 208a6.5 6.5 0 0 1 13 0z" fill="#FEFBF3" stroke="#4E0401" stroke-width="1.5"/></g>`).join('');
  }
}

/* ---------- figures ---------- */
function paintKpis(f) {
  const late = Math.round(f.late), over = f.eac - P.BAC;
  $('kFin').textContent = day(f.finish);
  $('kLate').textContent = late > 0 ? days(late) + ' late' : late < 0 ? days(-late) + ' early' : 'on time';
  $('kSpi').textContent = (P.ev(s) / P.pv(s.t)).toFixed(2);
  $('kCpi').textContent = (P.ev(s) / s.ac).toFixed(2);
  $('kEac').textContent = '$' + (f.eac / 1000).toFixed(2) + 'M';
  $('kOver').textContent = money(Math.abs(over)) + (over >= 0 ? ' over' : ' under');
}

/* ---------- schedule ---------- */
function buildRows() {
  $('axis').innerHTML = MON.map((m, i) => {
    let d = 1; while (d < SPAN && P.dateOf(d).getUTCMonth() < i) d++;
    return d < SPAN - 8 ? `<span style="left:${pct(d - 1)}">${m}</span>` : '';
  }).join('');
  $('rows').innerHTML = P.ACTS.map(x => `<li class="row" data-id="${x.id}">
    <button class="head" type="button" id="h${x.id}" aria-controls="c${x.id}">
      <span class="name"><b>${x.name}</b><span class="st"></span></span>
      <span class="lane"><i class="base" style="left:${pct(P.BASE[x.id].s)};width:${pct(x.dur)}"></i><i class="left"></i><i class="got"></i><i class="due"></i><i class="now"></i></span>
    </button><div class="ctl" id="c${x.id}" hidden></div></li>`).join('');
  $('rows').querySelectorAll('.head').forEach(b => b.addEventListener('click', () => {
    const id = b.parentNode.dataset.id;
    if (busy || s.a[id].f !== null) return;
    openId = openId === id ? null : id;
    paint(); save();
  }));
}
function paintRows(f) {
  P.ACTS.forEach(x => {
    const row = $('h' + x.id).parentNode, a = s.a[x.id], w = f.a[x.id], q = c => row.querySelector(c);
    const fin = a.f !== null, crit = w.critical;
    row.classList.toggle('is-done', fin);
    row.classList.toggle('is-crit', crit);
    q('.left').style.cssText = `left:${pct(w.s)};width:${pct(w.f - w.s)}`;
    q('.got').style.cssText = `left:${pct(w.s)};width:${pct((w.f - w.s) * (fin ? 1 : a.s === null ? 0 : Math.min(1, (s.t - w.s) / (w.f - w.s))))}`;
    q('.due').style.left = pct(s.contract);
    q('.now').style.left = pct(s.t);
    const on = [a.crew ? `+${a.crew} crew${a.crew > 1 ? 's' : ''}` : '', a.ot ? 'overtime' : '', a.seq && a.s === null ? 'overlap' : ''].filter(Boolean).join(', ');
    const status = fin ? 'Done ' + day(a.f) : crit ? '<span class="crit">Critical</span>' : days(w.float) + ' float';
    q('.st').innerHTML = (on ? `<span class="tags">${on}</span> ` : '') + status;
    const open = openId === x.id && !fin && !busy;
    row.classList.toggle('open', open);
    $('h' + x.id).setAttribute('aria-expanded', open);
    $('c' + x.id).hidden = !open;
    if (open) paintControls(x, a, f); else $('c' + x.id).innerHTML = '';
  });
}
function paintControls(x, a, f) {
  const box = $('c' + x.id), free = R.pool - P.crewsUsed(s), moved = Math.round(turnStart - f.finish);
  const focus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : '';
  let h = '';
  if (x.supplier) h = `<p>The supplier is building and shipping the chillers. ${Math.round(a.p * 100)}% done. Your crews cannot help here.</p>`;
  else {
    h = `<div><p><strong>Extra crews</strong><small>30% faster with one, 45% with two</small></p><div class="seg" role="group" aria-label="Extra crews on ${x.name}">${[0, 1, 2].map(n => `<button type="button" id="n${n}" data-crew="${n}" aria-pressed="${a.crew === n}"${n > a.crew + free ? ' disabled' : ''}>${n}</button>`).join('')}</div></div>
    <label for="ot"><p><strong>Overtime</strong><small>${a.otDays >= R.otLimit - 0.01 ? 'The crew is tired: now only 5% faster' : '15% faster for 4 weeks, then 5%'}</small></p><input type="checkbox" class="sw" id="ot"${a.ot ? ' checked' : ''}></label>`;
    if (x.seq) h += `<label for="sq"><p><strong>Overlap</strong><small>${a.s !== null ? 'Already started, too late to change' : s.a[x.seq.on].f !== null ? 'The work before it is finished, no overlap needed' : x.seq.text + '. The work takes 30% longer'}</small></p><input type="checkbox" class="sw" id="sq"${a.seq ? ' checked' : ''}${a.s !== null || s.a[x.seq.on].f !== null ? ' disabled' : ''}></label>`;
    const helped = a.crew || a.ot || (a.seq && a.s === null);
    const txt = moved > 0 ? `Your choices this turn win ${days(moved)}.` : moved < 0 ? `Your choices this turn lose ${days(-moved)}.`
      : helped && !f.a[x.id].critical ? 'No days won. This activity has float, so handover does not move.' : 'No change to the finish yet.';
    h += `<p class="effect" role="status">${txt}</p>`;
  }
  box.innerHTML = h;
  if (focus && $(focus)) $(focus).focus({ preventScroll: true });
  const change = fn => { fn(); paint(); save(); };
  box.querySelectorAll('[data-crew]').forEach(b => b.addEventListener('click', () => change(() => { a.crew = +b.dataset.crew; })));
  if ($('ot') && box.contains($('ot'))) $('ot').addEventListener('change', e => change(() => { a.ot = e.target.checked; }));
  if ($('sq') && box.contains($('sq'))) $('sq').addEventListener('change', e => change(() => { a.seq = e.target.checked; }));
}

/* ---------- S-curve ---------- */
function paintCurve(f) {
  const W = $('curve').clientWidth || 330, H = 210, L = 2, T = 20, Bm = 24, Rr = 2;
  const X = d => L + d / SPAN * (W - L - Rr), Y = v => T + (1 - v / P.BAC) * (H - T - Bm);
  const path = a => a.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  const plan = []; for (let d = 0; d <= P.BASE.L.f; d += 3) plan.push([d, P.pv(d)]);
  const act = history.concat([[s.t, P.ev(s)]]);
  const ahead = [[s.t, P.ev(s)]];
  if (!P.done(s)) { const c = P.clone(s); while (!P.done(c)) { P.advance(c, c.t + 6); ahead.push([c.t, P.ev(c)]); } }
  $('curve').innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="S-curve. ${Math.round(P.ev(s) / P.BAC * 100)}% done against ${Math.round(P.pv(s.t) / P.BAC * 100)}% planned.">
  <path d="${path(act)}L${X(s.t)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="#4E0401"/>
  <path d="${path(ahead)}" fill="none" stroke="#4E0401" stroke-width="2.5" stroke-dasharray="2 5"/>
  <path d="${path(plan)}" fill="none" stroke="#E88C2B" stroke-width="4"/>
  <path d="M0 ${Y(0)}H${W}" stroke="#4E0401" stroke-width="2"/>
  <text x="0" y="13">Planned ${Math.round(P.pv(s.t) / P.BAC * 100)}%, done ${Math.round(P.ev(s) / P.BAC * 100)}%</text>
  <text x="0" y="${H - 6}">Jan</text><text x="${X(s.contract)}" y="${H - 6}" text-anchor="middle">${day(s.contract)}</text></svg>`;
}

function paintLog() {
  $('log').replaceChildren(...log.slice().reverse().map(([d, t]) => {
    const li = document.createElement('li'), b = document.createElement('b');
    b.textContent = day(d); li.append(b, t); return li;
  }));
}

function paint(quick) {
  const f = P.forecast(s, !quick);
  if (quick) P.ACTS.forEach(x => { const o = lastCrit[x.id]; f.a[x.id].critical = o.critical && s.a[x.id].f === null; f.a[x.id].float = o.float; });
  else lastCrit = f.a;
  paintKpis(f); paintSite(); paintRows(f); paintCurve(f);
  const free = R.pool - P.crewsUsed(s);
  $('crews').textContent = busy ? 'Working, ' + day(s.t) : `${day(s.t)}. ${free === 0 ? 'Both extra crews placed' : free === 1 ? '1 extra crew free' : '2 extra crews free'}`;
  if (!quick) paintLog();
}
let lastCrit = {};

/* ---------- turns ---------- */
function setView(v) { view = v; document.body.dataset.view = v; }

function run() {
  if (busy || pendingEvent) return;
  scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  busy = true; $('run').disabled = true; document.body.classList.add('running');
  const from = s.t, to = from + R.turn, ms = still ? 0 : 2600, t0 = performance.now();
  let mark = from;
  const step = now => {
    const k = ms ? Math.min(1, (now - t0) / ms) : 1;
    P.advance(s, from + (to - from) * k);
    if (s.t - mark >= 2) { history.push([s.t, P.ev(s)]); mark = s.t; }
    paint(true);
    if (k < 1 && !P.done(s)) requestAnimationFrame(step); else land();
  };
  requestAnimationFrame(step);
}
function land() {
  busy = false; $('run').disabled = false; document.body.classList.remove('running');
  s.turn++;
  history.push([s.t, P.ev(s)]);
  if (P.done(s)) { log.push([s.t, 'Handover. The keys are with the client.']); setView('end'); paint(); showEnd(); save(); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); return; }
  pendingEvent = !!P.eventFor(s);
  nextTurn();
  if (pendingEvent) showEvent();
}
function nextTurn() {
  const f = P.forecast(s);
  turnStart = f.finish;
  // Open the running critical activity, so the next useful choice is in view.
  const next = P.ACTS.find(x => f.a[x.id].critical && !x.supplier) || P.ACTS.find(x => s.a[x.id].f === null && !x.supplier);
  openId = next ? next.id : null;
  paint(); save();
}
function showEvent() {
  const hit = P.eventFor(s);
  if (!hit) { pendingEvent = false; return; }
  const { e, id } = hit, f = P.forecast(s).a[id];
  $('evT').textContent = e.title;
  $('evX').textContent = e.text;
  $('evF').textContent = `${P.BY[id].name}: ${f.critical ? 'on the critical path, no float.' : days(f.float) + ' of float.'}`;
  $('evO').replaceChildren(...e.opts.map(o => {
    const b = document.createElement('button'), t = document.createElement('b');
    b.type = 'button'; t.textContent = o.label; b.append(t, o.note);
    b.addEventListener('click', () => {
      const before = P.finishOf(s);
      o.go(s, id); pendingEvent = false;
      const n = Math.round(P.finishOf(s) - before);
      log.push([s.t, `${o.log} ${n > 0 ? `Handover moved by ${days(n)}.` : 'Handover did not move.'}`]);
      $('ev').close(); nextTurn();
    });
    return b;
  }));
  if (!$('ev').open) $('ev').showModal();
}

/* ---------- the end ---------- */
function verdict(r) {
  if (r.total >= 85) return 'You brought it back';
  if (r.total >= 65) return 'Good recovery';
  if (r.total >= 45) return 'Partly recovered';
  return 'The delay won';
}
const lateText = r => r.late ? days(r.late) + ' late' : r.early ? days(r.early) + ' early' : 'on time';
function showEnd() {
  const r = P.score(s);
  const alone = P.create(); let n = 0;
  while (!P.done(alone)) { P.advance(alone, alone.t + R.turn); alone.turn++; const h = P.eventFor(alone); if (h) h.e.opts[h.e.id === 'port' ? 1 : 0].go(alone, h.id); if (++n > 40) break; }
  const doing = Math.round(alone.t - alone.contract);
  const learn = r.late > 0 && r.cost >= 30 ? 'You kept the cost close, but the critical path needed more help. Put crews there early, while there is still work left to speed up.'
    : r.late === 0 && r.cost < 20 ? 'You made the date and paid a lot for it. Help on activities with float costs money and wins no days.'
    : r.late > 0 ? 'The cost went up and the date still slipped. Only days won on the critical path move handover.'
    : 'You made the date at a fair cost, which is what a recovery plan is for.';
  $('end').innerHTML = `<div class="endin"><div>
    <h2>${verdict(r)}: ${r.total} out of 100</h2>
    <p>You handed over on ${day(s.t)}, ${lateText(r)}. ${learn}</p>
    <table class="sum"><tbody>
      <tr><td>Time, contract date ${day(s.contract)}</td><td>${r.time} of 65</td></tr>
      <tr><td>Cost, final CPI ${r.cpi.toFixed(2)}</td><td>${r.cost} of 35</td></tr>
      <tr><td>Spent over budget</td><td>${money(r.over)}</td></tr>
      <tr><td>Delay damages at $${R.damages}k a day</td><td>${money(r.damages)}</td></tr>
      <tr><td>Finish if nobody had acted</td><td>${days(doing)} late</td></tr>
    </tbody></table>
    <p>Your final SPI is 1.00. It always is once the work is complete${r.late ? ', even on a late project' : ''}, so watch the critical path and the finish date as well.</p>
    <div class="acts"><a class="btn" href="${SITE}#contact" target="_blank" rel="noopener">Contact me</a><button class="btn ghost" type="button" id="again">Play again</button></div>
    <p class="small">Need this on a real project? Write to <a href="mailto:usman@planandcontrol.com">usman@planandcontrol.com</a></p>
  </div><div class="share">
    <img id="card" alt="Score card: ${r.total} out of 100, ${lateText(r)}, CPI ${r.cpi.toFixed(2)}">
    <p class="small">Press and hold the card to save it.</p>
    <div class="acts"><button class="btn" type="button" id="copy">Copy post text</button><a class="btn ghost" id="li" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(PLAY_URL)}">Share on LinkedIn</a></div>
    <p class="small" id="shareMsg" role="status"></p>
  </div></div>`;
  $('again').addEventListener('click', restart);
  $('copy').addEventListener('click', () => {
    const t = `I took over a project that was 14 days late and handed it over ${r.late || r.early ? lateText(r) : 'on time'}, with a CPI of ${r.cpi.toFixed(2)}. Score: ${r.total} out of 100.\n\nCan you beat it? ${PLAY_URL}`;
    const fail = () => { $('shareMsg').textContent = t; };
    try { navigator.clipboard.writeText(t).then(() => { $('shareMsg').textContent = 'Copied. Paste it into your post.'; }, fail); } catch (e) { fail(); }
  });
  drawCard(r);
}
async function drawCard(r) {
  try { await document.fonts.load('740 100px Archivo'); } catch (e) { /* falls back to Arial */ }
  const c = document.createElement('canvas'); c.width = c.height = 1080;
  const g = c.getContext('2d'), M = '#4E0401', O = '#E88C2B', C = '#FEFBF3';
  const type = (px, w = 740, st = 'condensed') => { g.font = `${w} ${px}px Archivo, Arial`; if ('fontStretch' in g) g.fontStretch = st; if ('letterSpacing' in g) g.letterSpacing = w > 700 ? -px * 0.02 + 'px' : '0px'; };
  g.fillStyle = O; g.fillRect(0, 0, 1080, 1080);
  // Lower band: the player's own S-curve against the plan.
  const X = d => d / Math.max(s.t, 162) * 1080, Y = v => 1080 - v / P.BAC * 380;
  g.fillStyle = M; g.beginPath(); g.moveTo(0, 1080); history.forEach(p => g.lineTo(X(p[0]), Y(p[1]))); g.lineTo(1080, Y(P.BAC)); g.lineTo(1080, 1080); g.fill();
  g.strokeStyle = C; g.lineWidth = 7; g.beginPath(); for (let d = 0; d <= Math.max(s.t, 162); d += 2) g.lineTo(X(d), Y(P.pv(d))); g.stroke();
  g.fillStyle = M; type(76); g.fillText('Run the project', 64, 210);
  type(330); g.fillText(r.total, 54, 490);
  const w = g.measureText(String(r.total)).width;
  type(64); g.fillText('out of 100', 84 + w, 400);
  type(44, 600, 'normal'); g.fillText(`Handed over ${lateText(r)}`, 64, 570); g.fillText(`CPI ${r.cpi.toFixed(2)}`, 64, 628);
  g.fillStyle = C; type(40, 600, 'normal'); g.textAlign = 'right'; g.fillText('planandcontrol.com', 1016, 1016);
  const put = () => { const i = $('card'); if (i) i.src = c.toDataURL('image/png'); };
  const svg = document.querySelector('.logo svg').cloneNode(true); svg.setAttribute('width', 504); svg.setAttribute('height', 77);
  const im = new Image(); im.onload = () => { g.drawImage(im, 64, 60, 426, 65); put(); }; im.onerror = put;
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}

function restart() { if (busy) return; fresh(); setView('play'); paint(); save(); scrollTo(0, 0); }

/* ---------- boot ---------- */
$('start').addEventListener('click', restart);
$('restart').addEventListener('click', restart);
$('run').addEventListener('click', run);
$('ev').addEventListener('cancel', e => e.preventDefault()); // the event needs an answer
drawSite(); buildRows();
if (load()) { setView(view); paint(); if (view === 'end') showEnd(); else if (pendingEvent) showEvent(); }
else {
  fresh(); paint();
  // Poster: the finished building, before the player sees today's.
  const real = s; s = P.clone(real); P.ACTS.forEach(x => { s.a[x.id].p = 1; s.a[x.id].f = 1; });
  ['A', 'B'].forEach(i => { s.a[i].p = 1; }); paintSite(); s = real;
}
const ro = new ResizeObserver(() => { if (view !== 'start' && !busy) paintCurve(P.forecast(s, false)); });
ro.observe($('curve'));
}
