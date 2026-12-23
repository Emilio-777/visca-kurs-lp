/* VISCA Videokurs: Pop-up (Formular oder Video mit Formular) und Eintragung.

   Das Formular gibt es einmal. Es steht am Seitenende und wird beim Oeffnen ins Pop-up verschoben,
   beim Schliessen zurueck. Eingaben bleiben so ueberall gleich.

   Zur Danke-Seite (danke.html) geht es NUR, wenn /api/kurs-lead mit { ok: true } antwortet (Brevo hat eingetragen).
   Lokale Testhilfen (nur auf localhost): ?test=ok simuliert Erfolg, ?fail=1 simuliert einen Fehler. */
(function () {
  'use strict';
  var CFG = window.VISCA_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var params = new URLSearchParams(location.search);

  /* ---------- Einblenden beim Scrollen (.scroll-fade aus styles.css) ---------- */
  var fades = document.querySelectorAll('.scroll-fade');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (l) {
      l.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-visible'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    fades.forEach(function (el) { io.observe(el); });
  } else fades.forEach(function (el) { el.classList.add('is-visible'); });

  /* ---------- Stumme Vorschau-Schleife in der Videobox ----------
     Laedt erst nach der Seite. Bis dahin (und bei reduzierter Bewegung, Datensparmodus oder blockiertem Autoplay) bleibt das Thumbnail stehen. */
  var vt = $('.vt'), vtSichtbar = false;
  var vtSync = function () {
    if (!vt || !vt.src) return;
    if (vtSichtbar && !document.documentElement.classList.contains('is-locked')) { var r = vt.play(); if (r) r.catch(function () {}); }
    else vt.pause();
  };
  var vtSrc = (CFG.courseIntroVideo || {}).src;
  if (vt && vtSrc && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
    vt.muted = true;
    vt.addEventListener('playing', function () { vt.classList.add('laeuft'); }, { once: true });
    var vtStart = function () {
      vt.src = vtSrc;
      new IntersectionObserver(function (e) { vtSichtbar = e[e.length - 1].isIntersecting; vtSync(); }, { threshold: .15 }).observe(vt);
    };
    if (document.readyState === 'complete') vtStart(); else window.addEventListener('load', vtStart);
  }

  /* ---------- Pop-up ---------- */
  var modal = $('#kurs-modal'), card = $('#kurs-form-card'), home = $('#kurs-anmeldung');
  var slot = $('#modal-form'), videoBox = $('#modal-video');

  var showVideo = function () {
    var v = CFG.courseIntroVideo || {}, el;
    if (v.src) {
      el = document.createElement('video');
      el.src = v.src; el.muted = true; el.loop = true; el.autoplay = true; el.playsInline = true; el.disablePictureInPicture = true;
      el.poster = $('.vv img').src;
      if (v.poster) el.poster = v.poster;
    } else if (v.vimeo) {
      el = document.createElement('iframe');
      el.src = 'https://player.vimeo.com/video/' + encodeURIComponent(v.vimeo) + '?autoplay=1&dnt=1';
      el.allow = 'autoplay; fullscreen; picture-in-picture'; el.allowFullscreen = true; el.title = 'Video zum Kurs';
    } else {
      el = document.createElement('p'); el.textContent = 'Das Video folgt in Kürze';
    }
    videoBox.replaceChildren(el);
  };

  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (!modal.showModal) return; // sehr alte Browser: Link springt zum Formular am Seitenende
      e.preventDefault();
      var withVideo = b.dataset.open === 'video';
      home.style.minHeight = home.offsetHeight + 'px';
      slot.appendChild(card);
      modal.classList.toggle('has-video', withVideo);
      videoBox.hidden = !withVideo;
      if (withVideo) showVideo();
      document.documentElement.classList.add('is-locked');
      vtSync();
      modal.showModal();
      modal.scrollTop = 0;
    });
  });
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('[data-close]')) modal.close(); });
  modal.addEventListener('close', function () {
    videoBox.replaceChildren();
    home.appendChild(card);
    home.style.minHeight = '';
    document.documentElement.classList.remove('is-locked');
    vtSync();
  });

  /* ---------- Formular: Name, Shop-URL, geschäftliche E-Mail ---------- */
  var form = $('#kurs-form');
  var alertBox = $('#k-alert'), btn = $('#k-submit');
  var label = $('.btn-label', btn), btnText = label.textContent;

  var normShop = function (v) {
    v = (v || '').replace(/\s+/g, '');
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
    try { var u = new URL(v); return /^([a-z0-9äöüß]([a-z0-9äöüß-]{0,61}[a-z0-9äöüß])?\.)+[a-z]{2,24}$/i.test(u.hostname) ? u.toString() : ''; } catch (e) { return ''; }
  };
  var FIELDS = [
    { el: $('#k-name'), err: $('#e-k-name'), rule: function (v) { return v.length < 2 ? 'Bitte gib deinen Namen an' : ''; } },
    { el: $('#k-shop'), err: $('#e-k-shop'), rule: function (v) { return !v ? 'Bitte gib die URL deines Shops an' : (normShop(v) ? '' : 'Bitte gib eine gültige Shop-URL an, z. B. deinebrand.de'); } },
    { el: $('#k-email'), err: $('#e-k-email'), rule: function (v) { return !v ? 'Bitte gib deine geschäftliche E-Mail-Adresse an' : (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? '' : 'Bitte gib eine gültige E-Mail-Adresse an'); } }
  ];
  var check = function (f) {
    var msg = f.rule((f.el.value || '').trim());
    f.el.closest('.field').classList.toggle('has-error', !!msg);
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    f.err.textContent = msg;
    return !msg;
  };
  FIELDS.forEach(function (f) {
    f.el.addEventListener('blur', function () { if (f.el.value.trim()) { f.touched = true; check(f); } });
    f.el.addEventListener('input', function () { if (f.touched) check(f); });
  });

  var setLoading = function (on) {
    btn.disabled = on;
    btn.setAttribute('aria-busy', on ? 'true' : 'false');
    label.textContent = on ? 'Wird freigeschaltet …' : btnText;
  };

  // Zurueck von der Danke-Seite: Button wieder freigeben
  window.addEventListener('pageshow', function (e) { if (e.persisted) setLoading(false); });

  var send = function (payload) {
    if (isLocal && params.get('fail') === '1') return new Promise(function (_, rej) { setTimeout(function () { rej(new Error('Testfehler (?fail=1)')); }, 600); });
    if (isLocal && params.get('test') === 'ok') return new Promise(function (r) { setTimeout(function () { r({ ok: true, test: true }); }, 600); });
    var endpoint = (CFG.courseFormEndpoint || '').trim();
    if (!endpoint) return Promise.reject(new Error('Kein courseFormEndpoint in config.js'));
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    return fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(to);
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (r.ok && data && data.ok === true) return data;
        var e = new Error((data && data.error) || ('HTTP ' + r.status));
        e.code = data && data.error; e.fields = data && data.fields;
        throw e;
      });
    }, function (e) { clearTimeout(to); throw e; });
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    alertBox.hidden = true; alertBox.textContent = '';
    var firstBad = null;
    FIELDS.forEach(function (f) { f.touched = true; if (!check(f) && !firstBad) firstBad = f.el; });
    if (firstBad) { firstBad.focus(); return; }
    if ($('#k-company').value) return; // Honeypot

    var lead = { name: $('#k-name').value.trim(), shopUrl: $('#k-shop').value.trim(), email: $('#k-email').value.trim() };
    setLoading(true);
    send({ name: lead.name, shopUrl: lead.shopUrl, email: lead.email, company: $('#k-company').value }).then(function () {
      // Fuer die Brand-Check-Seite: gleicher Speicherplatz wie im Growth-Analyse-Formular (Visca LP, app.js).
      // Bleibt nur in diesem Tab und gilt nur, wenn beide Seiten unter derselben Domain liegen.
      try { sessionStorage.setItem('visca_lead', JSON.stringify({ name: lead.name, email: lead.email, shopUrl: lead.shopUrl, source: 'videokurs' })); } catch (e) { /* privates Fenster */ }
      if (window.dataLayer) window.dataLayer.push({ event: 'videokurs_signup' });
      location.href = CFG.thanksPage || 'danke.html';
    }).catch(function (er) {
      setLoading(false);
      alertBox.innerHTML = er && er.code === 'validation'
        ? 'Bitte prüfe deine Angaben.'
        : '<strong>Das hat leider nicht geklappt.</strong> Bitte versuche es in einem Moment noch einmal.';
      alertBox.hidden = false;
      if (window.console) console.warn('[Videokurs] Eintragung fehlgeschlagen:', er && er.message);
    });
  });
})();
