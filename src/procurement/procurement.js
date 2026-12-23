// Private module: the screens, after the authenticator code if the database still asks for one.
import './procurement.css';
import { $, $$, esc } from '../data.js';
import { logout } from '../store.js';
import { toast, copyText } from '../ui.js';
import { getLang, chooseLang } from '../i18n.js';
import * as api from './api.js';
import { todayScreen, productsScreen, suppliersScreen } from './screens.js';
import { orderScreen } from './order.js';
import { L } from './lang.js';

let tab = 'order';

export async function mountProcurement(app) {
  try {
    if (await api.isBuyer()) return await shell(app);
    const f = ((await api.factors()).totp || [])[0];
    if (f) codeScreen(app, f.id); else setupScreen(app);
  } catch (e) { fail(app, e); }
}

const card = inner => `<div class="gate"><div class="card2"><h1>${L('Purchasing', 'Acquisti')}</h1><p class="sub">${L('Private area', 'Area privata')}</p>${inner}<button class="linkbtn" id="pOut">${L('Log out', 'Esci')}</button></div></div>`;
const codeForm = label => `<form id="pCode"><label class="field">${label}<input id="pIn" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label><p class="err" id="pErr"></p><button class="btn primary block">${L('Confirm', 'Conferma')}</button></form>`;

function bindCode(app, factorId) {
  $('#pOut').onclick = logout;
  $('#pCode').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('button'); btn.disabled = true; $('#pErr').textContent = '';
    try { await api.verifyCode(factorId, $('#pIn').value.trim()); await shell(app); }
    catch (er) { if ($('#pErr')) { $('#pErr').textContent = er.message; btn.disabled = false; $('#pIn').select(); } else toast(er.message); }
  };
}
function codeScreen(app, factorId) {
  app.innerHTML = card(codeForm(L('6-digit code from your authenticator app', 'Codice a 6 cifre dall’app di autenticazione')));
  bindCode(app, factorId);
}
function setupScreen(app) {
  app.innerHTML = card(`<p class="hint">${L('First time: add this account to an authenticator app (Google Authenticator, Microsoft Authenticator, or Passwords on iPhone), then write the code it shows.',
    'Prima volta: aggiungi questo account a un’app di autenticazione (Google Authenticator, Microsoft Authenticator o Password su iPhone), poi scrivi il codice che mostra.')}</p>
    <button class="btn primary block" id="pGo">${L('Start set-up', 'Inizia')}</button><div id="pSet"></div>`);
  $('#pOut').onclick = logout;
  $('#pGo').onclick = async () => {
    $('#pGo').disabled = true;
    try {
      const f = await api.newFactor();
      $('#pGo').remove();
      $('#pSet').innerHTML = `<a class="btn block pr-link" id="pOpen">${L('On this phone: open the authenticator', 'Su questo telefono: apri l’autenticatore')}</a>
        <p class="hint">${L('Or type this key in the app by hand:', 'Oppure scrivi questa chiave nell’app:')}</p><p class="pr-key" id="pKey"></p><button type="button" class="btn block" id="pCopy">${L('Copy the key', 'Copia la chiave')}</button><div id="pCopyBox"></div>
        <details class="pr-qr"><summary>${L('Show QR code (to scan from another phone)', 'Mostra il codice QR (da un altro telefono)')}</summary><img id="pQr" alt="QR"></details>
        ${codeForm(L('Code shown by the app', 'Codice mostrato dall’app'))}`;
      $('#pQr').src = f.totp.qr_code; $('#pKey').textContent = f.totp.secret; $('#pOpen').href = f.totp.uri;
      $('#pCopy').onclick = async () => { if (await copyText(f.totp.secret, $('#pCopyBox'))) toast(L('Copied', 'Copiata')); };
      bindCode(app, f.id);
    } catch (e) { toast(e.message, null, null, 5000); if ($('#pGo')) $('#pGo').disabled = false; }
  };
}

function fail(app, e) {
  app.innerHTML = card(`<p class="err">${esc(e.message)}</p><button class="btn block" id="pRetry">${L('Try again', 'Riprova')}</button>`);
  $('#pOut').onclick = logout; $('#pRetry').onclick = () => mountProcurement(app);
}

async function shell(app) {
  let data = await api.loadCatalogue();
  const tabs = [['order', L('Order', 'Ordine')], ['today', L('Today', 'Oggi')], ['products', L('Products', 'Prodotti')], ['suppliers', L('Suppliers', 'Fornitori')]];
  app.innerHTML = `<div class="own pr">
    <div class="topbar"><button class="hbtn" id="pOut">${L('Log out', 'Esci')}</button><h1>${L('Purchasing', 'Acquisti')}</h1><div class="tools"><button class="hbtn" id="pLang">${getLang() === 'it' ? 'EN' : 'IT'}</button></div></div>
    <nav class="otabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</nav>
    <div id="pBody"></div></div>`;
  $('#pOut').onclick = logout;
  $('#pLang').onclick = () => chooseLang(getLang() === 'it' ? 'en' : 'it', null);
  const ctx = {
    get data() { return data; },
    async refresh() { try { data = await api.loadCatalogue(); } catch (e) { toast(e.message, null, null, 5000); } show(); },
    go(t) { tab = t; $$('.otabs button', app).forEach(x => x.classList.toggle('on', x.dataset.tab === t)); show(); if (t === 'order') recount(); },
  };
  const show = () => ({ order: orderScreen, today: todayScreen, products: productsScreen, suppliers: suppliersScreen })[tab]($('#pBody'), ctx);
  // the waiters keep counting: read the stock again, without touching messages being written
  async function recount() {
    const s = await api.restaurantStock();
    if (!s || JSON.stringify(s) === JSON.stringify(data.stock)) return;
    data.stock = s;
    if (tab === 'order' && $('#olist', app)) show();
  }
  document.onvisibilitychange = () => { if (!document.hidden && app.querySelector('.pr')) recount(); };
  $$('.otabs button', app).forEach(b => { b.onclick = () => ctx.go(b.dataset.tab); });
  show();
}
