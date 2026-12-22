const { chromium } = require('playwright');
const fs = require('fs');
const B = JSON.parse(fs.readFileSync('/home/user/tudtad2/bank.json'));
const fam = B.vocab.es.A.filter(p => p[3]==='fam'), m = {};
for (const lv of 'ABC') for (const [w,hu] of B.vocab.es[lv]) { m[w] = w; m[hu] = w; }   // ask -> spanish answer
const huOf = {}; for (const lv of 'ABC') for (const [w,hu] of B.vocab.es[lv]) { huOf[w] = hu; huOf[hu] = hu; }
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(keys => { if (localStorage.tudtad2) return; const now = new Date(), day = Math.round(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5);
    const wbox = {}; keys.slice(0,12).forEach(k => wbox[k] = [2, day-1]);
    localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0, wok:keys.slice(0,20), wbox}); }, fam.map(p => `es|A|${p[0]}`));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  console.log('due hero:', await p.textContent('.hero.due h2').catch(()=>'NONE'));
  const bdg = await p.$eval('#badge', e => e.hidden ? '' : e.textContent); console.log('tab badge:', bdg); if (!(+bdg > 0)) errs.push('due words not shown on the tab badge');
  await p.screenshot({path:'due.png'});
  // word list
  await p.click('.pbtn.cur', {force:true}); await p.click('.wlist summary'); console.log('word list items', await p.$$eval('.wlist li', a=>a.length), '| learned marked', await p.$$eval('.wlist li.ok', a=>a.length));
  await p.screenshot({path:'wlist.png'});
  // due round: answer everything right, typing included
  await p.evaluate(() => document.querySelector('#v-words').click()); await p.click('#wdue'); await p.click('[data-due="ABCD"]'); let typed = 0, okTyped = 0, wrongRej = false;
  for (let k=0;k<10;k++){
    if (await p.$('#v-words .done')) break;
    const ask = await p.textContent('#v-words .qcard .word');
    if (await p.$('#tform')) { typed++;
      const ans = m[ask]; const lenient = ans.replace(/^(el|la|los|las) /,'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      if (!wrongRej) { await p.fill('#tin', 'zzz'); await p.click('#tform button[type=submit]'); wrongRej = !!(await p.$('.typed s')); console.log('wrong typed rejected:', wrongRej, '| correct shown:', await p.textContent('.opt.ok span')); }
      else { await p.fill('#tin', lenient); await p.click('#tform button[type=submit]'); const g = await p.$('.opt.ok'); okTyped += (await p.$('.typed')) ? 0 : 1; if (okTyped===1) await p.screenshot({path:'typed.png'}); }
    } else {
      const want = /mondod|say/i.test(await p.textContent('.qcard .cat')) ? m[ask] : huOf[ask];
      const idx = await p.$$eval('#v-words .opt span[dir]', (a, w) => a.findIndex(x => x.textContent === w), want);
      await p.click(`#v-words .opt >> nth=${Math.max(0, idx)}`);
    }
    await p.click('#wnext');
  }
  await p.waitForTimeout(500);
  console.log('typing questions', typed, '| typed lenient accepted', okTyped);
  const st = await p.evaluate(() => JSON.parse(localStorage.tudtad2).wbox); const boxes = Object.values(st).map(v=>v[0]);
  console.log('boxes after review', JSON.stringify(boxes.reduce((a,b)=>(a[b]=(a[b]||0)+1,a),{})));
  await p.click('#whome'); await p.waitForTimeout(300);
  console.log('due hero after:', await p.$('.hero.due') ? await p.textContent('.hero.due h2') : 'gone');
  console.log('errors', errs); await b.close();
})();
