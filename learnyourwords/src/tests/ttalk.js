// talking with an AI, with a stand-in for Claude, the microphone and the voice: start, typing, correction, hands-free, errors, quitting, hidden where there is no AI
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const open = async (ui, to, from, cs, w = 375, h = 740) => { const c = await b.newContext({viewport:{width:w,height:h}, colorScheme:cs}), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(ui + ' ' + e.message));
    await p.addInitScript(({ui, to, from}) => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({ui, pcv:1, snd:true, courses:[{from, to}], course:0});
      window.asked = []; window.spoken = []; window.mics = [];
      const json = (turns, o) => { asked.push({turns, o}); return new Promise((ok, no) => { const f = window.FAIL; window.FAIL = ''; o.signal.addEventListener('abort', () => no({code:'cancelled'})); if (window.HOLD) return; setTimeout(() => f ? no({code:f}) : ok(window.REPLY || {say:'¡Hola! <b>¿Qué tal?</b>', tr:'Szia! Hogy vagy?', fix:turns.length > 1 ? 'Yo <i>soy</i> bien' : 'x', why:'soy, nem es'}), 30); }); };
      window.claude = {use: async n => n === 'sample' ? {json} : null};
      window.webkitSpeechRecognition = window.SpeechRecognition = class { start(){ mics.push(this); } stop(){ this.onend(); } abort(){ this.gone = 1; } };
      const sy = {getVoices:() => ['es-ES','de-DE','ja-JP'].map(l => ({lang:l, name:'Google ' + l, voiceURI:'google'})), cancel(){}, speak(u){ if (u.text) spoken.push(u); }, addEventListener(){}}; Object.defineProperty(window, 'speechSynthesis', {value:sy}); window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } }; }, {ui, to, from});
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('#wtalk'); return p; };
  const ok = (c, m) => { if (!c) errs.push(m); };
  const inView = async (p, m) => { const r = await p.evaluate(() => { const n = document.querySelector('nav').getBoundingClientRect().top; return ['#tin','#wsay','#wquit'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().bottom - n)).concat(document.documentElement.scrollWidth - innerWidth, document.querySelector('#v-words').scrollWidth - document.querySelector('#v-words').clientWidth); }); ok(r.every(z => z <= 0), m + ' does not fit ' + r); };
  for (const [ui, to, from, cs, w, h] of [['hu','es','hu','light',375,740],['de','ja','de','dark',320,568],['en','de','en','dark',740,360]]) {
    const p = await open(ui, to, from, cs, w, h); await p.click('#wtalk'); await p.waitForTimeout(100); await p.screenshot({path:`talk-${ui}-pick.png`}); ok(await p.$$eval('.choice', a => a.every(e => e.scrollWidth <= e.clientWidth)), ui + ' situation names cut');
    await p.click('[data-sc="1"]'); await p.waitForSelector('#tlog .rsay'); await inView(p, ui);
    const a = await p.evaluate(() => asked[0]); ok(a.turns.length === 1 && a.turns[0].role === 'user' && /waiter/.test(a.turns[0].content) && /B1/.test(a.turns[0].content) && a.o.cache === false, ui + ' wrong first question');
    ok(!await p.$('.tfix'), ui + ' a correction before the learner said anything');
    for (const t of ['Yo es bien', 'Quiero un café con leche, por favor', 'Gracias']) { await p.fill('#tin', t); await p.press('#tin', 'Enter'); await p.waitForFunction(() => !document.querySelector('#twait') && !document.querySelector('#tin').value); }
    ok(await p.$$eval('.tb.me', a => a.length) === 3 && await p.$$eval('.tfix', a => a.length) === 3, ui + ' messages missing'); ok(!await p.$('#tlog i, #tlog .rsay b'), ui + ' AI text used as HTML');
    ok((await p.evaluate(() => asked.at(-1).turns.map(t => t.role[0]).join(''))) === 'uauauau', ui + ' wrong history'); await inView(p, ui + ' after messages'); await p.screenshot({path:`talk-${ui}.png`});
    await p.context().close(); }
  { const p = await open('hu', 'es', 'hu', 'light'); await p.click('#wtalk'); await p.click('[data-sc="0"]'); await p.waitForSelector('#tlog .rsay'); await p.click('#wsay');
    const mics = () => p.evaluate(() => mics.length), hear = t => p.evaluate(t => { const m = mics.at(-1); if (t) m.onresult({results:[[{transcript:t}]]}); m.onend(); }, t);
    ok(await p.evaluate(() => mics[0].lang) === 'es-ES', 'listens in the wrong language'); await hear('muy bien gracias'); await p.waitForFunction(() => spoken.length === 2); ok(await p.textContent('.tb.me') === 'muy bien gracias', 'speech not sent');
    ok(await mics() === 1, 'listens while the app is talking'); await p.evaluate(() => spoken.at(-1).onend()); ok(await mics() === 2, 'hands-free does not go on');
    await p.click('nav [data-t="me"]'); await p.waitForTimeout(50); ok(await p.$$eval('.tb.me', a => a.length) === 1, 'sent something after leaving the tab'); await p.selectOption('#uisel', 'de'); await p.click('nav [data-t="words"]'); ok(/Senden/.test(await p.textContent('#tform')) && await p.$$eval('#tlog .rsay', a => a.length) === 2, 'changing the app language lost the conversation');
    await p.click('#wsay'); await hear(''); ok(/nichts gehört/.test(await p.textContent('#wheard')), 'no hint after silence'); await p.click('#wsay'); await p.click('#tlog .rsay'); ok(await p.evaluate(() => mics.at(-1).gone) === 1, 'hears its own voice');
    await p.evaluate(() => { FAIL = 'upstream_error'; }); await p.fill('#tin', 'Hola'); await p.press('#tin', 'Enter'); await p.click('#tagain'); await p.waitForFunction(() => document.querySelectorAll('#tlog .rsay').length === 3); ok(await p.$$eval('.tb.me', a => a.length) === 2, 'retry sent the message twice');
    await p.evaluate(() => { FAIL = 'not_granted'; }); await p.fill('#tin', 'Hola'); await p.press('#tin', 'Enter'); await p.waitForSelector('#tagain'); ok(/Erlaube/.test(await p.textContent('#wheard')), 'no hint when Claude is not allowed');
    await p.evaluate(() => { HOLD = 1; }); await p.click('#tagain'); await p.waitForSelector('#twait'); await p.click('#wquit'); await p.waitForTimeout(100); ok(await p.isVisible('#path') && await p.evaluate(() => asked.at(-1).o.signal.aborted), 'quitting does not stop the answer'); await p.context().close(); }
  { const p = await b.newPage(); await p.addInitScript(() => { localStorage.lyw_guest = '1'; localStorage.tudtad2 = JSON.stringify({ui:'en', pcv:1, courses:[{from:'hu', to:'es'}], course:0}); }); await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('#path'); ok(!await p.$('#wtalk'), 'offered where there is no AI'); }
  console.log('errors', errs); await b.close();
})();
