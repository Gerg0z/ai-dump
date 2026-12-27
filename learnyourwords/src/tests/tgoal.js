// round result shows how today's goal stands: still going, reached, and not next to the day's first streak celebration
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], pad = n => String(n).padStart(2, '0'), d = new Date(), today = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  await Promise.all([['hu','dark',3,today],['de','light',19,today],['en','light',3,null]].map(async ([ui, cs, done, last]) => {
    const p = await (await b.newContext({viewport:{width:320, height:568}, colorScheme:cs})).newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([ui, done, last, today]) => { localStorage.tudtad2 = JSON.stringify({ui, pcv:1, snd:false, courses:[{from:'hu',to:'es'}], course:0, streak:last ? 2 : 0, last, goal:20, t:{d:today, vocab:done}}); }, [ui, done, last, today]);
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.pbtn'); await p.$eval('#umatch', e => e.click());
    for (let k = 0; k < 2; k++) { await p.waitForFunction(k => document.querySelectorAll('.mt:not(:disabled)').length === 10 && document.querySelector('#mcnt').textContent.startsWith(k * 5 + '/'), k); for (let i = 0; i < 5; i++) { await p.$eval(`.mt[data-m="${i}"][data-f="0"]`, e => e.click()); await p.$eval(`.mt[data-m="${i}"][data-f="1"]`, e => e.click()); } }
    await p.waitForSelector('.xpbox'); await p.waitForTimeout(1200); await p.screenshot({path:`goal-${ui}.png`});
    const t = await p.$eval('.gleft', e => e.textContent).catch(() => null), want = ui === 'hu' ? /🎯 13\/20/ : /🎯 Ziel erreicht/;
    if (last ? !want.test(t || '') : t !== null) errs.push(`${ui}: ${t}`); if (await p.$eval('#v-words', e => e.scrollWidth > e.clientWidth)) errs.push(ui + ': too wide');
    if (last && (await p.locator('#magain').boundingBox()).y + 40 > (await p.locator('nav').boundingBox()).y) errs.push(ui + ': next button hidden'); }));
  console.log('errors', errs); await b.close();
})();
