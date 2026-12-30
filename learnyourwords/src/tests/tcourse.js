// Courses: each course has its own word progress, and the meaning language follows the course (EN→DE asks in English).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const p = await b.newPage({viewport:{width:390,height:844}}); p.on('pageerror', e => errs.push(e.message));
  // an older save: shared progress (de + en words), active course EN→DE, HU→DE and HU→EN also exist
  await p.addInitScript(() => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({
    courses:[{from:"hu",to:"de"},{from:"en",to:"de"},{from:"hu",to:"en"}], course:1, lang:"en", xp:300,
    wok:["de|A|die Mutter","de|A|der Vater","en|A|mother"], wbox:{"de|A|die Mutter":[1,1]}, wmiss:[], wseen:[] }); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('tudtad2')));
  let s = await st();
  out.push(`EN→DE after migration: wok ${s.wok.length}, HU→DE stash ${s.courses[0].p && s.courses[0].p.wok.length}, HU→EN stash ${s.courses[2].p && s.courses[2].p.wok.length}, xp ${s.xp}`);
  if (s.wok.length !== 0 || !s.courses[0].p || s.courses[0].p.wok.length !== 2 || s.courses[2].p.wok.length !== 1) errs.push('migration wrong');
  // EN→DE: a round asks in English, never Hungarian
  await p.click('#ugo'); await p.waitForSelector('#v-words .qcard');
  const hu = /[áéíóöőúüű]/i, seen = [];
  for (let k = 0; k < 4; k++) {
    const cat = await p.textContent('#v-words .qcard .cat'), ask = await p.textContent('#v-words .qcard .word');
    const opts = await p.$$eval('#v-words .opt span[dir]', a => a.map(e => e.textContent));
    seen.push(`${cat.split('·')[0].trim()}: ${ask} [${opts.join(', ')}]`);
    const hungarian = (/How do you say/.test(cat) ? [ask] : opts).filter(t => hu.test(t));
    if (hungarian.length) errs.push('Hungarian in EN course: ' + hungarian.join(', '));
    if (await p.$('#tform')) await p.click('#tno'); else await p.click('#v-words .opt >> nth=0');
    await p.waitForTimeout(150); if (await p.$('#wnext')) await p.click('#wnext'); await p.waitForTimeout(100);
  }
  out.push(...seen);
  p.on('dialog', d => d.accept()); await p.click('#wquit'); await p.waitForTimeout(300);
  // switch to HU→DE: its own progress comes back; the EN→DE progress is stashed
  await p.click('#crsBtn'); await p.click('[data-ci="0"]'); await p.waitForTimeout(500);
  s = await st();
  out.push(`HU→DE active: wok ${s.wok.length} (${s.wok.slice(0,2).join(', ')}) | EN→DE stash ${s.courses[1].p && s.courses[1].p.wok.length}`);
  if (!s.wok.includes('de|A|die Mutter') || !s.courses[1].p) errs.push('switch back lost progress');
  if (!(await p.isVisible('#ugo'))) { await p.$eval('.pbtn.cur', e => e.click()); await p.waitForTimeout(300); }
  await p.click('#ugo'); await p.waitForSelector('#v-words .qcard');
  out.push('HU→DE label: ' + (await p.textContent('#v-words .qcard .cat')).split('·')[0].trim());
  // reload keeps it
  await p.reload(); await p.waitForTimeout(1500); s = await st();
  if (s.courses[0].p || !s.courses[1].p || !s.wok.includes('de|A|die Mutter')) errs.push('reload changed course stashes');
  // first open: a wrong first tap on "which language do you speak" can be undone, and nothing is saved by it
  for (const [cs, width, height] of [['light',375,553],['dark',320,568]]) { const q = await (await b.newContext({viewport:{width, height}, colorScheme:cs})).newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errs.push(e.message));
    await q.goto('http://localhost:8765/index.html'); await q.click('[data-from="de"]'); await q.waitForSelector('[data-to]'); await q.screenshot({path:`pick-${cs}.png`}); if ((await q.locator('#crsBack').boundingBox()).y > 150) errs.push('back button not in sight'); await q.click('#crsBack'); await q.click('[data-from="hu"]');
    if (await q.$('[data-to="hu"]') || !(await q.$('[data-to="de"]')) || await q.$eval('#crs', e => e.scrollTop)) errs.push('language list wrong after going back'); await q.click('[data-to="es"]'); await q.waitForSelector('.pbtn');
    const c = await q.evaluate(() => JSON.parse(localStorage.tudtad2).courses.map(c => c.from + c.to).join()); if (c !== 'hues') errs.push('courses after going back: ' + c); await q.close(); }
  // corrected words keep the progress saved under their old spelling, in the active and in the resting courses, and every renamed word exists in the bank
  { const V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab, R = eval(require('fs').readFileSync('/home/user/tudtad2/index.html', 'utf8').match(/const RENAMED = (\[\[.*?\]\]);/)[1]);
    for (const [a, z] of R) { const [l, v, w] = z.split('|'), has = w => V[l][v].some(p => p[0] === w); if (!has(w) || has(a.split('|')[2])) errs.push('renamed word: ' + z); }
    const q = await (await b.newContext()).newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(o => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({pcv:1, xp:7, courses:[{from:'hu',to:'es'},{from:'hu',to:'de',p:{wok:[o[2]], wbox:{[o[2]]:[2,1]}, wmiss:[], wseen:[]}}], course:0, wok:[o[0]], wbox:{[o[0]]:[3,99999]}, wmiss:[o[0]]}); }, R.map(r => r[0]));
    await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('.pbtn'); const g = await q.evaluate(() => { const s = JSON.parse(localStorage.tudtad2); return [s.xp, s.wok, s.wbox, s.wmiss, s.courses[1].p.wok, s.courses[1].p.wbox]; }), want = [7, [R[0][1]], {[R[0][1]]:[3,99999]}, [R[0][1]], [R[2][1]], {[R[2][1]]:[2,1]}];
    if (JSON.stringify(g) !== JSON.stringify(want)) errs.push('renamed progress: ' + JSON.stringify(g)); }
  // smallest phone, longest language names: the course name stays clear of the progress dots
  { const q = await b.newPage({viewport:{width:320, height:568}}); await q.addInitScript(() => { localStorage.tudtad2 = JSON.stringify({ui:'de', pcv:1, snd:false, courses:[{from:'hu',to:'pt'}], course:0}); });
    await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('.pbtn'); await q.evaluate(() => { if (!document.querySelector('#ugo')) document.querySelector('.pbtn').click(); document.querySelector('#ugo').click(); });
    const gap = await q.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#v-words .meta span')); return document.querySelector('.dots i').getBoundingClientRect().left - r.getBoundingClientRect().right; }); if (gap < 5) errs.push('course name runs into the dots: ' + gap); await q.close(); }
  console.log(out.join('\n')); console.log('errors', errs); await b.close();
})();
