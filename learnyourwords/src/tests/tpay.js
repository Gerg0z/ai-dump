// feed challenges and missions pay their XP right away, once, without having to finish a round afterwards
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], st = p => p.evaluate(() => { const s = JSON.parse(localStorage.tudtad2); return {xp:s.xp || 0, lk:!!(s.done || {}).lk, top:document.querySelector('#lvl').textContent}; });
  let found = false;
  for (let d = 0; d < 20 && !found; d++) {   // look for a day whose three challenges include "View 8 facts" but not the likes
    const p = await b.newPage({viewport:{width:375, height:740}}); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.clock.setSystemTime(Date.now() + d * 864e5);
    await p.addInitScript(() => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({ui:'en', pcv:1, courses:[{from:'hu',to:'es'}], course:0, xp:0, likes:[...'abcdefghi'].map(c => 'old' + c)}); });
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.pbtn'); await p.click('nav button[data-t="me"]');
    const t = await p.$$eval('#v-me .task b', a => a.slice(0, 3).map(e => e.textContent));
    if (t.includes('View 8 facts') && !t.includes('Like 3 facts')) { found = true;
      await p.click('nav button[data-t="feed"]'); await p.waitForSelector('.reel.play');
      await p.click('.reel.play [data-like]'); await p.waitForTimeout(200); let s = await st(p);
      if (s.xp !== 40 || !s.lk || !s.top.includes('40 XP')) errs.push('10th like: ' + JSON.stringify(s));
      await p.click('.reel.play [data-like]'); await p.click('.reel.play [data-like]'); await p.waitForTimeout(200); s = await st(p); if (s.xp !== 40) errs.push('paid twice: ' + s.xp);
      for (let i = 1; i < 10; i++) { await p.$$eval('.reel', (r, i) => r[i].scrollIntoView({behavior:'instant'}), i); await p.waitForTimeout(250); }
      s = await st(p); if (s.xp !== 60 || !s.top.includes('60 XP')) errs.push('8 cards: ' + JSON.stringify(s)); }
    await p.close(); }
  if (!found) errs.push('no suitable day found'); console.log('errors', errs); await b.close();
})();
