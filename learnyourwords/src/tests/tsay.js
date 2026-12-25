// answering out loud, with a fake microphone: right word, wrong word, unknown word, silence, no permission, quitting while listening
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], B = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab;
  const open = async (to, ui, cs, sr = true, known = 0) => {
    const p = await (await b.newContext({viewport:{width:375,height:740}, colorScheme:cs})).newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(({to, ui, sr, wok}) => { localStorage.tudtad2 = JSON.stringify({ui, pcv:1, courses:[{from:'hu',to}], course:0, wok});
      window.log = []; class F { start(){ log.push(this.lang); window.R = this; this.rs = []; } stop(){ this.onend(); } abort(){ log.push('abort'); }
        said(t){ const n = this.rs.length;   // GROW: like phones that keep extending one result and never call it final; otherwise a new final result per phrase
          if (window.GROW && n) this.rs = [t.map(z => ({transcript:this.rs[0][0].transcript + ' ' + z}))]; else { const a = t.map(z => ({transcript:z})); a.isFinal = !window.GROW; this.rs = [...this.rs, a]; }
          this.onresult({results:this.rs}); } }
      if (sr) window.webkitSpeechRecognition = window.SpeechRecognition = F; else { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; } }, {to, ui, sr, wok:known ? B[to].A.filter(w => w[3] === 'fam').slice(0,-1).map(w => `${to}|A|${w[0]}`) : []});
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1000);
    if (!(await p.isVisible('#ugo'))) await p.$eval('.pbtn.cur', e => e.click()); await p.click('#ugo'); await p.waitForSelector('.qcard'); return p; };
  const hear = async (p, ...t) => { await p.evaluate(t => R.said(t), t); if (await p.evaluate(() => window.GROW) && !(await p.$('#wnext'))) await p.waitForTimeout(1350); };
  const end = (p, err) => p.evaluate(err => { if (err) R.onerror({error:err}); R.onend(); }, err || '');
  const info = async (p, to) => { const ask = await p.textContent('.qcard .word'), w = B[to].A.find(z => z[0] === ask), v = w || B[to].A.find(z => z[1] === ask); return {dir:w ? 0 : 1, right:w ? v[1] : v[0], opts:await p.$$eval('.opt span:first-child', a => a.map(e => e.textContent))}; };
  const bare = s => s.replace(/\(.*?\)/g, '').trim();
  for (const [to, ui, cs] of [['es','en','light'],['ja','hu','dark'],['ar','de','light']]) {
    const p = await open(to, ui, cs); let starts, prev; const count = () => p.evaluate(() => log.filter(z => z !== 'abort').length); if (to !== 'es') await p.evaluate(() => { window.GROW = true; });
    for (let k = 0; k < 10; k++) {
      const q = await info(p, to); if (k === 1) starts = await count(); if (k && !q.dir) errs.push(`${to}: not a "say it" question while talking`); if (k === 0) await p.click('#wsay'); else if (await p.getAttribute('#wsay', 'aria-pressed') !== 'true') errs.push(`${to}: mic not on in question ${k+1}`);
      const lang = await p.evaluate(() => R.lang); if (!lang.startsWith(q.dir ? to : 'hu')) errs.push(`${to}: listens in ${lang}, dir ${q.dir}`);
      if (k === 0) { await p.screenshot({path:`say-on-${ui}.png`}); await hear(p, 'zzz qqq'); if (!/zzz qqq/.test(await p.textContent('#wheard')) || await p.$('#wnext')) errs.push('unknown word must only ask again'); await p.screenshot({path:`say-again-${ui}.png`});
        const on = () => p.getAttribute('#wsay', 'aria-pressed'); await p.waitForTimeout(350); if (await on() !== 'true') errs.push('mic went off after a misheard word');
        for (let z = 0; z < 3; z++) { await end(p); await p.waitForTimeout(350); } if (await on() !== 'false' || await p.$('#wnext')) errs.push('silence: must stop after a while and not count');
        await p.click('#wsay'); await end(p, 'not-allowed'); if (!/Safari/.test(await p.textContent('#wheard'))) errs.push('no hint when the microphone is blocked');
        await p.click('#wsay'); await p.click('#wsay'); await p.waitForTimeout(350); if (await on() !== 'false') errs.push('second tap does not turn the mic off'); await p.click('#wsay'); }
      if (k === 4) { await hear(p, prev); if (await p.$('#wnext') || await p.isVisible('#wheard')) errs.push(`${to}: the app's own voice was taken for an answer`); }   // the previous word, still being read out
      const wrong = k % 3 === 1, w = wrong ? q.opts.find(o => bare(o) !== bare(q.right) && bare(o) !== prev) : q.right;
      prev = bare(q.dir ? q.right : await p.textContent('.qcard .word')); if (wrong) await hear(p, bare(w)); else await hear(p, 'xx', bare(w).toUpperCase());   // right answers count at once, also as a second guess
      if (!(await p.$('#wnext'))) { errs.push(`${to} ${k}: "${w}" not taken as an answer (previous: ${prev}, right: ${q.right})`); await p.click('.opt >> nth=0'); await p.click('#wnext'); continue; }
      const cls = await p.$eval('.dots i:nth-child(' + (k+1) + ')', e => e.className); if (cls !== (wrong ? 'bad' : 'ok')) errs.push(`${to} "${w}" -> ${cls}`);
      if (await p.$('#wsay')) errs.push('button still there after the answer'); await p.click('#wnext'); }
    if (await count() !== starts) errs.push(`${to}: the microphone was restarted ${await count() - starts} times during the round`);   // every restart is a chime on the phone
    await p.click('#wagain'); await p.waitForSelector('.qcard'); if (await p.getAttribute('#wsay', 'aria-pressed') !== 'true' || await count() !== starts + 1) errs.push(`${to}: mic not on in the next round`); await p.context().close(); }
  { const p = await open('es', 'en', 'light'); let k = 0, q;   // a "what does it mean" question is answered in the base language
    while ((q = await info(p, 'es')).dir && k++ < 30) { await p.click('.opt >> nth=0'); await p.click('#wnext'); if (await p.$('#wagain')) await p.click('#wagain'); }
    await p.click('#wsay'); if (await p.evaluate(() => R.lang) !== 'hu-HU') errs.push('meaning question not in Hungarian'); await hear(p, bare(q.right)); if (!(await p.$('.opt.ok'))) errs.push('meaning not accepted out loud'); await p.context().close(); }
  { const p = await open('es', 'en', 'light'); await p.click('#wsay'); await p.click('#wquit'); await p.evaluate(() => R.onend()); if (await p.evaluate(() => log.at(-1)) !== 'abort') errs.push('still listening after quitting'); await p.context().close(); }
  { const p = await open('es', 'en', 'light'); await p.click('#wsay'); await p.click('nav button[data-t="me"]'); await p.waitForTimeout(350); await p.click('nav button[data-t="words"]');   // leaving the tab turns it off
    if (await p.getAttribute('#wsay', 'aria-pressed') !== 'false') errs.push('mic still on after leaving the tab');
    await p.click('#wsay'); await p.click('.opt >> nth=0'); await p.click('#wnext'); if (await p.getAttribute('#wsay', 'aria-pressed') !== 'true') errs.push('mic not on after a tapped answer');
    await p.click('#wsay'); await p.click('.opt >> nth=0'); await p.click('#wnext'); if (await p.getAttribute('#wsay', 'aria-pressed') !== 'false') errs.push('mic back on although it was turned off'); await p.context().close(); }
  { const p = await open('es', 'en', 'light'); const q = await info(p, 'es'), w = q.opts.find(o => bare(o) !== bare(q.right)); await p.click('#wsay');   // a wrong option among the weaker guesses is not a mistake
    await hear(p, 'zzz qqq', bare(w)); if (await p.$('#wnext')) errs.push('a weaker guess counted as a mistake'); await p.context().close(); }
  for (const ui of ['en','hu','de']) { const p = await open('es', ui, 'light'); await p.setViewportSize({width:320, height:600}); const h = () => p.$eval('#wsay', e => e.offsetHeight), h0 = await h(); await p.click('#wsay');   // the button must not change height, or the screen jumps
    if (await h() !== h0) errs.push(ui + ': mic label wraps at 320px');
    await end(p, 'network'); if (!(await p.$eval('#wheard', e => { const r = e.getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect(); return !e.hidden && r.bottom <= n.top + 1; }))) errs.push(ui + ': mic message cut off at 320px'); await p.context().close(); }
  { const p = await open('es', 'en', 'light', true, 1); let t = 0;   // typed questions can be answered out loud too
    for (let k = 0; k < 40 && !t; k++) { if (await p.$('#tform')) { t = 1; const q = await info(p, 'es'); await p.click('#wsay'); await hear(p, q.right); if (!(await p.$('.opt.ok')) || !/Correct/.test(await p.textContent('.opt.ok'))) errs.push('typed question not accepted out loud'); break; }
      await p.click('.opt >> nth=0'); await p.click('#wnext'); if (await p.$('#wagain')) await p.click('#wagain'); }
    if (!t) errs.push('no typed question reached'); await p.context().close(); }
  { const p = await open('es', 'en', 'light', false); if (await p.$('#wsay')) errs.push('button shown without speech recognition'); await p.context().close(); }
  { const src = require('fs').readFileSync('/home/user/tudtad2/index.html', 'utf8'), cut = (a, z) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(z, i)); };   // recognisers write numbers as digits
    const spokenOpt = new Function('B', cut('const normW', '\n// one slip') + '\n' + cut('const NUMS', '\nfunction listen') + '\nreturn spokenOpt;')({vocab:B});
    { const J = Object.values(B.ja).flat(), kana = w => w.replace(/\(.*?\)/g, '').trim(), src2 = cut('const KANJI = ', '\nconst KANJI_RE'), map = src2.match(/"([^"]+)"\.split/)[1].split(',').map(z => z.split(' ')); if (map.length < 40) errs.push('kanji list too short');   // phones write hiragana words in kanji or katakana
      for (const [k, h] of [...map, ['イチゴ','いちご'], ['リンゴ','りんご']]) { const w = J.find(z => kana(z[0]) === h); if (!w) { errs.push('not a listed word: ' + h); continue; }
        const o = [J.find(z => z[4] === 'red')[0], w[0], J.find(z => z[4] === 'mother')[0]]; if (spokenOpt(k, {lang:'ja', dir:1, a:1, opts:o}) !== 1) errs.push(`ja: ${k} is not taken for ${h}`); if (spokenOpt(k, {lang:'ja', dir:1, a:0, opts:[o[0], o[2]]}) !== -1) errs.push(`ja: ${k} matches something else`); } }
    const normW = new Function(cut('const normW', '\n// one slip') + '\nreturn normW;')();
    for (const to in B) for (const dir of [0, 1]) { const f = dir ? 0 : 1; let n = 0;   // a listed word that contains a shorter one is never taken for the shorter one
      const W = Object.values(B[to]).flat().map(w => ({o:w[f], b:bare(w[f]).toLowerCase()})), cjk = dir && /ja|zh/.test(to);
      for (const s of W) for (const l of W) { if (l.b.length <= s.b.length || normW(l.b) === normW(s.b) || !(cjk ? l.b.includes(s.b) : ` ${l.b} `.includes(` ${s.b} `))) continue; if (n++ > 400) break;
        const k = spokenOpt(l.b, {lang:to, dir, a:0, opts:[s.o]}); if (k !== -1) errs.push(`${to} ${dir}: "${l.b}" is taken for "${s.o}"`);
        if (spokenOpt(l.b, {lang:to, dir, a:1, opts:[s.o, l.o]}) !== 1) errs.push(`${to} ${dir}: "${l.b}" not recognised next to "${s.o}"`); } }
    for (const to in B) { const N = B[to].A.filter(w => w[3] === 'num'), at = e => N.find(w => w[4] === e);
      for (const dir of [0, 1]) { const f = dir ? 0 : 1;
        for (const [h, e] of [['1','one'],['2','two'],['٢','two'],['２','two'],['20','twenty'],['100','hundred'],['1.000','thousand'],['1000','thousand']])
          if (spokenOpt(h, {lang:to, dir, a:2, opts:['red','ten',e,'five'].map(z => at(z)[f])}) !== 2) errs.push(`${to} ${dir} ${h}`);
        if (spokenOpt('2', {lang:to, dir, a:0, opts:['red','ten'].map(z => at(z)[f])}) !== -1) errs.push(to + ': a number that is not an option'); } } }
  console.log('errors', errs); await b.close();
})();
