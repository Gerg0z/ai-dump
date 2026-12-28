// guess cards in the feed: a missed word goes into the review (once, and the review can ask it), a right guess does not
const { chromium } = require('playwright'), V = JSON.parse(require('fs').readFileSync('/home/user/tudtad2/bank.json')).vocab;
(async () => {
  const b = await chromium.launch(), errs = [];
  await Promise.all([['hu','es','dark',320],['en','de','light',375]].map(async ([from, to, cs, width]) => { const p = await (await b.newContext({viewport:{width, height:667}, colorScheme:cs})).newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    const words = Object.entries(V[to]).flatMap(([l, a]) => a.map(z => [`${to}|${l}|${z[0]}`, z[0], z[from === 'en' ? 4 : 1]])), miss = () => p.evaluate(() => JSON.parse(localStorage.tudtad2).wmiss || []);
    await p.addInitScript(([from, to]) => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({ui:'en', pcv:1, snd:false, courses:[{from, to}], course:0}); }, [from, to]);
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.pbtn'); await p.click('nav button[data-t="feed"]'); await p.waitForSelector('.reel.play');
    let good = 0, bad = 0;
    for (let i = 0; i < 40 && !(good && bad); i++) { const el = p.locator('.reel').nth(i); await el.evaluate(e => e.scrollIntoView({behavior:'instant'})); await p.waitForTimeout(80); if (!(await el.locator('[data-g]').count())) continue;
      const before = await miss(); await el.locator('[data-g]').first().evaluate(e => e.click()); const ok = await el.locator('.rq .bad').count() === 0, text = await el.locator('.rmean').textContent(), after = await miss();
      if (ok) { good++; if (after.length !== before.length || text.includes('🔁')) errs.push(`${to}: right guess went into the review`); }
      else { if (!bad++) { await p.waitForTimeout(500); await p.screenshot({path:`guess-${to}.png`}); } const [w, m] = text.replace('🔁 ', '').split(' = '), z = words.find(z => z[0] === after[0]);
        if (after.length !== before.length + 1 || !text.startsWith('🔁') || !z || z[1] !== w || z[2] !== m) errs.push(`${to}: ${text} -> ${after[0]}`); } }
    if (!good && !bad || !bad) errs.push(to + ': no missed guess reached');
    const n = (await miss()).length; await p.click('nav button[data-t="words"]'); if (await p.textContent('#badge') !== String(n)) errs.push(to + ': badge does not show the missed words');
    await p.reload(); await p.waitForSelector('#wdue'); await p.click('#wdue'); await p.click('[data-due="ABCD"]'); if (await p.$$eval('.dots i', a => a.length) !== Math.min(n, 10)) errs.push(to + ': review round does not hold the missed words'); }));
  // with the sound effects off (the Android case) a tapped word is still read out
  // Portuguese is read by the European voice, also on Android where the first listed voice may be the Brazilian one
  for (const [ua, tag] of [['Mozilla/5.0 (Linux; Android 14)', ''], ['Mozilla/5.0 (iPhone)', 'Google ']]) { const p = await (await b.newContext({userAgent:ua})).newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(tag => { localStorage.tudtad2 = JSON.stringify({ui:'en', pcv:1, snd:!!tag, courses:[{from:'en', to:'pt'}], course:0}); window.said = []; const v = l => ({lang:l, name:tag + l, voiceURI:tag + l});
      speechSynthesis.getVoices = () => [v('pt_BR'), v('pt_PT')]; speechSynthesis.speak = u => said.push(u.voice.lang); window.SpeechSynthesisUtterance = function(t){ this.text = t; }; }, tag);
    await p.goto('http://localhost:8765/index.html'); await p.waitForSelector('.pbtn'); await p.$eval('.pbtn', e => e.click()); await p.waitForSelector('.wlist', {state:'attached'}); await p.$eval('.wlist [data-say]', e => e.click()); await p.waitForTimeout(300);
    const got = await p.evaluate(() => said.join()); if (got !== 'pt_PT') errs.push(`Portuguese voice (${tag || 'Android'}): ${got}`); }
  console.log('errors', errs); await b.close();
})();
