// "Shot qualsiasi": the waiter taps it, writes which shot, € 8 each. Browser test in the demo app.
// Needs a dish named "Shot qualsiasi" (demo: insert into menu_items(id,section,name_it,name_en,price,sort) values ('shot-qualsiasi','liquori','Shot qualsiasi','Any shot',8,99);)
// node demo/shot_qualsiasi_e2e.test.cjs <folder for screenshots>
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2];
const A = 'http://localhost:5199/';
const sql = q => execSync(`psql -h /var/tmp/demopg -p 55432 -U postgres -d demo -tAc "${q}"`).toString().trim();
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '  ✓' : '  ✗', m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (opts = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, ...opts }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); return { c, p }; };
  const today = sql("select (now() at time zone 'Europe/Rome')::date");
  const free = sql('select min(n) from generate_series(1,30) n where not exists (select 1 from open_tables t where t.table_no = n and t.data->\'items\' <> \'{}\'::jsonb)');
  const n0 = +sql(`select count(*) from orders where day='${today}' and status='closed'`);

  console.log('WAITER: SHOT QUALSIASI');
  const w = await mk(devices['iPhone 13']); const p = w.p;
  await p.goto(A); await p.fill('#lp', 'demo'); await p.click('button[type=submit]'); await p.click('.wpick:has-text("Sara")'); for (const k of '1234') await p.click(`.keys [data-k="${k}"]`);
  await sleep(1500);
  await p.click('#tableBtn'); await p.waitForSelector(`.tg[data-t="${free}"]`); await p.click(`.tg[data-t="${free}"]`); await sleep(500);
  const card = p.locator('.cell[data-id="shot-qualsiasi"] .card');
  ok(/8,00/.test(await p.locator('.cell[data-id="shot-qualsiasi"]').innerText()), 'the dish is on the menu at € 8,00');
  await card.scrollIntoViewIfNeeded(); await card.click();
  await p.waitForSelector('#customSheet:not([hidden]) #cdName');
  ok(/Quale shot|Which shot/i.test(await p.innerText('#customSheet')), 'tapping it opens "Which shot?"');
  await sleep(400); await p.screenshot({ path: OUT + '/shot_form.png' });
  await p.click('#customSheet #cdSave'); await sleep(300);
  ok(await p.$eval('#customSheet', x => !x.hidden) && await p.$eval('#cdName', x => x.classList.contains('need')), 'empty name is refused (must write which shot)');
  await p.click('#customSheet [data-shot="Jägermeister"]'); await p.click('#customSheet #cdSave'); await sleep(500);
  await card.click(); await p.waitForSelector('#customSheet:not([hidden]) #cdName');
  await p.fill('#cdName', 'Tequila'); await p.fill('#cdPrep', 'con sale e limone'); await p.click('#customSheet #cdSave'); await sleep(500);
  await card.click(); await p.waitForSelector('#customSheet:not([hidden]) #cdName');
  await p.fill('#cdName', 'Sambuca'); await p.click('#customSheet #cdSave'); await sleep(500);
  ok((await p.locator('.cell[data-id="shot-qualsiasi"]').innerText()).includes('3'), 'the menu card shows 3 shots');
  // "−" on a line in the order removes that shot (Sambuca)
  if (!(await p.$('#orderSheet:not([hidden])'))) await p.click('#barBtn'); await p.waitForSelector('#orderSheet:not([hidden]) #closeBtn'); await sleep(500);
  await p.locator('#orderSheet .line.custom:has-text("Sambuca") [data-d="-1"]').click(); await sleep(500);


  if (!(await p.$('#orderSheet:not([hidden])'))) await p.click('#barBtn');
  await p.waitForSelector('#orderSheet:not([hidden]) #closeBtn'); await sleep(600);
  const lines = await p.$$eval('#orderSheet .line.custom', x => x.map(y => y.querySelector('.t').innerText.replace(/\s+/g, ' ')));
  ok(lines.length === 2 && /Jägermeister/.test(lines.join()) && /Tequila/.test(lines.join()) && !/Sambuca/.test(lines.join()), 'order: 2 separate shot lines: ' + lines.join(' | '));
  ok(/16,00/.test(await p.innerText('#orderSheet .total')), 'total € 16,00 (2 × € 8)');
  await p.screenshot({ path: OUT + '/shot_order.png' });
  // change the first one: Jägermeister -> Vodka
  await p.locator('#orderSheet .line.custom:has-text("Jägermeister") [data-edit]').click();
  await p.waitForSelector('#customSheet:not([hidden]) #cdName');
  ok(await p.inputValue('#cdName') === 'Jägermeister', 'Change opens the form with the shot already written');
  await p.fill('#cdName', 'Vodka'); await p.click('#customSheet #cdSave'); await sleep(600);
  if (!(await p.$('#orderSheet:not([hidden])'))) await p.click('#barBtn'); await p.waitForSelector('#orderSheet:not([hidden]) #closeBtn'); await sleep(500);
  ok(/Vodka/.test(await p.innerText('#orderSheet')) && !/Jägermeister/.test(await p.innerText('#orderSheet')), 'changed to Vodka');
  await p.click('#orderSheet [data-cov="1"]'); await sleep(500);
  await p.click('#orderSheet #closeBtn');
  for (let i = 0; i < 40 && +sql(`select count(*) from orders where day='${today}' and status='closed'`) === n0; i++) await sleep(250);
  const saved = sql(`select string_agg(name||' x'||qty||' '||price||' '||note, ' | ' order by pos) from order_lines where order_id=(select max(id) from orders) and item_id like 'shot-qualsiasi%'`);
  ok(/«Vodka».*|«Tequila»/.test(saved) && (saved.match(/ 8\.00 /g) || []).length === 2, 'saved: ' + saved);
  ok(sql(`select total from orders where id=(select max(id) from orders)`) === (16 + Number(sql("select coalesce((select value::numeric from settings where key='cover_fee'),0)"))).toFixed(2), 'order total = 2 shots € 16 + table service for 1 guest');

  console.log('RECEPTION SEES WHICH SHOT');
  const r = await mk(); await r.p.goto(A); await r.p.click('[data-k="reception"]'); await r.p.fill('#le', 'reception@demo.app'); await r.p.fill('#lp', 'demo'); await r.p.click('button[type=submit]'); await sleep(3000);
  const rt = await r.p.evaluate(() => document.body.innerText);
  ok(/Vodka/.test(rt) && /Tequila/.test(rt), 'reception shows Vodka and Tequila');

  console.log('COCKTAIL SU MISURA UNCHANGED');
  await p.click('#tableBtn'); await p.waitForSelector(`.tg[data-t="${free}"]`); await p.click(`.tg[data-t="${free}"]`); await sleep(500);
  const cc = p.locator('.cell[data-id="cocktail-misura"] .card'); await cc.scrollIntoViewIfNeeded(); await cc.click();
  await p.waitForSelector('#customSheet:not([hidden]) #cdIng');
  ok(!!(await p.$('#customSheet #cdIng')) && !(await p.$('#customSheet [data-shot]')), 'Cocktail su misura still opens the recipe form (ingredients)');

  console.log(`\n${pass} passed, ${fail} failed · page errors: ${errs.length ? errs.join(' | ') : 'none'}`);
  await b.close();
})();
