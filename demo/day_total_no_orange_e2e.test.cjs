// 1) Stock: no orange "almost finished" any more (green until finished, then red).
// 2) Reception: "Totale preconti" button adds up the orders of the day (today, or the day open in Storico). Read only.
// node demo/day_total_no_orange_e2e.test.cjs <folder for screenshots>
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2];
const A = 'http://localhost:5199/';
const sql = q => execSync(`psql -h /var/tmp/demopg -p 55432 -U postgres -d demo -tAc "${q}"`).toString().trim();
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '  ✓' : '  ✗', m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = s => Number(String(s).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));

(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (opts = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); await p.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; }); return { c, p }; };
  const today = sql("select (now() at time zone 'Europe/Rome')::date");

  console.log('STOCK: NO ORANGE');
  const w = await mk(devices['iPhone 13']); const p = w.p;
  await p.goto(A); await p.fill('#lp', 'demo'); await p.click('button[type=submit]'); await p.click('.wpick:has-text("Sara")'); for (const k of '1234') await p.click(`.keys [data-k="${k}"]`);
  await sleep(1500);
  await p.click('#stockBtn'); await p.waitForSelector('#stockSheet:not([hidden]) .srow');
  const sheetTxt = await p.innerText('#stockSheet');
  ok(!(await p.$('#stockSheet .legend .stk.warn')) && !(await p.$('#stockSheet [data-alert]')), 'stock sheet: no orange legend and no "orange when" setting');
  // set the first counted dish to 1 portion: green, not orange
  const first = await p.$eval('#stockSheet [data-s]', x => x.dataset.s);
  const left = () => p.$eval(`#stockSheet .stype[data-type="${first}"]`, x => x.textContent.trim());
  for (let i = 0; i < 60 && (await left()) !== '1'; i++) { const v = await left(); await p.click(`#stockSheet [data-s="${first}"][data-d="${v === '—' || +v < 1 ? 1 : -1}"]`); await sleep(60); }
  await sleep(500);
  ok(await p.$eval(`#stockSheet .stype[data-type="${first}"]`, x => x.closest('.srow').querySelector('.stk').className) === 'stk ok', `${first}: 1 left = green ("ok")`);
  await p.click(`#stockSheet [data-s="${first}"][data-d="-1"]`); await sleep(500);
  ok(await p.$eval(`#stockSheet .stype[data-type="${first}"]`, x => x.closest('.srow').querySelector('.stk').className) === 'stk out', `${first}: 0 left = red ("finished")`);
  await p.screenshot({ path: OUT + '/stock_no_orange.png' });
  await p.click(`#stockSheet [data-s="${first}"][data-d="1"]`); await p.click(`#stockSheet [data-s="${first}"][data-d="1"]`); await sleep(400);
  await p.click('#stockSheet [data-close]'); await sleep(400);
  ok((await p.$$('.cell .stk.warn')).length === 0, 'menu: no dish shows orange');

  console.log('RECEPTION: TOTALE PRECONTI (today)');
  const r = await mk(); const q = r.p;
  await q.goto(A); await q.click('[data-k="reception"]'); await q.fill('#le', 'reception@demo.app'); await q.fill('#lp', 'demo'); await q.click('button[type=submit]');
  await q.waitForSelector('#rcpTot'); await sleep(2500);
  const dbTot = +sql(`select coalesce(sum(total),0) from orders where day='${today}' and status='closed'`), dbN = +sql(`select count(*) from orders where day='${today}' and status='closed'`);
  const dbCh = +sql(`select coalesce(sum(o.total),0) from orders o where o.charged_at is not null and o.day='${today}' and o.status='closed'`);
  await q.click('#rcpTot'); await q.waitForSelector('#rcpTotSheet:not([hidden]) .daytot'); await sleep(500);
  const big = num(await q.innerText('#rcpTotSheet .kpi.main b'));
  ok(Math.abs(big - dbTot) < 0.005, `total of the day € ${big.toFixed(2)} = database € ${dbTot.toFixed(2)} (${dbN} orders)`);
  ok(new RegExp(`${dbN}`).test(await q.innerText('#rcpTotSheet .kpi.main small')), 'shows how many pre-bills');
  const rows = await q.$$eval('#rcpTotSheet .tot-row', x => x.map(y => [y.className, y.querySelector('span').innerText, y.querySelector('b').innerText]));
  const v = i => num(rows[i][2]);
  ok(Math.abs(v(0) + v(1) - big) < 0.005 && Math.abs(v(0) - dbCh) < 0.005, `charged € ${v(0)} + to charge € ${v(1)} = total`);
  const main = rows.filter(x => !/sub/.test(x[0])).slice(2).reduce((a, x) => a + num(x[2]), 0);
  ok(Math.abs(main - big) < 0.005, `dishes & drinks + table service + room service = total (€ ${main.toFixed(2)})`);
  await q.screenshot({ path: OUT + '/reception_day_total.png' });
  await q.click('#dtPrint'); await sleep(300);
  ok(await q.evaluate(() => window.__printed === 1 && /TOTALE GIORNO/.test(document.getElementById('printArea')?.innerText || '')), 'Stampa prints a summary "TOTALE GIORNO"');
  await q.evaluate(() => dispatchEvent(new Event('afterprint'))); await sleep(200);
  await q.click('#rcpTotSheet [data-close]'); await sleep(400);
  ok((await q.$$('#rcpTabs [data-rtab]')).length === 3 && !!(await q.$('#recvList')), 'reception tabs and list still there');
  ok(+sql(`select count(*) from orders where day='${today}' and status='closed'`) === dbN && Math.abs(+sql(`select coalesce(sum(o.total),0) from orders o where o.charged_at is not null and o.day='${today}' and o.status='closed'`) - dbCh) < 0.005, 'nothing changed in the database');

  console.log('RECEPTION: TOTALE PRECONTI (a day in Storico)');
  await q.click('#rcpTabs [data-rtab="hist"]'); await sleep(2500);
  const hd = await q.evaluate(() => document.querySelector('#rcpTabs') && document.querySelector('#dPick')?.value);
  await q.click('#rcpTot'); await q.waitForSelector('#rcpTotSheet:not([hidden]) .daytot'); await sleep(500);
  const hTot = num(await q.innerText('#rcpTotSheet .kpi.main b')), hDb = +sql(`select coalesce(sum(total),0) from orders where day='${hd}' and status='closed'`);
  ok(Math.abs(hTot - hDb) < 0.005, `Storico ${hd}: € ${hTot.toFixed(2)} = database € ${hDb.toFixed(2)}`);
  await q.screenshot({ path: OUT + '/reception_day_total_hist.png' });

  console.log(`\n${pass} passed, ${fail} failed · page errors: ${errs.length ? errs.join(' | ') : 'none'}`);
  await b.close();
})();
