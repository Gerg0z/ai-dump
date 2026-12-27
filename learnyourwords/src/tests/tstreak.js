// the streak celebration shows after the first round of the day only, with the right days ticked
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const run = async (name, st, want, o = {}) => { const p = await (await b.newContext({viewport:{width:o.w||390, height:o.h||844}, colorScheme:o.dark?'dark':'light', reducedMotion:'reduce'})).newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.clock.install({time:new Date('2027-01-13T10:00:00')});   // a Wednesday
    await p.addInitScript(s => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify(Object.assign({pcv:1, courses:[{from:'hu',to:'es'}], course:0}, s)); }, st);
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.pbtn');
    const round = async match => { await p.evaluate(() => { if (document.querySelector('#pbub').hidden) document.querySelector('.pbtn.cur').click(); });
      if (match) { await p.click('#umatch'); while (!(await p.$('.done'))) { for (const m of await p.$$eval('.mt[data-f="0"]:not(:disabled)', a => a.map(e => e.dataset.m))) { await p.click(`.mt[data-f="0"][data-m="${m}"]`); await p.click(`.mt[data-f="1"][data-m="${m}"]`); } await p.clock.runFor(600); } }
      else { await p.click('#ugo'); while (!(await p.$('.done'))) { if (await p.$('#tno')) await p.click('#tno'); else await p.click('#v-words .opt >> nth=0'); await p.click('#wnext'); } } };
    await round(o.match); const got = await p.$eval('.streakbox', e => [e.querySelector('strong').textContent, [...e.querySelectorAll('i')].map(i => i.className === 'on' ? '✓' : i.className === 'fz' ? '*' : '.').join(''), [...e.querySelectorAll('i')].pop().lastChild.textContent].join(' ')).catch(() => 'none');
    console.log(name, '|', got); if (got !== want) errs.push(`${name}: ${got}, expected ${want}`);
    const wide = await p.evaluate(() => { const v = document.querySelector('#v-words'); return v.scrollWidth > v.clientWidth; }); if (wide) errs.push(name + ': too wide'); await p.clock.runFor(1500); if (o.pic) await p.screenshot({path:o.pic});
    if (o.h) { const over = await p.evaluate(() => { const t = document.querySelector('#toast'); if (t.hidden) return 'no message shown'; const r = t.getBoundingClientRect(), m = document.querySelector('#main').getBoundingClientRect(); return r.top < 0 || r.bottom > m.top + 6 ? `message at ${r.top}-${r.bottom}, page starts at ${m.top}` : ''; }); if (over && !(o.quiet && /^no/.test(over))) errs.push(name + ': ' + over); }   // never over the buttons
    if (o.h) { const g = await p.evaluate(() => document.querySelector('nav').getBoundingClientRect().top - (document.querySelector('#wagain')||document.querySelector('#magain')).getBoundingClientRect().bottom); if (g < 0) errs.push(`${name}: next-round button under the tab bar by ${-g}`); }
    await p.click('#whome, #mhome'); await round(!o.match); if (await p.$('.streakbox')) errs.push(name + ': shown again after the second round'); await p.context().close(); };
  await Promise.all([
    run('first day ever', {ui:'en'}, 'Streak: 1 day ......✓ W'),
    run('fifth day', {ui:'hu', streak:4, last:'2027-01-12', frz:0}, 'Sorozat: 5 nap ..✓✓✓✓✓ Sz', {dark:1, pic:'streak-hu.png'}),
    run('long streak, small phone', {ui:'de', streak:29, last:'2027-01-12', frz:0}, 'Serie: 30 Tage ✓✓✓✓✓✓✓ M', {w:320, h:667, pic:'streak-de.png'}),
    run('smallest phone', {ui:'de', streak:29, last:'2027-01-12', frz:0}, 'Serie: 30 Tage ✓✓✓✓✓✓✓ M', {w:320, h:568, pic:'streak-se.png'}),
    run('smallest phone, match', {ui:'hu', streak:4, last:'2027-01-12', frz:0}, 'Sorozat: 5 nap ..✓✓✓✓✓ Sz', {w:320, h:568, dark:1, match:1, pic:'streak-se-m.png'}),
    run('missed yesterday, freeze used', {ui:'en', streak:3, last:'2027-01-11', frz:1}, 'Streak: 4 days ..✓✓✓*✓ W', {match:1, pic:'streak-en.png'}),
    run('streak lost', {ui:'en', streak:9, last:'2027-01-08', frz:1}, 'Streak: 1 day ......✓ W')]);
  console.log('errors', errs); await b.close();
})();
