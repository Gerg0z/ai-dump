// tapping path stops and answering must not move anything on screen
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0}); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  const snap = () => p.$$eval('.pbtn:not(.cur), .lvh', a => a.map(e => Math.round(e.getBoundingClientRect().top)).join(','));
  const scroll = () => p.$eval('#v-words', e => e.scrollTop);
  let moved = 0;
  for (const i of [0, 3, 3, 9, 1, 15]) {
    await p.$eval(`[data-u="${i}"]`, e => e.scrollIntoView({block: e.dataset.u % 2 ? "end" : "center"})); await p.waitForTimeout(100);
    const s0 = await snap(), sc0 = await scroll();
    await p.click(`[data-u="${i}"]`, {force:true}); await p.waitForTimeout(500);
    const s1 = await snap(), sc1 = await scroll(), open = await p.$eval('#pbub', e => !e.hidden), cls = await p.$eval('#pbub', e => e.className);
    const bb = await p.$eval('#pbub', e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
    if (s0 !== s1 || sc0 !== sc1) moved++;
    console.log(`tap ${i}: moved=${s0!==s1||sc0!==sc1} card open=${open} ${cls} card y=${bb} (screen 0-844, nav ~780)`);
    if (i===9) await p.screenshot({path:'stable-down.png'}); if (i===15) await p.screenshot({path:'stable-up.png'});
  }
  await p.click('.phead'); console.log('tap outside closes:', await p.$eval('#pbub', e => e.hidden));
  // a round: options must not shift when answering
  await p.click(`[data-u="0"]`, {force:true}); await p.click('#ugo'); let shift = 0;
  for (let k=0;k<5;k++){ const o0 = await p.$$eval('#v-words .opt', a=>a.map(e=>Math.round(e.getBoundingClientRect().top)).join());
    await p.click('#v-words .opt >> nth=2'); await p.waitForTimeout(700);
    const o1 = await p.$$eval('#v-words .opt', a=>a.map(e=>Math.round(e.getBoundingClientRect().top)).join()); if (o0!==o1) { shift++; console.log('  opts', o0, '->', o1); } await p.click('#wnext'); }
  console.log('path moves on tap:', moved, '| option shifts on answer:', shift, '| errors', errs); await b.close();
})();
