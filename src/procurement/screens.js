import { $, $$, esc } from '../data.js';
import { toast, sheet, sheetBody, openSheet, closeSheet, armed } from '../ui.js';
import * as api from './api.js';
import { L } from './lang.js';
import { picture, shrink } from './pics.js';

const UNITS = { litre: ['Litres', 'Litri'], millilitre: ['Millilitres', 'Millilitri'], kilogram: ['Kilograms', 'Chilogrammi'], gram: ['Grams', 'Grammi'], piece: ['Pieces', 'Pezzi'],
  box: ['Boxes', 'Scatole'], package: ['Packages', 'Confezioni'], bottle: ['Bottles', 'Bottiglie'], cassetto: ['Cassetti', 'Cassetti'], pack: ['Packs', 'Pacchi'] };
const unit = u => (u ? L(...UNITS[u]) : '');
const STATUS = { active: ['Active', 'Attivo'], to_confirm: ['To confirm', 'Da confermare'], inactive: ['Not used', 'Non usato'] };
const STRATEGY = { manual: ['Manual', 'Manuale'], frequency: ['Every few days', 'Ogni tot giorni'], minimum: ['Minimum stock', 'Scorta minima'], periodic: ['Periodic', 'Periodico'], expiry: ['Expiry date', 'Scadenza'] };
const opts = (map, sel) => Object.entries(map).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(L(...v))}</option>`).join('');
const list = (rows, sel, label, empty) => (empty != null ? `<option value="">${esc(empty)}</option>` : '') + rows.map(r => `<option value="${esc(r.id ?? r.code)}" ${(r.id ?? r.code) === sel ? 'selected' : ''}>${esc(label(r))}</option>`).join('');
const show = n => (n == null ? '' : String(n).replace('.', ','));
const field = (label, control) => `<label class="field">${label}${control}</label>`;
const input = (id, value, extra = '') => `<input type="text" id="${id}" value="${esc(value ?? '')}" autocomplete="off" ${extra}>`;
// "8", "0,5" -> number; empty -> null; anything else stops the save
function num(id, label, { min = 0, whole = false } = {}) {
  const s = $('#' + id).value.trim().replace(',', '.');
  if (!s) return null;
  if (!/^\d+(\.\d{1,4})?$/.test(s) || Number(s) < min || (whole && !Number.isInteger(Number(s)))) throw new Error(L('Check this number: ', 'Controlla questo numero: ') + label);
  return Number(s);
}
const view = data => {
  const cat = Object.fromEntries(data.categories.map(c => [c.id, c]));
  const sup = Object.fromEntries(data.suppliers.map(s => [s.id, s]));
  return data.products.map(p => { const link = data.links.find(l => l.product_id === p.id && l.is_primary) || null;
    return { p, cat: cat[p.category_id], link, sup: link ? sup[link.supplier_id] : null, rule: data.rules.find(r => r.product_id === p.id) || null }; });
};
let q = '', dep = '', supF = '', todo = '';
const TODO = {
  confirm: { label: ['to confirm', 'da confermare'], test: x => x.p.status === 'to_confirm' },
  unit: { label: ['without a stock unit', 'senza unità di scorta'], test: x => !x.p.stock_unit },
  pack: { label: ['without a package size', 'senza contenuto confezione'], test: x => !x.link?.stock_per_purchase_unit },
  supplier: { label: ['without a supplier', 'senza fornitore'], test: x => !x.sup },
};

export function todayScreen(body, ctx) {
  const rows = view(ctx.data).filter(x => x.p.status !== 'inactive');
  const noContact = ctx.data.suppliers.filter(s => s.active && !ctx.data.contacts.some(c => c.supplier_id === s.id && (c.whatsapp || c.email)));
  body.innerHTML = `<p class="hint">${L('Stock and order suggestions are not built yet. For now, complete your catalogue: the suggestions will depend on it.',
    'Scorte e suggerimenti d’ordine non ci sono ancora. Per ora completa il catalogo: i suggerimenti dipenderanno da questo.')}</p>
    <div class="kpis">${Object.entries(TODO).map(([k, t]) => `<button class="kpi pr-todo" data-todo="${k}"><small>${L(...t.label)}</small><b class="num">${rows.filter(t.test).length}</b></button>`).join('')}</div>
    ${noContact.length ? `<div class="panel pr-gap"><h3>${L('Suppliers without WhatsApp or email', 'Fornitori senza WhatsApp o email')}</h3><p>${noContact.map(s => esc(s.name)).join(' · ')}</p></div>` : ''}`;
  $$('[data-todo]', body).forEach(b => { b.onclick = () => { todo = b.dataset.todo; q = dep = supF = ''; ctx.go('products'); }; });
}

export function productsScreen(body, ctx) {
  const d = ctx.data;
  body.innerHTML = `<div class="pr-tools"><input type="search" id="pq" class="pr-search" placeholder="${L('Search a product', 'Cerca un prodotto')}" value="${esc(q)}">
    <select id="pdep">${list(d.departments, dep, x => x.name_it, L('All departments', 'Tutti i reparti'))}</select>
    <select id="psup">${list(d.suppliers, supF, x => x.name, L('All suppliers', 'Tutti i fornitori'))}</select>
    <button class="btn primary" id="padd">${L('New product', 'Nuovo prodotto')}</button></div>
    ${todo ? `<button class="linkbtn" id="ptodo">${L('Showing only: ', 'Solo: ')}${L(...TODO[todo].label)} ✕</button>` : ''}<div id="plist"></div>`;
  const draw = () => {
    const s = q.trim().toLowerCase();
    const rows = view(d).filter(x => (!s || x.p.name_it.toLowerCase().includes(s)) && (!dep || x.cat.department_code === dep) && (!supF || x.sup?.id === supF) && (!todo || (x.p.status !== 'inactive' && TODO[todo].test(x))));
    $('#plist', body).innerHTML = rows.length ? rows.map(x => `<button class="pr-row${x.p.status === 'inactive' ? ' off' : ''}" data-p="${x.p.id}">${picture(d, x.p, x.cat.name_it)}<span class="pr-txt"><b>${esc(x.p.name_it)}</b><small>${esc([x.sup?.name || L('no supplier', 'senza fornitore'), x.cat.name_it, unit(x.p.stock_unit)].filter(Boolean).join(' · '))}</small></span>${x.p.status !== 'active' ? `<em>${L(...STATUS[x.p.status])}</em>` : ''}</button>`).join('')
      : `<p class="hint">${L('No product matches.', 'Nessun prodotto corrisponde.')}</p>`;
    $$('[data-p]', body).forEach(b => { b.onclick = () => editProduct(ctx, view(d).find(x => x.p.id === b.dataset.p)); });
  };
  $('#pq', body).oninput = e => { q = e.target.value; draw(); };
  $('#pdep', body).onchange = e => { dep = e.target.value; draw(); };
  $('#psup', body).onchange = e => { supF = e.target.value; draw(); };
  $('#padd', body).onclick = () => editProduct(ctx, null);
  const t = $('#ptodo', body); if (t) t.onclick = () => { todo = ''; productsScreen(body, ctx); };
  draw();
}

function editProduct(ctx, x) {
  const d = ctx.data;
  let p = x?.p || { status: 'active', track_expiry: false }, link = x?.link || null, rule = x?.rule || null;
  const s = sheet('prSheet', x ? p.name_it : L('New product', 'Nuovo prodotto')), el = sheetBody(s);
  const depName = c => d.departments.find(q2 => q2.code === c.department_code)?.name_it + ' · ' + c.name_it;
  el.innerHTML = `${x ? `<div class="pr-photo"><div id="fPic"></div><div><label class="btn block">${L('Take or choose a photo', 'Scatta o scegli una foto')}<input type="file" id="fFile" accept="image/*" hidden></label>
      <button type="button" class="linkbtn" id="fNoPic">${L('Remove the photo', 'Togli la foto')}</button></div></div><p class="err" id="fPicErr"></p>` : `<p class="hint">${L('Save the product first, then you can add its photo.', 'Salva prima il prodotto, poi puoi aggiungere la foto.')}</p>`}
  <form id="pf" novalidate>
    ${field(L('Name (Italian)', 'Nome'), input('fName', p.name_it, 'maxlength="120"'))}
    ${field(L('Category', 'Categoria'), `<select id="fCat">${list(d.categories, p.category_id, depName, L('Choose…', 'Scegli…'))}</select>`)}
    ${field(L('Supplier', 'Fornitore'), '<select id="fSup"></select>')}
    ${field(L('Status', 'Stato'), `<select id="fStatus">${opts(STATUS, p.status)}</select>`)}
    ${field(L('Brand', 'Marca'), input('fBrand', p.brand, 'maxlength="80"'))}
    <h4>${L('Units', 'Unità')}</h4>
    ${field(L('You count stock in', 'Conti la scorta in'), `<select id="fUnit"><option value="">${L('Not set', 'Non impostata')}</option>${opts(UNITS, p.stock_unit)}</select>`)}
    ${field(L('You buy it in', 'Lo compri in'), `<select id="fBuy"><option value="">${L('Not set', 'Non impostata')}</option>${opts(UNITS, link?.purchase_unit)}</select>`)}
    ${field(L('How many stock units in one purchase unit', 'Quante unità di scorta in una unità d’acquisto'), input('fPack', show(link?.stock_per_purchase_unit), 'inputmode="decimal"'))}
    ${field(L('Supplier code', 'Codice fornitore'), input('fSku', link?.sku, 'maxlength="60"'))}
    ${field(L('Price per purchase unit, VAT excluded (€)', 'Prezzo per unità d’acquisto, IVA esclusa (€)'), input('fPrice', show(link?.price), 'inputmode="decimal"'))}
    <label class="tog"><input type="checkbox" id="fExp" ${p.track_expiry ? 'checked' : ''}> ${L('It has an expiry date', 'Ha una scadenza')}</label>
    ${field(L('Usual shelf life (days)', 'Durata abituale (giorni)'), input('fLife', p.shelf_life_days, 'inputmode="numeric"'))}
    <h4>${L('Reordering', 'Riordino')}</h4>
    ${field(L('How it is reordered', 'Come si riordina'), `<select id="fStrat">${opts(STRATEGY, rule?.strategy || 'manual')}</select>`)}
    ${field(L('Minimum stock', 'Scorta minima'), input('fMin', show(rule?.minimum_stock), 'inputmode="decimal"'))}
    ${field(L('Target stock', 'Scorta obiettivo'), input('fTarget', show(rule?.target_stock), 'inputmode="decimal"'))}
    ${field(L('Safety stock', 'Scorta di sicurezza'), input('fSafe', show(rule?.safety_stock), 'inputmode="decimal"'))}
    ${field(L('Normal order quantity (stock units)', 'Quantità normale (unità di scorta)'), input('fNorm', show(rule?.normal_quantity), 'inputmode="decimal"'))}
    ${field(L('Every how many days', 'Ogni quanti giorni'), input('fDays', rule?.frequency_days, 'inputmode="numeric"'))}
    ${field(L('Note', 'Nota'), input('fNote', p.notes, 'maxlength="500"'))}
    <p class="err" id="fErr"></p><button class="btn primary block">${L('Save', 'Salva')}</button></form>`;
  // only the suppliers that serve the department of the chosen category (the database checks it too)
  const suppliers = () => {
    const c = d.categories.find(q2 => q2.id === $('#fCat', el).value), cur = $('#fSup', el).value || link?.supplier_id || '';
    $('#fSup', el).innerHTML = list(d.suppliers.filter(q2 => c && q2.departments.includes(c.department_code)), cur, q2 => q2.name, L('No supplier', 'Nessun fornitore'));
  };
  suppliers(); $('#fCat', el).onchange = suppliers;
  if (x) {
    // the photo is saved as soon as it is chosen, without the Save button
    const drawPic = () => { $('#fPic', el).innerHTML = picture(ctx.data, p, x.cat.name_it); $('#fNoPic', el).hidden = !ctx.data.images[p.id]; };
    const change = async work => { $('#fPicErr', el).textContent = ''; try { await work(); await ctx.refresh(); drawPic(); } catch (e) { $('#fPicErr', el).textContent = e.message; } };
    $('#fFile', el).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) change(async () => { await api.saveImage(p.id, await shrink(f), !!ctx.data.images[p.id]); toast(L('Photo saved', 'Foto salvata')); }); };
    $('#fNoPic', el).onclick = () => change(() => api.removeImage(p.id));
    drawPic();
  }
  openSheet(s);
  $('#pf', el).onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('button.primary'); $('#fErr', el).textContent = '';
    try {
      const name = $('#fName', el).value.trim(), category_id = $('#fCat', el).value, supplier_id = $('#fSup', el).value;
      if (!name || !category_id) throw new Error(L('Write the name and choose a category', 'Scrivi il nome e scegli la categoria'));
      // read every number before saving anything
      const product = { name_it: name, category_id, status: $('#fStatus', el).value, brand: $('#fBrand', el).value.trim(), stock_unit: $('#fUnit', el).value || null,
        track_expiry: $('#fExp', el).checked, shelf_life_days: num('fLife', L('shelf life', 'durata'), { min: 1, whole: true }), notes: $('#fNote', el).value.trim() };
      const rel = { purchase_unit: $('#fBuy', el).value || null, stock_per_purchase_unit: num('fPack', L('units per package', 'contenuto confezione'), { min: 0.001 }),
        sku: $('#fSku', el).value.trim(), price: num('fPrice', L('price', 'prezzo')) };
      const rr = { strategy: $('#fStrat', el).value, minimum_stock: num('fMin', L('minimum', 'minimo')), target_stock: num('fTarget', L('target', 'obiettivo')), safety_stock: num('fSafe', L('safety', 'sicurezza')),
        normal_quantity: num('fNorm', L('normal quantity', 'quantità normale'), { min: 0.001 }), frequency_days: num('fDays', L('days', 'giorni'), { min: 1, whole: true }) };
      if (!supplier_id && Object.values(rel).some(v => v)) throw new Error(L('Choose a supplier to keep the purchase details', 'Scegli un fornitore per salvare i dati di acquisto'));
      btn.disabled = true;
      // a link to a supplier of another department has to go before the product changes department
      const oldSup = d.suppliers.find(q2 => q2.id === link?.supplier_id), newDep = d.categories.find(q2 => q2.id === category_id).department_code;
      if (link && (!supplier_id || !oldSup.departments.includes(newDep))) { await api.remove('product_supplier_relationships', link.id); link = null; }
      p = await api.save('products', p.id, product);
      if (supplier_id) link = await api.save('product_supplier_relationships', link?.id, { ...rel, supplier_id, ...(link ? {} : { product_id: p.id, is_primary: true }) });
      if (rule || rr.strategy !== 'manual' || Object.entries(rr).some(([k, v]) => k !== 'strategy' && v != null)) rule = await api.save('reorder_rules', rule?.id, { ...rr, ...(rule ? {} : { product_id: p.id }) });
      closeSheet(s); toast(L('Saved', 'Salvato')); await ctx.refresh();
    } catch (er) {
      $('#fErr', el).textContent = /products_name|duplicate key/.test(er.message) ? L('There is already a product with this name here', 'C’è già un prodotto con questo nome') : er.message;
      btn.disabled = false;
    }
  };
}

export function suppliersScreen(body, ctx) {
  const d = ctx.data;
  body.innerHTML = d.suppliers.map(s => { const c = d.contacts.filter(x => x.supplier_id === s.id); const n = d.links.filter(l => l.supplier_id === s.id && l.is_primary).length;
    return `<button class="pr-row" data-s="${s.id}"><span><b>${esc(s.name)}</b><small>${esc([`${n} ${L('products', 'prodotti')}`, c.map(x => x.whatsapp || x.email).filter(Boolean).join(', ') || L('no contact yet', 'nessun contatto')].join(' · '))}</small></span>${s.ordering_enabled ? '' : `<em>${L('No orders', 'Niente ordini')}</em>`}</button>`; }).join('');
  $$('[data-s]', body).forEach(b => { b.onclick = () => editSupplier(ctx, d.suppliers.find(s => s.id === b.dataset.s)); });
}

function editSupplier(ctx, sup) {
  const s = sheet('prSheet', sup.name), el = sheetBody(s);
  const c = ctx.data.contacts.find(x => x.supplier_id === sup.id) || null;
  el.innerHTML = `<form id="sf" novalidate>
    ${field(L('Contact name', 'Nome contatto'), input('cName', c?.name, 'maxlength="80"'))}
    ${field('WhatsApp (+39…)', input('cWa', c?.whatsapp, 'inputmode="tel"'))}
    ${field('Email', input('cMail', c?.email, 'inputmode="email" autocapitalize="off"'))}
    <label class="tog"><input type="checkbox" id="sOrd" ${sup.ordering_enabled ? 'checked' : ''}> ${L('I can order from this supplier', 'Posso ordinare da questo fornitore')}</label>
    ${field(L('Minimum products in one order (1 = no minimum)', 'Minimo prodotti per ordine (1 = nessun minimo)'), input('sMin', sup.min_items ?? 3, 'inputmode="numeric"'))}
    ${field(L('Notes', 'Note'), input('sNote', sup.notes, 'maxlength="500"'))}
    <p class="err" id="sErr"></p><button class="btn primary block">${L('Save', 'Salva')}</button>
    ${c ? `<button type="button" class="linkbtn" id="cDel">${L('Delete this contact', 'Elimina il contatto')}</button>` : ''}</form>`;
  openSheet(s);
  const del = $('#cDel', el);
  if (del) armed(del, L('Tap again to delete', 'Tocca ancora per eliminare'), async () => { try { await api.remove('supplier_contacts', c.id); closeSheet(s); await ctx.refresh(); } catch (e) { $('#sErr', el).textContent = e.message; } });
  $('#sf', el).onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('button.primary'); $('#sErr', el).textContent = '';
    const wa = $('#cWa', el).value.replace(/[\s().-]/g, ''), email = $('#cMail', el).value.trim(), name = $('#cName', el).value.trim();
    if (wa && !/^\+[1-9]\d{6,14}$/.test(wa)) { $('#sErr', el).textContent = L('Write WhatsApp with the country code, like +39 333 1234567', 'Scrivi WhatsApp con il prefisso, es. +39 333 1234567'); return; }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#sErr', el).textContent = L('Check the email address', 'Controlla l’indirizzo email'); return; }
    const min = Number($('#sMin', el).value.trim());
    if (!Number.isInteger(min) || min < 1 || min > 100) { $('#sErr', el).textContent = L('Minimum products: a number from 1 to 100', 'Minimo prodotti: un numero da 1 a 100'); return; }
    btn.disabled = true;
    try {
      await api.save('suppliers', sup.id, { min_items: min, ordering_enabled: $('#sOrd', el).checked, notes: $('#sNote', el).value.trim() });
      if (c || name || wa || email) await api.save('supplier_contacts', c?.id, { name, whatsapp: wa || null, email: email || null, ...(c ? {} : { supplier_id: sup.id, is_primary: true }) });
      closeSheet(s); toast(L('Saved', 'Salvato')); await ctx.refresh();
    } catch (er) { $('#sErr', el).textContent = er.message; btn.disabled = false; }
  };
}
