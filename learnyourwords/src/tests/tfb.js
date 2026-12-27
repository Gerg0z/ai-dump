// Google sign-in sync, with a fake Firebase: remote progress with more XP is pulled in, local progress is pushed.
const {chromium} = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const page0 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('const WEB = false;', 'const WEB = true;').replace(/const FB = (null|\{[^;]*\});/, 'const FB = {apiKey:"x"};');
const srv = http.createServer((q, r) => { if (q.url.startsWith('/index.html') || q.url.split('?')[0] === '/') { r.setHeader('content-type','text/html'); return r.end(page0); }
  fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.end(d); }); }).listen(8799);
const FAKE = remote => `window.__store = ${JSON.stringify(remote)}; window.__writes = [];
  window.firebase = { apps: [], initializeApp(){ this.apps.push(1); },
    auth: Object.assign(() => ({ onAuthStateChanged(cb){ window.__cb = cb; if (window.__signed) setTimeout(()=>cb(window.__user), 0); },
      signInWithCredential(c){ window.__cred = c; window.__signed = 1; setTimeout(()=>window.__cb(window.__user), 0); return Promise.resolve(); },
      signInWithPopup(){ window.__signed = 1; setTimeout(()=>window.__cb(window.__user), 0); return Promise.resolve(); }, signOut(){ window.__cb(null); return Promise.resolve(); } }),
      { GoogleAuthProvider: Object.assign(function(){}, { credential: (i, a) => ({accessToken: a}) }) }),
    firestore: () => ({ collection: () => ({ doc: id => ({
      get: async () => window.__broken ? Promise.reject(new Error('offline')) : ({ exists: !!window.__store, data: () => window.__store }),
      set: async d => { window.__writes.push(d); window.__store = d; } }) }) }) };
  window.__user = {uid:"u1", email:"teszt@example.com", displayName:"Teszt", photoURL:""};`;
(async () => {
  const b = await chromium.launch(), errs = [], out = [];
  const run = async (remote, local, signedBefore, guest = true, broken = false) => {
    const p = await b.newPage({viewport:{width:390,height:844}}); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(FAKE(remote)); if (guest) await p.addInitScript(() => localStorage.setItem('lyw_guest', '1')); if (broken) await p.addInitScript(() => { window.__broken = 1; });
    await p.addInitScript(([l, s]) => { localStorage.setItem('tudtad2', JSON.stringify(l)); if (s) { localStorage.setItem('lyw_fb','1'); window.__signed = 1; } }, [local, signedBefore]);
    await p.goto('http://localhost:8799/index.html'); await p.waitForTimeout(1500);
    return p;
  };
  const base = {courses:[{from:"hu",to:"es"}], course:0, nick:"T", ui:"hu"};
  // 1) not signed in: button shows, tap signs in, local progress (40 XP) is pushed because remote is empty
  let p = await run(null, {...base, xp:40}, false);
  await p.click('nav button[data-t="me"]'); out.push('button: ' + await p.$eval('#gin', e => e.textContent));
  await p.click('#gin'); await p.waitForTimeout(2500);
  const w = await p.evaluate(() => window.__writes.map(d => d.xp));
  out.push('pushed xp: ' + w.join(',') + ' | shows: ' + await p.$eval('#v-me', e => (e.innerText.match(/Belépve: \S+/)||[''])[0]));
  if (!w.includes(40)) errs.push('local progress not pushed');
  if (!/Belépve: teszt@example.com/.test(await p.$eval('#v-me', e => e.innerText))) errs.push('signed-in line missing');
  await p.click('#gout'); await p.waitForTimeout(300); out.push('after sign-out button back: ' + !!(await p.$('#gin'))); await p.close();
  // 2) signed in before, remote has more XP and a German course: it replaces the local copy
  p = await run({j: JSON.stringify({...base, xp:500, courses:[{from:"hu",to:"de"}]}), xp:500}, {...base, xp:10}, true);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('tudtad2')));
  out.push('pulled xp: ' + st.xp + ' course: ' + st.courses[0].to + ' | hud: ' + await p.$eval('#crsBtn', e => e.textContent));
  if (st.xp !== 500 || st.courses[0].to !== 'de') errs.push('remote progress not pulled');
  await p.close();
  // 3) first open, no courses: welcome screen; signing in pulls the saved course and closes it
  p = await run({j: JSON.stringify({...base, xp:300, courses:[{from:"hu",to:"fr"}]}), xp:300}, {courses:[], course:0}, false);
  out.push('welcome: ' + await p.isVisible('#gin0') + ' guest: ' + await p.isVisible('#guest0'));
  await p.click('#gin0'); await p.waitForTimeout(1500);
  out.push('after sign-in welcome hidden: ' + await p.isHidden('#crs') + ' hud: ' + await p.$eval('#crsBtn', e => e.textContent));
  if (!(await p.isHidden('#crs'))) errs.push('welcome screen stayed open');
  await p.click('nav button[data-t="feed"]'); await p.waitForTimeout(500); const tags = await p.$$eval('.reel [data-say]', a => [...new Set(a.map(e => e.dataset.l))]);   // the feed follows the restored course
  if (tags.join() !== 'fr') errs.push('feed language after sign-in: ' + tags);
  await p.close();
  // 4) guest: welcome -> language picker
  p = await run(null, {courses:[], course:0}, false); await p.click('#guest0'); await p.waitForTimeout(200);
  out.push('guest -> picker: ' + await p.isVisible('[data-from="hu"]')); if (!(await p.isVisible('[data-from="hu"]'))) errs.push('guest path broken'); await p.close();
  // 5) home-screen app: tap goes to Google; coming back with #access_token signs in with it
  p = await run(null, {...base, xp:5}, false);
  await p.evaluate(() => { window.matchMedia = q => ({matches: /standalone/.test(q)}); });
  await p.route('https://accounts.google.com/**', r => r.fulfill({body: 'google'}));
  await p.click('nav button[data-t="me"]'); await Promise.all([p.waitForURL(/accounts\.google\.com/), p.click('#gin')]);
  const u = new URL(p.url()); out.push('redirect: ' + u.searchParams.get('redirect_uri') + ' type ' + u.searchParams.get('response_type'));
  if (u.searchParams.get('redirect_uri') !== 'http://localhost:8799/' || !u.searchParams.get('state')) errs.push('bad redirect');
  const st5 = u.searchParams.get('state');
  await p.goto('http://localhost:8799/#access_token=tok123&state=' + st5); await p.waitForTimeout(2500);
  out.push('back: cred ' + await p.evaluate(() => window.__cred && window.__cred.accessToken) + ' hash cleared ' + await p.evaluate(() => !location.hash));
  if ((await p.evaluate(() => window.__cred && window.__cred.accessToken)) !== 'tok123') errs.push('token not used');
  // wrong state is refused
  await p.evaluate(() => { window.__cred = null; window.alert = () => { window.__al = 1; }; });
  await p.close();
  p = await run(null, {...base}, false); await p.addInitScript(() => { window.alert = () => { window.__al = 1; }; });
  await p.goto('http://localhost:8799/#access_token=evil&state=nope'); await p.waitForTimeout(2000);
  if (await p.evaluate(() => window.__cred)) errs.push('accepted token with wrong state');
  out.push('wrong state refused: ' + !(await p.evaluate(() => window.__cred)) + ' alerted: ' + await p.evaluate(() => !!window.__al));
  await p.close();
  // 6) not signed in: sign-in is the first screen even with a course on the phone; declining is remembered and keeps the course
  p = await run(null, {...base, xp:5}, false, false);
  if (!(await p.isVisible('#gin0')) || await p.$('[data-from]')) errs.push('sign-in is not the first screen'); await p.screenshot({path:'first.png'});
  await p.click('#guest0'); if (!(await p.isHidden('#crs')) || !(await p.isVisible('.pbtn'))) errs.push('declining does not lead to the course');
  await p.reload(); await p.waitForTimeout(1200); if (await p.isVisible('#crs')) errs.push('asks again after declining'); await p.close();
  // 7) the saved copy can't be read: no language question, nothing overwritten, and a second try works
  p = await run({j: JSON.stringify({...base, xp:0, courses:[{from:"hu",to:"fr"}]}), xp:0}, {courses:[], course:0}, false, false, true);
  let said = 0; p.on('dialog', d => { said++; d.accept(); }); await p.click('#gin0'); await p.waitForTimeout(2500);
  if (!said || !(await p.isVisible('#gin0')) || await p.evaluate(() => window.__writes.length)) errs.push('unreadable save: asked for a language or overwrote it');
  await p.evaluate(() => { window.__broken = 0; }); await p.click('#gin0'); await p.waitForTimeout(1500);   // also: a saved course with 0 XP comes back
  if (!(await p.isHidden('#crs')) || !/FR/.test(await p.textContent('#crsBtn'))) errs.push('saved course with 0 XP not restored'); await p.close();
  // 8) the app stayed open here while another device earned more XP: coming back loads that, never in the middle of a round, and does not save the older copy over it
  p = await run(null, {...base, xp:100}, true); await p.addInitScript(() => { if (sessionStorage.other) window.__store = JSON.parse(sessionStorage.other); }); await p.waitForTimeout(1800);
  const back = async () => { await p.evaluate(() => { window.__old = 1; window.__writes = []; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(2200); return p.evaluate(() => !window.__old); };
  if (await back()) errs.push('reloaded without newer progress');
  await p.evaluate(j => { window.__store = {j, xp:900}; sessionStorage.other = JSON.stringify(window.__store); }, JSON.stringify({...base, xp:900}));
  await p.evaluate(() => document.querySelector('#ugo').click()); if (await back()) errs.push('sync interrupted a round');
  await p.click('#wquit'); await p.waitForSelector('.pbtn'); if (!(await back())) errs.push('newer progress from another device not loaded');
  const x8 = await p.evaluate(() => [JSON.parse(localStorage.tudtad2).xp, window.__store.xp]); if (x8.join() !== '900,900') errs.push('after coming back: ' + x8); await p.close();
  // 9) another account on the same device gets its own progress (or a fresh start), and neither account's saved copy is overwritten
  for (const [name, saved] of [['saved', {...base, xp:60, courses:[{from:"hu",to:"fr"}]}], ['new', null], ['unreadable', {...base, xp:60}]]) {
    p = await run(null, {...base, xp:100}, true); await p.waitForTimeout(1800); p.on('dialog', d => d.accept());
    if (await p.evaluate(() => window.__store.xp) !== 100) errs.push(name + ': first account not saved');
    await p.click('nav button[data-t="me"]'); await p.click('#gout'); await p.waitForTimeout(200);
    await p.addInitScript(() => { if (sessionStorage.two) { const t = JSON.parse(sessionStorage.two); window.__user = t.user; window.__store = t.store; localStorage.tudtad2 = sessionStorage.kept || localStorage.tudtad2; } });
    await p.evaluate(([sv, bad]) => { const t = {user:{uid:"u2", email:"masik@example.com", displayName:"Masik"}, store: sv && {j:JSON.stringify(sv), xp:sv.xp}}; sessionStorage.two = JSON.stringify(t); window.__user = t.user; window.__store = t.store; window.__writes = []; window.__broken = bad;
      const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'tudtad2' && this === localStorage) set.call(sessionStorage, 'kept', v); return set.call(this, k, v); }; }, [saved, name === 'unreadable']);   // 'kept': the harness reseeds localStorage on every load
    await p.click('#gin'); await p.waitForTimeout(4500);
    const r = await p.evaluate(() => ({s:JSON.parse(localStorage.tudtad2), store:window.__store, writes:window.__writes.length, uid:localStorage.lyw_uid, picker:!!document.querySelector('#crs [data-from]') && !document.querySelector('#crs').hidden}));
    const good = name === 'saved' ? r.s.xp === 60 && r.s.courses[0].to === 'fr' && r.store.xp === 60 && r.uid === 'u2' : name === 'new' ? !r.s.xp && !r.s.courses.length && r.s.ui === 'hu' && r.picker && !(r.store && r.store.xp) && r.uid === 'u2' : r.s.xp === 100 && r.store.xp === 60 && !r.writes && r.uid === 'u1' && await p.isVisible('#gin');
    if (!good) errs.push(`second account (${name}): ` + JSON.stringify({...r, s:{xp:r.s.xp, c:r.s.courses, ui:r.s.ui}}).slice(0, 400)); await p.close(); }
  console.log(out.join('\n')); console.log('errors', errs); await b.close(); srv.close();
})();
