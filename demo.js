/* App demo for planandcontrol.com. No server, no sign-up: every change stays in this page and is gone after a reload.
   All figures are calculated from the activities in demo-data.js. */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = n => Math.round(n).toLocaleString('en-US');
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

/* ---------- dates: day 0 is today ---------- */
const now = new Date();
const dateOf = d => new Date(now.getFullYear(), now.getMonth(), now.getDate() + Math.round(d));
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const DAY = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const fmt = d => { const x = dateOf(d); return x.getDate() + ' ' + MON[x.getMonth()]; };
const fmtY = d => fmt(d) + ' ' + dateOf(d).getFullYear();
const iso = d => { const x = dateOf(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const dayOf = s => { const [y, m, d] = s.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); };
const dueText = d => d < 0 ? `<span class="late">${plural(-d, 'day')} late</span>` : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : 'due ' + fmt(d);

/* ---------- state ---------- */
let P, tasks, tries, ui, uid;
function load() {
  uid = 1;
  P = PROJECTS.map(p => ({
    ...p,
    acts: p.acts.map(([n, area, trade, s, f, mh, as, af, pct, k, crit], i) => ({ id: p.code + '-' + (1010 + i * 10), n, area, trade, s, f, mh, as, af, pct0: pct, pct, k, crit })),
    risks: p.risks.map(([type, n, pr, im, owner, act]) => ({ id: uid++, type, n, p: pr, i: im, owner, act, open: true }))
  }));
  tasks = TASKS.map(([proj, n, kind, due]) => ({ id: uid++, proj, n, kind, due, open: true }));
  tries = { tick: false, play: false, tell: false, risk: false, hide: false };
  ui = { t: 0, area: -1, laArea: '', laWin: '21', laQ: '', laLate: false, cell: null, cm: 0, cd: 0 };
}
const proj = id => P.find(p => p.id === id);

/* ---------- the calculations ---------- */
const planned = (a, t) => clamp((t - a.s) / (a.f - a.s), 0, 1);
const history = (a, t) => a.as === null || t <= a.as ? 0 : a.pct0 / 100 * clamp((t - a.as) / ((a.af ?? 0) - a.as), 0, 1);
const done = (a, t) => t >= 0 ? a.pct / 100 : history(a, t);
const sum = (l, f) => l.reduce((s, a) => s + f(a), 0);
function figures(p, t = 0, area = -1) {
  const l = area < 0 ? p.acts : p.acts.filter(a => a.area === area);
  const bac = sum(l, a => a.mh), pv = sum(l, a => a.mh * planned(a, t)), ev = sum(l, a => a.mh * done(a, t)), ac = sum(l, a => a.mh * a.k * history(a, t));
  const start = Math.min(...l.map(a => a.s)), end = Math.max(...l.map(a => a.f));
  /* earned schedule: the day on which the plan reached today's earned hours */
  let es = start;
  if (ev >= bac - .5) es = end;
  else if (ev > 0) { while (es < end && sum(l, a => a.mh * planned(a, es + 1)) < ev) es++; const x = sum(l, a => a.mh * planned(a, es)), y = sum(l, a => a.mh * planned(a, es + 1)); if (y > x) es += (ev - x) / (y - x); }
  const at = t - start, spit = at > 0 && es > start ? (es - start) / at : null;
  const complete = ev >= bac - .5;
  return { l, bac, pv, ev, ac, start, end, spi: pv > 0 ? ev / pv : null, cpi: ac > 0 ? ev / ac : null, behind: Math.round(Math.min(t, end) - es), fin: complete ? Math.min(t, end) : spit ? Math.round(start + (end - start) / spit) : end, eac: ac > 0 && ev > 0 ? bac * ac / ev : bac };
}
const ix = v => v === null ? '-' : v.toFixed(2);
const word = v => v === null ? 'no data yet' : v < .9 ? 'behind' : v < .95 ? 'slightly behind' : v > 1.02 ? 'ahead' : 'on plan';
const cword = v => v === null ? 'no data yet' : v < .95 ? 'over the hours budget' : v > 1.02 ? 'under the hours budget' : 'near the hours budget';
const verdict = f => f.behind > 2 ? `${f.behind} days behind plan` : f.behind < -2 ? `${-f.behind} days ahead of plan` : 'on plan';
const status = a => a.pct >= 100 ? ['Complete', 'c'] : a.f < 0 ? ['Overdue', 'a'] : a.s < 0 && !a.pct ? ['Late start', 'a'] : a.pct ? ['In progress', 'b'] : ['Not started', ''];
/* crew: hours in the week divided by 60 hours for each person */
const crew = (l, w, fn) => sum(l, a => a.mh * (fn === 'plan' ? planned(a, w * 7) - planned(a, w * 7 - 7) : a.k * (history(a, w * 7) - history(a, w * 7 - 7)))) / 60;
const crewNow = p => Math.round(crew(p.acts, 0));
const heat = s => s >= 15 ? ['#4e0401', 'h'] : s >= 9 ? ['#a64b14', 'h'] : s >= 5 ? ['#f2b36d', ''] : ['#f9e4c8', ''];
const openItems = () => [
  ...tasks.filter(t => t.open).map(t => ({ key: 't' + t.id, n: t.n, sub: t.kind, proj: t.proj, due: t.due })),
  ...P.flatMap(p => p.acts.filter(a => a.pct < 100 && a.f <= 3 && (a.pct || a.f < 0)).map(a => ({ key: 'a' + a.id, n: a.n, sub: `Activity, ${a.pct}% done`, proj: p.id, due: a.f })))
].sort((a, b) => a.due - b.due);

/* ---------- charts ---------- */
const CH = { orange: '#e88c2b', cream: '#fefbf3', spent: '#d9a58a' };
const path = pts => pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
function curve(el, p, t, area) {
  const W = el.clientWidth, H = W < 500 ? 230 : 280, L = 40, R = W < 500 ? 8 : 74, T = 12, B = 26;
  const f = figures(p, t, area), S = f.start, E = f.end, max = Math.ceil(Math.max(f.bac, f.ac) / 20000) * 20000;
  const x = d => L + (d - S) / (E - S) * (W - L - R), y = v => H - B - v / max * (H - T - B);
  const line = (fn, to) => { const o = []; for (let d = S; d < to; d += 3) o.push([x(d), y(fn(d))]); o.push([x(to), y(fn(to))]); return o; };
  const to = clamp(t, S, E);
  const pv = line(d => sum(f.l, a => a.mh * planned(a, d)), E), ev = line(d => sum(f.l, a => a.mh * (d === to ? done(a, t) : history(a, d))), to), ac = line(d => sum(f.l, a => a.mh * a.k * history(a, d)), to);
  let o = '';
  for (let i = 0; i <= 4; i++) o += `<path d="M${L} ${y(max * i / 4)}H${W - R}" stroke="rgba(254,251,243,.16)"/><text x="${L - 7}" y="${y(max * i / 4) + 4}" text-anchor="end">${i ? Math.round(max * i / 4000) + 'k' : 0}</text>`;
  const n = W < 500 ? 3 : 6;
  for (let i = 0; i < n; i++) { const d = S + (E - S) * (i + .5) / n, q = dateOf(d); o += `<text x="${x(d)}" y="${H - 5}" text-anchor="middle">${MON[q.getMonth()]} ${String(q.getFullYear()).slice(2)}</text>`; }
  o += `<path d="${path(ev)}L${x(to)} ${y(0)}L${x(S)} ${y(0)}Z" fill="${CH.orange}" opacity=".2"/><path d="M${x(to)} ${T}V${y(0)}" stroke="${CH.cream}" opacity=".6"/>`;
  o += `<path d="${path(pv)}" fill="none" stroke="${CH.cream}" stroke-width="2" stroke-dasharray="6 5"/><path d="${path(ac)}" fill="none" stroke="${CH.spent}" stroke-width="2"/><path d="${path(ev)}" fill="none" stroke="${CH.orange}" stroke-width="3.5"/><circle cx="${ev.at(-1)[0]}" cy="${ev.at(-1)[1]}" r="5" fill="${CH.orange}"/>`;
  if (R > 50) o += `<text class="lb" x="${W - R + 8}" y="${y(f.bac) + 5}">Planned</text>`;
  el.innerHTML = `<svg class="ch" viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="S-curve in manhours to ${fmtY(t)}. Planned ${num(f.pv)}, earned ${num(f.ev)}, spent ${num(f.ac)}.">${o}</svg>`;
}
const TC = ['#4e0401', '#a64b14', '#e88c2b', '#f4c388', '#c39a8c'];
function manChart(el, p) {
  const W = el.clientWidth, H = 270, L = 30, T = 10, B = 26, from = W < 500 ? -9 : -17, to = W < 500 ? 4 : 8;
  const wk = []; for (let w = from; w <= to; w++) wk.push(w);
  const val = wk.map(w => w > 0 ? [] : TRADES.map((_, i) => crew(p.acts.filter(a => a.trade === i), w))), pl = wk.map(w => crew(p.acts, w, 'plan'));
  const max = Math.ceil(Math.max(...pl, ...val.map(v => v.reduce((a, b) => a + b, 0))) / 20) * 20;
  const bw = (W - L) / wk.length, y = v => H - B - v / max * (H - T - B);
  let o = '';
  for (let i = 0; i <= 4; i++) o += `<path d="M${L} ${y(max * i / 4)}H${W}" stroke="rgba(78,4,1,.13)"/><text x="${L - 7}" y="${y(max * i / 4) + 4}" text-anchor="end">${Math.round(max * i / 4)}</text>`;
  wk.forEach((w, i) => {
    const X = L + i * bw; let b = 0;
    val[i].forEach((v, k) => { const h = y(b) - y(b + v); if (h > .5) o += `<rect x="${X + bw * .14}" y="${y(b + v)}" width="${bw * .72}" height="${Math.max(.5, h - 1)}" fill="${TC[k]}"/>`; b += v; });
    if (w > 0) o += `<rect x="${X + bw * .14 + 1}" y="${y(pl[i])}" width="${bw * .72 - 2}" height="${y(0) - y(pl[i])}" fill="none" stroke="#7c4335" stroke-dasharray="4 3"/>`;
    else o += `<path d="M${X + 1} ${y(pl[i])}h${bw - 2}" stroke="#2b0100" stroke-width="2.5"/>`;
    o += `<rect x="${X}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"><title>Week to ${fmt(w * 7)}: ${w > 0 ? '' : Math.round(b) + ' people, '}${Math.round(pl[i])} planned</title></rect>`;
    if ((w - from) % (W < 500 ? 4 : 4) === 0) o += `<text x="${X + bw / 2}" y="${H - 5}" text-anchor="middle">${fmt(w * 7)}</text>`;
  });
  el.innerHTML = `<svg class="ch" viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Crew by week and trade against the plan. ${crewNow(p)} people in the last seven days.">${o}</svg>`;
}

/* ---------- pages ---------- */
const TABS = [['summary', 'Summary'], ['lookahead', 'Look-ahead'], ['manpower', 'Manpower'], ['risks', 'Risks'], ['cost', 'Cost'], ['report', 'Weekly report']];
const route = () => { const [a, b] = location.hash.slice(1).split('-'); return proj(a) ? { p: proj(a), tab: TABS.some(t => t[0] === b) ? b : 'summary' } : { page: ['projects', 'calendar'].includes(a) ? a : 'today' }; };
const CHECK = '<svg viewBox="0 0 14 12" aria-hidden="true"><path d="M1 6l4 4 8-9"/></svg>';
const itemRow = x => `<li><div><b>${esc(x.n)}</b><small>${esc(proj(x.proj).name)}, ${esc(x.sub.charAt(0).toLowerCase() + x.sub.slice(1))}, ${dueText(x.due)}</small></div><button class="tick" type="button" data-done="${x.key}" aria-label="Mark as done: ${esc(x.n)}"><i></i></button></li>`;
function tryCard() {
  if (tries.hide) return '';
  const l = [['tick', 'Mark a late item as done'], ['play', 'Play the Warehouse timeline'], ['tell', 'Type a site update in plain words'], ['risk', 'Lower a risk on the matrix']], n = l.filter(x => tries[x[0]]).length;
  return `<section class="try"><h2>${n === 4 ? 'You have seen the main parts' : 'Try these four things'}<button class="lnk" type="button" data-act="hide">Hide</button></h2><ol>${l.map(([k, t]) => `<li><button type="button" data-try="${k}" class="${tries[k] ? 'ok' : ''}"><i>${tries[k] ? CHECK : ''}</i><span>${t}</span></button></li>`).join('')}</ol>${n === 4 ? '<p>Want something like this for your project? <a href="https://planandcontrol.com/index.html#contact"><b>Contact me</b></a></p>' : ''}</section>`;
}
const pages = {
  today() {
    const it = openItems(), late = it.filter(x => x.due < 0), due = it.filter(x => x.due >= 0 && x.due <= 3);
    const ppl = P.map(p => [p.name, crewNow(p)]), d = dateOf(0);
    return `<section class="hero"><h2>${DAY[d.getDay()]} ${fmt(0)}: <span class="late">${late.length} late</span>, ${late.length || due.length ? due.length + '&nbsp;due in the next 3 days' : 'nothing due'}</h2><p><b>${sum(ppl, x => x[1])} people</b> on site: ${ppl.map(([n, c]) => `${n} <b>${c}</b>`).join(', ')}</p></section>
    ${tryCard()}
    <div class="two"><section class="card"><div class="hd"><h2>Late <span>${late.length}</span></h2></div><ul class="list">${late.map(itemRow).join('') || '<li class="none">Nothing is late.</li>'}</ul></section>
    <section class="card"><div class="hd"><h2>Due in the next 3 days <span>${due.length}</span></h2></div><ul class="list">${due.map(itemRow).join('') || '<li class="none">Nothing is due.</li>'}</ul></section></div>`;
  },
  projects() {
    const F = P.map(p => [p, figures(p)]), b = F.filter(x => x[1].behind > 2).length, bac = sum(F, x => x[1].bac);
    return `<section class="hero"><h2>${b ? `${b} of ${P.length} projects ${b === 1 ? 'is' : 'are'} behind plan` : 'All projects are on plan'}</h2><p>Together ${(sum(F, x => x[1].ev) / bac * 100).toFixed(1)}% achieved against ${(sum(F, x => x[1].pv) / bac * 100).toFixed(1)}% planned, weighted by budget hours.</p></section>
    <div class="three">${F.map(([p, f]) => `<a class="card pc" href="#${p.id}-summary"><h2>${p.name}</h2><small>${p.sub}</small><span class="bar" role="img" aria-label="${Math.round(f.ev / f.bac * 100)}% achieved, ${Math.round(f.pv / f.bac * 100)}% planned"><i style="width:${f.ev / f.bac * 100}%"></i><u style="left:${f.pv / f.bac * 100}%"></u></span><small style="margin-top:9px">${(f.ev / f.bac * 100).toFixed(1)}% achieved, ${(f.pv / f.bac * 100).toFixed(1)}% planned</small><dl><div><dt>SPI</dt><dd>${ix(f.spi)}</dd></div><div><dt>CPI</dt><dd>${ix(f.cpi)}</dd></div><div><dt>Forecast finish</dt><dd>${fmt(f.fin)}</dd></div></dl><p class="say">${verdict(f).replace(/^./, c => c.toUpperCase())}</p></a>`).join('')}</div>
    <section class="card"><div class="hd"><h2>Milestones</h2></div><table><thead><tr><th>Milestone</th><th>Project</th><th class="n">Planned</th></tr></thead><tbody>${P.flatMap(p => p.miles.map(m => [p, ...m])).sort((a, b) => a[2] - b[2]).map(([p, n, d]) => `<tr><td>${n}</td><td>${p.name}</td><td class="n">${fmtY(d)}</td></tr>`).join('')}</tbody></table></section>`;
  },
  calendar() {
    const f = new Date(now.getFullYear(), now.getMonth() + ui.cm, 1), first = Math.round((Date.UTC(f.getFullYear(), f.getMonth(), 1) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5), s = first - f.getDay(), len = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), rows = Math.ceil((f.getDay() + len) / 7);
    const on = d => [...P.flatMap(p => p.miles.filter(m => m[1] === d).map(m => ({ m: 1, n: m[0], sub: 'Milestone', p }))), ...tasks.filter(t => t.open && t.due === d).map(t => ({ n: t.n, sub: t.kind, p: proj(t.proj) }))];
    let o = DAY.map(d => `<span>${d.slice(0, 3)}</span>`).join('');
    for (let i = 0; i < rows * 7; i++) { const d = s + i, e = on(d), q = dateOf(d); o += `<button type="button" data-day="${d}" class="${q.getMonth() !== f.getMonth() ? 'out' : ''}${d === 0 ? ' now' : ''}" aria-pressed="${ui.cd === d}" aria-label="${fmtY(d)}${e.length ? ', ' + plural(e.length, 'item') : ''}"><b>${q.getDate()}</b>${e.slice(0, 3).map(x => `<i class="${x.m ? 'm' : ''}">${esc(x.n)}</i>`).join('')}</button>`; }
    const l = on(ui.cd);
    return `<section class="card"><div class="hd"><h2>${'January February March April May June July August September October November December'.split(' ')[f.getMonth()]} ${f.getFullYear()}</h2><div class="mon"><button class="btn" type="button" data-mon="-1">Previous</button><button class="btn" type="button" data-mon="1">Next</button></div></div><div class="cal">${o}</div></section>
    <section class="card"><div class="hd"><h2>${DAY[dateOf(ui.cd).getDay()]} ${fmtY(ui.cd)}</h2><button class="lnk" type="button" data-addday="${ui.cd}">Add on this day</button></div><ul class="list">${l.map(x => `<li><div><b>${esc(x.n)}</b><small>${x.p.name}, ${x.sub.toLowerCase()}</small></div></li>`).join('') || '<li class="none">Nothing on this day.</li>'}</ul></section>`;
  },
  summary(p) {
    const f = figures(p);
    return `<div class="card time"><button class="play" type="button" id="play" aria-label="Play the timeline"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2l13 8-13 8z"/></svg></button><label>Drag to see any earlier day<input type="range" id="tl" min="${f.start}" max="0" value="${ui.t}"></label><output id="tlo" for="tl"></output></div>
    <div class="chips" role="group" aria-label="Area">${['All areas', ...p.areas].map((n, i) => `<button type="button" data-area="${i - 1}" aria-pressed="${ui.area === i - 1}">${n}</button>`).join('')}</div>
    <section class="hero"><h2 id="say"></h2><div class="kp" id="kp"></div><div class="key" style="color:#f3dfcb"><span><i style="background:${CH.orange}"></i>Earned</span><span><i style="background:${CH.spent}"></i>Spent</span><span><i style="background:none;border-top:2px dashed ${CH.cream};height:4px;width:20px"></i>Planned, manhours</span></div><div id="curve"></div></section>
    <div class="three" id="ars"></div>`;
  },
  lookahead(p) {
    const win = +ui.laWin, q = ui.laQ.toLowerCase();
    const l = p.acts.filter(a => (win > 900 || a.s <= win && (a.f >= -7 || a.pct < 100)) && (ui.laArea === '' || a.area === +ui.laArea) && (!q || (a.n + a.id).toLowerCase().includes(q)) && (!ui.laLate || status(a)[1] === 'a'));
    const late = l.filter(a => status(a)[1] === 'a').length;
    return `<section class="card"><div class="hd"><h2>Planned against achieved</h2><button class="btn" type="button" data-act="csv">Excel file (CSV)</button></div>
    <div class="fl"><label class="f">Look ahead<select id="laWin">${[['14', '2 weeks'], ['21', '3 weeks'], ['42', '6 weeks'], ['999', 'Whole project']].map(([v, n]) => `<option value="${v}"${v === ui.laWin ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Area<select id="laArea"><option value="">All</option>${p.areas.map((n, i) => `<option value="${i}"${ui.laArea === String(i) ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">Show<select id="laLate"><option value="">All activities</option><option value="1"${ui.laLate ? ' selected' : ''}>Only late ones</option></select></label><label class="f">Search<input type="search" id="laQ" value="${esc(ui.laQ)}" placeholder="Name or ID"></label></div>
    <p>${plural(l.length, 'activity').replace('activitys', 'activities')}, <span class="late">${late} late</span>. Move a slider to update progress. SPI and the finish date follow.</p>
    <ul class="la" style="margin-top:12px">${l.map(a => { const [s, c] = status(a), pl = Math.round(planned(a, 0) * 100); return `<li><div><b>${a.n}</b><small>${a.id}, ${p.areas[a.area]}${a.crit ? ', <span class="crit">critical</span>' : ''}</small></div><div><small>${fmt(a.s)} to ${fmt(a.f)}</small></div><div class="pg"><input type="range" min="0" max="100" step="1" value="${a.pct}" data-pct="${a.id}" aria-label="Progress of ${a.n}"><output>${a.pct}%</output><small>${pl}% planned by today</small></div><span class="st ${c}">${s}</span></li>`; }).join('') || '<li class="none">No activity matches.</li>'}</ul></section>`;
  },
  manpower(p) {
    const row = (n, l) => { const a = crew(l, 0), b = crew(l, 0, 'plan'); return [n, Math.round(a), Math.round(b)]; };
    const rows = TRADES.map((n, i) => row(n, p.acts.filter(a => a.trade === i))).filter(r => r[1] || r[2]), ar = p.areas.map((n, i) => row(n, p.acts.filter(a => a.area === i)));
    const c = crewNow(p), pl = Math.round(crew(p.acts, 0, 'plan')), g = rows.slice().sort((a, b) => (b[2] - b[1]) - (a[2] - a[1]))[0];
    const tb = (h, r) => `<table><thead><tr><th>${h}</th><th class="n">On site</th><th class="n">Planned</th><th class="n">Difference</th></tr></thead><tbody>${r.map(x => `<tr><td>${x[0]}</td><td class="n">${x[1]}</td><td class="n">${x[2]}</td><td class="n">${x[1] - x[2] > 0 ? '+' : ''}${x[1] - x[2]}</td></tr>`).join('')}</tbody></table>`;
    return `<section class="hero"><h2>${c} people on site, ${pl} planned</h2><p>${g && g[2] - g[1] > 0 ? `The largest gap is ${g[0].toLowerCase()}: ${g[1]} of ${g[2]}.` : 'No trade is below its plan.'}</p></section>
    <section class="card"><div class="hd"><h2>Crew by week and trade</h2></div><div class="key">${TRADES.map((n, i) => p.acts.some(a => a.trade === i) ? `<span><i style="background:${TC[i]}"></i>${n}</span>` : '').join('')}<span><i style="background:#2b0100;height:3px;width:18px;vertical-align:4px"></i>Planned</span></div><div id="man"></div></section>
    <div class="two"><section class="card">${tb('Trade', rows)}</section><section class="card">${tb('Area', ar)}</section></div><small>Average crew of the last seven days, from hours worked at 60 hours per person a week. Rounded, so rows can differ from the total by one.</small>`;
  },
  risks(p) {
    const l = p.risks.filter(r => r.open).sort((a, b) => b.p * b.i - a.p * a.i), sel = ui.cell, s = sel ? l.filter(r => r.p === sel[0] && r.i === sel[1]) : l;
    let o = '';
    ['Almost certain', 'Likely', 'Possible', 'Unlikely', 'Rare'].forEach((n, k) => { const q = 5 - k; o += `<span>${n}</span>`; for (let i = 1; i <= 5; i++) { const c = l.filter(r => r.p === q && r.i === i).length, [bg, h] = heat(q * i); o += `<button type="button" class="${h}" style="background:${bg}" data-cell="${q},${i}" aria-pressed="${!!sel && sel[0] === q && sel[1] === i}" ${c ? '' : 'disabled'} aria-label="${n}, impact ${i}: ${plural(c, 'item')}">${c || ''}</button>`; } });
    o += '<span></span>' + ['Very low', 'Low', 'Medium', 'High', 'Very high'].map(n => `<span class="x">${n}</span>`).join('');
    return `<div class="two"><section class="card"><div class="hd"><h2>Risk matrix</h2></div><div class="mx">${o}</div><small style="margin-top:10px">Probability up, impact across. Tap a square to filter.</small></section>
    <section class="card rk"><div class="hd"><h2>${sel ? 'In this square' : 'Open items'} <span>${s.length}</span></h2>${sel ? '<button class="lnk" type="button" data-act="allrisk">Show all</button>' : ''}</div><ul>${s.map(r => { const [bg, h] = heat(r.p * r.i); return `<li><button class="row" type="button" data-risk="${r.id}"><em class="${h}" style="background:${bg}" aria-label="Score ${r.p * r.i}">${r.p * r.i}</em><span><b>${esc(r.n)}</b><small>${r.type}, ${esc(r.owner)}</small><small>${esc(r.act)}</small></span></button></li>`; }).join('') || '<li class="none">Nothing open.</li>'}</ul></section></div>`;
  },
  cost(p) {
    const f = figures(p), lab = [f.bac * 9 / 1000, f.ac * 9 / 1000, f.eac * 9 / 1000], c = p.cost, T = k => sum(c, x => x[k]);
    const b = T(1) + lab[0], s = T(3) + lab[1], left = b - T(2) - lab[0], over = lab[2] - lab[0];
    const r = (n, bu, or, sp, cls = '') => `<tr class="${cls}"><td>${n}<span class="bar" style="max-width:240px"><i style="width:${sp / bu * 100}%"></i></span></td><td class="n">${num(bu)}</td><td class="n">${or === null ? '-' : num(or)}</td><td class="n">${num(sp)}</td></tr>`;
    return `<section class="hero"><h2>Labour is heading for ${num(Math.abs(over))}k ${over > 0 ? 'over' : 'under'} budget</h2><p>At today's CPI of ${ix(f.cpi)}, the job needs ${num(f.eac)} manhours against a budget of ${num(f.bac)}. ${num(left)}k of the material and subcontract budget is not ordered yet.</p></section>
    <section class="card"><div class="hd"><h2>Budget, orders and spend</h2><small>USD thousands</small></div><table><thead><tr><th>Line, with % spent</th><th class="n">Budget</th><th class="n">Ordered</th><th class="n">Spent</th></tr></thead><tbody>${c.map(x => r(...x)).join('')}${r('Direct labour, 9 USD an hour', lab[0], null, lab[1])}${r('Total', b, null, s, 'tot')}</tbody></table></section>`;
  },
  report(p) {
    const f = figures(p), next = p.acts.filter(a => a.pct < 100 && a.s <= 14).slice(0, 8), late = p.acts.filter(a => status(a)[1] === 'a'), rk = p.risks.filter(r => r.open).sort((a, b) => b.p * b.i - a.p * a.i).slice(0, 3);
    return `<div class="act no-print"><button class="btn main" type="button" data-act="print">Print or save as PDF</button><button class="btn" type="button" data-act="copy">Copy as text</button></div>
    <article class="card rep" id="rep"><header><div><h2>${p.name}: weekly progress report</h2><p>Week to ${fmtY(0)}. Sample report, invented data.</p></div><img src="logo/logo-primary.svg" alt="Plan&amp;Control" width="420" height="64"></header>
    <h3>Summary</h3><p>The project is ${(f.ev / f.bac * 100).toFixed(1)}% complete against ${(f.pv / f.bac * 100).toFixed(1)}% planned and is ${verdict(f)}. SPI is ${ix(f.spi)} and CPI is ${ix(f.cpi)}. At this pace it finishes on ${fmtY(f.fin)}; the plan is ${fmtY(f.end)}.</p>
    <h3>Progress by area</h3><table><thead><tr><th>Area</th><th class="n">Planned</th><th class="n">Achieved</th><th class="n">SPI</th></tr></thead><tbody>${p.areas.map((n, i) => { const g = figures(p, 0, i); return `<tr><td>${n}</td><td class="n">${(g.pv / g.bac * 100).toFixed(1)}%</td><td class="n">${(g.ev / g.bac * 100).toFixed(1)}%</td><td class="n">${ix(g.spi)}</td></tr>`; }).join('')}<tr class="tot"><td>Project</td><td class="n">${(f.pv / f.bac * 100).toFixed(1)}%</td><td class="n">${(f.ev / f.bac * 100).toFixed(1)}%</td><td class="n">${ix(f.spi)}</td></tr></tbody></table>
    <h3>Late activities</h3><ul class="list">${late.map(a => `<li><div><b>${a.n}</b><small>${a.pct}% done, planned ${fmt(a.s)} to ${fmt(a.f)}${a.crit ? ', critical' : ''}</small></div></li>`).join('') || '<li class="none">None.</li>'}</ul>
    <h3>Next two weeks</h3><ul class="list">${next.map(a => `<li><div><b>${a.n}</b><small>${a.pct}% done, planned ${fmt(a.s)} to ${fmt(a.f)}</small></div></li>`).join('') || '<li class="none">None.</li>'}</ul>
    <h3>Top risks and actions</h3><ul class="list">${rk.map(r => `<li><div><b>${esc(r.n)}</b><small>Score ${r.p * r.i}, ${esc(r.owner)}. ${esc(r.act)}</small></div></li>`).join('') || '<li class="none">None open.</li>'}</ul></article>`;
  }
};
/* the part of the summary that follows the timeline */
function drawSummary(p) {
  const f = figures(p, ui.t, ui.area), one = ui.area < 0 ? p.name : p.areas[ui.area], today = ui.t === 0;
  $('tlo').textContent = today ? 'Today' : fmtY(ui.t);
  $('say').textContent = f.pv <= 0 && f.ev <= 0 ? `${one} has not started` : `${one} ${today ? 'is' : 'was'} ${verdict(f)}`;
  $('kp').innerHTML = [[(f.ev / f.bac * 100).toFixed(1) + '%', `achieved, ${(f.pv / f.bac * 100).toFixed(1)}% planned`], [ix(f.spi), 'SPI, ' + word(f.spi), f.spi !== null && f.spi < .95], [ix(f.cpi), 'CPI, ' + cword(f.cpi), f.cpi !== null && f.cpi < .95], [fmt(f.fin), `forecast finish, plan ${fmtY(f.end)}`, f.fin > f.end + 2], [num(f.eac), `forecast manhours, budget ${num(f.bac)}`]].map(([v, s, w]) => `<div><b class="${w ? 'warn' : ''}">${v}</b><span>${s}</span></div>`).join('');
  curve($('curve'), p, ui.t, ui.area);
  $('ars').innerHTML = p.areas.map((n, i) => { const g = figures(p, ui.t, i), a = g.ev / g.bac * 100, b = g.pv / g.bac * 100; return `<section class="card"><h2>${n}</h2><span class="bar" role="img" aria-label="${a.toFixed(0)}% achieved, ${b.toFixed(0)}% planned"><i style="width:${a}%"></i><u style="left:${b}%"></u></span><small style="margin-top:9px">${a.toFixed(1)}% achieved, ${b.toFixed(1)}% planned. SPI ${ix(g.spi)}</small></section>`; }).join('');
}
const ICON = { today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', projects: '<path d="M3 4h8v7H3zM13 4h8v7h-8zM3 13h8v7H3zM13 13h8v7h-8z"/>', calendar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>' };
function render() {
  const r = route(), key = r.p ? r.p.id : r.page;
  const link = (id, n) => `<a href="#${id}"${key === id ? ' aria-current="page"' : ''}${r.p && id === 'projects' ? ' class="in"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>${n}</a>`;
  $('nav').innerHTML = link('today', 'Today') + link('projects', 'Projects') + link('calendar', 'Calendar') + '<h2>Sample projects</h2>' + P.map(p => { const f = figures(p), v = f.ev / f.bac, c = 2 * Math.PI * 15; return `<a class="pl" href="#${p.id}-summary"${key === p.id ? ' aria-current="page"' : ''}><svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" opacity=".25"/><circle cx="18" cy="18" r="15" stroke="#e88c2b" stroke-dasharray="${c * v} ${c}" transform="rotate(-90 18 18)"/><text x="18" y="22.5">${Math.round(v * 100)}</text></svg>${p.name.split(' ').pop()}</a>`; }).join('');
  $('title').textContent = r.p ? r.p.name : { today: 'Today', projects: 'Projects', calendar: 'Calendar' }[r.page];
  $('tabs').innerHTML = r.p ? TABS.map(([k, n]) => `<a href="#${r.p.id}-${k}"${k === r.tab ? ' aria-current="page"' : ''}>${n}</a>`).join('') : '';
  $('main').innerHTML = r.p ? pages[r.tab](r.p) : pages[r.page]();
  charts();
}
function charts() {
  const r = route(); if (!r.p) return;
  if (r.tab === 'summary') drawSummary(r.p);
  if (r.tab === 'manpower') manChart($('man'), r.p);
}
/* redraw without losing the keyboard position */
function redraw() {
  const e = document.activeElement, sel = e && $('main').contains(e) ? e.id ? '#' + e.id : [...e.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`)[0] : null, pos = e?.type === 'search' ? e.selectionStart : null;
  render();
  const n = sel && $('main').querySelector(sel); if (n) { n.focus({ preventScroll: true }); if (pos !== null) n.setSelectionRange(pos, pos); }
}

/* ---------- actions ---------- */
let toastT, playT;
function toast(msg, undo) {
  const t = $('toast'); clearTimeout(toastT); t.hidden = false; t.textContent = msg; t.style.paddingRight = undo ? '' : '18px';
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { undo(); t.hidden = true; redraw(); }; t.append(b); }
  toastT = setTimeout(() => t.hidden = true, 7000);
}
const spiLine = (p, before) => { const f = figures(p); return `${p.name}: SPI ${ix(before.spi)} to ${ix(f.spi)}, finish ${fmt(before.fin)} to ${fmt(f.fin)}`; };
function finish(key) {
  tries.tick = true;
  if (key[0] === 't') { const t = tasks.find(x => 't' + x.id === key); t.open = false; redraw(); toast('Done: ' + t.n, () => t.open = true); return; }
  const p = P.find(q => q.acts.some(a => 'a' + a.id === key)), a = p.acts.find(x => 'a' + x.id === key), old = a.pct, b = figures(p);
  a.pct = 100; redraw(); toast(spiLine(p, b), () => a.pct = old);
}
function stop() { clearInterval(playT); playT = null; const b = $('play'); if (b) { b.setAttribute('aria-label', 'Play the timeline'); b.querySelector('path').setAttribute('d', 'M5 2l13 8-13 8z'); } }
function play(p) {
  if (playT) return stop();
  tries.play = true; const s = figures(p).start; if (ui.t >= 0) ui.t = s;
  $('play').setAttribute('aria-label', 'Pause the timeline'); $('play').querySelector('path').setAttribute('d', 'M4 2h4v16H4zM12 2h4v16h-4z');
  const step = Math.max(1, Math.round(-s / 70));
  playT = setInterval(() => { ui.t = Math.min(0, ui.t + step); $('tl').value = ui.t; drawSummary(p); if (ui.t >= 0) stop(); }, 90);
}
const dlg = $('dlg'), form = $('dlgF');
let submit = null;
function open(html, fn) { form.innerHTML = html; submit = fn; if (!dlg.open) dlg.showModal(); form.querySelector('h2').focus(); }
const here = () => route().p?.id || 'warehouse';
const projSel = v => `<label class="f">Project<select id="fP">${P.map(p => `<option value="${p.id}"${p.id === v ? ' selected' : ''}>${p.name}</option>`).join('')}</select></label>`;
const LEV = [['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain'], ['Very low', 'Low', 'Medium', 'High', 'Very high']];
const lev = (id, n, k, v) => `<label class="f">${n}<select id="${id}">${LEV[k].map((x, i) => `<option value="${i + 1}"${i + 1 === v ? ' selected' : ''}>${x}</option>`).join('')}</select></label>`;
function addDialog(day = 1) {
  open(`<h2 id="dlgT" tabindex="-1">Add an item</h2><label class="f">Type<select id="fK"><option>Task</option><option>Meeting</option><option>Document</option><option>Request</option><option>Risk</option><option>Issue</option><option>Delay</option></select></label><label class="f">Title<input type="text" id="fN" maxlength="90" autocomplete="off"></label>${projSel(here())}<div id="fD"><label class="f">Due date<input type="date" id="fDue" value="${iso(day)}"></label></div><div class="two" id="fR" hidden>${lev('fPr', 'Probability', 0, 3)}${lev('fIm', 'Impact', 1, 3)}</div><p class="err" id="fE" role="alert"></p><div class="act"><button class="btn main">Save</button><button class="btn" type="button" data-act="close">Cancel</button></div>`, () => {
    const n = $('fN').value.trim(), k = $('fK').value, pid = $('fP').value; if (!n) { $('fE').textContent = 'Give the item a title.'; $('fN').focus(); return; }
    if (['Risk', 'Issue', 'Delay'].includes(k)) addRisk(pid, k, n, +$('fPr').value, +$('fIm').value);
    else { if (!$('fDue').value) { $('fE').textContent = 'Choose a due date.'; return; } tasks.push({ id: uid++, proj: pid, n, kind: k, due: dayOf($('fDue').value), open: true }); }
    dlg.close(); redraw(); toast(`${k} added to ${proj(pid).name}`);
  });
  $('fK').onchange = () => { const r = ['Risk', 'Issue', 'Delay'].includes($('fK').value); $('fR').hidden = !r; $('fD').hidden = r; };
}
const addRisk = (pid, type, n, p = 3, i = 3) => proj(pid).risks.push({ id: uid++, type, n, p, i, owner: 'Planning engineer', act: 'Action to be agreed', open: true });
function riskDialog(p, r) {
  open(`<h2 id="dlgT" tabindex="-1">${esc(r.n)}</h2><p>${r.type}, ${esc(r.owner)}</p><div class="two">${lev('fPr', 'Probability', 0, r.p)}${lev('fIm', 'Impact', 1, r.i)}</div><label class="f">Action<textarea id="fA" rows="3" maxlength="200">${esc(r.act)}</textarea></label><p id="fS"></p><div class="act"><button class="btn main">Save</button><button class="btn" type="button" id="fC">Close this item</button><button class="btn" type="button" data-act="close">Cancel</button></div>`, () => {
    if (+$('fPr').value * +$('fIm').value < r.p * r.i) tries.risk = true;
    r.p = +$('fPr').value; r.i = +$('fIm').value; r.act = $('fA').value.trim() || r.act; ui.cell = null; dlg.close(); redraw(); toast(`Score is now ${r.p * r.i}`);
  });
  const s = () => $('fS').innerHTML = `Score <b>${$('fPr').value * $('fIm').value}</b> (was ${r.p * r.i})`; s(); $('fPr').onchange = $('fIm').onchange = s;
  $('fC').onclick = () => { r.open = false; tries.risk = true; ui.cell = null; dlg.close(); redraw(); toast('Closed: ' + r.n, () => r.open = true); };
}

/* ---------- a typed update: simple word matching, no AI ---------- */
const STOP = new Set('the a an is are now at to of on in for and with by has have been we it its done finished finish complete completed close closed percent add new please risk issue delay task'.split(' '));
const stem = w => w.replace(/ing$|ed$|s$/, '');
const words = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w) && !/^\d+$/.test(w)).map(stem);
const EX = ['Hall roof sheeting is now 75%', 'Delay notice for hard ground is done', 'Risk: sand on the access road may stop deliveries', 'Call the crane supplier tomorrow'];
function match(text, list, cur) {
  const w = words(text); let best = null, bs = 0;
  for (const x of list) { const v = words(x.n), h = v.filter(y => w.includes(y)).length; const s = h / v.length + (x.pid === cur ? .1 : 0); if (h && (h >= 2 || v.length === 1) && s > bs) { bs = s; best = x; } }
  return bs >= .5 ? best : null;
}
function readUpdate(text, cur) {
  const acts = P.flatMap(p => p.acts.map(a => ({ n: a.n, pid: p.id, a }))), tl = tasks.filter(t => t.open).map(t => ({ n: t.n, pid: t.proj, t }));
  return text.split(/[\n;]+|\.(?=\s|$)/).map(s => s.trim()).filter(Boolean).map(s => {
    const named = P.find(p => s.toLowerCase().includes(p.name.split(' ').pop().toLowerCase()))?.id, pid = named || cur, pc = s.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)/i), dn = /\b(done|finished|complete|completed|closed?)\b/i.test(s), rk = s.match(/^(risk|issue|delay)\s*[:,-]\s*(.+)/i);
    if (rk) { const k = rk[1][0].toUpperCase() + rk[1].slice(1).toLowerCase(), n = rk[2][0].toUpperCase() + rk[2].slice(1); return { t: `New ${k.toLowerCase()}: ${n}`, s: `${proj(pid).name}, medium probability and impact`, go: () => addRisk(pid, k, n.slice(0, 120)) }; }
    if (pc) { const m = match(s, acts, pid), v = clamp(Math.round(+pc[1]), 0, 100); return m ? { t: `${m.n}: ${m.a.pct}% to ${v}%`, s: `${proj(m.pid).name}, ${m.a.id}`, go: () => m.a.pct = v, pid: m.pid } : { bad: 1, t: s, s: 'No activity with this name was found' }; }
    if (dn) { const m = match(s, [...tl, ...acts.filter(x => x.a.pct < 100)], pid); return m ? { t: `${m.n}: mark as done`, s: proj(m.pid).name, go: () => m.t ? m.t.open = false : m.a.pct = 100, pid: m.pid } : { bad: 1, t: s, s: 'No open item with this name was found' }; }
    let due = 1; if (/\btoday\b/i.test(s)) due = 0; else { const d = DAY.findIndex(x => new RegExp('\\b' + x + '\\b', 'i').test(s)); if (d >= 0) due = (d - now.getDay() + 7) % 7 || 7; }
    const n = s.replace(/\s*\b(by |on )?(today|tomorrow|(sun|mon|tues|wednes|thurs|fri|satur)day)\b/gi, '').trim() || s;
    return { t: `New task: ${n}`, s: `${proj(pid).name}, due ${fmt(due)}`, go: () => tasks.push({ id: uid++, proj: pid, n: n.slice(0, 120), kind: 'Task', due, open: true }) };
  });
}
function tellDialog(text = '') {
  open(`<h2 id="dlgT" tabindex="-1">What changed on site?</h2><label class="f">Your update<textarea id="fT" rows="4" maxlength="600">${esc(text)}</textarea></label><div class="ex"><small>Tap an example to add it:</small>${EX.map(x => `<button type="button" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div><small>This demo matches simple sentences like these. It does not use AI.</small><p class="err" id="fE" role="alert"></p><div class="act"><button class="btn main">Read my update</button><button class="btn" type="button" data-act="close">Cancel</button></div>`, () => {
    const t = $('fT').value.trim(); if (!t) { $('fE').textContent = 'Write an update or tap an example.'; return; }
    const l = readUpdate(t, here());
    open(`<h2 id="dlgT" tabindex="-1">Check before saving</h2><div class="prop">${l.map((x, i) => `<label><input type="checkbox" data-i="${i}" ${x.bad ? 'disabled' : 'checked'}><span><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></label>`).join('')}</div><div class="act">${l.some(x => !x.bad) ? '<button class="btn main">Save the ticked ones</button>' : ''}<button class="btn" type="button" id="fB">Back</button></div>`, () => {
      const c = [...form.querySelectorAll('input:checked')].map(e => l[e.dataset.i]); if (!c.length) return dlg.close();
      const pid = c.find(x => x.pid)?.pid, b = pid && figures(proj(pid)); c.forEach(x => x.go()); tries.tell = true; dlg.close(); redraw();
      toast(b && ix(b.spi) !== ix(figures(proj(pid)).spi) ? spiLine(proj(pid), b) : plural(c.length, 'change') + ' saved');
    });
    $('fB').onclick = () => tellDialog(t);
  });
}
function csv(p) {
  const q = s => '"' + String(s).replace(/"/g, '""') + '"', r = [['ID', 'Activity', 'Area', 'Start', 'Finish', 'Planned %', 'Achieved %', 'Status'], ...p.acts.map(a => [a.id, a.n, p.areas[a.area], iso(a.s), iso(a.f), Math.round(planned(a, 0) * 100), a.pct, status(a)[0]])];
  const u = URL.createObjectURL(new Blob(['\ufeff' + r.map(x => x.map(q).join(',')).join('\r\n')], { type: 'text/csv' })), l = document.createElement('a'); l.href = u; l.download = p.id + '-look-ahead-sample.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}

/* ---------- events ---------- */
form.onsubmit = e => { e.preventDefault(); submit?.(); };
$('tell').onclick = () => tellDialog();
$('add').onclick = () => addDialog();
$('reset').onclick = () => { stop(); load(); redraw(); toast('The demo is back to the start'); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, r = route();
  if (d.done) finish(d.done);
  else if (d.ex) { const t = $('fT'); t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + d.ex; }
  else if (d.try) { if (d.try === 'tell') tellDialog(); else if (d.try === 'play') { ui.t = 0; ui.area = -1; location.hash = 'warehouse-summary'; } else if (d.try === 'risk') location.hash = 'solar-risks'; else $('main').querySelector('.tick')?.focus(); }
  else if (b.id === 'play') play(r.p);
  else if (d.area) { ui.area = +d.area; stop(); redraw(); }
  else if (d.cell) { const c = d.cell.split(',').map(Number); ui.cell = ui.cell && ui.cell + '' === c + '' ? null : c; redraw(); }
  else if (d.risk) riskDialog(r.p, r.p.risks.find(x => x.id === +d.risk));
  else if (d.mon) { ui.cm += +d.mon; redraw(); }
  else if (d.day) { ui.cd = +d.day; redraw(); }
  else if (d.addday) addDialog(+d.addday);
  else if (d.act === 'close') dlg.close();
  else if (d.act === 'hide') { tries.hide = true; render(); }
  else if (d.act === 'allrisk') { ui.cell = null; redraw(); }
  else if (d.act === 'print') window.print();
  else if (d.act === 'csv') csv(r.p);
  else if (d.act === 'copy') (navigator.clipboard?.writeText($('rep').innerText) ?? Promise.reject()).then(() => toast('Report copied'), () => toast('Copying is blocked in this browser'));
});
$('main').addEventListener('input', e => {
  const t = e.target, r = route();
  if (t.id === 'tl') { stop(); ui.t = +t.value; drawSummary(r.p); }
  else if (t.dataset.pct) t.nextElementSibling.textContent = t.value + '%';
  else if (t.id === 'laQ') { ui.laQ = t.value; redraw(); }
});
$('main').addEventListener('change', e => {
  const t = e.target, r = route();
  if (t.dataset.pct) { const a = r.p.acts.find(x => x.id === t.dataset.pct), old = a.pct, b = figures(r.p); a.pct = +t.value; redraw(); toast(spiLine(r.p, b), () => a.pct = old); }
  else if (t.id === 'laWin') { ui.laWin = t.value; redraw(); } else if (t.id === 'laArea') { ui.laArea = t.value; redraw(); } else if (t.id === 'laLate') { ui.laLate = !!t.value; redraw(); }
});
let last = '';
addEventListener('hashchange', () => { stop(); const k = route().p?.id || ''; if (k !== last) Object.assign(ui, { t: 0, area: -1, laArea: '', laQ: '', laLate: false, cell: null }); last = k; ui.cell = null; render(); scrollTo(0, 0); $('tabs').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('title').focus({ preventScroll: true }); });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; charts(); } });
load(); last = route().p?.id || ''; render();
}
