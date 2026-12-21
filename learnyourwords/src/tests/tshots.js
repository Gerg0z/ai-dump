// phone screenshots of every screen in light and dark mode, for a visual review
const { chromium } = require('playwright');
const fs = require('fs');
const B = JSON.parse(fs.readFileSync('/home/user/tudtad2/bank.json')), m = {};
for (const [w,hu] of B.vocab.es.A) m[hu] = w;
const fam = B.vocab.es.A.filter(p => p[3]==='fam').map(p => `es|A|${p[0]}`);
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const scheme of ['light','dark']) {
    const p = await b.newPage({viewport:{width:390,height:844}, colorScheme:scheme}); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(keys => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0, wok:keys}); }, fam);
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
    await p.screenshot({path:`s-${scheme}-path.png`});
    await p.click('.wlist summary'); await p.waitForTimeout(300); await p.screenshot({path:`s-${scheme}-list.png`});
    if (await p.evaluate(() => document.querySelector('#pbub').getBoundingClientRect().top < document.querySelector('header').getBoundingClientRect().bottom)) errs.push('open word list pushes the card under the header');
    await p.click('#ugo'); await p.screenshot({path:`s-${scheme}-round.png`});
    let typedShot = false;
    for (let k=0;k<10;k++){
      if (await p.$('#tform')) { if (!typedShot) { await p.screenshot({path:`s-${scheme}-type.png`}); typedShot = true; }
        await p.fill('#tin', m[await p.textContent('#v-words .qcard .word')] || 'x'); await p.keyboard.press('Enter'); }
      else await p.click('#v-words .opt >> nth=1');
      if (k===0) await p.screenshot({path:`s-${scheme}-answered.png`});
      await p.click('#wnext');
    }
    await p.waitForTimeout(1200); await p.screenshot({path:`s-${scheme}-done.png`});
    await p.click('[data-t="feed"]'); await p.waitForTimeout(1500); await p.screenshot({path:`s-${scheme}-feed.png`});
    await p.click('[data-t="me"]'); await p.waitForTimeout(500); await p.screenshot({path:`s-${scheme}-me.png`, fullPage:true});
    await p.close();
  }
  console.log('errors', errs); await b.close();
})();
