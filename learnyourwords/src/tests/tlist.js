// topic word list: ✓ on learned words, 🔁 on missed ones (also when learned before), nothing on new ones
const { chromium } = require('playwright'), V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab.es.A;
(async () => {
  const b = await chromium.launch(), errs = [], top = V[0][3], w = V.filter(p => p[3] === top).map(p => p[0]), k = i => 'es|A|' + w[i];
  await Promise.all([['light',375],['dark',320]].map(async ([cs, width]) => { const p = await b.newPage({viewport:{width, height:740}, colorScheme:cs}); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([ok, miss]) => { localStorage.tudtad2 = JSON.stringify({ui:'en', pcv:1, courses:[{from:'hu',to:'es'}], course:0, wok:ok, wmiss:miss}); }, [[k(0), k(1)], [k(1), k(2)]]);
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.pbtn'); await p.$eval('.pbtn[data-u="0"]', e => e.click()); await p.click('.wlist summary'); await p.waitForTimeout(300);
    const r = await p.$$eval('.wlist li', a => a.slice(0, 4).map(e => getComputedStyle(e.querySelector('button'), '::before').content.replace(/["\s]/g, '')));
    if (r.join() !== '✓,🔁,🔁,none') errs.push(cs + ': ' + r); if (await p.$eval('.wlist ul', e => e.scrollWidth > e.clientWidth)) errs.push(cs + ': list too wide');
    await p.screenshot({path:`list-${cs}.png`}); }));
  console.log('errors', errs); await b.close();
})();
