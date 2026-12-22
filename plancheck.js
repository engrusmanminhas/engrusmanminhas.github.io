/* PlanCheck page logic. All file reading happens here, in the browser. */
(function () {
  'use strict';
  var P = window.PlanCheck, $ = function (id) { return document.getElementById(id); };
  var state = { main: null, base: null, result: null };
  var SHOW = 25;

  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fail(e) { $('pcError').textContent = e.message || String(e); }

  /* P6 writes XER in the Windows code page of the PC, sometimes in UTF-8 */
  function decode(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); }
  }

  async function take(which, file) {
    if (!file) return;
    $('pcError').textContent = '';
    try {
      var tables = P.parseXER(decode(await file.arrayBuffer()));
      load(which, tables, file.name);
      run();
    } catch (e) { fail(e); }
  }

  function load(which, tables, name) {
    var projects = P.listProjects(tables);
    if (!projects.length) throw new Error('The file has no project with activities.');
    state[which] = { tables: tables, name: name, projects: projects };
    var cap = which === 'main' ? 'Main' : 'Base';
    $('name' + cap).textContent = name;
    $('drop' + cap).classList.add('has');
    $('pick' + cap).innerHTML = projects.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + p.count + ' activities)</option>';
    }).join('');
    picks();
  }
  function picks() {
    var m = state.main && state.main.projects.length > 1, b = state.base && state.base.projects.length > 1;
    $('pickMainWrap').hidden = !m; $('pickBaseWrap').hidden = !b; $('pickWrap').hidden = !m && !b;
  }

  function run() {
    $('pcError').textContent = '';
    if (!state.main) {
      if (state.base) $('pcError').textContent = 'Baseline ready. Now choose the current schedule.';
      return;
    }
    try {
      state.result = P.audit(state.main.tables, $('pickMain').value, state.base && state.base.tables, state.base && $('pickBase').value);
      render(state.result);
      if (typeof window.gtag === 'function') window.gtag('event', 'plancheck_run');
    } catch (e) { $('report').hidden = true; fail(e); }
  }

  var LABEL = { pass: 'Pass', fail: 'Fail', info: 'Info', na: 'Not run' };

  function render(r) {
    $('rVerdict').textContent = r.passed + ' of ' + r.scored + ' checks passed';
    $('rSub').textContent = r.project + (r.baseline ? ', against a baseline with ' + r.baseline.matched + ' of ' + r.baseline.total + ' activities matched' : '');
    var facts = [
      ['Forecast finish', P.fmtDate(r.finish)], ['Data date', P.fmtDate(r.dataDate)],
      ['Finish float', r.finishFloat === null ? 'n/a' : Math.round(r.finishFloat * 10) / 10 + 'd'],
      ['Finished', r.done + ' of ' + r.total], ['Zero or negative float', r.critical + ' of ' + r.open + ' open']
    ];
    $('rFacts').innerHTML = facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('');
    $('rFirstWrap').hidden = !r.first.length;
    $('rFirst').innerHTML = r.first.map(function (c) {
      return '<li><strong>' + esc(c.name) + ': ' + esc(c.value) + '.</strong> ' + esc(c.fix) + '</li>';
    }).join('');
    $('rChecks').innerHTML = r.checks.map(function (c) {
      var t = '';
      if (c.items.length) {
        t = '<div class="table-wrap"><table><thead><tr><th>Activity</th><th>Name</th><th class="num">Float</th><th>Finding</th></tr></thead><tbody>' +
          c.items.slice(0, SHOW).map(function (i) {
            return '<tr><td>' + esc(i.code) + '</td><td>' + esc(i.name) + '</td><td class="num">' + (i.tf === null ? 'n/a' : Math.round(i.tf * 10) / 10 + 'd') + '</td><td>' + esc(i.note) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          (c.items.length > SHOW ? '<p class="c-more">Showing ' + SHOW + ' of ' + c.items.length + '. The CSV has all of them.</p>' : '');
      }
      return '<details><summary><span class="c-n">' + c.n + '</span><span class="c-name">' + esc(c.name) + '</span><span class="c-val"><b>' + esc(c.value) + '</b>' + esc(c.count) +
        '</span><span class="c-tgt">' + esc(c.target) + '</span><span class="st st-' + c.status + '">' + LABEL[c.status] + '</span></summary><div class="c-body"><p>' + esc(c.why) + '</p>' +
        (c.status === 'pass' ? '' : '<p><strong>Fix:</strong> ' + esc(c.fix) + '</p>') + t + '</div></details>';
    }).join('');
    $('report').hidden = false;
    $('rVerdict').focus({ preventScroll: true });
    $('report').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* CSV: a leading = + - @ would run as a formula in Excel */
  function cell(v) {
    v = String(v === null || v === undefined ? '' : v);
    if (/^[=+\-@\t]/.test(v) && isNaN(+v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  }
  function csv() {
    var r = state.result, out = [['Check no.', 'Check', 'Status', 'Activity ID', 'Activity name', 'Total float (days)', 'Finding', 'Action by', 'Action date', 'Closed']];
    r.checks.forEach(function (c) {
      if (c.status === 'pass') return;
      c.items.forEach(function (i) { out.push([c.n, c.name, LABEL[c.status], i.code, i.name, i.tf === null ? '' : Math.round(i.tf * 10) / 10, i.note, '', '', '']); });
    });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + out.map(function (l) { return l.map(cell).join(','); }).join('\r\n')], { type: 'text/csv' }));
    a.download = 'PlanCheck-' + r.project.replace(/[^A-Za-z0-9]+/g, '-') + '-Fix-List.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  /* Print opens the failed checks so that the PDF carries the evidence */
  var reopened = [];
  window.addEventListener('beforeprint', function () {
    if (!state.result) return;
    $('rPrintMeta').textContent = 'PlanCheck schedule assessment (DCMA 14-point). ' + ($('mRev').value.trim() || 'Rev 00') + ', ' + P.fmtDate(Date.now()) +
      ($('mBy').value.trim() ? '. Prepared by ' + $('mBy').value.trim() : '') + '. planandcontrol.com/plancheck.html';
    [].forEach.call($('rChecks').children, function (d, i) {
      if (state.result.checks[i].status === 'fail' && !d.open) { d.open = true; reopened.push(d); }
    });
  });
  window.addEventListener('afterprint', function () { reopened.forEach(function (d) { d.open = false; }); reopened = []; });

  [['Main', 'main'], ['Base', 'base']].forEach(function (x) {
    var input = $('file' + x[0]), zone = $('drop' + x[0]);
    input.addEventListener('change', function () { take(x[1], input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (e) { zone.addEventListener(e, function (ev) { ev.preventDefault(); zone.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (e) { zone.addEventListener(e, function (ev) { ev.preventDefault(); zone.classList.remove('over'); }); });
    zone.addEventListener('drop', function (ev) { take(x[1], ev.dataTransfer.files[0]); });
    $('pick' + x[0]).addEventListener('change', run);
  });
  $('trySample').addEventListener('click', async function () {
    $('pcError').textContent = '';
    try {
      var t = await Promise.all(['samples/sample-update.xer', 'samples/sample-baseline.xer'].map(function (u) {
        return fetch(u).then(function (r) { if (!r.ok) throw new Error('The sample did not load. Check the connection and try again.'); return r.text(); });
      }));
      load('main', P.parseXER(t[0]), 'Sample update (fictional 66 kV substation)');
      load('base', P.parseXER(t[1]), 'Sample baseline');
      run();
    } catch (e) { fail(e); }
  });
  $('doCsv').addEventListener('click', csv);
  $('doPrint').addEventListener('click', function () { window.print(); });
})();
