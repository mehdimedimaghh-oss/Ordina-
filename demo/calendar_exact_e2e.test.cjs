// Owner calendar: the small amount under each day is the exact total (no rounding), and it fits in the box.
// node demo/calendar_exact_e2e.test.cjs <folder for screenshots>
const { chromium, devices } = require('playwright');
const { execSync } = require('child_process');
const OUT = process.argv[2];
const A = 'http://localhost:5199/';
const sql = q => execSync(`psql -h /var/tmp/demopg -p 55432 -U postgres -d demo -tAc "${q}"`).toString().trim();
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '  ✓' : '  ✗', m); };
const eur = n => Number(n).toFixed(2).replace('.', ',');   // exact, no € sign
(async () => {
  const b = await chromium.launch();
  const db = Object.fromEntries(sql("select day||'|'||sum(total) from orders where status='closed' and to_char(day,'YYYY-MM')=to_char((now() at time zone 'Europe/Rome')::date,'YYYY-MM') group by day").split('\n').filter(Boolean).map(l => l.split('|')));
  for (const [name, opts] of [['small phone 320', devices['iPhone SE']], ['android 360', devices['Galaxy S9+']], ['iphone 13', devices['iPhone 13']], ['desktop', { viewport: { width: 1440, height: 900 } }]]) {
    console.log(name.toUpperCase());
    const c = await b.newContext(opts); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(A); await p.click('[data-k="owner"]'); await p.fill('#le', 'owner@demo.app'); await p.fill('#lp', 'demo'); await p.click('button[type=submit]');
    await p.waitForSelector('.cal button[data-day] small'); await p.waitForTimeout(800);
    const cells = await p.$$eval('.cal button[data-day]', bs => bs.map(x => { const s = x.querySelector('small'); return { day: x.dataset.day, txt: s.textContent, fits: [...s.children].every(e => e.scrollWidth <= s.clientWidth + 0.5) && s.scrollWidth <= s.clientWidth + 0.5 }; }));
    const withVal = cells.filter(x => x.txt);
    ok(withVal.length === Object.keys(db).length && withVal.length > 0, `${withVal.length} days with a total, database has ${Object.keys(db).length}`);
    ok(withVal.every(x => x.txt === eur(db[x.day])), 'every day shows the exact total (e.g. ' + withVal.slice(0, 3).map(x => x.txt).join(', ') + ')');
    ok(withVal.some(x => /,50$/.test(x.txt)), 'days with 50 cents show ,50 (not rounded)');
    ok(withVal.every(x => x.fits), 'every amount fits in its box' + (withVal.filter(x => !x.fits).map(x => ' ✗' + x.txt).join('')));
    ok(errs.length === 0, 'no errors ' + errs.join(' | '));
    await p.locator('.cal').screenshot({ path: `${OUT}/cal_${name.replace(/ /g, "_")}.png` }); console.log(await p.$eval('.cal button.has small', s => s.scrollWidth + '/' + s.clientWidth + ' ' + getComputedStyle(s).fontSize + ' btn ' + s.parentElement.clientWidth));
    await c.close();
  }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
