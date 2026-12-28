// Room orders from the guests' QR menu → a loud alarm + a full-screen card on every waiter's device.
// "Confirm" turns the request into a normal order (table 0 = room, + room service) that reception
// charges at check-out; "Decline" sends the reason back to the guest's phone.
import { S, onChange, reload, confirmRoom, declineRoom } from './store.js';
import { $, esc, eur, hhmm } from './data.js';
import { t, getLang } from './i18n.js';
import { toast } from './ui.js';

const BLD = { HCO: 'Hotel Concordia', DEP: 'Private Dependance' };
let audio = null, ringT = null, el = null, shownId = null, busy = false, pollT = null, hiddenForPin = false, etaFor = null;
const ETAS = [10, 15, 20, 30, 45, 60];   // minutes the waiter can choose; the guest sees a live countdown
const silenced = new Set();   // requests this device has already looked at (the alarm stops; the card stays until answered)

const staff = () => S.session && (S.role === 'staff' || S.role === 'owner') && location.hash !== '#reception';

// browsers allow sound only after a tap: every tap on the app unlocks it
function unlock() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { audio = null; }
}
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('keydown', unlock);

// a strong two-tone "service bell", three times
function ring() {
  try { navigator.vibrate && navigator.vibrate([400, 150, 400, 150, 600]); } catch { /* ignore */ }
  if (!audio) return;
  try {
    const now = audio.currentTime;
    for (let r = 0; r < 3; r++) [1319, 988, 1319, 988].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), s = now + r * 0.95 + i * 0.16;
      o.type = 'square'; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.5, s + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.15);
      o.start(s); o.stop(s + 0.16);
    });
  } catch { /* ignore */ }
}

const pending = () => (staff() ? S.rooms || [] : []);
const loud = () => pending().some(r => !silenced.has(r.id));

function keepRinging() {
  if (loud()) { if (!ringT) { ring(); ringT = setInterval(() => { if (loud()) ring(); else stopRing(); }, 7000); } }
  else stopRing();
}
function stopRing() { clearInterval(ringT); ringT = null; }

function roomLine(r) { return `${t('room')} ${esc(r.room_no)}${r.building ? ` · ${esc(BLD[r.building] || r.building)}` : ''}`; }

function draw() {
  const list = pending();
  if (!list.length) { el?.remove(); el = null; shownId = null; stopRing(); return; }
  const fresh = list.find(x => !silenced.has(x.id));
  const r = (fresh && el?.hidden ? fresh : list.find(x => x.id === shownId)) || fresh || list[0];
  shownId = r.id;
  const it = getLang() === 'it', needPin = !S.waiter && S.role !== 'owner';
  // the waiter just logged in with the PIN: show the waiting order again
  if (S.waiter && hiddenForPin && el) { el.hidden = false; hiddenForPin = false; }
  const sub = r.items.reduce((a, l) => a + l.qty * l.p, 0);
  if (!el) { el = document.createElement('div'); el.className = 'rqcard'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', t('roomOrderNew')); }
  if (!el.isConnected) document.body.appendChild(el);   // (a screen change can remove pop-ups: put it back)
  const named = r.client && !/^(ospite|guest)$/i.test(r.client.trim());
  el.innerHTML = `<div class="rq-head"><span class="rq-dot"></span><b>${r.test ? '🧪 TEST · ' : ''}${t('roomOrderNew')}</b>
      ${list.length > 1 ? `<span class="rq-count">${list.indexOf(r) + 1}/${list.length}</span>` : ''}<span class="rq-time">${hhmm(Date.parse(r.created_at))}</span></div>
    <div class="rq-room"><span class="rq-num">${esc(r.room_no)}</span><span class="rq-bld ${r.building === 'DEP' ? 'dep' : ''}">${esc(BLD[r.building] || r.building || '—')}</span></div>
    ${named ? `<div class="rq-who">${esc(r.client)}</div>` : ''}
    ${r.phone ? `<div class="rq-meta">📞 <a href="tel:${esc(r.phone.replace(/[^\d+]/g, ''))}">${esc(r.phone)}</a></div>` : ''}
    <ul class="rq-list">${r.items.map(l => `<li><span class="q">${l.qty}×</span><span class="n">${esc(l.it)}${l.note ? `<small>${esc(l.note)}</small>` : ''}</span><span class="p">${eur(l.qty * l.p)}</span></li>`).join('')}
      <li class="fee"><span class="q">+</span><span class="n">${t('roomService')}</span><span class="p">${eur(r.room_fee)}</span></li></ul>
    ${r.note ? `<div class="rq-note">“${esc(r.note)}”</div>` : ''}
    <div class="rq-tot"><span>${it ? 'Totale' : 'Total'}</span><b>${eur(sub + Number(r.room_fee))}</b></div>
    <div class="rq-pay">${t('roomOrderNb')} · ${esc(String(r.lang || 'it').toUpperCase())}</div>
    ${etaFor === r.id ? `<div class="rq-eta"><b>⏱ ${t('roomOrderEta')}</b><div class="rq-etas">${ETAS.map(m => `<button class="btn" data-eta="${m}">${m} min</button>`).join('')}</div>
      <button class="btn rq-back" data-rq="back">← ${t('roomOrderBack')}</button></div>` : `<div class="rq-act">
      <button class="btn" data-rq="hide">${t('roomOrderLater')}</button>
      ${list.length > 1 ? `<button class="btn" data-rq="next">${t('roomOrderNext')} →</button>` : ''}
      <button class="btn rq-no" data-rq="no">✗ ${t('roomOrderDecline')}</button>
      ${needPin ? `<button class="btn primary rq-yes" data-rq="pin">🔑 ${t('roomOrderPin')}</button>` : `<button class="btn primary rq-yes" data-rq="yes">✓ ${t('roomOrderConfirm')}</button>`}</div>`}`;
  if (fresh) el.hidden = false;   // a new request always comes back on screen
  const hide = () => { list.forEach(x => silenced.add(x.id)); el.hidden = true; stopRing(); badge(); };
  const pin = el.querySelector('[data-rq="pin"]'); if (pin) pin.onclick = () => { hiddenForPin = true; hide(); };
  const hd = el.querySelector('[data-rq="hide"]'); if (hd) hd.onclick = hide;
  const nx = el.querySelector('[data-rq="next"]'); if (nx) nx.onclick = () => { silenced.add(r.id); shownId = list[(list.indexOf(r) + 1) % list.length].id; draw(); };
  // Confirm → the waiter chooses in how many minutes it arrives → the guest's tracker starts
  const yes = el.querySelector('[data-rq="yes"]'); if (yes) yes.onclick = () => { silenced.add(r.id); stopRing(); etaFor = r.id; draw(); };
  const back = el.querySelector('[data-rq="back"]'); if (back) back.onclick = () => { etaFor = null; draw(); };
  el.querySelectorAll('[data-eta]').forEach(b => { b.onclick = async () => {
    if (busy) return; busy = true; el.querySelectorAll('[data-eta]').forEach(x => { x.disabled = true; }); b.classList.add('primary');
    try {
      const res = await confirmRoom(r.id, +b.dataset.eta);
      etaFor = null;
      toast(res?.ok ? t('roomOrderConfirmed', { room: r.room_no }) + ` · ⏱ ${b.dataset.eta} min` : t('roomOrderTaken', { by: res?.by || '—' }), null, null, 5000);
    } catch (er) { toast(er.message || t('roomOrderNoNet')); el.querySelectorAll('[data-eta]').forEach(x => { x.disabled = false; }); }
    busy = false;
  }; });
  const no = el.querySelector('[data-rq="no"]'); if (no) no.onclick = async () => {
    if (busy) return;
    const reason = prompt(t('roomOrderWhy'), t('roomOrderWhyEg'));
    if (reason == null) return;
    busy = true; silenced.add(r.id);
    try { const res = await declineRoom(r.id, reason); toast(res?.ok ? t('roomOrderDeclined') : t('roomOrderTaken', { by: res?.by || '—' })); }
    catch (er) { toast(er.message || t('roomOrderNoNet')); }
    busy = false;
  };
  keepRinging(); badge();
}

// a small bell button stays on screen while a hidden request is still waiting
function badge() {
  let b = $('#rqBadge');
  const list = pending(), hidden = el?.hidden;
  if (!list.length || !hidden) { b?.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'rqBadge'; b.className = 'rq-badge'; document.body.appendChild(b); }
  b.textContent = `🛎 ${list.length}`;
  b.setAttribute('aria-label', t('roomOrderNew'));
  b.onclick = () => { if (el) el.hidden = false; b.remove(); };
}

export function startRoomAlerts() {
  onChange(() => {
    // forget requests that were answered (so a new one rings again)
    const ids = new Set(pending().map(r => r.id));
    for (const id of silenced) if (!ids.has(id)) silenced.delete(id);
    draw();
  });
  // safety net if the live connection sleeps: ask again every 30 s while the app is on screen
  clearInterval(pollT);
  pollT = setInterval(() => { if (staff() && document.visibilityState === 'visible' && navigator.onLine) reload('rooms').catch(() => {}); }, 30000);
  document.addEventListener('visibilitychange', () => { if (staff() && document.visibilityState === 'visible') reload('rooms').catch(() => {}); });
}
