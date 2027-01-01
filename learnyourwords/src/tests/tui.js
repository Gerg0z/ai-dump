// App language: English by default, changeable in Profile → Settings, independent of the course.
const { chromium } = require('playwright');
const src = require('fs').readFileSync('/home/user/tudtad2/index.html', 'utf8');
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const p = await b.newPage({viewport:{width:390,height:844}}); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0}); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  const nav = () => p.$$eval('nav button', a => a.map(e => e.innerText.trim()).join(' / '));
  out.push('default nav: ' + await nav());
  if (!/Words/.test(await nav())) errs.push('default UI is not English');
  // HU→ES course in English UI: the meaning question names Hungarian
  if (!(await p.isVisible('#ugo'))) await p.$eval('.pbtn.cur', e => e.click());
  await p.click('#ugo'); await p.waitForSelector('#v-words .qcard');
  let lab = '';
  for (let k = 0; k < 10 && !/mean/.test(lab); k++) {
    lab = await p.textContent('#v-words .qcard .cat');
    if (/mean/.test(lab)) break;
    if (await p.$('#tform')) await p.click('#tno'); else await p.click('#v-words .opt >> nth=0');
    await p.waitForTimeout(120); if (await p.$('#wnext')) await p.click('#wnext'); await p.waitForTimeout(80);
  }
  out.push('label: ' + lab.split('·')[0].trim());
  if (/mean/.test(lab) && !/Hungarian/.test(lab)) errs.push('meaning label does not name the course base language');
  p.on('dialog', d => d.accept()); await p.click('#wquit'); await p.waitForTimeout(200);
  // switch the app to Hungarian in settings
  await p.click('nav button[data-t="me"]'); await p.selectOption('#uisel', 'hu'); await p.waitForTimeout(300);
  out.push('after HU: ' + await nav() + ' | settings: ' + await p.textContent('label[for="uisel"]'));
  if (!/Szavak/.test(await nav())) errs.push('switch to Hungarian failed');
  await p.reload(); await p.waitForTimeout(1500);
  out.push('after reload: ' + await nav()); if (!/Szavak/.test(await nav())) errs.push('setting not saved');
  await p.click('nav button[data-t="me"]'); await p.selectOption('#uisel', 'de'); await p.waitForTimeout(300);
  out.push('after DE: ' + await nav());
  await p.click('nav button[data-t="words"]'); await p.waitForTimeout(300); if (await p.$eval('#pbub', e => e.hidden)) { await p.click('.pbtn.cur', {force:true}); await p.waitForTimeout(200); }
  const op = await p.$eval('#pbub', e => !e.hidden); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  if (!op || await p.$eval('#pbub', e => !e.hidden)) errs.push('Esc did not close the topic card (open=' + op + ')');
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('tudtad2')));
  if (s.ui !== 'de' || s.lang !== 'hu') errs.push('ui/lang mixed up: ' + s.ui + '/' + s.lang);
  // small phones: question and points stay on one line even with the longest language name, so the card never jumps
  if (await p.$eval('#pbub', e => e.hidden)) await p.click('.pbtn.cur', {force:true}); await p.click('#ugo'); await p.waitForSelector('#v-words .qcard');
  for (const w of [360, 375, 390]) for (const q of ['Was heißt das auf Portugiesisch?', 'How do you say it in Portuguese?', 'Hogy mondod portugálul?']) { await p.setViewportSize({width:w, height:740});
    const h = await p.evaluate(q => { const c = document.querySelector('#v-words .cat'), one = document.createElement('span'); c.firstChild.textContent = q; document.querySelector('#wscore').textContent = '1350 Pkt.'; one.className = 'cat'; one.textContent = 'x'; c.after(one); const r = c.offsetHeight / one.offsetHeight; one.remove(); return r; }, q);
    if (h > 1.5) errs.push(`question line wraps at ${w}: ${q}`); }
  for (const w of [320, 375, 430, 768]) { await p.setViewportSize({width:w, height:740});   // no word of any language, or its meaning, may leave the question card
    const bad = await p.evaluate(async src => { const wordEm = eval('(' + src + ')'), V = (await (await fetch('bank.json')).json()).vocab, el = document.querySelector('#v-words .word'), out = [];
      const all = [...new Set(Object.values(V).flatMap(l => Object.values(l).flat()).flatMap(z => [z[0], z[1], z[4], z[5]]))].filter(z => z.split(/[\s-]+/).some(t => t.length > 9));
      for (const t of all) { el.textContent = t; el.style.setProperty('--n', wordEm(t)); if (el.scrollWidth > el.clientWidth) out.push(t); } return [all.length, out.length, ...out.slice(0, 5)]; }, src.match(/const wordEm = (.*?);   \/\//)[1]);
    if (await p.evaluate(() => { const m = document.querySelector('#v-words .meta'); m.firstChild.textContent = 'Portugiesisch · C1'; return m.scrollWidth > m.clientWidth || m.offsetHeight > 26; })) errs.push('language and level do not fit next to the dots at ' + w);
    if (bad[0] < 1000 || bad[1]) errs.push(`words leave the card at ${w}: ${bad.join(' | ')}`); }
  console.log(out.join('\n')); // changing the app's language in the middle of a round keeps the round
  { const q = await b.newPage({viewport:{width:375, height:740}}); q.on('pageerror', e => errs.push(e.message)); await q.addInitScript(() => { localStorage.tudtad2 = JSON.stringify({ui:'en', pcv:1, snd:false, courses:[{from:'hu',to:'es'}], course:0}); });
    await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('#ugo'); await q.click('#ugo'); for (let k = 0; k < 2; k++) { await q.evaluate(() => (document.querySelector('#tno') || document.querySelector('#v-words .opt:not(:disabled)')).click()); await q.click('#wnext'); }
    const word = await q.textContent('#v-words .word'); await q.click('nav [data-t="me"]'); await q.selectOption('#uisel', 'de'); await q.click('nav [data-t="words"]');
    if (!(await q.$('.dots')) || await q.$$eval('.dots .ok, .dots .bad', a => a.length) !== 2 || await q.textContent('#v-words .word') !== word || !/Spanisch/.test(await q.textContent('#v-words .meta'))) errs.push('changing the app language lost the round');
    await q.reload(); await q.waitForSelector('#ugo'); await q.evaluate(() => { const f = () => [...document.querySelectorAll('#v-words button')].find(x => x.id === 'umatch'); if (!f()) document.querySelector('.pbtn').click(); f().click(); }); const tiles = () => q.$$eval('.mt', a => a.map(x => x.textContent).sort().join()), was = await tiles();
    await q.click('nav [data-t="me"]'); await q.selectOption('#uisel', 'hu'); await q.click('nav [data-t="words"]'); if (!was || await tiles() !== was) errs.push('changing the app language lost the pairs'); await q.close(); }
  console.log('errors', errs); await b.close();
})();
