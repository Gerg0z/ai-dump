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
  await p.locator('.reel.play [data-say]').first().click().catch(()=>{});
  await setCourse(p, 'hu', 'es'); await p.waitForTimeout(800);
  console.log('es reels:', await p.$$eval('.reel .rtag', t=>t.slice(0,6).map(x=>x.textContent)));
  console.log('said', await p.evaluate(()=>window.__said));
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
  console.log('errors', errs); await b.close();
})();
