const { chromium } = require('playwright');
const run = async (voices, label) => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(vs => {
    localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0});
    window.__spoken = [];
    const fake = vs.map(([name, lang]) => ({name, lang, voiceURI:name, localService:true, default:false}));
    speechSynthesis.getVoices = () => fake;
    window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } };
    speechSynthesis.speak = u => { window.__spoken.push([u.text, u.voice && u.voice.name]); (window.__rates = window.__rates || []).push(u.rate); };
  }, voices);
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
  await p.click('[data-t="words"]'); await p.waitForTimeout(200);
  const note = await p.isVisible('#novoice');
  await p.click('#ugo'); await p.click('#v-words .opt >> nth=0'); await p.waitForTimeout(200);
  const btn = await p.isVisible('.sayb');
  if (btn) { await p.click('.sayb'); await p.click('.sayb'); await p.click('.sayb'); const r = (await p.evaluate(() => window.__rates)).slice(-3).join(); if (r !== '0.9,0.5,0.9') errs.push('second tap is not slow: ' + r);
    await p.click('#wnext'); await p.click('#v-words .opt >> nth=0'); await p.waitForTimeout(100); await p.click('.sayb'); if (await p.evaluate(() => window.__rates.at(-1)) !== 0.9) errs.push('a new word must start at normal speed'); }
  console.log(label, '| note shown:', note, '| speaker btn:', btn, '| spoken:', JSON.stringify(await p.evaluate(()=>window.__spoken.filter(s=>s[0]))), '| errors', errs);
  if (label==='good') { await p.click('#wnext'); await p.screenshot({path:'q3d.png'}); }
  await b.close();
};
(async () => {
  await run([["Microsoft Helena - Spanish (Spain)","es-ES"]], 'robotic');
  await run([["Microsoft Helena - Spanish (Spain)","es-ES"],["Microsoft Elvira Online (Natural) - Spanish (Spain)","es-ES"]], 'good');
})();
