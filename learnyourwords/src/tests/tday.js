// website left open overnight: a new day must refresh the streak and daily goal, but not interrupt a round
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], p = await (await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'})).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({time:new Date('2027-01-10T20:00:00')});
  await p.addInitScript(() => { localStorage.lyw_guest = '1'; if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'es'}], course:0, streak:4, last:'2027-01-10', frz:0, t:{d:'2027-01-10', vocab:7}}); });
  await p.goto('http://localhost:8777/'); await p.waitForSelector('.goal');
  const back = async () => { await p.evaluate(() => { window.__old = 1; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(1200); return p.evaluate(() => !window.__old); };
  if (await back()) errs.push('reloaded on the same day');
  if (!/^7\//.test((await p.textContent('.goal span')))) errs.push('goal start wrong');
  await p.evaluate(() => document.querySelector('#ugo').click()); await p.clock.setSystemTime(new Date('2027-01-11T08:00:00'));
  if (await back()) errs.push('round was interrupted');
  await p.click('#wquit'); await p.waitForSelector('.goal'); if (!(await back())) errs.push('new day not noticed');
  await p.waitForSelector('.goal'); const g = await p.textContent('.goal'); console.log(g); if (!/0\/20/.test(g) || !/🔥 4/.test(g)) errs.push('new day state wrong: ' + g);
  // the site open in two tabs: the one left behind must not wipe what the other one saved, even from inside a round
  { const c = await b.newContext({viewport:{width:390,height:844}, serviceWorkers:'block'}); await c.addInitScript(() => { localStorage.lyw_guest = '1'; if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({pcv:1, snd:false, courses:[{from:'hu',to:'es'}], course:0}); });
    const open = async () => { const q = await c.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.goto('http://localhost:8777/'); await q.waitForSelector('#ugo'); return q; }, xp = () => A.evaluate(() => JSON.parse(localStorage.tudtad2).xp || 0);
    const A = await open(), B = await open(), C = await open(); await C.click('#ugo'); await C.waitForSelector('#v-words .opt');
    await A.click('#ugo'); for (let k = 0; k < 60 && !(await A.$('#v-words .done')); k++) { await A.evaluate(() => (document.querySelector('#wnext') || document.querySelector('#v-words .opt:not(:disabled)') || document.querySelector('#tno'))?.click()); await A.waitForTimeout(40); }
    await A.waitForTimeout(300); const had = await xp(); if (!had) errs.push('two tabs: no XP earned');
    for (const [n, q] of [['idle', B], ['in a round', C]]) { await q.evaluate(() => { window.__old = 1; document.dispatchEvent(new Event('visibilitychange')); }); await q.waitForTimeout(1200); if (await q.evaluate(() => window.__old)) errs.push(n + ' tab did not reload'); await q.waitForSelector('.goal'); await q.click('nav [data-t="feed"]'); await q.waitForTimeout(2500); if (await xp() < had) errs.push(`two tabs: ${n} tab wiped the progress (${had} -> ${await xp()})`); } }
  console.log('errors', errs); await b.close();
})();
