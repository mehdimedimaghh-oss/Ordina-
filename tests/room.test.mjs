// Room orders from the QR menu: guest phone → waiter alarm → confirm → reception.
// Needs: the app built WITH the test database (so dist/rooftop/config.js is written) and running (APP_URL),
// DB_URL, SUPABASE_URL, SUPABASE_ANON_KEY, and the test users of tests/db.test.mjs.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const APP = process.env.APP_URL || 'http://localhost:4173';
const { DB_URL, SUPABASE_URL, SUPABASE_ANON_KEY: ANON } = process.env;
const sql = q => execFileSync('psql', [DB_URL, '-tAc', q]).toString().trim();
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) { passes++; console.log('  ✓', m); } else { fails++; console.log('  ✗', m); } };
const until = async (fn, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await fn()) return true; } catch { /* retry */ } await new Promise(r => setTimeout(r, 200)); } return false; };
const rpc = async (fn, body, key = ANON) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => null); return { status: r.status, j };
};
const ALWAYS = `update settings set value='{"from":"00:00","to":"23:59:59"}' where key='room_hours'`;
const NEVER = `update settings set value='{"from":"03:00","to":"03:00:01"}' where key='room_hours'`;

sql(`delete from room_requests; delete from orders where source='room'; delete from stock where item_id in ('carbonara','tiramisu')`);
sql(ALWAYS);
const LIVE = on => sql(`update settings set value='${on}' where key='room_orders_live'`);

console.log('0. Switched OFF (as installed): guests do not see it, the secret test link works');
{
  ok(sql(`select value::text from settings where key='room_orders_live'`) === 'false', 'installed switched OFF');
  ok((await rpc('guest_order', { p: { room: '401', client: 'Test', items: [{ id: 'tiramisu', qty: 1 }] } })).j?.message === 'off', 'OFF: a normal order is refused');
  sql(NEVER);
  const tst = await rpc('guest_order', { p: { test: true, room: '401', client: 'Test', items: [{ id: 'tiramisu', qty: 1 }] } });
  ok(tst.status === 200, 'OFF and outside the hours: a TEST order works');
  ok(sql(`select test from room_requests`) === 't', 'saved as a test');
  sql(ALWAYS); sql(`delete from room_requests`);
  const b0 = await chromium.launch(), pg = await (await b0.newContext({ ...devices['iPhone 13'] })).newPage();
  await pg.goto(APP + '/rooftop/?room=401'); await pg.waitForTimeout(2500);
  ok(!(await pg.isVisible('.ro-cta')), 'OFF: guests see no button on the QR menu');
  await pg.goto(APP + '/rooftop/?room=401&prova=1');
  ok(await until(() => pg.isVisible('.ro-cta')), 'OFF: the secret test link (&prova=1) shows the button');
  ok((await pg.textContent('.ro-cta')).includes('🧪'), 'test button is marked 🧪');
  await b0.close();
}
LIVE(true);

console.log('1. Database rules (no login)');
{
  const m = await rpc('guest_menu');
  ok(m.status === 200 && m.j.open === true && m.j.items.length > 20, 'guest sees the menu with prices, open now');
  ok(Number(m.j.roomFee) === 10, 'room service fee € 10 from the settings');
  ok(!m.j.items.some(i => /su misura/i.test(i.it)), 'custom drinks (need a recipe) are not offered');
  const fake = await rpc('guest_order', { p: { room: '310', client: 'Test', items: [{ id: 'carbonara', qty: 1, p: 0.01 }] } });
  ok(fake.status === 200 && Number(fake.j.total) === 23, 'price comes from the menu, not the phone (13 + 10 = € 23)');
  const second = await rpc('guest_order', { p: { room: '310', client: 'Test', items: [{ id: 'tiramisu', qty: 1 }] } });
  ok(second.status === 200, 'a second order from the same room is accepted');
  const third = await rpc('guest_order', { p: { room: '310', client: 'Test', items: [{ id: 'tiramisu', qty: 1 }] } });
  ok(third.status >= 400 && third.j?.message === 'wait', 'a third waiting order from the same room is refused (anti-prank)');
  ok((await rpc('guest_order', { p: { room: '', client: 'Test', items: [{ id: 'tiramisu', qty: 1 }] } })).j?.message === 'bad_room', 'room number required');
  ok((await rpc('guest_order', { p: { room: '311', client: 'X', items: [{ id: 'tiramisu', qty: 1 }] } })).j?.message === 'bad_name', 'name required');
  ok((await rpc('guest_order', { p: { room: '311', client: 'Test', items: [{ id: 'tiramisu', qty: 99 }] } })).j?.message === 'bad_qty', 'silly quantities refused');
  ok((await rpc('guest_order', { p: { room: '311', client: 'Test', items: [{ id: 'nope', qty: 1 }] } })).j?.message === 'gone', 'unknown dish refused');
  sql(`insert into stock(item_id, remaining) values ('carbonara', 0) on conflict (item_id) do update set remaining = 0`);
  ok(String((await rpc('guest_order', { p: { room: '311', client: 'Test', items: [{ id: 'carbonara', qty: 1 }] } })).j?.message).startsWith('sold_out'), 'sold-out dish refused');
  sql(`delete from stock where item_id = 'carbonara'`);
  const sel = await fetch(`${SUPABASE_URL}/rest/v1/room_requests?select=*`, { headers: { apikey: ANON, Authorization: 'Bearer ' + ANON } });
  const rows = await sel.json().catch(() => null);
  ok(sel.status >= 400 || (Array.isArray(rows) && rows.length === 0), 'a stranger cannot read the room orders');
  const uid = fake.j.uid;
  ok((await rpc('room_request_confirm', { p_id: 1 })).status >= 400, 'a stranger cannot confirm an order');
  ok((await rpc('guest_order_status', { p_uid: uid })).j?.status === 'new', 'guest can read only the answer to their own order (with its code)');
  sql(NEVER);
  ok((await rpc('guest_order', { p: { room: '312', client: 'Test', items: [{ id: 'tiramisu', qty: 1 }] } })).j?.message === 'closed', 'outside the hours: refused by the database');
  ok((await rpc('guest_menu')).j.open === false, 'outside the hours: menu says closed');
  sql(ALWAYS);
  sql(`delete from room_requests`);
}

const browser = await chromium.launch();
const errors = [];
async function device(opts) {
  const ctx = await browser.newContext(opts); const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); return { ctx, p };
}

console.log('2. Guest orders from the phone');
const guest = await device({ ...devices['iPhone 13'], locale: 'en-GB' });
await guest.p.goto(APP + '/rooftop/?room=204');
await guest.p.evaluate(() => { localStorage.setItem('tz-lang', 'en'); });
await guest.p.reload();
ok(await until(() => guest.p.isVisible('.ro-cta:not(.closed)')), 'the "Order to your room" button is on the menu');
ok((await guest.p.textContent('.ro-cta')).includes('Order to your room'), 'button text in English');
await guest.p.click('.ro-cta');
ok(await until(() => guest.p.isVisible('.ro-sheet .ro-it')), 'the in-room menu opens with dishes');
await guest.p.click('.ro-it:has-text("Spaghetti alla carbonara") .ro-add');
await guest.p.click('.ro-it:has-text("Spaghetti alla carbonara") [data-d="1"]');
await guest.p.click('.ro-it:has-text("Tiramisù") .ro-add');
ok((await guest.p.textContent('.ro-go')).includes('44,50'), 'bottom bar: 2 carbonara + tiramisù + room service = € 44,50');
await guest.p.click('.ro-go');
const cartTxt = await guest.p.textContent('.ro-sheet');
ok(cartTxt.includes('Room service') && cartTxt.includes('10,00') && cartTxt.includes('44,50'), 'cart shows subtotal, room service € 10 and total');
ok(/charged to your room/i.test(cartTxt) && /check-out/i.test(cartTxt), 'N.B.: everything charged to the room, pay at check-out');
ok((await guest.p.inputValue('#roRoom')) === '204', 'room number filled in from the QR code');
ok(!(await guest.p.isVisible('#roPhone')), 'no phone field');
ok(/by mistake/i.test(cartTxt) && /call reception immediately/i.test(cartTxt) && !/joke/i.test(cartTxt), 'warning: sent by mistake → call reception immediately or it is charged');
await guest.p.click('[data-a="send"]');
ok(await until(async () => (await guest.p.textContent('.ro-err')).includes('Dependance')), 'building not chosen → asks for it');
await guest.p.click('[data-bld="HCO"]');
ok((await guest.p.getAttribute('[data-bld="HCO"]', 'aria-checked')) === 'true', 'building chosen with one tap');
await guest.p.click('[data-a="send"]');
ok(await until(async () => (await guest.p.textContent('.ro-err')).includes('tick the box')), 'not ticked "I really want to order" → not sent');
ok(sql(`select count(*) from room_requests`) === '0', 'nothing sent before the tick');
await guest.p.fill('#roName', 'Rossi');
await guest.p.fill('.ro-ni[data-note="carbonara"]', 'no pepper');
await guest.p.check('#roAgree');
await guest.p.click('[data-a="send"]');
ok(await until(() => guest.p.isVisible('.ro-state.new')), 'guest sees "Order sent · waiting for confirmation"');
ok(sql(`select room_no||'|'||client||'|'||total||'|'||status from room_requests`) === '204|Rossi|44.50|new', 'request saved: room 204, Rossi, € 44,50');

console.log('3. Waiter tablet rings');
const tab = await device({ viewport: { width: 1180, height: 820 } });
await tab.p.goto(APP);
await tab.p.fill('#lp', 'staff-pass-123'); await tab.p.click('button[type=submit]');
ok(await until(() => tab.p.isVisible('.rqcard')), 'the alarm rings already on the PIN screen');
ok(await tab.p.isVisible('[data-rq="pin"]'), 'no waiter logged in → button "Enter your PIN to confirm"');
await tab.p.click('[data-rq="pin"]');
await tab.p.waitForSelector('.wpick');
await tab.p.click('.wpick:has-text("Mehdi")');
for (const k of '0000') await tab.p.click(`.keys [data-k="${k}"]`);
ok(await until(() => tab.p.isVisible('.rqcard')), 'after the PIN the room-order card comes back');
const card = await tab.p.textContent('.rqcard');
ok(/204/.test(card) && card.includes('Hotel Concordia') && card.includes('Rossi'), 'card shows room 204, Hotel Concordia and the name');
{ const b = await tab.p.locator('.rqcard').boundingBox(); ok(b.width <= 420 && b.height < 820, `card is a small box in the corner (${Math.round(b.width)}×${Math.round(b.height)}), not the whole screen`); }
ok(card.includes('2×') && /carbonara/i.test(card) && card.includes('no pepper') && card.includes('44,50'), 'card shows dishes, the note and the total € 44,50');
ok(/check-out/i.test(card), 'card says: charged to the room, pay at check-out');
await tab.p.click('[data-rq="hide"]');
ok(await until(() => tab.p.isVisible('#rqBadge')), 'hidden → a red bell button stays on screen');
await tab.p.click('#rqBadge', { force: true });   // (it pulses: the robot waits for still buttons)
ok(await until(() => tab.p.isVisible('.rqcard')), 'tap the bell → the card comes back');
await tab.p.click('[data-rq="yes"]');
ok(await until(() => tab.p.isVisible('[data-eta="20"]')), 'Confirm → the waiter chooses the arrival time');
await tab.p.click('[data-eta="20"]');
ok(await until(async () => !(await tab.p.isVisible('.rqcard'))), 'time chosen → confirmed, card closes');

console.log('4. Order saved for reception');
ok(await until(() => sql(`select table_no||'|'||room_no||'|'||client||'|'||room_service||'|'||total||'|'||source||'|'||waiter_name from orders where source='room'`) === '0|204|Rossi|true|44.50|room|Mehdi'),
  'order saved: room 204, Rossi, room service, € 44,50, by Mehdi');
ok(sql(`select string_agg(qty||'x '||item_id||coalesce(nullif(' ('||note||')',' ()'),''), ', ' order by pos) from order_lines where order_id=(select id from orders where source='room')`) === '2x carbonara (no pepper), 1x tiramisu', 'dishes and note saved');
ok(sql(`select day = rome_today() from orders where source='room'`) === 't', 'saved on today\'s date');
ok(sql(`select status from room_requests`) === 'confirmed', 'request marked confirmed');
ok(sql(`select eta_min from room_requests`) === '20', 'arrival time saved: 20 min');
ok(await until(() => guest.p.isVisible('.ro-trk'), 15000), 'guest phone shows the live tracker');
{ const tk = await guest.p.textContent('.ro-trk');
  const exp = sql(`select to_char((decided_at + interval '20 min') at time zone 'Europe/Rome', 'HH24:MI') from room_requests`);
  ok(tk.includes('Estimated arrival') && tk.includes(exp), `tracker: estimated arrival around ${exp}`);
  ok(/in about (19|20) min/.test(tk), 'tracker: "in about 20 min"');
  ok((await guest.p.getAttribute('.ro-steps li.on', 'class')) === 'on' && (await guest.p.textContent('.ro-steps li.on')).includes('In the kitchen'), 'step now: In the kitchen');
  ok(await guest.p.evaluate(() => getComputedStyle(document.querySelector('.ro-cloche .cl')).animationName !== 'none'), 'the animation is looping');
  ok((await guest.p.textContent('.ro-cta')).includes('Estimated arrival'), 'the menu button shows the arrival time too'); }
// the guest switches to French: the tracker speaks French
await guest.p.evaluate(() => { document.documentElement.lang = 'fr'; });
ok(await until(async () => (await guest.p.textContent('.ro-trk')).includes('Arrivée prévue')), 'tracker in French');
await guest.p.evaluate(() => { document.documentElement.lang = 'en'; });

const rec = await device({ viewport: { width: 1280, height: 900 } });
await rec.p.goto(APP);
await rec.p.click('.seg [data-k="reception"]');
await rec.p.fill('#le', 'reception@test.local'); await rec.p.fill('#lp', 'reception-pass-123'); await rec.p.click('button[type=submit]');
ok(await until(async () => (await rec.p.textContent('body')).includes('Rossi')), 'reception sees the room order');
const rtxt = await rec.p.textContent('body');
ok(/(Room|Camera) HCO 204/.test(rtxt) && rtxt.includes('44,50'), 'reception card: Room HCO 204 · € 44,50');

console.log('5. Decline');
await guest.p.click('[data-a="again"]');
await guest.p.click('.ro-it:has-text("Tiramisù") .ro-add');
await guest.p.click('.ro-go'); await guest.p.fill('#roName', ''); await guest.p.check('#roAgree'); await guest.p.click('[data-a="send"]');
ok(await until(() => guest.p.isVisible('.ro-state.new')), 'second order sent without a name (name is optional)');
ok(sql(`select client from room_requests where status='new'`) === 'Guest', 'no name → saved as "Guest"');
ok(await until(() => tab.p.isVisible('.rqcard')), 'tablet rings again');
tab.p.once('dialog', d => d.accept('Sorry, tiramisù is finished.'));
await tab.p.click('[data-rq="no"]');
ok(await until(() => guest.p.isVisible('.ro-state.declined'), 15000), 'guest sees "We cannot prepare it"');
ok((await guest.p.textContent('.ro-state')).includes('tiramisù is finished'), 'guest reads the waiter\'s reason');
ok(sql(`select count(*) from orders where source='room'`) === '1', 'declined order is not charged');

console.log('6. Closed hours');
sql(NEVER);
const g2 = await device({ ...devices['iPhone 13'], locale: 'it-IT' });
await g2.p.goto(APP + '/rooftop/');
ok(await until(() => g2.p.isVisible('.ro-cta.closed')), 'before opening the button is locked');
ok((await g2.p.textContent('.ro-cta')).includes('La cucina apre alle 03:00 😊'), 'small text: "La cucina apre alle …" 😊');
await g2.p.click('.ro-cta', { force: true });
await g2.p.waitForTimeout(500);
ok(!(await g2.p.isVisible('.ro-sheet.in')), 'locked: tapping does not open the order');
sql(ALWAYS); await g2.p.evaluate(() => {}); 
await g2.p.reload();
ok(await until(() => g2.p.isVisible('.ro-cta:not(.closed)')), 'at opening time it unlocks by itself');

console.log('7. Languages');
for (const [l, word, sec] of [['fr', 'Commander en chambre', 'Premiers plats'], ['es', 'Pedir a la habitación', 'Primeros platos'], ['de', 'Aufs Zimmer bestellen', 'Erste Gänge'], ['ru', 'Заказ в номер', 'Первые блюда']]) {
  await g2.p.click('#lang'); await g2.p.click(`#langs [data-l="${l}"]`);
  ok(await until(async () => (await g2.p.textContent('.ro-cta')).includes(word)), `${l}: button "${word}"`);
  ok(await until(async () => (await g2.p.textContent('#menu')).includes(sec)), `${l}: menu section "${sec}"`);
}
ok((await g2.p.textContent('#foot')).includes('Глютен'), 'ru: allergens in Russian');
await g2.p.click('.ro-cta', { force: true }); await g2.p.waitForSelector('.ro-it');
ok((await g2.p.textContent('.ro-sheet')).includes('Спагетти карбонара') && (await g2.p.textContent('.ro-sheet')).includes('Spaghetti alla carbonara'), 'ru: Italian dish name + Russian line under it');
sql(`update settings set value='{"from":"17:00","to":"01:00"}' where key='room_hours'`);
LIVE(false);

ok(!errors.length, 'no errors in the pages' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
