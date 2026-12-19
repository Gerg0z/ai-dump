// Google sign-in sync, with a fake Firebase: remote progress with more XP is pulled in, local progress is pushed.
const {chromium} = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const page0 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('const WEB = false;', 'const WEB = true;').replace(/const FB = (null|\{[^;]*\});/, 'const FB = {apiKey:"x"};');
const srv = http.createServer((q, r) => { if (q.url.startsWith('/index.html')) { r.setHeader('content-type','text/html'); return r.end(page0); }
  fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.end(d); }); }).listen(8799);
const FAKE = remote => `window.__store = ${JSON.stringify(remote)}; window.__writes = [];
  window.firebase = { apps: [], initializeApp(){ this.apps.push(1); },
    auth: Object.assign(() => ({ onAuthStateChanged(cb){ window.__cb = cb; if (window.__signed) setTimeout(()=>cb(window.__user), 0); },
      signInWithPopup(){ window.__signed = 1; setTimeout(()=>window.__cb(window.__user), 0); return Promise.resolve(); }, signOut(){ window.__cb(null); return Promise.resolve(); } }),
      { GoogleAuthProvider: function(){} }),
    firestore: () => ({ collection: () => ({ doc: id => ({
      get: async () => ({ exists: !!window.__store, data: () => window.__store }),
      set: async d => { window.__writes.push(d); window.__store = d; } }) }) }) };
  window.__user = {uid:"u1", email:"teszt@example.com", displayName:"Teszt", photoURL:""};`;
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const run = async (remote, local, signedBefore) => {
    const p = await b.newPage({viewport:{width:390,height:844}}); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(FAKE(remote));
    await p.addInitScript(([l, s]) => { localStorage.setItem('tudtad2', JSON.stringify(l)); if (s) { localStorage.setItem('lyw_fb','1'); window.__signed = 1; } }, [local, signedBefore]);
    await p.goto('http://localhost:8799/index.html'); await p.waitForTimeout(1500);
    return p;
  };
  const base = {courses:[{from:"hu",to:"es"}], course:0, nick:"T"};
  // 1) not signed in: button shows, tap signs in, local progress (40 XP) is pushed because remote is empty
  let p = await run(null, {...base, xp:40}, false);
  await p.click('nav button[data-t="me"]'); out.push('button: ' + await p.$eval('#gin', e => e.textContent));
  await p.click('#gin'); await p.waitForTimeout(2500);
  const w = await p.evaluate(() => window.__writes.map(d => d.xp));
  out.push('pushed xp: ' + w.join(',') + ' | shows: ' + await p.$eval('#v-me', e => (e.innerText.match(/Belépve: \S+/)||[''])[0]));
  if (!w.includes(40)) errs.push('local progress not pushed');
  await p.click('#gout'); await p.waitForTimeout(300); out.push('after sign-out button back: ' + !!(await p.$('#gin'))); await p.close();
  // 2) signed in before, remote has more XP and a German course: it replaces the local copy
  p = await run({j: JSON.stringify({...base, xp:500, courses:[{from:"hu",to:"de"}]}), xp:500}, {...base, xp:10}, true);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('tudtad2')));
  out.push('pulled xp: ' + st.xp + ' course: ' + st.courses[0].to + ' | hud: ' + await p.$eval('#crsBtn', e => e.textContent));
  if (st.xp !== 500 || st.courses[0].to !== 'de') errs.push('remote progress not pulled');
  await p.close();
  console.log(out.join('\n')); console.log('errors', errs); await b.close(); srv.close();
})();
