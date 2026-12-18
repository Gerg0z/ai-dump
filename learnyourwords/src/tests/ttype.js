const { chromium } = require('playwright');
const fs = require('fs');
const B = JSON.parse(fs.readFileSync('/home/user/tudtad2/bank.json'));
const fam = B.vocab.es.A.filter(p => p[3]==='fam'), m = {};
for (const [w,hu] of B.vocab.es.A) m[hu] = w;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(keys => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0, wok:keys}); }, fam.map(p => `es|A|${p[0]}`));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  const res = [];
  for (let r=0; r<4 && res.length<5; r++) {
    await p.click('[data-u="0"]'); await p.click('#ugo');
    for (let k=0;k<10;k++){
      if (await p.$('#tform')) { const ask = await p.textContent('#v-words .qcard .word'), ans = m[ask];
        const lenient = ans.replace(/^(el|la|los|las) /,'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        await p.fill('#tin', lenient); await p.keyboard.press('Enter');
        res.push(`${ask}: "${lenient}" -> ${(await p.$('.typed')) ? 'REJECTED' : 'ok'} (${ans})`); if (res.length===1) await p.screenshot({path:'typed.png'});
      } else await p.click('#v-words .opt >> nth=0');
      await p.click('#wnext');
    }
    await p.waitForTimeout(400); await p.click('#whome'); await p.waitForTimeout(200);
  }
  console.log(res.join('\n')); console.log('errors', errs); await b.close();
})();
