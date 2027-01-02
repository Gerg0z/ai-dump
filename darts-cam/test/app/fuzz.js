// A random player: sets up games by tapping, throws random darts by hand, undoes, fixes, leaves, reloads and
// continues, on random screen sizes. After every tap it checks that nothing is broken.
// usage: node test/app/fuzz.js [seed] [seconds]
const {chromium}=require('playwright');
const SEED=+(process.argv[2]||Date.now()%1e6),SECS=+(process.argv[3]||50);let q=SEED*7919%2147483647+1;const rnd=()=>(q=q*48271%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
(async()=>{const b=await chromium.launch();const T=Date.now(),bad=new Map(),log=[];let games=0,done=0,taps=0,p,vp;
const fail=async(k,x)=>{if(bad.has(k))return;bad.set(k,1);const f=`fuzz_${SEED}_${bad.size}.png`;await p.screenshot({path:f}).catch(()=>{});console.log('FAIL',k,JSON.stringify(x??''),'|',vp.join('x'),f,'\n     last taps:',log.slice(-12).join(' > '))};
const check=async()=>{const r=await p.evaluate(()=>{document.getAnimations().forEach(a=>{try{a.finish()}catch(e){}});const W=innerWidth,o=[],D=document,G=window.__dc.state();
  if(D.documentElement.scrollWidth>W+1)o.push(['page is wider than the screen',D.documentElement.scrollWidth-W]);
  const t=D.body.innerText.match(/.{0,30}(undefined|NaN|\[object|Infinity|null\b).{0,30}/);if(t)o.push(['odd text on screen',t[0]]);
  for(const e of D.querySelectorAll('button,.pc,.tile,input,select')){const c=e.getBoundingClientRect();if(!c.width||!c.height||e.closest('#tabs,.ctab,table')||getComputedStyle(e).visibility==='hidden')continue;
    let s=e.parentElement,scr=false;while(s&&s!==D.body){if(/auto|scroll/.test(getComputedStyle(s).overflowX)&&s.scrollWidth>s.clientWidth+1)scr=true;s=s.parentElement}
    if(!scr&&(c.left<-1||c.right>W+1)&&c.right>0&&c.left<W)o.push(['cut off at the side: '+(e.id||e.className||e.tagName),Math.round(c.right-W)]);
    if(e.tagName==='BUTTON'&&!e.matches('.mc')&&e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.innerText.trim())o.push(['text does not fit: '+(e.id||e.className||e.innerText).slice(0,40),e.innerText.slice(0,40)]);}
  if(G&&G.mode==='x01'&&G.st.p.some(x=>!(x.score>=0&&x.score<=701)))o.push(['impossible score',G.st.p.map(x=>x.score)]);
  if(G&&!(G.cur>=0&&G.cur<G.names.length))o.push(['nobody to throw',G.cur]);if(G&&G.turn.length>3)o.push(['more than three darts',G.turn.length]);
  return o});for(const [k,x] of r)await fail(k,x)};
const tap=async(s,n)=>{log.push(n||s);taps++;try{await p.click(s,{timeout:2500})}catch(e){await fail('cannot tap '+(n||s),e.message.split('\n').slice(0,1).concat((e.message.match(/<.*intercepts pointer events/)||[''])[0]))}};
const seen=s=>p.isVisible(s);
while(Date.now()-T<SECS*1000&&bad.size<8){
 vp=pick([[390,844],[320,568],[360,640],[430,932],[844,390],[667,375],[820,1180],[1280,800]]);
 const c=await b.newContext({viewport:{width:vp[0],height:vp[1]},hasTouch:true});p=await c.newPage();p.setDefaultTimeout(4000);
 await c.route(/^https?:/,r=>r.abort());p.on('pageerror',e=>fail('error: '+e.message,(e.stack||'').split('\n')[1]));
 const url='file://'+require('path').resolve(__dirname,'../..')+'/index.html?test';await p.goto(url);await p.evaluate(()=>{window.__dc.CFG.voice=false});
 for(let round=0;round<3&&Date.now()-T<SECS*1000&&bad.size<8;round++){
  await tap(`[data-group=${pick(['x01','x01','cricket','training','party'])}]`);
  if(await seen('#sumodew button'))await p.locator('#sumodew button').nth(Math.floor(rnd()*await p.locator('#sumodew button').count())).click();
  for(const box of await p.locator('#setup .seg').all())if(rnd()<.6&&await box.isVisible()){const n=await box.locator('button').count();await box.locator('button').nth(Math.floor(rnd()*n)).click().catch(()=>{})}
  for(let i=Math.floor(rnd()*rnd()*11);i>0;i--)if(await seen('#padd'))await tap('#padd');
  if(rnd()<.6&&await seen('#p1'))await p.fill('#p1',pick(['Al','Maximilian-Alexander','<b>x</b>','Zoë 🎯','O’Neil & "Co"']));
  await p.evaluate(()=>{const c=document.getElementById('sucam');if(c.checked)c.click()});await check();
  await tap('#suform .pri','start');if(await seen('#setup')){await tap('#padd','add: one team');await tap('#suform .pri','start again')}await p.waitForTimeout(60);if(!await p.evaluate(()=>!!window.__dc.state())){await fail('game did not start');break}
  games++;log.push(await p.evaluate(()=>{const G=window.__dc.state();return `[${G.mode} ${G.names.length}p bot${G.bot} ${JSON.stringify(G.opts)}]`}));
  // a short game, so that it can also end
  await p.evaluate(()=>{const G=window.__dc.state();if(G.mode==='x01'&&!G.bull){G.st.p.forEach(x=>{x.score=Math.min(x.score,90)});window.__dc.save()}});
  for(let i=0,N=30+rnd()*50;i<N&&Date.now()-T<SECS*1000&&bad.size<8;i++){
   if(await seen('#overov')){done++;await check();if(rnd()<.3){await tap('#rematch');continue}await tap('#ohome');break}
   if(await seen('#legov')){await tap(rnd()<.8?'#nl':'#wu','leg');await check();continue}
   if(await seen('#bullp [data-p]')){await tap('#bullp [data-p]','bull');await check();continue}
   const r=rnd(),away=await p.evaluate(()=>{const G=window.__dc.state();return G.bot===G.cur});
   if(away){await p.waitForTimeout(400);continue}
   if(r<.72&&await p.isEnabled('#add')){await tap('#add');
     const a=await p.evaluate(()=>{const e=document.querySelector('#chips .aim');return e?e.firstChild.textContent.trim():''}),m=/^([TD]?)(\d+)$/.exec(a);
     if(m&&rnd()<.6){if(m[1])await tap(`#mult [data-k="${m[1]==='T'?3:2}"]`);await tap(m[2]==='25'?'#pick [data-n="25"]':`#nums [data-n="${m[2]}"]`,a)}
     else{if(rnd()<.4)await tap(`#mult [data-k="${pick([1,2,3])}"]`);const n=pick([0,25,50,20,19,5,1,7,16]);await tap(`#pick [data-n="${n}"]`,'dart '+n)}}
   else if(r<.8&&await p.isEnabled('#undo'))await tap('#undo');
   else if(r<.88&&await p.isEnabled('#next'))await tap('#next');
   else if(r<.93&&await p.locator('#chips button:not([disabled])').count()){await tap('#chips button:not([disabled])','fix');await tap(pick(['#pickx','#pickdel','#pick [data-n="0"]']))}
   else if(r<.96&&i>5){const a=await p.evaluate(()=>{const G=window.__dc.state();return JSON.stringify([G.id,G.cur,G.turn,G.st])});await p.reload();log.push('reload');await p.evaluate(()=>{window.__dc.CFG.voice=false});if(await seen('#rgo')){await tap('#rgo');const z=await p.evaluate(()=>{const G=window.__dc.state();return JSON.stringify([G.id,G.cur,G.turn,G.st])});if(a!==z)await fail('game changed by a reload',[a.slice(0,300),z.slice(0,300)])}else{await fail('game lost after a reload');break}}
   else if(r<.98){const s=pick([[390,844],[844,390],[320,568]]);await p.setViewportSize({width:s[0],height:s[1]});vp=s;log.push('turn '+s)}
   await check();}
  if(!await seen('#s-home')){if(await seen('#legov'))await tap('#nl','leg');if(await seen('#overov'))await tap('#ohome');else if(await seen('#gback'))await tap('#gback')}
  for(const s of ['hist','stats','set','guide','home']){if(await seen(`#tabs [data-go=${s}]`))await tap(`#tabs [data-go=${s}]`);else await p.evaluate(s=>window.__dc.show(s),s);await check()}
 }
 await c.close();}
console.log(bad.size?'':'ok   ',`seed ${SEED}: ${games} games, ${done} finished, ${taps} taps, ${bad.size} problems`);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
