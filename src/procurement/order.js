// Order list: tap products, then copy one Italian message per supplier. Nothing is sent by the app.
import { $, $$, esc } from '../data.js';
import { LS } from '../store.js';
import { toast, copyText, armed } from '../ui.js';
import { L } from './lang.js';
import { picture } from './pics.js';
import * as api from './api.js';

// message wording is always Italian: [one, many]
const IT = { litre: ['litro', 'litri'], millilitre: ['millilitro', 'millilitri'], kilogram: ['chilo', 'chili'], gram: ['grammo', 'grammi'], piece: ['pezzo', 'pezzi'],
  box: ['scatola', 'scatole'], package: ['confezione', 'confezioni'], bottle: ['bottiglia', 'bottiglie'], cassetto: ['cassetto', 'cassetti'], pack: ['pacco', 'pacchi'] };
// the list stays on this phone until you empty it or log out: only product ids, amounts and units
const load = () => LS.get('proc-list', {});
const keep = v => LS.set('proc-list', v);
let q = '', dep = '', view = 'list';

const fmt = n => String(n).replace('.', ',');
export function amount(n, u) {
  if (!u) return fmt(n);
  if (n === 0.5 && u === 'cassetto') return 'mezzo cassetto';
  return `${fmt(n)} ${IT[u][n === 1 ? 0 : 1]}`;
}
// Rome time, whatever the phone says
export function romeNow(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at).map(x => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  return { date, time: `${p.hour}:${p.minute}`, weekday: new Date(date + 'T12:00:00Z').getUTCDay() || 7 };
}
// what each line of the restaurant's Scorte is called here
const SCORTE = {
  'lasagne': ['Lasagne alla bolognese'], 'carbonara': ['Spaghetti alla carbonara (Fiordiprimi)', 'Spaghetti alla chitarra alla carbonara (Fatti per te)'],
  'ravioli': ['Ravioli con pomodoro datterino e basilico'], 'polpette': ['Polpette al sugo di pomodoro e piselli'], 'filetto': ['Filetto di pollo con funghi e patate'],
  'spag-pom': ['Spaghetto al pomodoro'], 'pasta-speck': ['Pasta fatta in casa con speck e funghi'], 'zuppa': ['Zuppa di cereali e legumi'], 'risotto': ['Risotto ai funghi porcini'],
  'cotoletta': ['Cotoletta di pollo con patate a spicchi'], 'cacio-pepe': ['Spaghetti cacio e pepe'], 'parmigiana': ['Melanzane alla parmigiana'], 'pinsa-base': ['Pinsa (basi)'],
  'souffle-cioc': ['Soufflé al cioccolato'], 'souffle-pist': ['Soufflé al pistacchio'], 'tiramisu': ['Tiramisù'],
  'bianco-b': ['Chardonnay Lazio'], 'gewurz-b': ["Gewürztraminer d'Isera"], 'ribolla-b': ['Ribolla Gialla'], 'malvasia-b': ['Malvasia'],
  'rosso-b': ["Montepulciano d'Abruzzo"], 'syrah-b': ['Syrah Divina'], 'merlot-b': ['Merlot Villa Dugo FVG 2024'],
  'prosecco-b': ['Prosecco Gemin DOC Treviso Extra Dry'], 'champ-mumm': ['Champagne Grand Cordon Mumm'], 'champ-moet-rosso': ['Moët & Chandon Impérial Rosso'],
  'franciacorta-magnum': ['Franciacorta Magnum 1,5 L Tenuta Martinelli Brut DOCG'], 'birra': ['Birra Peroni', 'Birra Ichnusa Non Filtrata'],
  'acqua': ['Acqua minerale 0,50 L'], 'coca': ['Coca-Cola'], 'coca-zero': ['Coca-Cola Zero'], 'fanta': ['Fanta'], 'schweppes': ['Schweppes tonica'], 'redbull': ['Red Bull 0,25 L'],
};
const rows = d => {
  const cat = Object.fromEntries(d.categories.map(c => [c.id, c]));
  return d.products.filter(p => p.status !== 'inactive').map(p => {
    const link = d.links.find(l => l.product_id === p.id && l.is_primary);
    const counted = d.stock?.items.find(s => SCORTE[s.id]?.includes(p.name_it));
    return { p, cat: cat[p.category_id], link, sup: d.suppliers.find(s => s.id === link?.supplier_id), rule: d.rules.find(r => r.product_id === p.id),
      scorta: !!counted, count: counted ? undefined : d.counts?.find(c => c.product_id === p.id), left: counted?.left, low: !!counted && counted.left <= d.stock.alert };
  });
};
// your own counts: low at the product's minimum stock, or at 2 when it has none
const counted = x => {
  if (x.count) x.low = Number(x.count.quantity) <= Number(x.rule?.minimum_stock ?? 2);
  return x;
};
// shelves of the order list: similar food together, whoever sells it. Anything else goes under its category.
// Each pattern is also the order inside its group.
const GROUPS = [
  ['Latte, yogurt e burro', [/^latte/i, /^yogurt/i, /^burro/i]],
  ['Formaggi', [/^philadelphia/i, /^formagg/i, /^ricotta/i, /^mozzarell/i]],
  ['Salumi e affettati', [/^prosciutto/i, /^mortadella/i, /^salame/i, /^speck/i, /^bresaola/i, /^tacchino/i]],
  ['Carne, pollo e pesce', [/^carne/i, /^pollo/i, /^pesce/i]],
  ['Succhi di frutta', [/^succ/i]]];
export function shelves(items) {
  const LOW = 'Da ordinare';
  const out = new Map([[LOW, []], ...GROUPS.map(([name]) => [name, []])]);
  const place = x => GROUPS.find(([, re]) => re.some(r => r.test(x.p.name_it)));
  const rank = x => (place(x) ? place(x)[1].findIndex(r => r.test(x.p.name_it)) : 0);
  for (const x of items) { const name = x.low ? LOW : place(x)?.[0] || x.cat.name_it; if (!out.has(name)) out.set(name, []); out.get(name).push(x); }
  for (const list of out.values()) list.sort((a, b) => rank(a) - rank(b) || a.p.name_it.localeCompare(b.p.name_it, 'it'));
  const fixed = [LOW, ...GROUPS.map(([name]) => name)];
  return [...out].filter(([, l]) => l.length).sort(([a], [b]) => (fixed.indexOf(a) + 1 || 99) - (fixed.indexOf(b) + 1 || 99) || a.localeCompare(b, 'it'));
}
// usual amount (in stock units) when known, otherwise 1 purchase unit
const first = x => (x.rule?.normal_quantity && x.p.stock_unit ? { n: Number(x.rule.normal_quantity), u: x.p.stock_unit } : { n: 1, u: x.link?.purchase_unit || x.p.stock_unit || '' });

export function orderScreen(body, ctx) {
  const all = rows(ctx.data).map(counted), list = load();
  for (const id of Object.keys(list)) if (!all.some(x => x.p.id === id && x.sup)) delete list[id];
  if (view === 'messages' && Object.keys(list).length) return messages(body, ctx, all, list);
  view = 'list';
  body.innerHTML = `<p class="hint">${L('Tap a product to add it. Tap it again to remove it.', 'Tocca un prodotto per aggiungerlo. Toccalo di nuovo per toglierlo.')}</p>
    <div class="pr-tools"><input type="search" id="oq" class="pr-search" placeholder="${L('Search a product', 'Cerca un prodotto')}" value="${esc(q)}">
      <select id="odep" class="pr-search"><option value="">${L('All departments', 'Tutti i reparti')}</option>${ctx.data.departments.map(x => `<option value="${esc(x.code)}" ${x.code === dep ? 'selected' : ''}>${esc(x.name_it)}</option>`).join('')}</select></div>
    ${ctx.data.stock ? '' : `<p class="pr-warn">${L('The restaurant stock cannot be read yet.', 'La scorta del ristorante non si può ancora leggere.')}</p>`}
    <div id="olist"></div><div id="oother"></div><div class="pr-foot"><button class="btn primary block" id="ogo"></button></div>`;
  const draw = () => {
    const s = q.trim().toLowerCase();
    const shown = all.filter(x => x.sup && (!s || x.p.name_it.toLowerCase().includes(s)) && (!dep || x.cat.department_code === dep));
    $('#olist', body).innerHTML = shelves(shown).map(([group, mine]) => {
      return `<h3 class="pr-sup">${esc(group)}</h3>` + mine.map(x => { const it = list[x.p.id];
        return `<div class="pr-item${it ? ' on' : ''}" data-id="${x.p.id}"><button class="pr-pick" aria-pressed="${!!it}">${picture(ctx.data, x.p, x.cat.name_it)}<span><b>${esc(x.p.name_it)}</b><small>${esc(x.sup.name)}${x.left == null ? '' : ` · <span class="pr-left${x.low ? ' low' : ''}">${x.left ? L(`you have ${x.left}`, `ne hai ${x.left}`) : L('finished', 'finito')}</span>`}</small></span><i>${it ? '✓' : '+'}</i></button>${it ? `<div class="pr-qty">
          <button data-step="-1" aria-label="${L('Less', 'Meno')}">−</button><input inputmode="decimal" value="${fmt(it.n)}" aria-label="${L('Quantity', 'Quantità')}"><button data-step="1" aria-label="${L('More', 'Più')}">+</button>
          <select aria-label="${L('Unit', 'Unità')}"><option value="">${L('no unit', 'senza unità')}</option>${Object.entries(IT).map(([k, v]) => `<option value="${k}" ${k === it.u ? 'selected' : ''}>${v[1]}</option>`).join('')}</select></div>` : ''}${x.scorta || !ctx.data.counts ? '' : `<button class="pr-count${x.low ? ' low' : ''}">${x.count
          ? `${L('you have', 'ne hai')} ${fmt(Number(x.count.quantity))} ${esc(x.count.unit)} · ${String(x.count.counted_on).slice(8, 10)}/${String(x.count.counted_on).slice(5, 7)} ✎`
          : `${L('count', 'conta')} ✎`}</button>`}</div>`; }).join('');
    }).join('') || `<p class="hint">${L('No product matches.', 'Nessun prodotto corrisponde.')}</p>`;
    const n = Object.keys(list).length;
    $('#ogo', body).textContent = n ? `${L('Write the messages', 'Scrivi i messaggi')} (${n})` : L('Your list is empty', 'La lista è vuota');
    $('#ogo', body).disabled = !n;
    $$('.pr-item', body).forEach(el => {
      const id = el.dataset.id, x = all.find(y => y.p.id === id);
      const set = () => { keep(list); draw(); };
      const cb = $('.pr-count', el);
      if (cb) cb.onclick = async () => {
        const v = prompt(`${x.p.name_it}\n${L('How many do you have? Empty = not counted', 'Quanti ne hai? Vuoto = non contato')}`, x.count ? fmt(Number(x.count.quantity)) : '');
        if (v == null) return;
        const n = Number(v.trim().replace(',', '.'));
        if (v.trim() && !(n >= 0 && n < 100000)) return toast(L('Check the quantity', 'Controlla la quantità'));
        try {
          if (v.trim()) await api.saveCount(id, { quantity: n, unit: x.count?.unit || '', counted_on: romeNow().date }, !!x.count);
          else if (x.count) await api.removeCount(id);
          await ctx.refresh();
        } catch (e) { toast(e.message, null, null, 5000); }
      };
      $('.pr-pick', el).onclick = () => { if (list[id]) delete list[id]; else list[id] = first(x); set(); };
      $$('[data-step]', el).forEach(b => { b.onclick = () => { const n = Math.round((list[id].n + Number(b.dataset.step)) * 100) / 100; if (n > 0) list[id].n = n; else delete list[id]; set(); }; });
      const i = $('input', el); if (i) i.onchange = () => { const v = Number(i.value.replace(',', '.')); if (v > 0 && v < 100000) list[id].n = v; else toast(L('Check the quantity', 'Controlla la quantità')); set(); };
      const u = $('select', el); if (u) u.onchange = () => { list[id].u = u.value; set(); };
    });
  };
  // counted in Scorte but not a product here: said, never dropped silently
  const other = (ctx.data.stock?.items || []).filter(s => !all.some(x => x.sup && SCORTE[s.id]?.includes(x.p.name_it)));
  if (other.length) $('#oother', body).innerHTML = `<h3 class="pr-sup">${L('Also in the stock count', 'Anche in scorta')}</h3><p class="hint">${other.map(s => `${esc(s.name)}: ${s.left}${s.left <= ctx.data.stock.alert ? ' ⚠️' : ''}`).join('<br>')}</p>`;
  $('#oq', body).oninput = e => { q = e.target.value; draw(); };
  $('#odep', body).onchange = e => { dep = e.target.value; draw(); };
  $('#ogo', body).onclick = () => { view = 'messages'; orderScreen(body, ctx); scrollTo(0, 0); };
  draw();
}

function messages(body, ctx, all, list) {
  const now = romeNow();
  const groups = ctx.data.suppliers.map(sup => ({ sup, items: all.filter(x => list[x.p.id] && x.sup.id === sup.id) })).filter(g => g.items.length);
  // every message asks for tomorrow, with the date
  const tomorrow = new Date(Date.parse(now.date + 'T12:00:00Z') + 864e5).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const text = g => `Buongiorno,\nvorrei fare un ordine per Hotel Concordia per domani, ${tomorrow}:\n\n${g.items.map(x => `- ${x.p.name_it}: ${amount(list[x.p.id].n, list[x.p.id].u)}`).join('\n')}\n\nGrazie!`;
  body.innerHTML = `<button class="btn block" id="mback">‹ ${L('Change the list', 'Modifica la lista')}</button>
    ${groups.map((g, i) => {
      const s = g.sup, c = ctx.data.contacts.find(x => x.supplier_id === s.id), missing = (s.min_items || 1) - g.items.length;
      const warn = [];
      if (missing > 0) warn.push(L(`Minimum ${s.min_items} products: you have ${g.items.length}, add ${missing} more.`, `Minimo ${s.min_items} prodotti: ne hai ${g.items.length}, aggiungine ${missing}.`));
      if (now.weekday === 7) warn.push(L('Today is Sunday: no regular orders.', 'Oggi è domenica: niente ordini.'));
      else if (now.time > String(s.order_deadline).slice(0, 5)) warn.push(L(`It is after ${String(s.order_deadline).slice(0, 5)}: ask when they can deliver.`, `Sono passate le ${String(s.order_deadline).slice(0, 5)}: chiedi quando possono consegnare.`));
      if (!s.ordering_enabled) warn.push(L('Ordering is off for this supplier (see Suppliers).', 'Gli ordini sono disattivati per questo fornitore (vedi Fornitori).'));
      return `<div class="panel pr-msg" data-i="${i}"><h3>${esc(s.name)} · ${g.items.length}</h3>${warn.map(w => `<p class="pr-warn" role="alert">⚠️ ${esc(w)}</p>`).join('')}
        <textarea rows="${g.items.length + 9}" aria-label="${L('Message for', 'Messaggio per')} ${esc(s.name)}">${esc(text(g))}</textarea>
        <button class="btn primary block" data-copy>${L('Copy message', 'Copia messaggio')}</button><div data-box></div>
        ${c?.whatsapp ? `<button class="btn block" data-wa="${esc(c.whatsapp.replace(/\D/g, ''))}">${L('Open WhatsApp', 'Apri WhatsApp')}</button>` : ''}
        ${c?.email ? `<button class="btn block" data-mail="${esc(c.email)}">${L('Open email', 'Apri email')}</button>` : ''}</div>`;
    }).join('')}
    <button class="linkbtn" id="mclear">${L('Empty the list (after you have sent them)', 'Svuota la lista (dopo averli inviati)')}</button>`;
  $('#mback', body).onclick = () => { view = 'list'; orderScreen(body, ctx); };
  $$('.pr-msg', body).forEach(el => {
    const msg = () => $('textarea', el).value;
    $('[data-copy]', el).onclick = async () => { if (await copyText(msg(), $('[data-box]', el))) toast(L('Copied. Paste it to the supplier.', 'Copiato. Incollalo al fornitore.')); };
    const wa = $('[data-wa]', el); if (wa) wa.onclick = () => { open(`https://wa.me/${wa.dataset.wa}?text=${encodeURIComponent(msg())}`, '_blank', 'noopener'); };
    const m = $('[data-mail]', el); if (m) m.onclick = () => { location.href = `mailto:${m.dataset.mail}?subject=${encodeURIComponent('Ordine Hotel Concordia')}&body=${encodeURIComponent(msg())}`; };
  });
  armed($('#mclear', body), L('Tap again to empty', 'Tocca ancora per svuotare'), () => { keep({}); view = 'list'; orderScreen(body, ctx); });
}
