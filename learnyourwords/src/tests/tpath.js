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
  console.log('errors', errs); await b.close();
})();
