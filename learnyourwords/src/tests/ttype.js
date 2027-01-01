const { chromium } = require('playwright');
const fs = require('fs');
const B = JSON.parse(fs.readFileSync('/home/user/tudtad2/bank.json'));
const fam = B.vocab.es.A.filter(p => p[3]==='fam'), m = {};
for (const [w,hu] of B.vocab.es.A) m[hu] = w;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(keys => { if (!localStorage.tudtad2) localStorage.tudtad2 = JSON.stringify({courses:[{from:"hu",to:"es"}], course:0, wok:keys}); }, fam.map(p => `es|A|${p[0]}`));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  const res = [], seen = {};
  for (let r=0; r<12 && !(res.length>4 && seen.typo && seen.end); r++) {
    await p.click('[data-u="0"]'); await p.click('#ugo');
    for (let k=0;k<10;k++){
      if (await p.$('#tform')) { const ask = await p.textContent('#v-words .qcard .word'), ans = m[ask];
        const lenient = ans.replace(/^(el|la|los|las) /,'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        const bare = lenient.toLowerCase(), kind = bare.length < 5 || /[^a-z]/.test(bare) ? '' : !seen.typo ? 'typo' : !seen.end ? 'end' : '';   // a slip inside the word counts, a wrong last letter doesn't
        if (kind) { seen[kind] = 1; await p.fill('#tin', kind==='typo' ? bare[0] + 'x' + bare.slice(1) : bare.slice(0,-1) + 'x'); await p.keyboard.press('Enter');
          const right = !!(await p.$('.dots i.ok:nth-child(' + (k+1) + ')')), note = await p.textContent('.typed');
          if (right !== (kind==='typo') || /typo/.test(note) !== right) errs.push(`${kind} on ${ans}: right=${right} note=${note}`); if (right) await p.screenshot({path:'typo.png'}); await p.click('#wnext'); continue; }
        await p.fill('#tin', lenient); await p.keyboard.press('Enter');
        res.push(`${ask}: "${lenient}" -> ${(await p.$('.typed')) ? 'REJECTED' : 'ok'} (${ans})`); if (res.length===1) await p.screenshot({path:'typed.png'});
      } else await p.click('#v-words .opt >> nth=0');
      await p.click('#wnext');
    }
    await p.waitForTimeout(400); await p.click('#whome'); await p.waitForTimeout(200);
  }
  { const fs = require('fs'), V = JSON.parse(fs.readFileSync('/home/user/tudtad2/bank.json')).vocab, src = fs.readFileSync('/home/user/tudtad2/index.html', 'utf8'), i = src.indexOf('const normW');   // iPhones type l’eau, not l'eau
    const normW = new Function(src.slice(i, src.indexOf('\n// one slip', i)) + '\nreturn normW;')(); let n = 0;
    for (const l in V) for (const w of Object.values(V[l]).flat()) if (/'/.test(w[0])) { n++; for (const c of '’‘') if (normW(w[0].replace(/'/g, c)) !== normW(w[0])) errs.push(`curly apostrophe: ${l} ${w[0]}`); }
    const oe = Object.values(V.fr).flat().filter(w => /œ/.test(w[0])); if (!oe.length) errs.push('no word with œ'); oe.forEach(w => { if (normW(w[0].replace(/œ/g, 'oe')) !== normW(w[0])) errs.push('oe for œ: ' + w[0]); });   // sœur typed as soeur
    for (const [a, w] of [['an apple','apple'],['ein Apfel','der Apfel'],['eine Tür','die Tür'],['uma maçã','a maçã'],["un'isola","l'isola"],['una casa','la casa']]) if (normW(a) !== normW(w)) errs.push(`indefinite article counts as a mistake: ${a}`);
    if (n < 300) errs.push('too few words with an apostrophe: ' + n); }
  { const W = ['C|sutil','D|matizado','A|la madre','A|el padre'].map(z => 'es|' + z), other = B.vocab.es.A.find(w => w[0] === 'la abuela'), got = {};   // a different real word: its meaning is shown; a second word with the same meaning counts
    const q = await (await b.newContext({viewport:{width:320,height:640}, colorScheme:'dark'})).newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(W => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'es'}], course:0, wok:W, wbox:Object.fromEntries(W.map(k => [k,[1,1]]))}); }, W);
    for (let r = 0; r < 25 && !(got.other && got.same); r++) { await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('#wdue'); await q.click('#wdue'); await q.click('[data-due="ABCD"]');
      while (!(await q.$('.done'))) { if (!(await q.$('#tform'))) await q.click('#v-words .opt >> nth=0'); else { const nu = await q.textContent('.qcard .word') === 'árnyalt';
          await q.fill('#tin', nu ? 'matizado' : 'la abuela'); await q.keyboard.press('Enter'); const note = await q.$('.typed') ? await q.textContent('.typed') : '', ok = /Correct/.test(await q.textContent('.opt.ok'));
          if (nu) { if (!ok || note) errs.push('same meaning not accepted: ' + note); if (await q.textContent('.opt.ok span') === 'sutil') got.same = 1; } else { got.other = 1; if (ok || !note.endsWith(`la abuela = ${other[1]}`)) errs.push('no meaning for another word: ' + note); await q.screenshot({path:'other.png'}); } }
        await q.click('#wnext'); } }
    if (!got.other || !got.same) errs.push('other-word cases not reached ' + JSON.stringify(got)); }
  // spellings that are right too: German ae, oe, ue or plain a, o, u for umlauts; a space or nothing for a hyphen
  await Promise.all(Object.entries({de:{'die Tür':'Tuer', 'der Käse':'der kaese', 'das Öl':'Oel', 'das Mädchen':'Maedchen', 'grün':'grun'}, fr:{'le pot-de-vin':'pot de vin', 'le week-end':'weekend', 'le petit-déjeuner':'petit dejeuner'}, pt:{'cor-de-rosa':'cor de rosa', 'a segunda-feira':'segunda feira'}}).map(async ([to, T]) => {
    const V = B.vocab[to], at = {}; for (const l in V) for (const z of V[l]) if (T[z[0]]) at[z[0]] = [`${to}|${l}|${z[0]}`, z[1]];
    const W = Object.keys(T), left = new Set(W), K = Object.values(at).map(a => a[0]); if (K.length !== W.length) return errs.push(to + ': spelling words missing from the bank');
    const q = await (await b.newContext({viewport:{width:375,height:740}})).newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(([K, to]) => { localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to}], course:0, wok:K, wbox:Object.fromEntries(K.map(k => [k,[1,1]]))}); }, [K, to]);
    const say = Object.fromEntries(W.map(w => [at[w][1], w]));
    for (let r = 0; r < 40 && left.size; r++) { await q.goto('http://localhost:8765/index.html'); await q.waitForSelector('#wdue'); await q.click('#wdue'); await q.click('[data-due="ABCD"]');
      while (!(await q.$('.done'))) { if (!(await q.$('#tform'))) await q.click('#v-words .opt >> nth=0'); else { const w = say[await q.textContent('.qcard .word')]; await q.fill('#tin', T[w]); await q.keyboard.press('Enter'); left.delete(w);
          if (await q.$('.typed') || !/Correct/.test(await q.textContent('.opt.ok'))) errs.push(`${T[w]} not accepted for ${w}`); }
        await q.click('#wnext'); } }
    if (left.size) errs.push(to + ': spelling cases not reached: ' + [...left]); }));
  if (!seen.typo || !seen.end) errs.push('typo cases not reached'); console.log(res.join('\n')); console.log('errors', errs); await b.close();
})();
