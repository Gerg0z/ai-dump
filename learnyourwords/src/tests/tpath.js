const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.addInitScript(() => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0, ui:"hu"}); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  console.log('tabs', await p.$$eval('nav button', a=>a.map(x=>x.dataset.t)), '| words visible', await p.isVisible('#v-words'));
  console.log('nodes', await p.$$eval('.pbtn', a=>a.length), '| headers', await p.$$eval('.lvh b', a=>a.map(x=>x.textContent)));
  await p.screenshot({path:'path1.png'});
  // complete the first topic (family, 25 words) by always answering right
  const answerRound = async () => {
    await p.click('#ugo');
    for (let k=0;k<10;k++){
      if (await p.$('#tform')) { const ask = await p.textContent('#v-words .qcard .word');
        const ans = await p.evaluate(async a => { const B = window.__B || (window.__B = await (await fetch('bank.json')).json()); for (const lv of 'ABC') for (const [w,hu] of B.vocab.es[lv]) if (hu===a) return w; }, ask);
        await p.fill('#tin', ans); await p.keyboard.press('Enter'); await p.click('#wnext'); continue; }
      if (!(await p.$('#v-words .opt'))) break;
      const right = await p.evaluate(async () => { const B = window.__B || (window.__B = await (await fetch('bank.json')).json()), m = {};
        for (const lv of 'ABC') for (const [w,hu] of B.vocab.es[lv]) { m[w] = hu; m[hu] = w; }
        const ask = document.querySelector('#v-words .qcard .word').textContent, want = m[ask];
        return [...document.querySelectorAll('#v-words .opt')].findIndex(o => o.querySelector('span').textContent === want); });
      await p.click(`#v-words .opt >> nth=${right}`); await p.click('#wnext'); }
    await p.waitForTimeout(500);
  };
  for (let r=0;r<3;r++){ await answerRound(); const t = await p.textContent('#v-words'); console.log('round', r, t.includes('Témakör teljesítve') ? 'UNIT DONE' : '', (t.match(/\d+\/10/)||[])[0]); if (r===2) await p.screenshot({path:'done.png'}); await p.click('#whome'); await p.waitForTimeout(300); }
  console.log('states', (await p.$$eval('.pbtn', a=>a.slice(0,3).map(x=>x.className))).join(' | '), '| head', await p.textContent('.phead span'));
  await p.screenshot({path:'path2.png'});
  // tap another node and repeat a done one
  await p.click('.pbtn >> nth=0'); console.log('bubble btn', await p.textContent('#ugo'));
  // party block still works
  await p.click('details.more summary'); await p.fill('#pcode','ab'); await p.click('#pjoin'); console.log('party err', await p.textContent('#perr'));
  await p.reload(); await p.waitForTimeout(1200); console.log('after reload head', await p.textContent('.phead span'));
  { const V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab.es.A, tops = [...new Set(V.map(w => w[3]))];   // opening the app: the whole topic card is on screen, on short phones too, wherever you are on the path
    for (const [w, h] of [[320,560],[375,553],[375,667],[390,740],[390,844]]) for (const n of [0, 1, 4, 9]) { const q = await (await b.newContext({viewport:{width:w, height:h}})).newPage();
      await q.addInitScript(wok => { localStorage.tudtad2 = JSON.stringify({ui:'de', pcv:1, courses:[{from:'hu',to:'es'}], course:0, wok}); }, V.filter(z => tops.slice(0, n).includes(z[3])).map(z => 'es|A|' + z[0]));
      await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('#pbub:not([hidden])'); await q.waitForTimeout(400);
      const r = await q.evaluate(() => { const c = document.querySelector('#pbub').getBoundingClientRect(), t = document.querySelector('header').getBoundingClientRect().bottom, m = document.querySelector('nav').getBoundingClientRect().top, u = document.querySelector('.pbtn.on').getBoundingClientRect(); return [c.top - t, m - c.bottom, u.top - t, m - u.bottom].map(Math.round); });
      if (Math.min(...r) < 0) errs.push(`${w}x${h}, ${n} topics done: card or stop off screen ${r}`); if (w === 375 && h === 553 && n < 2) await q.screenshot({path:`short${n}.png`}); await q.context().close(); } }
  { const q = await (await b.newContext({viewport:{width:375, height:480}})).newPage();   // a new question always starts at the top, even if "Next" had to be scrolled to
    await q.addInitScript(() => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'es'}], course:0}); });
    await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('#pbub:not([hidden])'); await q.click('#ugo'); let far = 0;
    for (let k = 0; k < 10; k++) { const y = await q.evaluate(() => document.querySelector('.qcard').getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom); if (y < 0) errs.push(`question ${k+1} hidden under the header (${Math.round(y)})`);
      await q.click('#v-words .opt >> nth=3'); await q.$eval('#v-words', e => { e.scrollTop = 999; }); far = Math.max(far, await q.$eval('#v-words', e => e.scrollTop)); await q.click('#wnext'); }
    if (far < 20) errs.push('the test never scrolled'); await q.context().close(); }
  { const q = await (await b.newContext({viewport:{width:1000, height:800}})).newPage();   // keyboard: 1-4 and A-D answer, copying (Ctrl/Cmd+C) does not
    await q.addInitScript(() => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'es'}], course:0}); });
    await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('#pbub:not([hidden])'); await q.click('#ugo');
    for (const k of ['Control+c', 'Meta+c', 'Control+a', 'Alt+d']) { await q.keyboard.press(k); if (await q.$('#wnext')) { errs.push(k + ' counted as an answer'); await q.click('#wnext'); } }
    for (const k of ['c', '2', 'D']) { await q.keyboard.press(k); if (!(await q.$('#wnext'))) errs.push('key ' + k + ' does not answer'); else await q.keyboard.press('Enter'); if (await q.$('#wnext')) errs.push('Enter does not go on'); }
    await q.context().close(); }
  console.log('errors', errs); await b.close();
})();
