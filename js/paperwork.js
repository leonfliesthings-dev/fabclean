/* FABclean paperwork: quotes, invoices and receipts, kept in this browser only. */
(function () {
  'use strict';
  var KEY = 'fabclean.paperwork.v1';
  var money = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' });
  var PRESETS = {
    basic: 'Basic clean\nSweep, mop, vacuum, surfaces and dishes.',
    standard: 'Standard clean\nSweep, mop, vacuum, surfaces, dishes, toilet, bath and making up the bedrooms.',
    premium: 'Premium clean\nEverything in Standard, plus two extra jobs each visit: ',
    exit: 'Exit clean\nThe whole home, top to bottom, ready for the final inspection:\n' +
      '• Kitchen, including the oven, stovetop and rangehood\n• Cupboards and benchtops wiped down\n' +
      '• Bathrooms, toilets, showers and mirrors\n• Laundry and built-in wardrobes\n' +
      '• Skirting boards, light switches and window sills\n• Cobwebs and exhaust fans\n' +
      '• Every floor vacuumed and mopped',
    blank: ''
  };

  function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
  function nice(s) {
    if (!s) return '';
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return ('0000' + n).slice(-4); }

  /* Quotes count from 1. Invoices and receipts share one run of numbers, and the first is 23. */
  var PREFIX = { quote: 'Q-', invoice: 'INV-', receipt: 'R-' };
  var FIRST_INVOICE = 23;
  function seq(type) { return type === 'quote' ? 'quote' : 'invoice'; }
  function digits(s) { var m = /(\d+)\s*$/.exec(s || ''); return m ? parseInt(m[1], 10) : null; }
  function nextNumber(type, counters) { return PREFIX[type] + pad(counters[seq(type)] + 1); }

  function freshDoc(type, counters) {
    return {
      number: nextNumber(type, counters),
      date: iso(new Date()), until: addDays(14), due: '', paidOn: iso(new Date()), method: 'Bank transfer',
      client: { name: '', address: '', contact: '', home: '' },
      items: [], notes: ''
    };
  }

  var state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || !state.doc) {
    state = { type: 'quote', counters: { quote: 0, invoice: FIRST_INVOICE - 1 },
      biz: { name: 'FABclean (Frankee and the Bear)', abn: '', phone: '', email: '', acctName: '', bsb: '', acct: '', payid: '', gst: false } };
    state.doc = freshDoc('quote', state.counters);
  }
  if (typeof state.counters.invoice !== 'number') state.counters.invoice = Math.max(FIRST_INVOICE - 1, state.counters.receipt || 0);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: nothing to do */ } }

  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, state); }
  function set(path, v) { var ks = path.split('.'), last = ks.pop(); ks.reduce(function (o, k) { return o[k]; }, state)[last] = v; }

  /* One-time setup link: paperwork.html#setup=<base64 JSON>. It fills in the business details on
     this device after asking, so phone and bank details never have to sit in the public code. */
  (function () {
    var m = /^#setup=(.+)$/.exec(location.hash);
    if (!m) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file pages */ }
    var s;
    try { s = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return; }
    var names = { name: 'Business name', abn: 'ABN', phone: 'Phone', email: 'Email', acctName: 'Account name', bsb: 'BSB', acct: 'Account number', payid: 'PayID' };
    var keys = Object.keys(names).filter(function (k) { return s && typeof s[k] === 'string' && s[k].trim(); });
    if (!keys.length) return;
    var list = keys.map(function (k) { return names[k] + ': ' + s[k].trim().slice(0, 80); }).join('\n');
    if (!window.confirm('Save these business details on this device?\n\n' + list + '\n\nOnly say OK if they are yours.')) return;
    keys.forEach(function (k) { state.biz[k] = s[k].trim().slice(0, 80); });
    save();
  })();

  var editor = document.querySelector('[data-editor]');
  var itemsEl = document.querySelector('[data-items]');
  var out = {};
  document.querySelectorAll('[data-out]').forEach(function (el) { out[el.dataset.out] = el; });

  function num(v) { var n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
  function total() { return state.doc.items.reduce(function (t, it) { return t + num(it.qty) * num(it.price); }, 0); }

  /* ----- editor ----- */
  function fill() {
    editor.querySelectorAll('[data-bind]').forEach(function (el) {
      var v = get(el.dataset.bind);
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v == null ? '' : v;
    });
    editor.querySelectorAll('input[name="type"]').forEach(function (r) { r.checked = r.value === state.type; });
    document.querySelectorAll('[data-only]').forEach(function (el) { el.hidden = el.dataset.only.split(' ').indexOf(state.type) < 0; });
  }

  function drawItems() {
    if (!state.doc.items.length) { itemsEl.innerHTML = '<p class="pw__empty">Nothing added yet.</p>'; return; }
    itemsEl.innerHTML = state.doc.items.map(function (it, i) {
      return '<div class="pw__item" data-i="' + i + '">' +
        '<div class="desc"><label for="i-d' + i + '">What</label><textarea id="i-d' + i + '" data-f="desc" rows="' + Math.max(2, String(it.desc || '').split('\n').length) + '">' + esc(it.desc) + '</textarea></div>' +
        '<div class="spacer" data-line>' + money.format(num(it.qty) * num(it.price)) + '</div>' +
        '<div><label for="i-q' + i + '">Qty</label><input id="i-q' + i + '" data-f="qty" inputmode="decimal" value="' + esc(it.qty) + '"></div>' +
        '<div><label for="i-p' + i + '">Price $</label><input id="i-p' + i + '" data-f="price" inputmode="decimal" value="' + esc(it.price) + '" placeholder="0.00"></div>' +
        '<button type="button" class="pw__del" data-del aria-label="Remove this line"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>' +
        '</div>';
    }).join('');
    itemsEl.querySelectorAll('textarea').forEach(grow);
  }
  function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; }

  /* ----- sheet ----- */
  function lines(arr) { return arr.filter(Boolean).map(function (l) { return '<p>' + l + '</p>'; }).join(''); }
  var TASK = /^\s*[\u2022*-]\s+/;
  var TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function plain(arr) { return arr.filter(function (l) { return l.trim() && !TASK.test(l); }); }

  function render() {
    var d = state.doc, b = state.biz, isQuote = state.type === 'quote', isInvoice = state.type === 'invoice', t = total();
    var hasChecks = false;
    out.kind.textContent = isQuote ? 'Quote' : (b.gst ? 'Tax invoice' : (isInvoice ? 'Invoice' : 'Receipt'));
    var third = isQuote ? ['Valid until', d.until] : isInvoice ? ['Pay by', d.due] : ['Paid on', d.paidOn];
    out.meta.innerHTML = '<dt>Number</dt><dd>' + esc(d.number) + '</dd><dt>Date</dt><dd>' + esc(nice(d.date)) + '</dd>' +
      (third[1] ? '<dt>' + third[0] + '</dt><dd>' + esc(nice(third[1])) + '</dd>' : '');
    out.from.innerHTML = lines(['<span class="name">' + esc(b.name) + '</span>', b.abn && 'ABN ' + esc(b.abn), esc(b.phone), esc(b.email), 'Ballarat, Victoria']);
    out['for'].innerHTML = lines(['<span class="name">' + (esc(d.client.name) || '&nbsp;') + '</span>', esc(d.client.address), esc(d.client.contact), esc(d.client.home)]);
    out.rows.innerHTML = d.items.length ? d.items.map(function (it) {
      var parts = String(it.desc || '').split('\n'), head = parts.shift();
      var q = num(it.qty), p = num(it.price);
      var nums = '<td class="num">' + (q || '') + '</td><td class="num">' + (p ? money.format(p) : '') + '</td><td class="num">' + (q * p ? money.format(q * p) : '') + '</td></tr>';
      var tasks = isInvoice ? parts.filter(function (l) { return TASK.test(l); }) : [];
      if (!tasks.length) return '<tr><td><span class="item-title">' + esc(head) + '</span>' + (parts.length ? '<span class="item-more">' + esc(parts.join('\n')) + '</span>' : '') + '</td>' + nums;
      /* An invoice turns each bullet into a checklist row: ticked for Georgia, an empty box for the customer. */
      hasChecks = true;
      var at = parts.indexOf(tasks[0]), before = plain(parts.slice(0, at)), after = plain(parts.slice(at));
      return '<tr class="has-checks"><td><span class="item-title">' + esc(head) + '</span>' + (before.length ? '<span class="item-more">' + esc(before.join('\n')) + '</span>' : '') + '</td>' + nums +
        '<tr class="checkrow"><td colspan="4"><table class="checks"><thead><tr><th scope="col">Checklist</th><th scope="col">Georgia</th><th scope="col">You</th></tr></thead><tbody>' +
        tasks.map(function (l) {
          return '<tr><td>' + esc(l.replace(TASK, '')) + '</td><td><span class="box box--done">' + TICK + '<span class="visually-hidden">Done</span></span></td><td><span class="box"></span></td></tr>';
        }).join('') + '</tbody></table>' + (after.length ? '<p class="checks__note">' + esc(after.join(' ')) + '</p>' : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="4">&nbsp;</td></tr>';
    out.accept.innerHTML = hasChecks ? '<h2>Checked and accepted</h2>' +
      '<p>Georgia has ticked each job as done. Please tick your column as you check each one, then sign to accept the work.</p>' +
      '<div class="sheet__sign"><p><span></span>Name</p><p><span></span>Signature</p><p><span></span>Date</p></div>' : '';
    out.totals.innerHTML = (b.gst ? '<dt>Subtotal</dt><dd>' + money.format(t / 1.1) + '</dd><dt>GST</dt><dd>' + money.format(t - t / 1.1) + '</dd>' : '') +
      '<dt class="grand">' + (isQuote ? 'Total' : isInvoice ? 'Total to pay' : 'Total paid') + '</dt><dd class="grand">' + money.format(t) + '</dd>' +
      (b.gst ? '' : '<dt style="grid-column:1/-1;font-size:9pt">No GST has been charged.</dt>');
    out.notes.innerHTML = d.notes ? '<h2>Notes</h2>' + esc(d.notes) : '';

    var bank = (b.bsb || b.acct || b.payid) ? '<dl>' +
      (b.acctName ? '<dt>Account name</dt><dd>' + esc(b.acctName) + '</dd>' : '') +
      (b.bsb ? '<dt>BSB</dt><dd>' + esc(b.bsb) + '</dd>' : '') +
      (b.acct ? '<dt>Account</dt><dd>' + esc(b.acct) + '</dd>' : '') +
      (b.payid ? '<dt>PayID</dt><dd>' + esc(b.payid) + '</dd>' : '') +
      '<dt>Reference</dt><dd>' + esc(d.number) + '</dd></dl>' : '';
    if (isQuote || isInvoice) out.pay.innerHTML = bank ? '<div><h2>' + (isQuote ? 'How to pay, once the clean is done' : 'How to pay') + '</h2>' + bank + '</div>' : '';
    else out.pay.innerHTML = '<div><h2>Payment received</h2><p>' + esc(d.method || '') + (d.paidOn ? ', ' + esc(nice(d.paidOn)) : '') + '</p></div><p class="sheet__stamp">Paid</p>';

    sheet.classList.toggle('has-accept', hasChecks);
    out.thanks.textContent = isQuote ? 'Thank you for asking' : 'Thank you';
    out.small.textContent = isQuote
      ? 'To go ahead, just reply to this quote. Happy to answer any questions.'
      : isInvoice ? 'Thank you for having me. Any questions, just call or text.'
      : 'Thank you for having me. See you next time.';
    document.querySelector('[data-total]').textContent = money.format(t);
    var who = (d.client.name || '').trim().split(/\s+/).pop();
    document.title = 'FABclean ' + (isQuote ? 'Quote' : isInvoice ? 'Invoice' : 'Receipt') + ' ' + d.number + (who ? ' ' + who : '');
    save();
  }

  /* ----- fit the sheet to the preview column ----- */
  var scaleEl = document.querySelector('[data-scale]'), sheet = document.querySelector('[data-sheet]');
  function fit() {
    sheet.classList.remove('is-tight', 'is-tighter');
    var page = parseFloat(getComputedStyle(sheet).minHeight) + 1;
    if (sheet.offsetHeight > page) sheet.classList.add('is-tight');
    if (sheet.offsetHeight > page) sheet.classList.add('is-tighter');
    scaleEl.style.transform = ''; scaleEl.style.height = ''; scaleEl.style.width = '';
    var avail = scaleEl.parentNode.clientWidth, w = sheet.offsetWidth, s = Math.min(1, avail / w);
    scaleEl.style.width = w + 'px';
    scaleEl.style.transform = 'scale(' + s + ')';
    scaleEl.style.height = (sheet.offsetHeight * s) + 'px';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  window.addEventListener('beforeprint', function () { scaleEl.style.transform = ''; scaleEl.style.height = ''; scaleEl.style.width = ''; });
  window.addEventListener('afterprint', fit);

  /* ----- events ----- */
  editor.addEventListener('input', function (e) {
    var el = e.target;
    if (el.dataset.bind) { set(el.dataset.bind, el.type === 'checkbox' ? el.checked : el.value); render(); fit(); return; }
    var row = el.closest('[data-i]');
    if (row && el.dataset.f) {
      var it = state.doc.items[+row.dataset.i];
      it[el.dataset.f] = el.value;
      if (el.tagName === 'TEXTAREA') grow(el);
      row.querySelector('[data-line]').textContent = money.format(num(it.qty) * num(it.price));
      render(); fit();
    }
  });
  editor.addEventListener('change', function (e) {
    if (e.target.name === 'type') switchType(e.target.value);
    if (e.target.dataset.bind === 'doc.method') { set('doc.method', e.target.value); render(); }
  });
  function switchType(type) {
    if (type === state.type) return;
    var from = state.type, n = digits(state.doc.number);
    state.type = type;
    /* an invoice and its receipt keep the same number; anything else takes the next one */
    state.doc.number = (from !== 'quote' && type !== 'quote' && n != null) ? PREFIX[type] + pad(n) : nextNumber(type, state.counters);
    fill(); render(); fit();
  }
  editor.addEventListener('click', function (e) {
    var p = e.target.closest('[data-preset]');
    if (p) {
      state.doc.items.push({ desc: PRESETS[p.dataset.preset], qty: '1', price: '' });
      drawItems(); render(); fit();
      var rows = itemsEl.querySelectorAll('.pw__item'); var last = rows[rows.length - 1];
      if (last) last.querySelector(p.dataset.preset === 'blank' || p.dataset.preset === 'premium' ? '[data-f="desc"]' : '[data-f="price"]').focus();
      return;
    }
    var del = e.target.closest('[data-del]');
    if (del) { state.doc.items.splice(+del.closest('[data-i]').dataset.i, 1); drawItems(); render(); fit(); return; }
    if (e.target.closest('[data-new]')) {
      if (!window.confirm('Start a new one? This clears the customer and the job. Your business details stay.')) return;
      bump();
      state.doc = freshDoc(state.type, state.counters);
      fill(); drawItems(); render(); fit(); window.scrollTo(0, 0); return;
    }
    var cv = e.target.closest('[data-convert]');
    if (cv) {
      bump();
      if (cv.dataset.convert === 'receipt') state.doc.paidOn = iso(new Date()); else state.doc.date = iso(new Date());
      switchType(cv.dataset.convert);
    }
  });
  function bump() {
    var n = digits(state.doc.number), k = seq(state.type);
    if (n != null) state.counters[k] = Math.max(state.counters[k], n);
    save();
  }
  document.querySelectorAll('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () { bump(); window.print(); });
  });

  var bizBox = document.querySelector('[data-biz-details]');
  if (bizBox && !state.biz.abn && !state.biz.phone && !state.biz.email) bizBox.open = true;

  fill(); drawItems(); render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); else fit();
  fit();
})();
