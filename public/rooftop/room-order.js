/* =====================================================================
   IN-ROOM DINING — the guest orders from the QR menu, the order goes to
   the waiters (loud alarm), the waiter confirms, reception charges it to
   the room at check-out.  Open only in the kitchen hours (set in the
   database: settings → room_hours, now 17:00 – 01:00, Rome time).

   PHOTOS: put a real photo of a dish in  media/dishes/<id>.jpg  and add its
   id here (the id is the dish code in Owner → Menu & prices).
   Only real photos of our own dishes: no photos from the internet.
   ===================================================================== */
const PHOTOS = [
  // 'carbonara', 'tiramisu', ...
];

(() => {
  const CFG = window.ROOM_CFG;
  if (!CFG || !CFG.url || !CFG.key) return;   // not set up: the menu stays as it is
  const API = CFG.url.replace(/\/+$/, '') + '/rest/v1/rpc/';
  const HAS_PHOTO = new Set(PHOTOS);
  // new Supabase keys (sb_publishable_…) go only in "apikey"; the old anon keys (eyJ…) also as Bearer
  const HEADERS = { apikey: CFG.key, 'Content-Type': 'application/json', ...(CFG.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + CFG.key } : {}) };

  const SECS = [
    ['giorno', 'Piatto del giorno', 'Dish of the day'], ['primi', 'Primi piatti', 'First courses'], ['secondi', 'Secondi piatti', 'Main courses'],
    ['pinsa', 'Pinsa Romana', 'Roman pinsa'], ['dolci', 'Dolci', 'Desserts'], ['aperitivo', 'Aperitivo', 'Aperitif'],
    ['cocktail', 'Cocktails', 'Cocktails'], ['vino', 'Vino e birra', 'Wine & beer'], ['champagne', 'Champagne', 'Champagne'],
    ['bibite', 'Bibite', 'Soft drinks'], ['caffe', 'Caffetteria', 'Coffee & tea'], ['liquori', 'Amari e distillati', 'Spirits'],
  ];
  const BLD = { HCO: 'Hotel Concordia', DEP: 'Private Dependance' };

  const TX = {
    it: {
      cta: 'Ordina in camera', ctaSub: 'Room service · {h}', ctaClosed: 'In camera dalle {f}', title: 'In-Room Dining',
      intro: 'Scegli dalla nostra cucina: te lo portiamo in camera.', closedH: 'La cucina ora è chiusa',
      closedP: 'Il servizio in camera è disponibile ogni giorno dalle {f} alle {t}. Ti aspettiamo!', soldOut: 'Esaurito',
      add: 'Aggiungi', view: 'Il tuo ordine', items: '{n} articoli', item1: '1 articolo', back: 'Menu', yourOrder: 'Il tuo ordine',
      sub: 'Subtotale', fee: 'Servizio in camera', total: 'Totale', nb: '<b>N.B.</b> Tutti i costi vengono <b>addebitati sulla tua camera</b>. Paghi comodamente al <b>check-out</b>.',
      room: 'Numero camera', bld: 'Dove alloggi?', name: 'Cognome (facoltativo)', e_bad_bld: 'Scegli Hotel Concordia o Dependance.', phone: '',
      warnH: 'Prima di inviare', warn: 'Il tuo ordine arriva <b>subito in cucina</b> e viene <b>addebitato sulla camera {room}</b>. Invia solo se vuoi davvero ordinare. Hai inviato per errore o per scherzo? <b>Chiama subito la reception</b>, altrimenti l’ordine ti verrà addebitato. L’hotel non è responsabile per gli ordini inviati per scherzo.', agree: 'Ho capito: voglio ordinare davvero', e_agree: 'Conferma che vuoi ordinare davvero (spunta la casella).', guest: 'Ospite', note: 'Note per la cucina (allergie, senza…)',
      send: 'Invia l’ordine · {t}', sending: 'Invio…', dishNote: 'Nota', remove: 'Togli',
      waitH: 'Ordine inviato', waitP: 'Aspetta un momento: un nostro cameriere sta confermando il tuo ordine.',
      slowP: 'Ci vuole più del solito? Chiama la reception dal telefono della camera.',
      okH: 'Confermato ✓', okP: 'Il tuo ordine è in preparazione e arriva in camera {room}. Buon appetito!',
      noH: 'Non possiamo prepararlo', noP: 'Ci dispiace. Chiama la reception dal telefono della camera.', again: 'Nuovo ordine', close: 'Chiudi',
      e_closed: 'La cucina ora è chiusa: il servizio in camera è dalle {f} alle {t}.', e_bad_room: 'Scrivi il numero della camera.', e_bad_name: 'Scrivi il tuo cognome.',
      e_empty: 'Il carrello è vuoto.', e_wait: 'Hai già un ordine in attesa di conferma. Aspetta un momento o chiama la reception.',
      e_busy: 'In questo momento abbiamo molti ordini: riprova tra qualche minuto.', e_sold_out: 'Purtroppo «{x}» è appena finito: toglilo dal carrello.',
      e_off: 'Il servizio in camera non è ancora attivo.', e_gone: 'Un piatto non è più disponibile: aggiorna il menu.', e_net: 'Connessione assente. Riprova.', e_too_many: 'Troppi articoli in un ordine.',
      cartEmpty: 'Il carrello è vuoto: aggiungi qualcosa dal menu.', photosSoon: '',
      at: 'Inviato alle {t}', ref: 'Ordine n.',
    },
    en: {
      cta: 'Order to your room', ctaSub: 'Room service · {h}', ctaClosed: 'Room service from {f}', title: 'In-Room Dining',
      intro: 'Choose from our kitchen: we bring it to your room.', closedH: 'The kitchen is closed now',
      closedP: 'Room service is available every day from {f} to {t}. See you later!', soldOut: 'Sold out',
      add: 'Add', view: 'Your order', items: '{n} items', item1: '1 item', back: 'Menu', yourOrder: 'Your order',
      sub: 'Subtotal', fee: 'Room service', total: 'Total', nb: '<b>Please note:</b> all costs are <b>charged to your room</b>. You pay at <b>check-out</b>.',
      room: 'Room number', bld: 'Where are you staying?', name: 'Surname (optional)', e_bad_bld: 'Choose Hotel Concordia or Dependance.', phone: '',
      warnH: 'Before you send', warn: 'Your order goes <b>straight to the kitchen</b> and is <b>charged to room {room}</b>. Only send it if you really want to order. Sent it by mistake or as a joke? <b>Call reception immediately</b>, otherwise the order will be charged to you. The hotel is not responsible for orders sent as a joke.', agree: 'I understand: I really want to order', e_agree: 'Please confirm you really want to order (tick the box).', guest: 'Guest', note: 'Notes for the kitchen (allergies, no…)',
      send: 'Send order · {t}', sending: 'Sending…', dishNote: 'Note', remove: 'Remove',
      waitH: 'Order sent', waitP: 'One moment please: one of our waiters is confirming your order.',
      slowP: 'Taking longer than usual? Please call reception from your room phone.',
      okH: 'Confirmed ✓', okP: 'Your order is being prepared and is coming to room {room}. Enjoy your meal!',
      noH: 'We cannot prepare it', noP: 'We are sorry. Please call reception from your room phone.', again: 'New order', close: 'Close',
      e_closed: 'The kitchen is closed now: room service is from {f} to {t}.', e_bad_room: 'Please write your room number.', e_bad_name: 'Please write your surname.',
      e_empty: 'Your order is empty.', e_wait: 'You already have an order waiting for confirmation. Please wait a moment or call reception.',
      e_busy: 'We have many orders right now: please try again in a few minutes.', e_sold_out: 'Sorry, «{x}» just sold out: please remove it.',
      e_off: 'Room service is not available yet.', e_gone: 'A dish is no longer available: please refresh the menu.', e_net: 'No connection. Please try again.', e_too_many: 'Too many items in one order.',
      cartEmpty: 'Your order is empty: add something from the menu.', photosSoon: '',
      at: 'Sent at {t}', ref: 'Order no.',
    },
  };

  /* ---------- helpers ---------- */
  const L = () => (document.documentElement.lang === 'en' ? 'en' : 'it');
  const T = (k, v = {}) => String(TX[L()][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => '€ ' + Number(n || 0).toFixed(2).replace('.', ',');
  const ls = { get(k, d) { try { const v = localStorage.getItem('ro-' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
               set(k, v) { try { localStorage.setItem('ro-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
  async function rpc(fn, body) {
    let res;
    try {
      res = await fetch(API + fn, { method: 'POST', headers: HEADERS, body: JSON.stringify(body || {}) });
    } catch { throw new Error('net'); }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error((data && data.message) || 'net');
    return data;
  }
  const hm = s => String(s || '').slice(0, 5);
  const romeNow = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  const localOpen = h => { const n = romeNow(), f = hm(h.from), t = hm(h.to); return f <= t ? n >= f && n < t : n >= f || n < t; };

  /* ---------- state ---------- */
  const qs = new URLSearchParams(location.search);
  const qRoom = (qs.get('room') || '').trim().toUpperCase();
  const TEST = qs.get('prova') === '1' || qs.get('test') === '1';   // secret test link: works before it is switched on, at any hour
  const qBld = ['HCO', 'DEP'].includes((qs.get('b') || '').toUpperCase()) ? qs.get('b').toUpperCase() : '';
  let menu = null, hours = { from: '17:00', to: '01:00' }, roomFee = 10, open = localOpen(hours);
  let cart = ls.get('cart', {});            // id → {qty, note}
  let form = ls.get('form', { room: qRoom, bld: qBld, name: '', note: '' });
  let agree = false;   // the guest must tick "I really want to order" every time
  if (qRoom) form.room = qRoom; if (qBld) form.bld = qBld;
  let last = ls.get('last', null);          // {uid, at, room}
  let view = 'menu', sec = null, sending = false, err = '', pollT = null, status = null;

  /* ---------- CTA on the page ---------- */
  const cta = document.createElement('button');
  cta.className = 'ro-cta'; cta.type = 'button'; cta.hidden = true;   // shown only when the database answers and it is switched on
  document.body.appendChild(cta);
  function drawCta() {
    const n = Object.values(cart).reduce((a, c) => a + c.qty, 0);
    cta.hidden = !menu || (!menu.live && !TEST);
    cta.classList.toggle('closed', !open);
    cta.innerHTML = `<span class="ro-bell" aria-hidden="true">${BELL}</span><span class="ro-ct"><b>${TEST ? '🧪 ' : ''}${esc(T('cta'))}</b><small>${esc(open ? T('ctaSub', { h: `${hm(hours.from)} – ${hm(hours.to)}` }) : T('ctaClosed', { f: hm(hours.from) }))}</small></span>${n && open ? `<span class="ro-n">${n}</span>` : ''}`;
  }
  cta.onclick = () => { view = last && !status?.done ? 'sent' : 'menu'; openSheet(); };

  /* ---------- the sheet ---------- */
  const sh = document.createElement('div');
  sh.className = 'ro-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.hidden = true;
  document.body.appendChild(sh);
  function openSheet() { sh.hidden = false; document.documentElement.classList.add('ro-lock'); requestAnimationFrame(() => sh.classList.add('in')); draw(); load(); if (view === 'sent') poll(); }
  function closeSheet() { sh.classList.remove('in'); document.documentElement.classList.remove('ro-lock'); setTimeout(() => { sh.hidden = true; }, 350); clearTimeout(pollT); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sh.hidden) closeSheet(); });

  const byId = id => menu?.items.find(m => m.id === id);
  // Italian name as the title (as on the printed menu), the English line under it
  const GENERIC = /^(cocktails?|vino|wine|bibita|drink)$/i;
  const nm = m => m.it;
  const subName = m => (m.en && m.en !== m.it && !GENERIC.test(m.en) ? m.en : '');
  const lines = () => Object.entries(cart).map(([id, c]) => ({ m: byId(id), ...c, id })).filter(l => l.m);
  const subtotal = () => lines().reduce((a, l) => a + l.qty * l.m.p, 0);
  const count = () => lines().reduce((a, l) => a + l.qty, 0);
  const save = () => { ls.set('cart', cart); ls.set('form', form); };

  function setQty(id, d) {
    const c = cart[id] || { qty: 0, note: '' };
    c.qty = Math.max(0, Math.min(20, c.qty + d));
    if (c.qty) cart[id] = c; else delete cart[id];
    save(); draw(); drawCta();
    try { navigator.vibrate && navigator.vibrate(8); } catch { /* ignore */ }
  }

  function head(title, backBtn) {
    return `<header class="ro-h">${backBtn ? `<button class="ro-ic" data-a="back" aria-label="${esc(T('back'))}">${ARROW}</button>` : '<span></span>'}
      <div class="ro-ht"><small>HOTEL CONCORDIA · ROMA</small><b>${esc(title)}</b></div>
      <button class="ro-ic" data-a="close" aria-label="${esc(T('close'))}">×</button></header>`;
  }

  function drawMenu() {
    if (!open) {
      return head(T('title')) + `<div class="ro-body ro-center"><div class="ro-moon">${MOON}</div><h2 class="ro-h2">${esc(T('closedH'))}</h2>
        <p class="ro-p">${esc(T('closedP', { f: hm(hours.from), t: hm(hours.to) }))}</p></div>`;
    }
    if (!menu) return head(T('title')) + `<div class="ro-body ro-center"><div class="ro-spin"></div>${err ? `<p class="ro-err">${esc(err)}</p>` : ''}</div>`;
    const present = SECS.filter(([id]) => menu.items.some(m => m.sec === id));
    if (!sec || !present.some(s => s[0] === sec)) sec = present[0]?.[0];
    const tabs = present.map(([id, it, en]) => `<button class="ro-tab${id === sec ? ' on' : ''}" data-sec="${id}">${esc(L() === 'it' ? it : en)}</button>`).join('');
    const body = present.map(([id, it, en]) => {
      const rows = menu.items.filter(m => m.sec === id).map(m => {
        const q = cart[m.id]?.qty || 0, sub = subName(m);
        const ph = HAS_PHOTO.has(m.id) ? `<img class="ro-ph" src="media/dishes/${encodeURIComponent(m.id)}.jpg" alt="" loading="lazy" decoding="async">` : '';
        return `<div class="ro-it${m.out ? ' out' : ''}${ph ? ' has-ph' : ''}">${ph}<div class="ro-tx"><h4>${esc(nm(m))}</h4>${sub ? `<p>${esc(sub)}</p>` : ''}
          <span class="ro-pr">${m.out ? esc(T('soldOut')) : eur(m.p)}</span></div>
          ${m.out ? '' : q ? `<div class="ro-step"><button data-q="${esc(m.id)}" data-d="-1" aria-label="−">−</button><b>${q}</b><button data-q="${esc(m.id)}" data-d="1" aria-label="+">+</button></div>`
                       : `<button class="ro-add" data-q="${esc(m.id)}" data-d="1">${esc(T('add'))}</button>`}</div>`;
      }).join('');
      return `<section class="ro-sec" id="ro-${id}" data-sec="${id}"><h3>${esc(L() === 'it' ? it : en)}</h3>${rows}</section>`;
    }).join('');
    const n = count();
    return head(T('title')) + `<nav class="ro-tabs">${tabs}</nav><div class="ro-body" id="roScroll"><p class="ro-intro">${esc(T('intro'))}</p>${body}<div class="ro-pad"></div></div>
      ${n ? `<div class="ro-bar"><button class="ro-go" data-a="cart"><span>${esc(T('view'))} · ${esc(n === 1 ? T('item1') : T('items', { n }))}</span><b>${eur(subtotal() + roomFee)}</b></button></div>` : ''}`;
  }

  function drawCart() {
    const ls_ = lines(), sub = subtotal();
    if (!ls_.length) return head(T('yourOrder'), true) + `<div class="ro-body ro-center"><p class="ro-p">${esc(T('cartEmpty'))}</p><button class="ro-ghost" data-a="back">${esc(T('back'))}</button></div>`;
    return head(T('yourOrder'), true) + `<div class="ro-body"><div class="ro-card">
      ${ls_.map(l => `<div class="ro-ln"><div class="ro-step sm"><button data-q="${esc(l.id)}" data-d="-1" aria-label="−">−</button><b>${l.qty}</b><button data-q="${esc(l.id)}" data-d="1" aria-label="+">+</button></div>
        <div class="ro-lt"><b>${esc(nm(l.m))}</b><input class="ro-ni" data-note="${esc(l.id)}" maxlength="120" placeholder="${esc(T('dishNote'))}…" value="${esc(l.note || '')}"></div><span class="ro-lp">${eur(l.qty * l.m.p)}</span></div>`).join('')}
      <div class="ro-sum"><span>${esc(T('sub'))}</span><span>${eur(sub)}</span></div>
      <div class="ro-sum"><span>${esc(T('fee'))}</span><span>${eur(roomFee)}</span></div>
      <div class="ro-sum ro-tot"><span>${esc(T('total'))}</span><span>${eur(sub + roomFee)}</span></div></div>
      <div class="ro-nb">${T('nb')}</div>
      <div class="ro-card ro-form">
        <div class="ro-lbl">${esc(T('bld'))}</div>
        <div class="ro-seg" role="radiogroup">${Object.entries(BLD).map(([k, v]) => `<button type="button" role="radio" aria-checked="${form.bld === k}" class="${form.bld === k ? 'on' : ''}" data-bld="${k}">${esc(v)}</button>`).join('')}</div>
        <label>${esc(T('room'))}<input id="roRoom" class="ro-big" inputmode="numeric" autocomplete="off" maxlength="6" value="${esc(form.room)}" placeholder="101"></label>
        <label>${esc(T('name'))}<input id="roName" autocomplete="family-name" maxlength="60" value="${esc(form.name)}"></label>
        <label>${esc(T('note'))}<textarea id="roNote" maxlength="300" rows="2">${esc(form.note)}</textarea></label></div>
      <div class="ro-warn"><b>⚠️ ${esc(T('warnH'))}</b><p>${T('warn', { room: esc(form.room || '…') })}</p>
        <label class="ro-agree"><input type="checkbox" id="roAgree" ${agree ? 'checked' : ''}><span>${esc(T('agree'))}</span></label></div>
      ${err ? `<p class="ro-err" role="alert">${esc(err)}</p>` : ''}<div class="ro-pad"></div></div>
      <div class="ro-bar"><button class="ro-go gold${sending || !agree ? ' dim' : ''}" data-a="send" ${sending ? 'disabled' : ''}><span>${esc(sending ? T('sending') : T('send', { t: eur(sub + roomFee) }))}</span></button></div>`;
  }

  function drawSent() {
    const s = status || {}, st = s.status || 'new';
    const items = s.items || [];
    const at = last?.at ? new Date(last.at).toLocaleTimeString(L() === 'it' ? 'it-IT' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }) : '';
    const slow = st === 'new' && last?.at && Date.now() - last.at > 15 * 60e3;
    const icon = st === 'confirmed' ? CHECK : st === 'declined' ? CROSS : `<div class="ro-ring"></div>${BELL}`;
    return head(T('title')) + `<div class="ro-body"><div class="ro-state ${st}"><div class="ro-sic">${icon}</div>
      <h2 class="ro-h2">${esc(st === 'confirmed' ? T('okH') : st === 'declined' ? T('noH') : T('waitH'))}</h2>
      <p class="ro-p">${esc(st === 'confirmed' ? T('okP', { room: last?.room || '' }) : st === 'declined' ? (s.reason || T('noP')) : T('waitP'))}</p>
      ${st === 'declined' && s.reason ? `<p class="ro-p dim">${esc(T('noP'))}</p>` : ''}${slow ? `<p class="ro-p dim">${esc(T('slowP'))}</p>` : ''}
      ${at ? `<p class="ro-meta">${esc(T('at', { t: at }))}</p>` : ''}</div>
      ${items.length ? `<div class="ro-card">${items.map(l => `<div class="ro-sum"><span>${l.qty}× ${esc(l.it)}</span><span>${eur(l.qty * l.p)}</span></div>`).join('')}
        <div class="ro-sum"><span>${esc(T('fee'))}</span><span>${eur(s.roomFee)}</span></div><div class="ro-sum ro-tot"><span>${esc(T('total'))}</span><span>${eur(s.total)}</span></div></div>
        <div class="ro-nb">${T('nb')}</div>` : ''}
      ${st !== 'new' ? `<button class="ro-ghost" data-a="again">${esc(T('again'))}</button>` : ''}<div class="ro-pad"></div></div>`;
  }

  function draw() {
    if (sh.hidden) return;
    const keep = $id('roScroll')?.scrollTop;
    sh.innerHTML = `<div class="ro-in">${view === 'cart' ? drawCart() : view === 'sent' ? drawSent() : drawMenu()}</div>`;
    if (keep != null && $id('roScroll')) $id('roScroll').scrollTop = keep;
    bind();
  }
  const $id = id => document.getElementById(id);

  function bind() {
    sh.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a); });
    sh.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => setQty(b.dataset.q, +b.dataset.d); });
    sh.querySelectorAll('[data-note]').forEach(i => { i.oninput = () => { if (cart[i.dataset.note]) { cart[i.dataset.note].note = i.value; save(); } }; });
    sh.querySelectorAll('.ro-tab').forEach(b => { b.onclick = () => {
      sec = b.dataset.sec; sh.querySelectorAll('.ro-tab').forEach(x => x.classList.toggle('on', x === b));
      const el = $id('ro-' + sec), sc = $id('roScroll'); if (el && sc) sc.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' });
      b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }; });
    const sc = $id('roScroll');
    if (sc && view === 'menu') sc.onscroll = () => {
      const cur = [...sc.querySelectorAll('.ro-sec')].filter(s => s.offsetTop - sc.scrollTop < 90).pop();
      if (cur && cur.dataset.sec !== sec) { sec = cur.dataset.sec; sh.querySelectorAll('.ro-tab').forEach(x => { const on = x.dataset.sec === sec; x.classList.toggle('on', on); if (on) x.scrollIntoView({ inline: 'center', block: 'nearest' }); }); }
    };
    const f = (id, k, up) => { const i = $id(id); if (i) i.oninput = () => { form[k] = up ? i.value.toUpperCase() : i.value; save(); }; };
    f('roName', 'name'); f('roNote', 'note');
    const rm = $id('roRoom'); if (rm) rm.oninput = () => { form.room = rm.value.toUpperCase(); save(); const w = sh.querySelector('.ro-warn p'); if (w) w.innerHTML = T('warn', { room: esc(form.room || '…') }); };
    sh.querySelectorAll('[data-bld]').forEach(x => { x.onclick = () => { form.bld = x.dataset.bld; save(); sh.querySelectorAll('[data-bld]').forEach(y => { const on = y === x; y.classList.toggle('on', on); y.setAttribute('aria-checked', on); }); }; });
    const ag = $id('roAgree'); if (ag) ag.onchange = () => { agree = ag.checked; const g = sh.querySelector('[data-a="send"]'); if (g) g.classList.toggle('dim', !agree); };
  }

  function act(a) {
    if (a === 'close') closeSheet();
    else if (a === 'back') { view = 'menu'; err = ''; draw(); }
    else if (a === 'cart') { view = 'cart'; err = ''; draw(); }
    else if (a === 'again') { last = null; status = null; ls.set('last', null); view = 'menu'; draw(); drawCta(); }
    else if (a === 'send') send();
  }

  function errText(code) {
    const c = String(code || '');
    if (c.startsWith('sold_out:')) return T('e_sold_out', { x: c.slice(9) });
    const k = 'e_' + c;
    return TX[L()][k] ? T(k, { f: hm(hours.from), t: hm(hours.to) }) : T('e_net');
  }

  async function send() {
    if (sending) return;
    form.room = form.room.trim().toUpperCase(); form.name = form.name.trim();
    if (!/^[A-Z0-9-]{1,6}$/.test(form.room)) { err = T('e_bad_room'); draw(); $id('roRoom')?.focus(); return; }
    if (!BLD[form.bld]) { err = T('e_bad_bld'); draw(); return; }
    if (!agree) { err = T('e_agree'); draw(); $id('roAgree')?.focus(); return; }
    sending = true; err = ''; draw();
    try {
      const r = await rpc('guest_order', { p: { test: TEST, room: form.room, building: form.bld, client: form.name.length >= 2 ? form.name : T('guest'), phone: '', note: form.note, lang: L(),
        items: lines().map(l => ({ id: l.id, qty: l.qty, note: l.note || '' })) } });
      last = { uid: r.uid, at: Date.now(), room: form.room }; ls.set('last', last);
      status = { status: 'new', items: lines().map(l => ({ it: l.m.it, en: l.m.en, qty: l.qty, p: l.m.p })), total: r.total, roomFee: r.roomFee };
      cart = {}; agree = false; save(); view = 'sent'; sending = false; draw(); drawCta(); poll();
    } catch (e) {
      sending = false; err = errText(e.message); draw();
      if (/sold_out|gone/.test(e.message)) load(true);
    }
  }

  async function poll() {
    clearTimeout(pollT);
    if (!last?.uid) return;
    try {
      const s = await rpc('guest_order_status', { p_uid: last.uid });
      if (!s) { last = null; ls.set('last', null); status = null; if (view === 'sent') { view = 'menu'; draw(); } return; }
      const changed = !status || status.status !== s.status;
      status = { ...s, done: s.status !== 'new' };
      if (changed) { draw(); if (s.status !== 'new') { try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch { /* ignore */ } } }
    } catch { /* offline: try again */ }
    if (!status || status.status === 'new') if (Date.now() - (last?.at || 0) < 90 * 60e3) pollT = setTimeout(poll, document.hidden ? 20000 : 6000);
  }

  let loadedAt = 0;
  async function load(force) {
    if (!force && menu && Date.now() - loadedAt < 60e3) return;
    try {
      const r = await rpc('guest_menu');
      menu = r; loadedAt = Date.now(); hours = r.hours || hours; roomFee = Number(r.roomFee ?? 10); open = !!r.open || TEST; err = '';
      // dishes that disappeared or sold out leave the cart
      for (const id of Object.keys(cart)) { const m = byId(id); if (!m || m.out) delete cart[id]; }
      save();
    } catch { err = T('e_net'); open = localOpen(hours) || TEST; }
    drawCta(); draw();
  }

  // the language button of the menu changes <html lang>: draw again
  new MutationObserver(() => { drawCta(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // open/closed changes by itself at 17:00 and 01:00
  setInterval(() => { const o = localOpen(hours) || TEST; if (o !== open) load(true); }, 60e3);

  /* ---------- icons ---------- */
  var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16"/><path d="M5.5 17a6.5 6.5 0 0 1 13 0"/><path d="M12 8V6.5"/><path d="M10.5 6.5h3"/><path d="M3 20h18"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M9 9l6 6M15 9l-6 6"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  drawCta();
  load();
  if (last?.uid && Date.now() - last.at < 3 * 3600e3) poll();   // came back to the page: show the answer
})();
