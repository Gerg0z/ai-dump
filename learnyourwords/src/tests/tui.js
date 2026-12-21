// App language: English by default, changeable in Profile → Settings, independent of the course.
const { chromium } = require('playwright');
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
  console.log(out.join('\n')); console.log('errors', errs); await b.close();
})();
