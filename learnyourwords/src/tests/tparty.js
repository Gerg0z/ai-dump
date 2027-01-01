// party play on the website: two players, one code, a full round (PeerJS replaced by a local stand-in)
const { chromium } = require('playwright'), V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab;
const stub = () => { window.Peer = class { constructor(id) { this.id = id || 'p' + Math.random().toString(36).slice(2); this.h = {}; this.c = {}; this.ch = new BroadcastChannel('peer'); this.ch.onmessage = ({data:m}) => { if (m.to !== this.id) return;
      if (m.k === 'hi') { const c = this.mk(m.from); this.fire('connection', c); this.ch.postMessage({to:m.from, from:this.id, k:'ok'}); } else { const c = this.c[m.from]; if (c) c.fire({ok:'open', d:'data', bye:'close'}[m.k], m.d); } }; setTimeout(() => this.fire('open', this.id), 20); }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); } fire(e, d) { (this.h[e] || []).forEach(f => f(d)); }
    mk(peer) { const h = {}, me = this; return this.c[peer] = {peer, on:(e, f) => (h[e] = h[e] || []).push(f), fire:(e, d) => (h[e] || []).forEach(f => f(d)), send:d => me.ch.postMessage({to:peer, from:me.id, k:'d', d:JSON.parse(JSON.stringify(d))}), close(){}}; }
    connect(id) { const c = this.mk(id); setTimeout(() => this.ch.postMessage({to:id, from:this.id, k:'hi'}), 20); return c; }
    destroy() { Object.keys(this.c).forEach(to => this.ch.postMessage({to, from:this.id, k:'bye'})); this.ch.close(); } }; };
(async () => {
  const b = await chromium.launch(), errs = [];
  await Promise.all([['hu','dark','hu','es'],['de','light','hu','es'],['en','light','hu','es'],['hu','dark','en','de']].map(async ([ui, cs, from, to]) => { const ctx = await b.newContext({viewport:{width:375, height:740}, colorScheme:cs, serviceWorkers:'block'}); await ctx.addInitScript(stub);
    await ctx.addInitScript(({ui, from, to}) => { if (!localStorage.tudtad2) { localStorage.lyw_guest = '1'; localStorage.tudtad2 = JSON.stringify({ui, pcv:1, courses:[{from,to}], course:0}); } }, {ui, from, to}); const kind = `${ui} app, ${from}-${to}`, own = new Set(Object.values(V[to]).flat().map(w => w[{hu:1, en:4, de:5}[from]]));
    const open = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(ui + ': ' + e.message)); await p.goto('http://localhost:8777/'); await p.waitForSelector('.pbtn'); await p.$eval('details.more', e => { e.open = true; }); return p; };
    const A = await open(), B = await open();
    // a look at the profile, then Words: back in the game
    const away = async (p, w) => { await p.click('nav [data-t="me"]'); await p.waitForTimeout(150); await p.click('nav [data-t="words"]'); await p.waitForTimeout(200); if (!(await p.$eval('#v-quiz', e => !e.hidden && !!e.querySelector('.pcode, .opt')))) errs.push(`${ui}: no way back to the shared game (${w})`); };
    // the phone's Back button must not drop anyone out of a shared game
    const back = async (p, w) => { await p.evaluate(() => { setTimeout(() => history.back(), 20); }); await p.waitForTimeout(400); if (await p.evaluate(() => document.querySelector('#v-quiz').hidden || !document.querySelector('.pcode, #v-quiz .opt'))) errs.push(`${ui}: Back left the shared game (${w})`); };
    await A.fill('#pnick', 'Anna'); await A.click('#pnew'); await A.waitForSelector('.pcode'); const code = await A.textContent('.pcode'); await back(A, 'just opened');
    await B.fill('#pnick', 'Bence'); await B.fill('#pcode', code); await B.click('#pjoin'); await B.waitForSelector('.pcode'); await A.waitForFunction(() => document.querySelectorAll('.prow2').length === 2);
    await back(B, 'guest in the lobby'); await away(B, 'lobby');
    await A.screenshot({path:`party-${ui}-lobby.png`}); await A.click('#pstart');
    await B.waitForSelector('#v-quiz .opt'); await back(B, 'question'); await away(B, 'question');
    // first question with the phone held sideways: all answers, then the Next button in view, and nothing jumps
    { const at = () => B.evaluate(() => { const nav = document.querySelector('nav').getBoundingClientRect().top, z = [...document.querySelectorAll('#v-quiz .opt, #qnext')].map(e => e.getBoundingClientRect()); return [Math.round(z[0].top), Math.round(Math.max(...z.map(r => r.bottom)) - nav)]; });
      await B.setViewportSize({width:667, height:335}); await B.waitForSelector('#v-quiz .opt:not(:disabled)'); await B.waitForTimeout(200); const x = await at(); await B.screenshot({path:`party-${ui}-side.png`}); await B.click('#v-quiz .opt >> nth=0'); await B.waitForSelector('#qnext'); await B.waitForTimeout(450); const y = await at(); await B.screenshot({path:`party-${ui}-side2.png`});
      if (x[1] > 0 || y[1] > 0 || Math.abs(x[0] - y[0]) > 1) errs.push(`${ui} sideways: ${JSON.stringify([x, y])}`); await B.click('#qnext'); await B.setViewportSize({width:375, height:740}); }
    const play = async p => { for (let k = 0; k < 12 && !(await p.$('.done')); k++) { await p.waitForSelector('#v-quiz .opt:not(:disabled), #v-quiz .done'); if (await p.$('#v-quiz .done')) break; await p.click('#v-quiz .opt >> nth=0'); if (!k) await p.screenshot({path:`party-${ui}-q.png`}); await p.waitForSelector('#qnext'); await p.click('#qnext'); const y = await p.$eval('#v-quiz', e => e.scrollTop); if (y) errs.push(`${ui}: step ${k+2} opens scrolled by ${y}`); } await p.waitForSelector('#v-quiz .done'); };
    await Promise.all([play(A), play(B)]); await A.waitForTimeout(1800);
    for (const [n, p] of [['host', A], ['guest', B]]) { const r = await p.evaluate(() => ({s:document.querySelectorAll('#v-quiz .streakbox .on').length, rows:[...document.querySelectorAll('#v-quiz .prow2')].map(e => e.textContent), wide:document.querySelector('#v-quiz').scrollWidth > document.querySelector('#v-quiz').clientWidth}));
      if (r.s !== 1 || r.wide || r.rows.length !== 2 || !r.rows.every(t => t.includes('✓')) || !/Anna/.test(r.rows) || !/Bence/.test(r.rows)) errs.push(`${ui} ${n}: ${JSON.stringify(r)}`); }
    for (const t of await A.$$eval('#v-quiz .recap > div > span:nth-child(2)', a => a.map(e => [e.querySelector('i').textContent, e.querySelector('b').textContent]))) if (!t.some(w => own.has(w))) errs.push(`${kind}: meaning is not in the course's base language: ${t}`);
    await A.screenshot({path:`party-${ui}-${to}-done.png`});
    await A.setViewportSize({width:667, height:335}); if (await A.evaluate(() => document.querySelector('#vs').getBoundingClientRect().top > document.querySelector('#v-quiz .recap').getBoundingClientRect().top)) errs.push(ui + ' sideways: the final standings are below the word list'); await A.setViewportSize({width:375, height:740});
    await A.click('#home'); await A.waitForSelector('#pstart'); await A.click('#pleave'); await B.click('#home'); await B.waitForSelector('#pleave'); await B.screenshot({path:`party-${ui}-gone.png`}); await B.click('#pleave'); await B.waitForTimeout(300); if (!(await B.isVisible('#path')) || await B.isVisible('.pcode')) errs.push(ui + ': could not leave');
  }));
  // five players on a small phone: all answers, then the Next button in view
  { const c = await b.newContext({viewport:{width:360, height:740}, serviceWorkers:'block'}); await c.addInitScript(stub); await c.addInitScript(() => { if (!localStorage.tudtad2) { localStorage.lyw_guest = '1'; localStorage.tudtad2 = JSON.stringify({ui:'de', pcv:1, snd:false, courses:[{from:'hu',to:'es'}], course:0}); } });
    const P = await Promise.all([0,1,2,3,4].map(async () => { const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8777/'); await p.waitForSelector('.pbtn'); await p.$eval('details.more', e => { e.open = true; }); return p; }));
    await P[0].fill('#pnick', 'P0'); await P[0].click('#pnew'); await P[0].waitForSelector('.pcode'); const code = await P[0].textContent('.pcode');
    for (const p of P.slice(1)) { await p.fill('#pnick', 'P'); await p.fill('#pcode', code); await p.click('#pjoin'); await p.waitForSelector('.pcode'); } await P[0].waitForFunction(() => document.querySelectorAll('.prow2').length === 5); await P[0].click('#pstart');
    const at = () => P[0].evaluate(() => { const nav = document.querySelector('nav').getBoundingClientRect().top, z = [...document.querySelectorAll('#v-quiz .opt, #qnext')].map(e => e.getBoundingClientRect()); return [Math.round(z[0].top), Math.round(Math.max(...z.map(r => r.bottom)) - nav)]; });
    await P[0].waitForSelector('#v-quiz .opt'); await P[0].waitForTimeout(200); const x = await at(); await P[0].screenshot({path:'party-five.png'}); await P[0].click('#v-quiz .opt'); await P[0].waitForSelector('#qnext'); await P[0].waitForTimeout(500); const y = await at(); await P[0].screenshot({path:'party-five2.png'});
    if (x[1] > 0 || y[1] > 0 || Math.abs(x[0] - y[0]) > 1) errs.push('five players: answers out of view or jumping ' + JSON.stringify([x, y]));
    await P[4].goto('http://localhost:8765/tests/'); await P[0].waitForTimeout(400); if (await P[0].$$eval('#v-quiz .prow2', a => a.length) !== 4) errs.push('a player who closed the app is still listed'); await c.close(); }
  console.log('errors', errs); await b.close();
})();
