/* FABclean: the room-counting house, the quote form, and the book's small motions. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var still = new URLSearchParams(location.search).has('still');
  if (!still) doc.classList.add('motion');

  /* ----- bookmark tucks away once the quote page is open ----- */
  var bookmark = document.querySelector('[data-bookmark]');
  var quote = document.getElementById('quote');
  var coverCta = document.querySelector('.cover .ribbon');
  if (bookmark && quote && 'IntersectionObserver' in window) {
    var hide = { cover: true, quote: false };
    var sync = function () { bookmark.classList.toggle('is-away', hide.cover || hide.quote); };
    new IntersectionObserver(function (e) { hide.quote = e[0].isIntersecting; sync(); }, { threshold: 0.08 }).observe(quote);
    if (coverCta) new IntersectionObserver(function (e) { hide.cover = e[0].isIntersecting; sync(); }).observe(coverCta);
    else hide.cover = false;
    sync();
  }

  /* ----- the house ----- */
  var INK = '#2A1B45', GRAPE = '#9C57A4', SUN = '#FFC93C', PALE = '#DDF2FB';
  var body = document.querySelector('[data-house-body]');
  var cap = document.querySelector('[data-house-cap]');
  var form = document.querySelector('[data-form]');
  if (!form) return;

  var rooms = {
    beds: form.querySelector('[data-room="beds"]'),
    baths: form.querySelector('[data-room="baths"]'),
    living: form.querySelector('[data-room="living"]')
  };
  var prev = null;

  function val(input) {
    var n = parseInt(input.value, 10);
    var min = +input.min, max = +input.max;
    if (isNaN(n)) n = min;
    return Math.max(min, Math.min(max, n));
  }

  function read() {
    return {
      beds: val(rooms.beds),
      baths: val(rooms.baths),
      living: val(rooms.living),
      up: !!form.querySelector('[data-up="1"]:checked')
    };
  }

  function win(type, cx, cy, s, pop) {
    var w = s * 0.64, h = Math.min(s * 0.78, 48), cls = pop ? ' class="h-pop"' : '';
    var sw = Math.max(2.5, Math.min(4.5, s / 13));
    if (type === 'B') {
      var r = Math.min(w, h) / 2;
      return '<g' + cls + '><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + PALE + '" stroke="' + INK + '" stroke-width="' + sw + '"/>' +
        '<circle cx="' + (cx - r * 0.3) + '" cy="' + (cy + r * 0.2) + '" r="' + r * 0.28 + '" fill="#fff" stroke="' + INK + '" stroke-width="' + sw * 0.5 + '"/>' +
        '<circle cx="' + (cx + r * 0.32) + '" cy="' + (cy - r * 0.25) + '" r="' + r * 0.18 + '" fill="#fff" stroke="' + INK + '" stroke-width="' + sw * 0.5 + '"/></g>';
    }
    var x, y = cy - h / 2;
    if (type === 'L') {
      w = Math.min(s * 0.84, w * 1.3); x = cx - w / 2;
      return '<g' + cls + '><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + SUN + '" stroke="' + INK + '" stroke-width="' + sw + '"/>' +
        '<path d="M' + cx + ' ' + y + 'v' + h + 'M' + x + ' ' + cy + 'h' + w + '" fill="none" stroke="' + INK + '" stroke-width="' + sw * 0.7 + '"/></g>';
    }
    x = cx - w / 2;
    return '<g' + cls + '><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + PALE + '" stroke="' + INK + '" stroke-width="' + sw + '"/>' +
      '<path d="M' + x + ' ' + y + 'h' + w * 0.46 + 'L' + x + ' ' + (y + h * 0.78) + 'zM' + (x + w) + ' ' + y + 'h' + (-w * 0.46) + 'L' + (x + w) + ' ' + (y + h * 0.78) + 'z" fill="' + GRAPE + '" stroke="' + INK + '" stroke-width="' + sw * 0.6 + '" stroke-linejoin="round"/></g>';
  }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function draw() {
    var s = read();
    var ground = [], upper = [], i;
    for (i = 0; i < s.living; i++) ground.push('L');
    for (i = 0; i < s.baths; i++) ground.push('B');
    for (i = 0; i < s.beds; i++) (s.up ? upper : ground).push('R');

    var cols = Math.max(3, ground.length + 1, upper.length);
    var cell = Math.min(58, 500 / cols);
    var pad = 22, sh = 112, base = 446;
    var w = cols * cell + pad * 2, x0 = (620 - w) / 2 + (w > 420 ? 0 : -20);
    var top = base - sh;
    var lift = s.up ? -sh : 0;
    var changedUp = prev && prev.up !== s.up;
    var seen = { L: 0, B: 0, R: 0 };
    var was = prev ? { L: prev.living, B: prev.baths, R: prev.beds } : null;
    function isNew(t) { var idx = seen[t]++; return !!was && (idx >= was[t] || (t === 'R' && changedUp)); }

    var out = '';
    if (s.up) {
      out += '<g' + (changedUp ? ' class="h-rise" style="--from:' + sh + 'px"' : '') + '>' +
        '<rect x="' + x0 + '" y="' + (top - sh) + '" width="' + w + '" height="' + sh + '" fill="#fff" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>';
      var ux = x0 + (w - upper.length * cell) / 2 + cell / 2;
      for (i = 0; i < upper.length; i++) out += win('R', ux + i * cell, top - sh / 2 + 4, cell, isNew('R'));
      out += '</g>';
    }
    out += '<rect x="' + x0 + '" y="' + top + '" width="' + w + '" height="' + sh + '" fill="#fff" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>';
    if (s.up) out += '<path d="M' + x0 + ' ' + top + 'h' + w + '" stroke="' + INK + '" stroke-width="5"/>';

    // door
    var dx = x0 + pad + cell / 2, dw = Math.min(36, cell * 0.62), dh = 66;
    out += '<path d="M' + (dx - dw / 2) + ' ' + base + 'v' + (-(dh - dw / 2)) + 'a' + dw / 2 + ' ' + dw / 2 + ' 0 0 1 ' + dw + ' 0v' + (dh - dw / 2) + 'z" fill="' + GRAPE + '" stroke="' + INK + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<circle cx="' + (dx + dw * 0.22) + '" cy="' + (base - dh * 0.42) + '" r="2.6" fill="' + SUN + '"/>';
    for (i = 0; i < ground.length; i++) out += win(ground[i], x0 + pad + cell * (i + 1.5), top + sh / 2 + 2, cell, isNew(ground[i]));

    // roof and chimney ride up when there is an upstairs
    var from = changedUp ? (s.up ? sh : -sh) : 0;
    out += '<g transform="translate(0 ' + lift + ')"><g' + (changedUp ? ' class="h-rise" style="--from:' + from + 'px"' : '') + '>' +
      '<rect x="' + (x0 + w * 0.72) + '" y="' + (top - 84) + '" width="24" height="56" fill="#fff" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M' + (x0 - 26) + ' ' + (top + 3) + 'L' + (x0 + w / 2) + ' ' + (top - 98) + 'L' + (x0 + w + 26) + ' ' + (top + 3) + 'z" fill="' + GRAPE + '" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
      '</g></g>';

    body.innerHTML = out;
    var bear = document.querySelector('[data-house-bear]');
    if (bear && prev) { bear.classList.remove('h-hop'); void bear.getBoundingClientRect(); bear.classList.add('h-hop'); }
    if (cap) {
      cap.textContent = plural(s.beds, 'bedroom', 'bedrooms') + ', ' + plural(s.baths, 'bathroom', 'bathrooms') + ', ' +
        plural(s.living, 'living room', 'living rooms') + ', ' + (s.up ? 'two levels' : 'one level');
    }
    prev = s;
  }

  /* ----- steppers ----- */
  function syncStepper(input) {
    var n = val(input);
    if (String(n) !== input.value) input.value = n;
    var ctl = input.parentNode;
    ctl.querySelector('[data-step="-1"]').disabled = n <= +input.min;
    ctl.querySelector('[data-step="1"]').disabled = n >= +input.max;
  }
  Object.keys(rooms).forEach(function (k) {
    var input = rooms[k];
    input.parentNode.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]');
      if (!b) return;
      input.value = val(input) + (+b.dataset.step);
      syncStepper(input); draw();
    });
    input.addEventListener('change', function () { syncStepper(input); draw(); });
    input.addEventListener('input', function () { if (input.value !== '') draw(); });
    syncStepper(input);
  });
  form.querySelectorAll('[data-up]').forEach(function (r) { r.addEventListener('change', draw); });
  if (body) draw();

  /* ----- an exit clean happens once ----- */
  var once = form.querySelector('input[name="How often"][value="One-off"]');
  form.querySelectorAll('input[name="Clean"]').forEach(function (r) {
    r.addEventListener('change', function () { if (r.checked && r.value === 'Exit clean' && once) once.checked = true; });
  });
  document.querySelectorAll('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = form.querySelector('input[name="Clean"][value="' + a.dataset.pick + '"]');
      if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
    });
  });

  /* ----- sending ----- */
  var next = form.querySelector('[data-next]');
  if (next) next.value = new URL('thanks.html', location.href.split(/[?#]/)[0]).href;

  var submit = form.querySelector('[data-submit]');
  var label = submit ? submit.textContent : '';
  var checks = [
    ['name', function (v) { return v.trim().length > 1; }],
    ['email', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }],
    ['suburb', function (v) { return v.trim().length > 1; }]
  ];
  function check(id, ok) {
    var input = document.getElementById(id), err = document.getElementById(id + '-err');
    var good = ok(input.value);
    input.setAttribute('aria-invalid', good ? 'false' : 'true');
    if (err) err.hidden = good;
    return good ? null : input;
  }
  checks.forEach(function (c) {
    var input = document.getElementById(c[0]);
    input.addEventListener('blur', function () { if (input.value !== '' || input.getAttribute('aria-invalid') === 'true') check(c[0], c[1]); });
    input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') check(c[0], c[1]); });
  });
  form.addEventListener('submit', function (e) {
    var bad = checks.map(function (c) { return check(c[0], c[1]); }).filter(Boolean);
    if (bad.length) { e.preventDefault(); bad[0].focus(); return; }
    if (submit) setTimeout(function () { submit.disabled = true; submit.textContent = 'Sending'; }, 0);
  });
  window.addEventListener('pageshow', function () { if (submit) { submit.disabled = false; submit.textContent = label; } });
})();
