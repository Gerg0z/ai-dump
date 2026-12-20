const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:390,height:844}}); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8777/'); await p.waitForTimeout(1500);
  await p.click('#guest0'); await p.click('[data-from="hu"]'); await p.click('[data-to="it"]'); await p.waitForTimeout(300);
  console.log('path nodes', await p.$$eval('.pbtn', a=>a.length), '| head', await p.textContent('.phead'));
  await p.click('#ugo'); await p.click('#v-words .opt >> nth=0'); console.log('round ok', await p.isVisible('#wnext'));
  // second course, switch back and forth
  await p.evaluate(() => { const s = JSON.parse(localStorage.tudtad2); s.courses.push({from:"hu",to:"de"}); localStorage.tudtad2 = JSON.stringify(s); });
  await p.reload(); await p.waitForTimeout(1000); await p.click('#crsBtn'); await p.waitForTimeout(200);
  const opts = await p.$$eval('#crs button', a=>a.map(x=>x.textContent.trim()).slice(0,4)); console.log('course menu', opts.join(' | '));
  await p.click('#crs button:has-text("DE")').catch(()=>{}); await p.waitForTimeout(300); console.log('head after switch', await p.textContent('.phead b'));
  console.log('sw', await p.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active)));
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(1200); console.log('offline nodes', await p.$$eval('.pbtn', a=>a.length));
  console.log('errors', errs); await b.close();
})();
