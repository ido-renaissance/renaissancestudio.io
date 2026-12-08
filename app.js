(function () {
  var RS = window.RS || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // Mobile menu
  var burger = $('.burger'), mnav = $('.mnav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = mnav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { mnav.classList.remove('open'); }); });
  }

  // Mega menu: close on Escape, toggle on tap for touch devices
  $$('.menu > li').forEach(function (li) {
    var a = li.querySelector('a.dd');
    if (!a) return;
    a.addEventListener('click', function (e) {
      if (window.matchMedia('(hover: none)').matches) { e.preventDefault(); li.classList.toggle('open'); }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      $$('.menu > li.open').forEach(function (li) { li.classList.remove('open'); });
      if (document.activeElement && document.activeElement.closest('.mega')) document.activeElement.blur();
      closeModal();
    }
  });

  function mailto(subject, body) {
    return 'mailto:' + (RS.email || 'support@renaissancestudio.io') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body || '');
  }

  function post(path, data) {
    var url = path === '/api/waitlist' && RS.waitlist ? RS.waitlist : (RS.hq ? RS.hq.replace(/\/$/, '') + path : null);
    if (!url) return Promise.reject(new Error('no hq'));
    return fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r; });
  }

  // Waitlist modal ("Coming soon · Get notified")
  var modal = $('#notify');
  function closeModal() { if (modal) modal.classList.remove('open'); }
  $$('[data-notify]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (!modal) return;
      modal.querySelector('[name=offer_id]').value = btn.getAttribute('data-notify');
      modal.querySelector('.oname-t').textContent = btn.getAttribute('data-name') || 'this service';
      modal.querySelector('.formmsg').textContent = '';
      modal.classList.add('open');
      setTimeout(function () { modal.querySelector('input[type=email]').focus(); }, 30);
    });
  });
  if (modal) {
    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.classList.contains('x')) closeModal(); });
    modal.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, msg = f.querySelector('.formmsg');
      var data = { type: 'waitlist', kind: 'waitlist', email: f.email.value, offer_id: f.offer_id.value, page: location.pathname, source: 'site' };
      post('/api/waitlist', data).then(function () {
        msg.textContent = "You're on the list. We'll email you when it opens.";
        f.querySelector('button').disabled = true;
      }).catch(function () {
        location.href = mailto('Notify me: ' + data.offer_id, 'Please let me know when ' + data.offer_id + ' is available.\n\nMy email: ' + data.email);
        msg.textContent = 'Opening your email app to send the request.';
      });
    });
  }

  // "Try it" demo request forms on the homepage (type: demo-voice | demo-chatgpt | demo-site)
  $$('form[data-try]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var type = f.getAttribute('data-try'), field = f.getAttribute('data-field'), msg = f.querySelector('.formmsg');
      var val = f.input.value.trim(), looksUrl = /^(https?:\/\/|www\.)|\.[a-z]{2,}(\/|$)/i.test(val);
      var phone = f.phone ? f.phone.value.trim() : '';
      var data = { type: type, kind: type, email: f.email.value.trim(), offer_id: f.getAttribute('data-offer'), source: 'site-try', page: location.pathname,
        business_name: field === 'business' && !looksUrl ? val : '', website: (field === 'website' || looksUrl) && field !== 'note' ? val : '',
        mobile: phone, phone: phone, note: f.getAttribute('data-title') + ': ' + val + (phone ? ' | mobile ' + phone : '') };
      var btn = f.querySelector('button'); btn.disabled = true;
      post('/api/waitlist', data).then(function () {
        msg.textContent = "Got it. We'll send it to you within 1 business day.";
      }).catch(function () {
        btn.disabled = false;
        location.href = mailto('Request: ' + f.getAttribute('data-title'), data.note + '\nMy email: ' + data.email);
        msg.textContent = 'Opening your email app to send the request.';
      });
    });
  });

  // ---------- v2: VSL players (lazy, muted preview in view, click for sound) ----------
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  function vslLoad(v) { if (!v.src && v.getAttribute('data-src')) { v.src = v.getAttribute('data-src'); } }
  $$('[data-vsl]').forEach(function (fig) {
    var v = fig.querySelector('video'), btn = fig.querySelector('.vsl-play');
    if (!v || !btn) return;
    btn.addEventListener('click', function () {
      vslLoad(v);
      fig.classList.remove('previewing'); fig.classList.add('playing');
      v.loop = false; v.muted = false; v.controls = true; v.currentTime = 0;
      var t = v.textTracks && v.textTracks[0]; if (t) t.mode = 'hidden';
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      v.focus();
    });
    if (reduce || saveData || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (fig.classList.contains('playing')) return;
        if (e.isIntersecting) { vslLoad(v); v.muted = true; var pr = v.play(); if (pr && pr.then) pr.then(function () { fig.classList.add('previewing'); }).catch(function () {}); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.45 });
    io.observe(fig);
  });

  // ---------- v2: before/after sliders ----------
  $$('[data-ba]').forEach(function (ba) {
    var r = ba.querySelector('input[type=range]');
    if (!r) return;
    var set = function () { ba.style.setProperty('--pos', r.value + '%'); };
    r.addEventListener('input', set); set();
  });

  // ---------- v2: tabs ----------
  $$('[role=tablist]').forEach(function (list) {
    var tabs = $$('[role=tab]', list);
    function sel(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
        var pane = document.getElementById(x.getAttribute('aria-controls')); if (pane) pane.hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight') n = tabs[(i + 1) % tabs.length]; else if (k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === 'Home') n = tabs[0]; else if (k === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); sel(n, true); }
      });
    });
  });

  // ---------- v2: ROI calculator ----------
  var roi = $('[data-roi]');
  if (roi) {
    var fmt = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    var fee = Number(roi.getAttribute('data-fee')) || 297;
    var calc = function () {
      var calls = Number(roi.calls.value), job = Number(roi.job.value), close = Number(roi.close.value);
      var month = calls * 4.33 * (close / 100) * job;
      $('[data-o=calls]', roi).textContent = calls;
      $('[data-o=job]', roi).textContent = fmt(job);
      $('[data-o=close]', roi).textContent = close + '%';
      var out = roi.closest('.roi');
      $('[data-r=month]', out).textContent = fmt(month);
      $('[data-r=year]', out).textContent = fmt(month * 12);
      var be = Math.max(1, Math.ceil(fee / job));
      $('[data-r=be]', out).textContent = be + (be > 1 ? ' jobs' : ' job');
      $$('input[type=range]', roi).forEach(function (r) { r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); });
    };
    $$('input', roi).forEach(function (i) { i.addEventListener('input', calc); });
    calc();
  }

  // ---------- v2: testimonials from HQ (hidden unless real, approved ones exist) ----------
  $$('[data-testimonials]').forEach(function (sec) {
    var src = sec.getAttribute('data-src'), offer = sec.getAttribute('data-offer');
    if (!src || !window.fetch) return;
    fetch(src + (offer ? '?offer=' + encodeURIComponent(offer) : '')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var list = (d && (d.testimonials || d.items || d)) || [];
      if (!Array.isArray(list)) return;
      list = list.filter(function (t) { return t && (t.quote || t.text); }).slice(0, 6);
      if (!list.length) return;
      var box = sec.querySelector('.tms');
      list.forEach(function (t) {
        var c = document.createElement('figure'); c.className = 'tm';
        var stars = Number(t.rating || t.stars || 0);
        if (stars >= 1 && stars <= 5) { var s = document.createElement('div'); s.className = 'stars'; s.setAttribute('aria-label', stars + ' out of 5 stars'); s.textContent = '\u2605\u2605\u2605\u2605\u2605'.slice(0, stars); c.appendChild(s); }
        var q = document.createElement('blockquote'); q.textContent = '\u201c' + (t.quote || t.text) + '\u201d'; c.appendChild(q);
        var f = document.createElement('figcaption');
        var nm = document.createElement('b'); nm.textContent = t.name || t.author || 'Customer'; f.appendChild(nm);
        var biz = [t.business || t.company, t.city || t.location].filter(Boolean).join(', ');
        if (biz) { var sp = document.createElement('span'); sp.textContent = biz; f.appendChild(sp); }
        c.appendChild(f); box.appendChild(c);
      });
      sec.hidden = false;
    }).catch(function () {});
  });

  // Welcome page
  var w = $('#welcome');
  if (w) {
    var q = new URLSearchParams(location.search);
    var session = q.get('session') || q.get('session_id') || '';
    var offer = q.get('offer') || '';
    var names = RS.offerNames || {};
    if (offer && names[offer]) $$('.w-offer').forEach(function (el) { el.textContent = names[offer]; });
    var btn = $('#start-intake');
    if (RS.welcome && /^cs_/.test(session)) {
      fetch(RS.welcome.replace('{session}', encodeURIComponent(session))).then(function (r) { return r.json(); }).then(function (d) {
        if (d.offer_name) $$('.w-offer').forEach(function (el) { el.textContent = d.offer_name + (d.plan_name && d.plan_name !== d.offer_name ? ' (' + d.plan_name + ')' : ''); });
        if (d.first_name) { var h = $('#welcome h1'); if (h) h.textContent = 'Thank you, ' + d.first_name + '. We\'re on it.'; }
        if (d.intake_url && btn) btn.href = d.intake_url;
      }).catch(function () {});
    }
    if (btn) {
      if (RS.intake && session) {
        btn.href = RS.intake.replace('{session}', encodeURIComponent(session)).replace('{offer}', encodeURIComponent(offer));
      } else if (RS.intake && !session) {
        btn.href = mailto('Intake form link', 'Hi, I just checked out' + (offer ? ' for ' + (names[offer] || offer) : '') + ' and need my intake form link.');
      }
    }
  }
})();
