/* PLAN AND CONTROL, shared site script. Every lookup is guarded so any page can load it. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  document.querySelectorAll('a[href*="Muhammad_Usman_CV"]').forEach(function (a) {
    a.addEventListener('click', function () { track('cv_download', { page: location.pathname }); });
  });

  if ($('year')) $('year').textContent = new Date().getFullYear();

  /* ---- Mobile menu ---- */
  var toggle = $('navToggle'), menu = $('mobileMenu'), close = $('mClose');
  if (toggle && menu) {
    var shut = function (back) {
      menu.classList.remove('open'); document.body.style.overflow = '';
      if (back === true) toggle.focus();
    };
    toggle.addEventListener('click', function () {
      menu.classList.add('open'); document.body.style.overflow = 'hidden';
      if (close) close.focus();
    });
    if (close) close.addEventListener('click', function () { shut(true); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', shut); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) shut(true); });
  }

  /* ---- Tools menu: hover on a mouse, click or keyboard everywhere ---- */
  document.querySelectorAll('.sub-btn').forEach(function (b) {
    var li = b.parentNode, set = function (on) { b.setAttribute('aria-expanded', on); };
    b.addEventListener('click', function () { set(b.getAttribute('aria-expanded') !== 'true'); });
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) set(false); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); b.focus(); } });
  });

  /* ---- Workflow groups start closed on phones ---- */
  var folds = document.querySelectorAll('.fold');
  if (folds.length) {
    var phone = window.matchMedia('(max-width: 700px)'), setFolds = function () { folds.forEach(function (d) { d.open = !phone.matches; }); };
    setFolds(); phone.addEventListener('change', setFolds);
  }

  /* ---- Nav state, progress, back to top ---- */
  var nav = $('navbar'), progress = $('progress'), toTop = $('toTop');
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', y > (nav.dataset.solidAfter ? +nav.dataset.solidAfter : 20));
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    }
    if (toTop) toTop.classList.toggle('show', y > window.innerHeight * 1.5);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ---- Footer logo: grows to full width as the page reaches 100%, always in proportion ---- */
  var mark = document.querySelector('.wordmark');
  if (mark && !reduce) {
    var grow = function () {
      var vh = window.innerHeight, left = document.documentElement.scrollHeight - vh - window.scrollY;
      var p = Math.max(0, Math.min(1, 1 - left / Math.min(vh * 0.6, mark.offsetHeight + 260)));
      mark.style.transform = 'scale(' + (0.62 + 0.38 * p).toFixed(3) + ')';
    };
    window.addEventListener('scroll', grow, { passive: true });
    window.addEventListener('resize', grow);
    grow();
  }

  /* ---- Forms (contact and email capture) through Formspree ---- */
  document.querySelectorAll('form[data-ajax]').forEach(function (form) {
    var note = form.querySelector('.form-note');
    function say(text, cls) { if (note) { note.textContent = text; note.className = 'form-note ' + (cls || ''); note.setAttribute('role', 'status'); } }
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]'), orig = btn ? btn.textContent : '';
      if (btn) { btn.textContent = 'Sending'; btn.disabled = true; }
      say('');
      try {
        var res = await fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } });
        if (res.ok) {
          var isContact = !!form.querySelector('input[name="name"]'), src = form.querySelector('input[name="source"]');
          track(isContact ? 'contact_form_submit' : 'newsletter_subscribe', { source: src ? src.value : 'Contact form', page: location.pathname });
          say('Sent. I will reply to the email address you gave.', 'success');
          form.reset();
        } else say('That did not send. Email usman@planandcontrol.com instead.', 'error');
      } catch (err) { say('No connection. Try again, or email usman@planandcontrol.com.', 'error'); }
      if (btn) { btn.textContent = orig; btn.disabled = false; }
    });
  });

  /* ---- Project filter ---- */
  var filters = document.querySelectorAll('.filter-btn[data-filter]');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      filters.forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
      document.querySelectorAll('[data-cat]').forEach(function (row) { row.hidden = !(f === 'all' || row.dataset.cat === f); });
      track('portfolio_filter', { filter: f });
    });
  });
})();
