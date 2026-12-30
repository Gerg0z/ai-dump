const { chromium } = require('playwright');
const SEED = () => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"en"}], course:0}); };
async function setCourse(p, from, to){
  await p.click('#crsBtn');
  const names = {hu:"Magyar", en:"English", de:"Deutsch"};
  const i = await p.$$eval('[data-ci]', (bs, a) => bs.findIndex(b => b.querySelector('span').textContent.startsWith(a[0]) && (!a[1] || b.querySelector('b').textContent === a[1])), [names[from], to ? {en:"English",de:"Deutsch",es:"Español"}[to] : null]);
  if (i >= 0) await p.click(`[data-ci="${i}"]`);
  else { await p.click('#crsNew'); await p.click(`[data-from="${from}"]`); await p.click(to ? `[data-to="${to}"]` : '[data-to]'); }
  await p.waitForTimeout(150);
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:800}});
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.addInitScript(() => { window.__said = []; const S = window.speechSynthesis; if (S) { const orig = S.speak.bind(S); S.speak = u => { window.__said.push(u.text + '@' + u.lang); }; } });
  await p.addInitScript(SEED); await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  await p.click('[data-t="feed"]'); await p.waitForTimeout(1200);
  const kinds = await p.$$eval('.reel', r => r.map(x => x.dataset.key[0]).join(''));
  console.log('kinds', kinds, 'count', kinds.length);
  const shot = async (kind, name) => { const i = await p.$$eval('.reel', (r,k)=>r.findIndex(x=>x.dataset.key[0]===k), kind);
    if (i<0) return console.log('no', kind); const el = p.locator('.reel').nth(i); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(2600); await p.screenshot({path:name}); return el; };
  await shot('w','r_word.png'); await shot('m','r_multi.png');
  const g = await shot('w','r_x.png');
  // guess reel = key starts with w but has .rq
  const gi = await p.$$eval('.reel', r=>r.findIndex(x=>x.querySelector('.rq')));
  const ge = p.locator('.reel').nth(gi); await ge.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); await p.screenshot({path:'r_guess1.png'});
  await ge.locator('[data-g]').first().click(); await p.waitForTimeout(700); await p.screenshot({path:'r_guess2.png'});
  await shot('f','r_fact.png');
  await setCourse(p, 'hu', 'es'); await p.waitForTimeout(800);
  console.log('es reels:', await p.$$eval('.reel .rtag', t=>t.slice(0,6).map(x=>x.textContent)));
  // courses based on English or German get picture cards too, with the meaning in the course's base language
  for (const [from, to, ui, cs] of [['en','es','en','light'],['de','it','de','dark']]) { const V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab[to];
    const q = await (await b.newContext({viewport:{width:375,height:740}, colorScheme:cs})).newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(({from, to, ui}) => { localStorage.tudtad2 = JSON.stringify({ui, pcv:1, courses:[{from,to}], course:0}); }, {from, to, ui});
    await q.goto('http://localhost:8765/index.html'); await q.waitForTimeout(1000); await q.click('nav button[data-t="feed"]'); await q.waitForTimeout(500);
    const w = await q.$$eval('.reel', a => a.filter(e => e.querySelector('.rword')).map(e => [e.querySelector('.rword').firstChild.textContent, e.querySelector('.rmean').textContent])), all = Object.values(V).flat();
    if (!w.length) errs.push(`${from}->${to}: no picture cards`); console.log(from, to, JSON.stringify(w.slice(0,4)));
    for (const [a, m] of w) if (!all.some(z => z[0] === a && z[from === 'en' ? 4 : 5] === m)) errs.push(`${from}->${to}: ${a} = ${m}`);
    await q.locator('.reel:has(.rword)').first().scrollIntoViewIfNeeded(); await q.waitForTimeout(1500); await q.screenshot({path:`r_${from}.png`});
    await q.locator('.reel:has([data-g])').first().scrollIntoViewIfNeeded(); await q.waitForTimeout(1500); await q.locator('.reel.play [data-g]').first().click().catch(() => {}); await q.waitForTimeout(500); await q.screenshot({path:`r_${from}_g.png`}); await q.context().close(); }
  { const src = require('fs').readFileSync('/home/user/tudtad2/index.html', 'utf8').match(/const wordEm = (.*?);   \/\//)[1];   // no word of any language leaves its button or card on small phones
    const q = await (await b.newContext({viewport:{width:320,height:640}})).newPage(); await q.addInitScript(() => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'de'}], course:0}); });
    await q.goto('http://localhost:8765/index.html'); await q.waitForTimeout(1000); await q.click('nav button[data-t="feed"]'); await q.waitForTimeout(500);
    for (let i = 0; i < 12 && !(await q.$('.rword') && await q.$('.rq button')); i++) { await q.evaluate(() => { const f = document.querySelector('#feed'); f.scrollTop = f.scrollHeight; }); await q.waitForTimeout(250); }
    for (const w of [320, 375, 430]) { await q.setViewportSize({width:w, height:640}); const bad = await q.evaluate(async src => { const wordEm = eval('(' + src + ')'), V = (await (await fetch('bank.json')).json()).vocab, out = [];
        const all = [...new Set(Object.values(V).flatMap(l => Object.values(l).flat()).map(z => z[0]))].filter(z => z.split(/[\s-]+/).some(t => t.length > 7)); if (all.length < 1000) out.push('too few words');
        for (const [sel, boxSel] of [['.rq button', null], ['.rword', '.rv']]) { const el = document.querySelector(sel); if (!el) { out.push('no ' + sel); continue; } const box = boxSel ? el.closest(boxSel) : el, tn = [...el.childNodes].find(n => n.nodeType === 3), rg = document.createRange();
          for (const t of all) { el.style.setProperty('--n', wordEm(t)); tn.textContent = t; rg.selectNodeContents(tn); const r = rg.getBoundingClientRect(), c = box.getBoundingClientRect(); if (r.right > c.right - 1 || r.left < c.left + 1) out.push(sel + ' ' + t); } }
        return out.slice(0, 6); }, src); if (bad.length) errs.push(w + ': ' + bad.join(' | ')); }
    for (const [w, h] of [[320,560],[375,553],[375,667],[390,700],[390,780],[390,790],[430,932]]) { await q.setViewportSize({width:w, height:h});   // like and copy never cover an answer, before or after answering
      for (const done of [0, 1]) { const hit = await q.evaluate(done => { const r = document.querySelector('.reel:has(.rq)'), box = e => e.getBoundingClientRect(); r.scrollIntoView(); r.querySelectorAll('.rq button').forEach(e => { e.textContent = 'der Kugelschreiber'; e.style.setProperty('--n', 9); });
          r.querySelector('.rmean')?.remove(); if (done) r.querySelector('.rq').insertAdjacentHTML('afterend', '<span class="rmean">der Kugelschreiber = golyóstoll</span>');
          const cover = [...r.querySelectorAll('.side button')].some(s => [...r.querySelectorAll('.rq button,.rmean')].some(o => { const a = box(s), c = box(o); return a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; })), pic = box(r.querySelector('.rpic')), tag = box(r.querySelector('.rtag')); return [cover && 'covered', pic.top < tag.bottom - 8 && 'picture under the title'].filter(Boolean).join(); }, done);
        if (hit) errs.push(`${w}x${h} ${done}: ${hit}`); } }
    await q.context().close(); }
  // phone held sideways: nothing on any card is cut off or under the like and copy buttons, before and after a guess
  await Promise.all([['pt',740,360],['ru',667,335],['de',844,390]].map(async ([to, width, height]) => { const q = await (await b.newContext({viewport:{width, height}, reducedMotion:'reduce'})).newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(to => { localStorage.tudtad2 = JSON.stringify({ui:'hu', pcv:1, courses:[{from:'hu',to}], course:0}); }, to);
    await q.goto('http://localhost:8765/index.html'); await q.waitForTimeout(800); await q.click('nav button[data-t="feed"]'); await q.waitForTimeout(500);
    for (let k = 0; k < 4; k++) { await q.evaluate(() => [...document.querySelectorAll('.reel')].pop().scrollIntoView()); await q.waitForTimeout(150); }   // more cards load near the end, so every kind is there
    const cut = await q.evaluate(() => { document.querySelectorAll('.rq').forEach(e => e.querySelector('button').click()); const seen = {}, out = [];
      for (const r of document.querySelectorAll('.reel')) { const m = r.querySelector('.rmid'), c = m.getBoundingClientRect(), s = r.querySelector('.side').getBoundingClientRect(), kind = m.querySelector('.rq') ? 'guess' : m.querySelector('.rword') ? 'word' : 'fact'; seen[kind] = 1;
        for (const e of m.querySelectorAll('.rword,.rmean,.rfact,.rq button,.rpic')) { const a = e.getBoundingClientRect(); if (!a.width) continue;
          if (a.top < c.top - 1 || a.bottom > c.bottom + 1 || a.right > s.left && a.bottom > s.top) out.push(`${kind} ${e.className} ${e.textContent.slice(0,20)} ${Math.round(a.top - c.top)}..${Math.round(c.bottom - a.bottom)}`); } }
      return [Object.keys(seen).length, [...new Set(out)].slice(0,6)]; });
    await q.screenshot({path:`side-${to}.png`}); if (cut[0] < 3 || cut[1].length) errs.push(`sideways ${to}: ${JSON.stringify(cut)}`);
    // a tapped topic shows its whole card, wherever the stop is; so does its open word list, and all five pairs of the match game
    await q.click('nav button[data-t="words"]'); await q.waitForSelector('.pbtn');
    const inside = sel => q.evaluate(sel => { const t = document.querySelector('header').getBoundingClientRect().bottom, u = document.querySelector('nav').getBoundingClientRect().top; return [...document.querySelectorAll(sel)].map(e => e.getBoundingClientRect()).filter(r => r.width && (r.top < t - 1 || r.bottom > u + 1)).length; }, sel);
    for (const [n, block] of [[0,'center'],[2,'start'],[4,'center'],[7,'end']]) { await q.evaluate(([n, block]) => { const e = document.querySelectorAll('.pbtn')[n], v = document.querySelector('nav').offsetHeight + 8; if (!document.querySelector('#pbub').hidden) document.querySelector('#v-words').click(); e.style.scrollMargin = `70px 0 ${v}px`; e.scrollIntoView({block}); }, [n, block]);
      await q.waitForTimeout(150); await q.locator('.pbtn').nth(n).click(); await q.waitForTimeout(350); const c = await inside('#pbub'), hit = await q.evaluate(n => { const a = document.querySelector('#pbub').getBoundingClientRect(), z = document.querySelectorAll('.pbtn')[n].getBoundingClientRect(); return a.left < z.right && a.right > z.left; }, n);
      await q.screenshot({path:`side-c${n}-${to}.png`}); await q.click('.wlist summary'); await q.waitForTimeout(200); const o = await inside('#pbub'); if (n === 2) await q.screenshot({path:`side-l-${to}.png`}); await q.click('.wlist summary'); if (c || o || hit) errs.push(`sideways card ${to} ${n}: ${[c, o, hit]}`); }
    await q.setViewportSize({width:390, height:760}); await q.evaluate(() => { document.querySelector('#v-words').click(); const e = document.querySelectorAll('.pbtn')[7]; e.scrollIntoView({block:'center'}); e.click(); });
    for (const v of [{width, height}, {width:390, height:760}, {width, height}]) { await q.setViewportSize(v); await q.waitForTimeout(250); const o = await inside('#pbub, .pbtn.on'); if (o) errs.push(`turned to ${v.width}: ${o} of card and stop out of view ${to}`); }   // turning the phone with the card open
    await q.click('#umatch'); await q.waitForSelector('.mt'); await q.waitForTimeout(200); if (await inside('.mt')) errs.push('sideways match: pairs out of view ' + to); await q.screenshot({path:`side-m-${to}.png`}); await q.click('#mquit');
    // a question fits too: all four options, then the Next button, without scrolling and without the options moving
    await q.click('nav button[data-t="words"]'); if (!(await q.isVisible('#ugo'))) await q.$eval('.pbtn.cur', e => e.click()); await q.waitForSelector('#ugo'); await q.$eval('#ugo', e => e.click()); await q.waitForSelector('#v-words .opt');
    for (let k = 0; k < 4 && await q.$('#v-words .opt'); k++) { const at = () => q.evaluate(() => { const nav = document.querySelector('nav').getBoundingClientRect().top, z = [...document.querySelectorAll('#v-words .opt, #wnext')].map(e => e.getBoundingClientRect()); return {top:Math.round(z[0].top), over:Math.round(Math.max(...z.map(r => r.bottom)) - nav), cut:[...document.querySelectorAll('#v-words .opt, .qcard')].some(e => e.scrollWidth > e.clientWidth + 1)}; });
      const x = await at(); await q.click('#v-words .opt'); await q.waitForTimeout(450); const y = await at(); if (k === 0) await q.screenshot({path:`side-q-${to}.png`});
      if (x.over > 0 || y.over > 0 || x.cut || y.cut || Math.abs(x.top - y.top) > 1) errs.push(`sideways question ${to}: ${JSON.stringify([x, y])}`); await q.click('#wnext'); }
    await q.context().close(); }));
  console.log('errors', errs); await b.close();
})();
