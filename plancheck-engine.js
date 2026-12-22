/* ============================================================
   PlanCheck engine: reads a Primavera P6 XER and runs the
   DCMA 14-point schedule assessment. No network, no DOM.
   Works in the browser (window.PlanCheck) and in Node (tests).
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PlanCheck = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DAY = 86400000;
  var LIMIT_DAYS = 44; /* DCMA: two working months */

  /* ---------- Parsing ---------- */
  function parseXER(text) {
    if (!/^\uFEFF?ERMHDR/.test(text)) {
      throw new Error('This is not a P6 XER file. In P6 use File, Export, Primavera PM (XER).');
    }
    var tables = {}, fields = null, rows = null;
    var lines = text.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var tag = lines[i].slice(0, 2);
      if (tag === '%T') { rows = tables[lines[i].split('\t')[1].trim()] = []; fields = null; }
      else if (tag === '%F') { fields = lines[i].split('\t').slice(1).map(function (f) { return f.trim(); }); }
      else if (tag === '%R' && fields && rows) {
        var c = lines[i].split('\t'), o = {};
        for (var k = 0; k < fields.length; k++) o[fields[k]] = c[k + 1] === undefined ? '' : c[k + 1];
        rows.push(o);
      }
    }
    if (!tables.TASK || !tables.TASK.length) throw new Error('The file has no activities. Export the project again with its activities included.');
    if (!tables.PROJECT || !tables.PROJECT.length) throw new Error('The file has no project record, so the data date is unknown.');
    return tables;
  }

  /* XER dates are "yyyy-mm-dd hh:mm". Held as UTC so that no time zone shifts them. */
  function toDate(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/.exec(s || '');
    return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null;
  }
  function num(s) { return s === '' || s === undefined || s === null || isNaN(+s) ? null : +s; }

  function listProjects(t) {
    var n = {};
    t.TASK.forEach(function (a) { n[a.proj_id] = (n[a.proj_id] || 0) + 1; });
    return t.PROJECT.filter(function (p) { return n[p.proj_id]; }).map(function (p) {
      return { id: p.proj_id, name: p.proj_short_name || p.proj_id, count: n[p.proj_id] };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function loadActivities(t, projId) {
    var cal = {};
    (t.CALENDAR || []).forEach(function (c) {
      var d = num(c.day_hr_cnt) || 8, w = num(c.week_hr_cnt) || d * 5;
      cal[c.clndr_id] = { hpd: d, dpw: Math.min(7, Math.max(1, w / d)) };
    });
    return t.TASK.filter(function (a) { return a.proj_id === projId; }).map(function (a) {
      var c = cal[a.clndr_id] || { hpd: 8, dpw: 5 };
      var tf = num(a.total_float_hr_cnt);
      return {
        id: a.task_id, code: a.task_code, name: a.task_name, type: a.task_type,
        done: a.status_code === 'TK_Complete', active: a.status_code === 'TK_Active',
        milestone: a.task_type === 'TT_Mile' || a.task_type === 'TT_FinMile',
        summary: a.task_type === 'TT_LOE' || a.task_type === 'TT_WBS',
        dur: (num(a.target_drtn_hr_cnt) || 0) / c.hpd,
        tf: tf === null ? null : tf / c.hpd, hpd: c.hpd, dpw: c.dpw,
        as: toDate(a.act_start_date), af: toDate(a.act_end_date),
        es: toDate(a.early_start_date) || toDate(a.restart_date), ef: toDate(a.early_end_date) || toDate(a.reend_date),
        planFinish: toDate(a.target_end_date),
        cstr: [a.cstr_type, a.cstr_type2].filter(Boolean), preds: [], succs: []
      };
    });
  }

  /* ---------- Formatting ---------- */
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(ms) {
    if (ms === null || ms === undefined) return 'n/a';
    var d = new Date(ms);
    return ('0' + d.getUTCDate()).slice(-2) + '-' + MON[d.getUTCMonth()] + '-' + String(d.getUTCFullYear()).slice(-2);
  }
  function r1(n) { return Math.round(n * 10) / 10; }
  /* Round away from the limit so that 5.04% never prints as "5%" beside a fail */
  function pct(n, d) {
    var v = d ? n / d * 100 : 0;
    return (Math.abs(v - 5) < 0.05 || Math.abs(v - 90) < 0.05 ? Math.round(v * 100) / 100 : r1(v)) + '%';
  }
  function days(n) { return r1(n) + 'd'; }

  var HARD = {
    CS_MANDSTART: 'Mandatory Start', CS_MANDFIN: 'Mandatory Finish', CS_MSO: 'Start On', CS_MEO: 'Finish On',
    CS_MSOB: 'Start On or Before', CS_MEOB: 'Finish On or Before'
  };

  /* ---------- The assessment ---------- */
  function audit(t, projId, baseTables, baseProjId) {
    var proj = t.PROJECT.filter(function (p) { return p.proj_id === projId; })[0];
    var all = loadActivities(t, projId), byId = {};
    all.forEach(function (a) { byId[a.id] = a; });
    var dd = toDate(proj.last_recalc_date);

    var links = [];
    (t.TASKPRED || []).forEach(function (l) {
      var s = byId[l.task_id], p = byId[l.pred_task_id];
      var link = { s: s, p: p, type: (l.pred_type || 'PR_FS').replace('PR_', ''), lag: num(l.lag_hr_cnt) || 0 };
      /* A link to another project still counts as logic for the end that is here */
      if (s) s.preds.push(link);
      if (p) p.succs.push(link);
      if (s && p) links.push(link);
    });

    var real = all.filter(function (a) { return !a.summary; });
    var open = real.filter(function (a) { return !a.done; });
    var openTasks = open.filter(function (a) { return !a.milestone; });
    var openLinks = links.filter(function (l) { return !l.s.done && !l.s.summary && !l.p.summary; });
    var checks = [];
    /* P6 leaves float empty until the project is scheduled: no float means no result, not a pass */
    var noFloat = open.length > 0 && open.every(function (a) { return a.tf === null; });

    function add(o) {
      o.items = o.items || [];
      if (noFloat && /^(highfloat|negfloat|path|cpli)$/.test(o.key)) {
        o.status = 'na'; o.value = 'n/a'; o.count = 'No float in the file'; o.items = [];
        o.fix = 'Schedule the project in P6 (F9) and export again.';
      }
      checks.push(o);
    }
    function row(a, note) { return { code: a.code, name: a.name, tf: a.tf, note: note }; }
    function linkRow(l) {
      return row(l.s, l.type + (l.lag ? ' ' + (l.lag > 0 ? '+' : '') + days(l.lag / l.s.hpd) : '') + ' from ' + l.p.code);
    }
    function share(o, items, total, limit) {
      o.items = items; o.value = pct(items.length, total); o.count = items.length + ' of ' + total;
      o.status = !total ? 'na' : items.length / total <= limit ? 'pass' : 'fail';
      if (!total) { o.value = 'n/a'; o.count = 'Nothing open to test'; }
      add(o);
    }
    function none(o, items, unit) {
      o.items = items; o.value = String(items.length); o.count = items.length === 1 ? (unit === 'links' ? 'link' : 'activity') : unit; o.status = items.length ? 'fail' : 'pass'; add(o);
    }

    /* 1 Logic */
    share({ n: 1, key: 'logic', name: 'Missing logic', target: '5% or less',
      why: 'An open end cannot pass a delay on, so the finish date it feeds is not reliable.',
      fix: 'Give each activity at least one predecessor and one successor. Only the first and last activity should be open.' },
      open.filter(function (a) { return !a.preds.length || !a.succs.length; }).map(function (a) {
        return row(a, !a.preds.length && !a.succs.length ? 'No predecessor or successor' : !a.preds.length ? 'No predecessor' : 'No successor');
      }), open.length, 0.05);

    /* 2 Leads */
    none({ n: 2, key: 'leads', name: 'Leads (negative lag)', target: '0',
      why: 'Negative lag hides overlap and distorts the critical path.',
      fix: 'Split the predecessor, or replace the lead with a start-to-start link that shows the real overlap.' },
      openLinks.filter(function (l) { return l.lag < 0; }).map(linkRow), 'links');

    /* 3 Lags */
    share({ n: 3, key: 'lags', name: 'Lags', target: '5% or less',
      why: 'Lag is time with no owner, no progress and no resources.',
      fix: 'Turn long lags such as curing, approval or delivery into activities.' },
      openLinks.filter(function (l) { return l.lag > 0; }).map(linkRow), openLinks.length, 0.05);

    /* 4 Relationship types */
    var fs = openLinks.filter(function (l) { return l.type === 'FS'; }).length;
    add({ n: 4, key: 'types', name: 'Finish-to-start links', target: '90% or more',
      why: 'Finish-to-start logic is the easiest to follow and to defend in a delay claim.',
      fix: 'Review SS and FF links. SF links are rarely justified.',
      value: openLinks.length ? pct(fs, openLinks.length) : 'n/a', count: fs + ' of ' + openLinks.length,
      status: !openLinks.length ? 'na' : fs / openLinks.length >= 0.9 ? 'pass' : 'fail',
      items: openLinks.filter(function (l) { return l.type !== 'FS'; }).map(linkRow) });

    /* 5 Hard constraints */
    share({ n: 5, key: 'constraints', name: 'Hard constraints', target: '5% or less',
      why: 'Hard constraints override logic, so the schedule stops reacting to delay.',
      fix: 'Remove them, or use Start On or After. Keep only the dates that the contract fixes.' },
      open.filter(function (a) { return a.cstr.some(function (c) { return HARD[c]; }); }).map(function (a) {
        return row(a, a.cstr.filter(function (c) { return HARD[c]; }).map(function (c) { return HARD[c]; }).join(', '));
      }), open.length, 0.05);

    /* 6 High float */
    share({ n: 6, key: 'highfloat', name: 'High float (over 44 days)', target: '5% or less',
      why: 'Very high float usually means that a successor is missing.',
      fix: 'Check what each activity really drives, and link it to that.' },
      open.filter(function (a) { return a.tf !== null && a.tf > LIMIT_DAYS; }).sort(function (a, b) { return b.tf - a.tf; })
        .map(function (a) { return row(a, 'Total float ' + days(a.tf)); }), open.length, 0.05);

    /* 7 Negative float */
    none({ n: 7, key: 'negfloat', name: 'Negative float', target: '0',
      why: 'The schedule already forecasts missing a constrained date.',
      fix: 'Recover the driving path, or give notice and claim time where the cause is not yours.' },
      open.filter(function (a) { return a.tf !== null && a.tf < 0; }).sort(function (a, b) { return a.tf - b.tf; })
        .map(function (a) { return row(a, 'Total float ' + days(a.tf)); }), 'activities');

    /* 8 High duration */
    share({ n: 8, key: 'duration', name: 'Long durations (over 44 days)', target: '5% or less',
      why: 'Progress on a long activity is an opinion until it is nearly finished.',
      fix: 'Split by area, system or stage so that each part can be measured.' },
      openTasks.filter(function (a) { return a.dur > LIMIT_DAYS; }).sort(function (a, b) { return b.dur - a.dur; })
        .map(function (a) { return row(a, 'Original duration ' + days(a.dur)); }), openTasks.length, 0.05);

    /* 9 Invalid dates */
    var bad = [];
    if (dd !== null) real.forEach(function (a) {
      var w = [];
      if (a.as !== null && a.as > dd) w.push('Actual start ' + fmtDate(a.as) + ' is after the data date');
      if (a.af !== null && a.af > dd) w.push('Actual finish ' + fmtDate(a.af) + ' is after the data date');
      if (!a.done && a.as === null && a.es !== null && a.es < dd) w.push('Forecast start ' + fmtDate(a.es) + ' is before the data date');
      if (!a.done && a.ef !== null && a.ef < dd) w.push('Forecast finish ' + fmtDate(a.ef) + ' is before the data date');
      if (w.length) bad.push(row(a, w.join('. ')));
    });
    if (dd === null) add({ n: 9, key: 'dates', name: 'Invalid dates', target: '0', value: 'n/a', count: 'No data date in the file', status: 'na', why: 'Dates can only be tested against a data date.', fix: 'Schedule the project in P6 (F9) and export again.' });
    else none({ n: 9, key: 'dates', name: 'Invalid dates', target: '0',
      why: 'Actuals in the future or forecasts in the past make every other result unreliable.',
      fix: 'Correct the actuals, move the data date, then reschedule (F9).' }, bad, 'activities');

    /* 10 Resources: DCMA sets no limit, so it is reported and not scored */
    var loaded = {}, hasRes = (t.TASKRSRC || []).length > 0;
    (t.TASKRSRC || []).forEach(function (r) { loaded[r.task_id] = 1; });
    var resTasks = openTasks.filter(function (a) { return a.dur >= 1; });
    var bare = resTasks.filter(function (a) { return !loaded[a.id]; });
    add({ n: 10, key: 'resources', name: 'Resources assigned', target: 'No set limit', status: 'info',
      value: !hasRes ? 'None' : pct(resTasks.length - bare.length, resTasks.length),
      count: !hasRes ? 'No assignments in the file' : (resTasks.length - bare.length) + ' of ' + resTasks.length,
      why: 'Without resources or cost there is no manpower histogram and no earned value.',
      fix: 'Load at least labour manhours or budgeted cost on each activity.',
      items: hasRes ? bare.map(function (a) { return row(a, 'No resource or cost'); }) : [] });

    /* Baseline: matched on Activity ID */
    var base = null, matched = 0;
    if (baseTables) {
      base = {};
      loadActivities(baseTables, baseProjId).forEach(function (a) { if (!a.summary) base[a.code] = a; });
      real.forEach(function (a) { if (base[a.code]) matched++; });
      if (!matched) throw new Error('No Activity ID in the baseline matches the schedule. Check that both files are the same project.');
    }
    var due = !base || dd === null ? [] : real.filter(function (a) {
      var b = base[a.code]; if (!b) return false;
      a.blf = b.done ? b.af : b.planFinish;
      return !a.milestone && a.blf !== null && a.blf <= dd;
    });
    function needsBase(n, key, name, target, why) {
      add({ n: n, key: key, name: name, target: target, value: base ? 'n/a' : 'Not run', status: 'na',
        count: base ? 'Nothing was due by the data date' : 'Add a baseline XER', why: why, fix: 'Add the baseline XER beside the schedule to run this check.' });
    }

    /* 11 Missed tasks */
    var whyM = 'It shows how much of the work that was due by now finished late or is still open.';
    if (!due.length) needsBase(11, 'missed', 'Missed activities', '5% or less', whyM);
    else share({ n: 11, key: 'missed', name: 'Missed activities', target: '5% or less', why: whyM,
      fix: 'Record the cause of each slip in the delay register, then plan recovery on the ones with least float.' },
      due.filter(function (a) { return !a.done || a.af > a.blf + DAY - 1; }).map(function (a) {
        return row(a, 'Baseline finish ' + fmtDate(a.blf) + ', ' + (a.done ? 'finished ' + fmtDate(a.af) : 'still open, forecast ' + fmtDate(a.ef)));
      }), due.length, 0.05);

    /* 12 Critical path: a trace, since only P6 can rerun the schedule with a 600-day delay */
    var ends = open.filter(function (a) { return a.ef !== null; });
    var last = ends.length ? ends.reduce(function (m, a) {
      return a.ef > m.ef || (a.ef === m.ef && (a.tf === null ? 1e9 : a.tf) < (m.tf === null ? 1e9 : m.tf)) ? a : m;
    }) : null;
    var cp = trace(last, dd, open.length);
    add({ n: 12, key: 'path', name: 'Critical path is continuous', target: 'Unbroken', status: !last ? 'na' : cp.ok ? 'pass' : 'fail',
      value: !last ? 'n/a' : cp.ok ? 'Unbroken' : 'Broken', count: !last ? 'Nothing open to test' : cp.path.length + (cp.path.length === 1 ? ' activity' : ' activities') + ' traced',
      why: 'If the critical path does not run from the data date to completion, the finish date is held by a constraint or by missing logic.',
      fix: 'Start at the first activity listed and find what should drive it. Confirm in P6: add 600 days to it, reschedule, and see if completion moves by the same amount.',
      items: cp.path.map(function (a) { return row(a, fmtDate(a.as || a.es) + ' to ' + fmtDate(a.ef)); }) });

    /* 13 CPLI */
    var cpl = last && dd !== null ? (last.ef - dd) / DAY * last.dpw / 7 : 0;
    var cpli = cpl > 0 && last.tf !== null ? (cpl + last.tf) / cpl : null;
    add({ n: 13, key: 'cpli', name: 'Critical path length index', target: '0.95 or more',
      value: cpli === null ? 'n/a' : cpli.toFixed(2), count: cpli === null ? 'Nothing open to test' : days(cpl) + ' left, float ' + days(last.tf),
      status: cpli === null ? 'na' : cpli >= 0.95 ? 'pass' : 'fail',
      why: 'It tests if the remaining time is enough. Below 1.00 the team must work faster than planned.',
      fix: 'It only means something when the contract finish is set as Must Finish By or as a finish constraint.' });

    /* 14 BEI */
    var whyB = 'It compares the activities finished with those the baseline said would be finished.';
    if (!due.length) needsBase(14, 'bei', 'Baseline execution index', '0.95 or more', whyB);
    else {
      var fin = real.filter(function (a) { return a.done && !a.milestone && base[a.code]; }).length, bei = fin / due.length;
      add({ n: 14, key: 'bei', name: 'Baseline execution index', target: '0.95 or more', value: bei.toFixed(2),
        count: fin + ' finished, ' + due.length + ' due', status: bei >= 0.95 ? 'pass' : 'fail', why: whyB,
        fix: 'Below 0.95 the backlog is growing. Resequence or add resources before the next update.' });
    }

    var scored = checks.filter(function (c) { return c.status === 'pass' || c.status === 'fail'; });
    var order = ['dates', 'logic', 'path', 'constraints', 'negfloat', 'missed', 'bei', 'cpli', 'leads', 'highfloat', 'lags', 'types', 'duration'];
    return {
      project: proj.proj_short_name || projId, dataDate: dd, finish: last ? last.ef : null, finishFloat: last ? last.tf : null,
      total: real.length, done: real.filter(function (a) { return a.done; }).length,
      active: real.filter(function (a) { return a.active; }).length, open: open.length, links: links.length,
      critical: open.filter(function (a) { return a.tf !== null && a.tf <= 0; }).length,
      baseline: base ? { matched: matched, total: real.length } : null,
      checks: checks, scored: scored.length, passed: scored.filter(function (c) { return c.status === 'pass'; }).length,
      first: order.map(function (k) { return checks.filter(function (c) { return c.key === k && c.status === 'fail'; })[0]; }).filter(Boolean).slice(0, 3)
    };
  }

  /* Walk back from the last activity along its least-float predecessors that are still open. */
  function trace(last, dd, openCount) {
    if (!last) return { ok: false, path: [] };
    var path = [last], seen = {}, cur = last; seen[last.id] = 1;
    for (;;) {
      var limit = (last.tf === null ? 0 : last.tf) + 1;
      var next = cur.preds.map(function (l) { return l.p; }).filter(function (p) {
        return p && !p.done && !p.summary && !seen[p.id] && p.tf !== null && p.tf <= limit;
      }).sort(function (a, b) { return a.tf - b.tf || (b.ef || 0) - (a.ef || 0); })[0];
      if (!next) break;
      seen[next.id] = 1; path.unshift(next); cur = next;
    }
    /* Good head: work in progress, or work that starts within a week of the data date */
    var ok = cur.as !== null || (dd !== null && cur.es !== null && cur.es - dd <= 7 * DAY);
    /* One activity on its own is not a path */
    if (path.length < 2 && openCount > 1) ok = false;
    return { ok: ok, path: path };
  }

  return { parseXER: parseXER, listProjects: listProjects, audit: audit, fmtDate: fmtDate };
});
