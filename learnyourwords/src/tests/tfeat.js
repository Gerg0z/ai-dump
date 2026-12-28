// listening questions, match pairs, streak freeze, daily goal setting
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (state, scheme='light') => {
    const c = await b.newContext({viewport:{width:390,height:844}, colorScheme:scheme}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(({state}) => {
      const key = n => { const d = new Date(); d.setDate(d.getDate()-n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
      if (!localStorage.tudtad2) { const s = {courses:[{from:"hu",to:"es"}], course:0, ...state}; if (s.ago) s.last = key(s.ago); localStorage.tudtad2 = JSON.stringify(s); }
      window.__spoken = []; const v = [{name:"Elvira Online (Natural)", lang:"es-ES", voiceURI:"x"}];
      speechSynthesis.getVoices = () => v; window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } }; speechSynthesis.speak = u => window.__spoken.push(u.text);
    }, {state});
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1300); return p;
  };
  const st = p => p.evaluate(() => JSON.parse(localStorage.tudtad2));
  // streak freeze: [streak, days ago, freezes] -> [streak, freezes]
  for (const [s, ago, f, es, ef] of [[9,1,1,9,1],[9,2,1,9,0],[9,3,1,0,1],[9,3,2,9,0],[9,0,1,9,1]]) {
    const p = await open({streak:s, ago:ago||undefined, last:null, frz:f}); const r = await st(p);
    if (r.streak !== es || r.frz !== ef) errs.push(`freeze ${[s,ago,f]} -> ${r.streak},${r.frz}`);
    await p.context().close();
  }
  for (const scheme of ['light','dark']) {
    const p = await open({streak:6, ago:1, frz:1}, scheme);
    // listening: word hidden, spoken, can be switched off
    let heard = 0;
    for (let round=0; round<6 && heard<2; round++) {
      await p.click('#ugo');
      for (let k=0;k<10;k++) {
        if (await p.$('#whear')) { heard++;
          const said = await p.evaluate(() => window.__spoken.filter(Boolean).pop()), word = await p.getAttribute('#whear','data-say');
          if (!word.startsWith(said)) errs.push('spoke ' + said + ' for ' + word);
          if ((await p.textContent('.qcard')).includes(word)) errs.push('listening question shows the word');
          if (heard===1) await p.screenshot({path:`f-${scheme}-hear.png`});
          else { await p.click('#wnohear'); if (await p.$('#whear') || !(await p.textContent('.word')).includes(word)) errs.push('cannot-listen did not show the word'); }
        }
        if (await p.$('#tform')) await p.click('#tno'); else await p.click('#v-words .opt >> nth=0');
        await p.click('#wnext');
      }
      await p.click('#whome'); await p.waitForTimeout(200); if (!(await p.$('#pbub:not([hidden])'))) await p.click('.pbtn.cur', {force:true});
    }
    if (!heard) errs.push('no listening question');
    const s1 = await st(p); if (s1.streak !== 7 || s1.frz !== 2) errs.push(`7-day freeze not earned ${s1.streak}/${s1.frz}`);
    // match pairs, with one deliberate mistake
    await p.waitForTimeout(500);
    await p.screenshot({path:`f-${scheme}-card.png`}); const wok = s1.wok.length; { const low = await p.evaluate(() => { document.querySelector('.wlist').open = true; const h = Math.min(...[...document.querySelectorAll('.wlist li button')].map(e => e.offsetHeight)); document.querySelector('.wlist').open = false; return h; }); if (low < 34) errs.push('word list buttons too low to tap: ' + low); }   // words in the list are easy to hit
    { const c = await p.evaluate(() => { const L = r => r.map(v => (v /= 255) <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((a, v, i) => a + v*[.2126,.7152,.0722][i], 0), nums = z => z.match(/[\d.]+/g).slice(0,3).map(Number); const d = document.createElement('div'); d.className = 'qcard'; d.innerHTML = '<span class="cat">a<span class="score">b</span></span>'; document.body.append(d);
        const bg = getComputedStyle(d).backgroundImage.match(/rgb\([^)]+\)/g).map(z => L(nums(z))), fg = ['.cat','.score'].map(q => L(nums(getComputedStyle(d.querySelector(q)).color))); d.remove(); return Math.min(...fg.flatMap(f => bg.map(b => (f+.05)/(b+.05)))); }); if (!(c >= 4.5)) errs.push('question card contrast ' + c.toFixed(2)); }
    { const c = await p.evaluate(() => { const L = z => z.match(/[\d.]+/g).slice(0,3).map(v => (v /= 255) <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((a, v, i) => a + v*[.2126,.7152,.0722][i], 0), d = document.createElement('button'); d.className = 'btn acc'; document.body.append(d); const s = getComputedStyle(d), f = L(s.color), bg = s.backgroundImage.match(/rgb\([^)]+\)/g).map(L); d.remove(); return Math.min(...bg.map(b => (f+.05)/(b+.05))); }); if (!(c >= 4.5)) errs.push('main button contrast ' + c.toFixed(2)); }
    { const c = await p.evaluate(() => { const cv = document.createElement('canvas').getContext('2d'), L = v => { cv.clearRect(0,0,1,1); cv.fillStyle = v; cv.fillRect(0,0,1,1); return [...cv.getImageData(0,0,1,1).data].slice(0,3).map(z => (z /= 255) <= .03928 ? z/12.92 : ((z+.055)/1.055)**2.4).reduce((a, z, i) => a + z*[.2126,.7152,.0722][i], 0); };
        const d = document.createElement('i'); document.body.append(d); const [g, k, t] = ['gold','card','accbg'].map(n => { d.style.color = `var(--${n})`; return L(getComputedStyle(d).color); }); d.remove(); return Math.min(...[k, t].map(z => (Math.max(g,z)+.05)/(Math.min(g,z)+.05))); }); if (!(c >= 4.5)) errs.push('orange number contrast ' + c.toFixed(2)); }
    await p.click('#umatch');
    const pairs = await p.evaluate(async () => Object.fromEntries((await (await fetch('bank.json')).json()).vocab.es.A.map(x => [x[0], x[1]])));
    let mixed; for (let board=0; board<2; board++) {
      const L = await p.$$eval('.mt[data-f="0"]', a => a.map(e => [e.dataset.m, e.textContent])), R = await p.$$eval('.mt[data-f="1"]', a => Object.fromEntries(a.map(e => [e.dataset.m, e.textContent])));
      for (const [m, w] of L) if (pairs[w] !== R[m]) errs.push('bad pair ' + w);
      if (!board) mixed = L.find(z => z[0] === '0')[1]; if (!board) { await p.click(`.mt[data-f="0"][data-m="0"]`); await p.click(`.mt[data-f="1"][data-m="1"]`); if (await p.$('.mt:disabled')) errs.push('wrong pair accepted'); }
      for (const [m] of L) { await p.click(`.mt[data-f="0"][data-m="${m}"]`); if (board===0 && m==='2') await p.screenshot({path:`f-${scheme}-match.png`}); await p.click(`.mt[data-f="1"][data-m="${m}"]`); }
      await p.waitForTimeout(600);
    }
    if (!(await p.$('#magain'))) errs.push('match did not finish'); await p.waitForTimeout(1500); await p.screenshot({path:`f-${scheme}-mdone.png`});
    const s2 = await st(p); if (Object.keys(s2.mbest).length !== 1 || s2.wok.length !== wok) errs.push('match state wrong'); if (s2.xp <= s1.xp) errs.push('match gave no XP');
    if (!s2.wmiss.includes('es|A|' + mixed) || s2.wmiss.length > s1.wmiss.length + 1) errs.push('mixed-up word not in the review: ' + mixed); const rec = await p.$$eval('.recap .rsay', a => a.map(e => e.textContent)); if (rec.join() !== mixed) errs.push(`result lists ${rec}, expected ${mixed}`);
    { const o = await p.$eval('.recap .rsay', e => { const r = e.closest('div'), n = r.querySelector('.n').getBoundingClientRect(), w = e.getBoundingClientRect(); return [Math.abs(n.top + n.height/2 - w.top - w.height/2), r.offsetHeight, e.offsetHeight]; }); if (o[0] > 4 || o[1] > 44 || o[2] < 34) errs.push('missed-word row: ✗ offset, row height, tap height ' + o.map(Math.round)); }
    await p.click('#mhome');
    // daily goal
    await p.click('nav button[data-t="me"]'); await p.screenshot({path:`f-${scheme}-me.png`, fullPage:true}); { const w = await p.textContent('.stats div:nth-child(4) b'), n = (await st(p)).wok.length, all = await p.evaluate(async () => Object.values((await (await fetch('bank.json')).json()).vocab.es).flat().length); if (w !== `${n} / ${all.toLocaleString('en')}`) errs.push(`words learned: ${w}, expected ${n} of ${all}`); } await p.selectOption('#goalsel', '50'); await p.click('nav button[data-t="words"]');
    if (!/\/50/.test(await p.textContent('.goal'))) errs.push('goal not applied');
    await p.reload(); await p.waitForTimeout(1200); if (!/\/50/.test(await p.textContent('.goal'))) errs.push('goal not saved');
    await p.context().close();
  }
  // small phone with a lot of XP: logo, level and course button must not overlap; "I don't know" must not be labelled as right
  { const keys = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab.es.A.map(x => 'es|A|' + x[0]);
    const p = await open({ui:'hu', xp:23500, wmiss:keys.slice(0,60), wok:keys});
    for (const w of [320, 375, 390]) { await p.setViewportSize({width:w, height:740});
      const bad = await p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(document.querySelector('.logo')); return t.getBoundingClientRect().right > r('#lvl').left || r('#lvl').right > r('#crsBtn').left || document.querySelector('#lvl').scrollWidth > Math.ceil(r('#lvl').width) || r('#crsBtn').right > innerWidth; });
      if (bad) errs.push('header overlaps at ' + w); }
    for (const h of [660, 740, 844]) { await p.setViewportSize({width:375, height:h}); await p.reload(); await p.waitForTimeout(1200);   // the open word list must fit between the bars
      if (!(await p.$('#pbub:not([hidden])'))) await p.click('.pbtn.cur', {force:true});
      await p.$eval('.pbtn.cur', e => e.scrollIntoView({block:'center'})); await p.waitForTimeout(500); await p.click('.wlist summary'); await p.waitForTimeout(400);
      const o = await p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), c = r('#pbub'); return [Math.round(c.top - r('header').bottom), Math.round(r('nav').top - c.bottom)]; });
      await p.screenshot({path:`f-list-${h}.png`}); if (o[0] < 0 || o[1] < 0) errs.push(`open list does not fit at ${h}: ${o}`);
      await p.click('.wlist summary'); await p.waitForTimeout(200); if (!(await p.isVisible('#ugo'))) errs.push('Start did not come back'); }
    let typed = 0;
    for (let n=0; n<5 && !typed; n++) { await p.evaluate(() => { document.querySelector('#wdue').click(); document.querySelector('[data-due="ABCD"]').click(); });
      for (let k=0;k<10;k++) { if (await p.$('#tform')) { typed = 1; await p.click('#tno'); if (/Helyes/.test(await p.textContent('.opt.ok'))) errs.push('"I do not know" shown as right'); break; } await p.click('#v-words .opt >> nth=0'); await p.click('#wnext'); }
      if (!typed) await p.click('#whome'); }
    if (!typed) errs.push('no typed question'); }
  console.log('errors', errs); await b.close();
})();
