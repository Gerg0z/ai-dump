// review card: choose a level (or all) before the round starts
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab.fr;
  const keys = [['A',12],['B',3],['C',2]].flatMap(([l,n]) => V[l].slice(0,n).map(x => `fr|${l}|${x[0]}`));
  for (const [scheme, ui] of [['light','en'],['dark','hu'],['light','de']]) {
    const p = await (await b.newContext({viewport:{width:360,height:740}, colorScheme:scheme})).newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(({keys, ui}) => { localStorage.tudtad2 = JSON.stringify({ui, pcv:1, courses:[{from:'hu',to:'fr'}], course:0, wok:keys.slice(0,15), wmiss:[keys[0], ...keys.slice(15)], wbox:Object.fromEntries(keys.slice(0,15).map(k => [k,[1,1]]))}); }, {keys, ui});
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200); if (await p.$('#wmiss')) errs.push('separate missed-words button'); await p.screenshot({path:`home-${ui}.png`}); await p.click('#wdue'); await p.waitForTimeout(250);
    const t = await p.$$eval('[data-due]', a => a.map(e => [e.textContent, e.disabled])); console.log(JSON.stringify(t));
    if (t.map(z => z[0].match(/\((\d+)\)/)[1]).join() !== '17,12,3,2,0' || !t[4][1]) errs.push('wrong level choices');
    await p.screenshot({path:`due-${ui}.png`});
    await p.click('[data-due="B"]'); let n = 0;
    while (!(await p.$('.done'))) { if (!/B2/.test(await p.textContent('.meta'))) errs.push('not a B2 word'); n++;
      if (await p.$('#tform')) await p.click('#tno'); else await p.click('#v-words .opt >> nth=0'); await p.click('#wnext'); }
    const left = 17 - (3 - await p.$$eval('.recap .n', a => a.length)); if (+(await p.textContent('#badge')) !== left) errs.push('tab badge is stale after the round');
    if (left > 14 && !/review|ismétlésbe|Wiederholung/.test(await p.textContent('.recap p'))) errs.push('result screen does not say where wrong words go');
    if (n !== 3) errs.push('B2 round had ' + n); if (!!(await p.$('#wagain')) !== !!(await p.$('.recap'))) errs.push('again must show only while B2 words are still wrong');
    await p.click('#whome'); await p.click('#wdue'); await p.click('[data-due="ABCD"]'); if (await p.$$eval('.dots i', a => a.length) !== 10) errs.push('all levels round is not 10');
    await p.context().close();
  }
  // nothing due: the home screen says when the next review is, for this course only
  for (const [ui, cs, off, want] of [['en','light',1,/tomorrow, 2 words/],['hu','dark',3,/3 nap múlva, 2 szó/],['de','light',7,/in 7 Tagen, 2 Wörter/]]) {
    const p = await (await b.newContext({viewport:{width:360,height:740}, colorScheme:cs})).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(({keys, ui, off}) => { const n = new Date(), day = Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())/864e5);
      localStorage.tudtad2 = JSON.stringify({ui, pcv:1, courses:[{from:'hu',to:'fr'}], course:0, wok:keys, wbox:{[keys[0]]:[1,day+off], [keys[1]]:[1,day+off], [keys[2]]:[4,day+16], 'es|A|la madre':[1,day+1]}}); }, {keys:keys.slice(0,3), ui, off});
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200); const t = await p.textContent('#nextrv').catch(() => 'missing');
    if (!want.test(t) || await p.$('#wdue')) errs.push('next review line: ' + t); await p.evaluate(() => document.querySelector('#v-words').scrollTop = 0); await p.screenshot({path:`next-${ui}.png`}); await p.context().close(); }
  // 60 words due, 3 of them missed: the missed ones are always in the next round of 10
  { const V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab.fr.A, W = V.slice(0,60), miss = [W[7], W[31], W[52]];
    await Promise.all([1,2,3].map(async () => { const p = await (await b.newContext({viewport:{width:360,height:740}})).newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(({W, miss}) => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'fr'}], course:0, wok:W, wmiss:miss, wbox:Object.fromEntries(W.map(k => [k,[1,1]]))}); }, {W:W.map(w => 'fr|A|'+w[0]), miss:miss.map(w => 'fr|A|'+w[0])});
      await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200); await p.click('#wdue'); await p.click('[data-due="ABCD"]'); const seen = [];
      while (!(await p.$('.done'))) { if (await p.$('#tform')) await p.click('#tno'); else await p.click('#v-words .opt >> nth=0'); seen.push(await p.textContent('.qcard .word'), await p.textContent('.opt.ok span')); await p.click('#wnext'); }
      if (seen.length !== 20) errs.push('review round length ' + seen.length/2);
      const wrong = await p.$$eval('.recap .n', a => a.length), again = await p.textContent('#wagain'); if (!again.endsWith(` (${50 + wrong})`)) errs.push(`left to review: ${again}, expected ${50 + wrong}`); await p.screenshot({path:'again.png'});
      for (const w of miss) if (!seen.includes(w[0])) errs.push('missed word not in the next review: ' + w[0]); await p.context().close(); })); }
  // words that sound the same are never options for each other
  { const V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab, bare = z => z.replace(/\(.*?\)/g, '').trim().toLowerCase(); let twins = 0, shown = 0;
    await Promise.all(['es','en','zh'].map(async to => { const keys = [];
      for (const l of 'ABCD') for (const w of V[to][l]) if (V[to][l].some(z => z !== w && z[2] === w[2] && (bare(z[0]) === bare(w[0]) || bare(z[1]) === bare(w[1])))) keys.push(`${to}|${l}|${w[0]}`);
      twins += keys.length; if (!keys.length) return;
      const p = await (await b.newContext({viewport:{width:360,height:740}})).newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(({keys, to}) => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to}], course:0, wmiss:keys}); }, {keys, to});
      await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200); await p.click('#wdue'); await p.click('[data-due="ABCD"]');
      for (let r = 0; r < 6; r++) { while (!(await p.$('.done'))) { const o = (await p.$$eval('.opt span:first-child', a => a.map(e => e.textContent))).map(bare); await p.click('#v-words .opt >> nth=0');
          const right = bare(await p.textContent('.opt.ok span')); shown++; if (o.filter(z => z === right).length > 1) errs.push(`${to}: two right options for ${right}`); await p.click('#wnext'); }
        if (!(await p.$('#wagain'))) break; await p.click('#wagain'); }
      await p.context().close(); })); console.log('words with a twin', twins, 'questions', shown); if (!twins || !shown) errs.push('twin check did not run'); }
  console.log('errors', errs); await b.close();
})();
