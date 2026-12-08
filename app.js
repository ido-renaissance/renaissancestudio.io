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
    return 'mailto:' + (RS.email || 'james@renaissancestudio.io') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body || '');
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
        btn.href = mailto('Intake form link', 'Hi James, I just checked out' + (offer ? ' for ' + (names[offer] || offer) : '') + ' and need my intake form link.');
      }
    }
  }
})();
