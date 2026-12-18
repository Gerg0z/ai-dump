const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0}); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  const top = async i => p.$eval(`[data-u="${i}"]`, e => Math.round(e.getBoundingClientRect().top));
  const sc = () => p.$eval('#v-words', e => Math.round(e.scrollTop));
  for (const i of [5, 2, 12, 12, 30]) {
    await p.$eval(`[data-u="${i}"]`, e => e.scrollIntoView({block:"center"})); const before = await top(i);
    await p.click(`[data-u="${i}"]`); await p.waitForTimeout(700);
    console.log(`tap ${i}: icon y ${before} -> ${await top(i)} | bubble on it: ${await p.$eval(`[data-u="${i}"]`, e=>!!e.parentElement.querySelector('.pbub'))} | tap fx: ${await p.$eval(`[data-u="${i}"]`, e=>e.classList.contains('tap'))}`);
  }
  console.log('errors', errs); await b.close();
})();
