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
  { const h = require('fs').readFileSync('/home/user/tudtad2/urgeneralquiz-web/index.html', 'utf8'), og = Object.fromEntries([...h.matchAll(/<meta property="og:(\w+)" content="([^"]+)">/g)].map(m => [m[1], m[2]]));   // shared links show a title, a text and a picture that is really shipped
    if (!og.title || !og.description || !(og.image || '').startsWith(og.url || '?') || !require('fs').existsSync('/home/user/tudtad2/urgeneralquiz-web/' + og.image.slice(og.url.length))) errs.push('link preview: ' + JSON.stringify(og)); }
  // the phone's Back button: steps back inside the app, leaves only from the path
  { const c = await b.newContext({viewport:{width:390, height:844}, serviceWorkers:'block'}); await c.addInitScript(() => { localStorage.lyw_guest = '1'; if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({pcv:1, snd:false, courses:[{from:'hu',to:'es'}], course:0}); });
    const q = await c.newPage(); q.setDefaultTimeout(5000); q.on('pageerror', e => errs.push(e.message)); let yes = true; q.on('dialog', d => yes ? d.accept() : d.dismiss()); await q.goto('http://localhost:8765/tests/'); await q.goto('http://localhost:8777/'); await q.waitForSelector('#ugo');
    const back = async (what, sel) => { await q.evaluate(() => { setTimeout(() => history.back(), 20); }); await q.waitForTimeout(350); if (!q.url().includes('8777')) { errs.push('Back left the app from ' + what); await q.goForward(); await q.waitForSelector('.pbtn'); } else if (sel && !(await q.isVisible(sel))) errs.push('Back from ' + what + ' did not show ' + sel); };
    await q.click('nav [data-t="me"]'); await back('profile', '#path'); await q.click('nav [data-t="feed"]'); await back('feed', '#path');
    await q.click('#crsBtn'); await q.click('#crsNew'); await q.click('[data-from="hu"]'); await back('language list', '[data-from]'); await back('language question', '#path');
    await q.evaluate(() => { if (!document.querySelector('#ugo')) document.querySelector('.pbtn').click(); }); await q.click('#ugo'); await q.click('#v-words .opt'); await q.click('nav [data-t="me"]'); await back('profile during a round', '#wquit');
    yes = false; await back('round, staying', '#wquit'); yes = true; await back('round', '#path');
    await q.evaluate(() => { setTimeout(() => history.back(), 20); }); await q.waitForTimeout(500); if (q.url().includes('8777')) errs.push('Back on the path does not leave'); await c.close(); }
  console.log('errors', errs); await b.close();
})();
