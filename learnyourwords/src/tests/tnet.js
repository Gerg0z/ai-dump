// the installed website opens without internet, and with a connection that hangs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
(async () => { const dir = path.join(__dirname, '..', 'urgeneralquiz-web'); let hang = false, held = [];
  const T = {html:'text/html', js:'text/javascript', json:'application/json', png:'image/png', webmanifest:'application/manifest+json'};
  const srv = http.createServer((q, r) => { if (hang) { held.push(r); return; } const f = path.join(dir, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type':T[f.split('.').pop()] || 'text/plain', 'cache-control':'no-store'}); r.end(fs.readFileSync(f)); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({viewport:{width:390, height:844}}); let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await ctx.addInitScript(() => { if (!localStorage.tudtad2) { localStorage.lyw_guest = '1'; localStorage.tudtad2 = JSON.stringify({pcv:1, courses:[{from:'hu',to:'es'}], course:0}); } });
  await p.goto(url); await p.waitForSelector('.pbtn'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
  const open = async (name, max) => { const t = Date.now(); try { await p.reload({waitUntil:'commit', timeout:20000}); await p.waitForSelector('.pbtn', {timeout:20000}); } catch (e) { errs.push(`${name}: did not open`); return; } const s = (Date.now() - t) / 1000; console.log(name, s.toFixed(1) + ' s'); if (s > max) errs.push(`${name}: took ${s.toFixed(1)} s`); };
  await open('online', 4); await ctx.setOffline(true); await open('offline', 4);
  await p.waitForSelector('#ugo'); await p.click('#ugo'); await p.click('#v-words .opt >> nth=0'); if (!(await p.$('#wnext'))) errs.push('round does not work offline');
  await ctx.setOffline(false); hang = true; await open('hanging connection', 8); hang = false; held.forEach(r => r.destroy()); await p.waitForTimeout(300);
  // a new version still arrives at the next normal opening
  const old = fs.readFileSync; fs.readFileSync = (f, ...a) => { const d = old(f, ...a); return String(f).endsWith('index.html') ? Buffer.from(String(d).replace('<title>', '<title>NEW ')) : d; };
  await p.reload(); await p.waitForSelector('.pbtn'); if (!(await p.title()).startsWith('NEW')) errs.push('new version not picked up: ' + await p.title());
  console.log('errors', errs); await b.close(); srv.close(); process.exit(); })();
