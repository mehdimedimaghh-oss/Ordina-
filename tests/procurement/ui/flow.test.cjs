// Phone-sized browser test of sign-in and catalogue editing. Started by run-ui.sh.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('node:child_process');
const sql = q => execFileSync('psql', ['-X', process.env.TEST_DB, '-tAc', q]).toString().trim();
let passed = 0, failed = 0;
const ok = (c, m) => { c ? passed++ : failed++; console.log(c ? '  PASS' : '  FAIL', m); };

(async () => {
  const b = await chromium.launch();
  const open = async email => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, locale: 'it-IT' });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:5198/');
    await page.click('[data-k=owner]'); await page.fill('#le', email); await page.fill('#lp', 'x'); await page.click('#lf button[type=submit]');
    return { page, errors, ctx };
  };
  const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });

  console.log('Other logins');
  for (const who of ['owner@test.local', 'staff@test.local']) {
    const { page, ctx } = await open(who); await page.waitForTimeout(1500);
    ok(!/Acquisti|Purchasing/.test(await page.content()), `${who}: sees nothing about purchasing`);
    await page.goto('http://localhost:5198/#acquisti'); await page.waitForTimeout(800);
    ok(!(await page.$('#pBody, #pIn, #pGo')), `${who}: typing the address opens nothing`);
    await ctx.close();
  }
  { const { page, ctx } = await open('nobody@test.local'); await page.waitForTimeout(1500);
    ok(!(await page.$('#pBody, #pIn, #pGo')), 'a login without role and not listed stays out'); await ctx.close(); }

  console.log('Buyer');
  sql('delete from public.stock'); sql('create table kept as select * from procurement.stock_counts'); sql('delete from procurement.stock_counts');
  const { page, errors } = await open('buyer@test.local');
  await page.waitForSelector('.pr-item'); ok(!(await page.$('#pIn, #pGo')), 'password alone opens the Order screen');
  const heads = await page.locator('#olist h3').allTextContents();
  ok(heads.slice(0, 4).join('|') === 'Latte, yogurt e burro|Formaggi|Salumi e affettati|Succhi di frutta', 'similar food is grouped first, hidden meat is gone');
  const names = await page.locator('.pr-item b').allTextContents();
  ok(names.slice(0, 7).join('|') === 'Latte di avena 1 L|Latte di soia Barista 1 L|Latte intero|Latte intero UHT 1 L|Yogurt bianco|Yogurt misto|Burro', 'milk, yogurt and butter one under the other');
  ok(names.join('|').includes('Prosciutto cotto affettato|Prosciutto crudo affettato|Mortadella affettata'), 'cold cuts together');
  ok(names.join('|').includes('Succo ACE|Succo ananas|Succo arancia rossa'), 'the three juices together');
  for (const n of ['Ricotta', 'Mozzarelline (ovoline)', 'Donuts', 'Sciroppo d’acero'.replace('’', "'"), 'Caffè']) ok(names.includes(n), `${n} is on the list`);
  ok(!names.some(n => /^(Carne|Pollo|Pesce|Succhi di frutta)$/.test(n)) && (console.log('    N', names.length, await page.locator('.pr-item svg.pr-art').count()), names.length === 117), 'meat, chicken, fish and the old juice line are hidden');
  ok(await page.locator('.pr-item svg.pr-art').count() === 69, 'the photographed products have their own drawing');
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 390, height: 844 });
    const all = await page.$$eval('.pr-item', els => els.filter(e => e.querySelector('svg.pr-art')).map(e => e.querySelector('svg').outerHTML + '<p>' + e.querySelector('b').textContent + '</p>'));
    const sheet = await page.context().newPage();
    await sheet.setContent('<body style="margin:0;font:13px Arial;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px;text-align:center"><style>svg{width:100%;background:#f3f5f9;border-radius:10px}p{margin:4px 0}</style>' + all.map(x => '<div>' + x + '</div>').join(''));
    await sheet.screenshot({ path: `${process.env.SHOTS}/art.png`, fullPage: true }); await sheet.close();
  }
  const pick = n => page.click(`.pr-pick:has-text("${n}")`);
  await pick('Latte intero'); await pick('Coca-Cola Zero'); await pick('Fanta'); await shot(page, '6-list');
  const fanta = page.locator('.pr-item', { hasText: 'Fanta' });
  await fanta.locator('[data-step="-1"]').click();
  ok(!(await fanta.getAttribute('class')).includes('on') && (await page.locator('#ogo').textContent()).includes('(2)'), 'minus down to 0 takes the product off the list');
  await pick('Fanta');
  await page.click('#ogo'); await page.waitForSelector('.pr-msg'); await shot(page, '7-messages');
  const card = n => page.locator('.pr-msg', { has: page.locator('h3', { hasText: n }) });
  ok(/Minimo 3 prodotti: ne hai 2, aggiungine 1/.test(await card('GIOA').innerText()), 'two products: minimum warning');
  ok(!/Minimo/.test(await card('Latte Hotel').innerText()), 'milk supplier: no minimum warning');
  ok((await card('Latte Hotel').locator('textarea').inputValue()).includes('- Latte intero: 8 litri'), 'milk message uses the usual 8 litres');
  ok(!(await card('GIOA').locator('textarea').inputValue()).includes('Latte'), 'each supplier gets only its own products');
  const day = new Date(Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date()) + 'T12:00:00Z') + 864e5)
    .toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  for (const n of ['GIOA', 'Latte Hotel']) ok((await card(n).locator('textarea').inputValue()).includes(`per domani, ${day}:`), `${n}: message says tomorrow, ${day}`);
  await page.click('#mback'); await pick('Acqua minerale'); await page.click('#ogo');
  ok(!/Minimo/.test(await card('GIOA').innerText()), 'three products: warning gone');
  await page.reload(); await page.waitForSelector('.pr-item.on'); ok((await page.$$('.pr-item.on')).length === 4, 'the list is still there after closing the app');
  await page.click('[data-tab=today]'); await page.waitForSelector('.pr-todo'); await shot(page, '2-today');
  await page.click('[data-tab=products]'); await page.waitForSelector('.pr-row'); const all = await page.$$eval('.pr-row', r => r.length);
  ok(all === Number(sql('select count(*) from procurement.products')), `all products listed (${all})`);
  await page.fill('#pq', 'latte intero'); await shot(page, '3-products');
  await page.click('.pr-row'); await page.fill('#fPack', '6'); await page.selectOption('#fBuy', 'pack'); await page.fill('#fMin', '2,5');
  await shot(page, '4-product'); await page.click('#pf button.primary'); await page.waitForFunction(() => document.querySelector('#prSheet').hidden);
  ok(sql("select stock_per_purchase_unit || ' ' || purchase_unit from procurement.product_supplier_relationships r join procurement.products p on p.id = r.product_id where p.name_it = 'Latte intero'") === '6.000 pack', 'package size saved');
  ok(sql("select minimum_stock || ' ' || normal_quantity || ' ' || strategy from procurement.reorder_rules r join procurement.products p on p.id = r.product_id where p.name_it = 'Latte intero'") === '2.500 8.000 frequency', 'comma number saved, existing rule kept');
  await page.click('.pr-row'); await page.fill('#fPack', 'sei'); await page.click('#pf button.primary');
  ok(/numero/.test(await page.textContent('#fErr')), 'a wrong number is refused');
  await page.click('#prSheet [data-close]');
  await page.fill('#pq', 'latte intero'); await page.click('.pr-row');
  const jpg = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#d33'; g.fillRect(0, 0, 800, 600); return c.toDataURL('image/jpeg').split(',')[1]; });
  await page.setInputFiles('#fFile', { name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpg, 'base64') });
  await page.waitForSelector('#fPic img'); await shot(page, '8-photo');
  ok(sql('select count(*) from procurement.product_images') === '1' && Number(sql('select length(image) from procurement.product_images')) < 20000, 'photo saved, made small');
  await page.click('#prSheet [data-close]'); await page.click('[data-tab=order]'); await page.waitForSelector('.pr-item img'); await shot(page, '9-pictures');
  ok((await page.locator('.pr-item', { hasText: /Latte intero(?! UHT)/ }).locator('small').textContent()) === 'Latte Hotel', 'each product shows its supplier');
  ok((await page.$$('.pr-item .pr-pic')).length === (await page.$$('.pr-item')).length, 'every product has a picture or icon');
  await page.click('[data-tab=products]');
  await page.click('#padd'); await page.fill('#fName', 'Prodotto di prova');
  await page.selectOption('#fCat', sql("select id from procurement.categories where department_code = 'restaurant' limit 1"));
  const offered = await page.$$eval('#fSup option', o => o.map(x => x.textContent));
  ok(offered.sort().join('|') === 'Fornitore da scegliere|GIOA|Nessun fornitore', 'restaurant product: only the restaurant supplier is offered');
  await page.selectOption('#fSup', { label: 'GIOA' }); await page.click('#pf button.primary'); await page.waitForFunction(() => document.querySelector('#prSheet').hidden);
  ok(sql("select count(*) from procurement.product_supplier_relationships r join procurement.products p on p.id = r.product_id where p.name_it = 'Prodotto di prova'") === '1', 'new product saved with its supplier');
  await page.click('[data-tab=suppliers]'); await page.click('.pr-row:has-text("FAIC")'); await page.fill('#cWa', '+39 333 000 0000'); await page.click('#sf button.primary');
  await page.waitForFunction(() => document.querySelector('#prSheet').hidden); await shot(page, '5-suppliers');
  ok(sql("select whatsapp from procurement.supplier_contacts") === '+393330000000', 'WhatsApp number saved');
  await page.reload(); await page.waitForSelector('.pr-item'); ok(true, 'reload stays signed in');
  ok(!(await page.evaluate(() => Object.keys(localStorage).some(k => /Latte|FAIC|3930000/.test(localStorage[k])))), 'no procurement data kept on the device');
  sql("insert into public.stock(item_id, remaining) values ('lasagne', 1), ('ravioli', 9), ('dolce-casa', 0)");
  await page.click('[data-tab=products]'); await page.click('[data-tab=order]'); await page.waitForSelector('.pr-left');
  ok((await page.locator('#olist h3').first().textContent()) === 'Da ordinare', 'what is running low is on top');
  ok((await page.locator('.pr-item', { hasText: 'Lasagne alla bolognese' }).locator('.pr-left.low').textContent()) === 'ne hai 1', 'low dish: count shown and marked');
  ok((await page.locator('.pr-item', { hasText: 'Ravioli con pomodoro' }).locator('.pr-left:not(.low)').textContent()) === 'ne hai 9', 'enough in stock: count shown, not marked');
  ok(/Dolce della casa: 0/.test(await page.locator('#oother').innerText()), 'a counted dish without a product is still listed');
  await shot(page, '10-scorta');
  ok(sql('select count(*) from public.stock') === '3', 'the restaurant stock is only read');
  sql('insert into procurement.stock_counts select * from kept on conflict do nothing');
  await page.reload(); await page.waitForSelector('.pr-count');
  const row = n => page.locator('.pr-item', { hasText: n }).locator('.pr-count');
  ok((await row('Zucchero monodose').textContent()) === 'ne hai 10 kg · 23/12 ✎', 'your count is shown with its date');
  ok(/low/.test(await row('Carta forno').getAttribute('class')), 'a low count is marked');
  page.once('dialog', d => d.accept('6')); await row('Carta forno').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.pr-item')].some(e => /Carta forno/.test(e.textContent) && /ne hai 6/.test(e.textContent)));
  ok(sql("select quantity from procurement.stock_counts c join procurement.products p on p.id = c.product_id where p.name_it = 'Carta forno'") === '6', 'a new count is saved');
  await shot(page, '11-counts');
  await page.click('#pOut'); await page.waitForSelector('#lf'); ok(true, 'log out returns to the sign-in screen');
  await page.click('[data-k=owner]'); await page.fill('#le', 'buyer@test.local'); await page.fill('#lp', 'x'); await page.click('#lf button[type=submit]');
  await page.waitForSelector('.pr-item'); ok(!(await page.$('#pIn')), 'next sign-in asks no code');
  ok(errors.length === 0, 'no page errors ' + errors.join(' · '));
  await b.close();
  console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
