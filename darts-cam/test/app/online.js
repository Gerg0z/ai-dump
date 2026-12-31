const {chromium,devices}=require('playwright');const fs=require('fs');const O=process.env.DC_TMP+'/';
(async()=>{const b=await chromium.launch();const errs=[];
const url='file://'+require('path').resolve(__dirname,'../..')+'/index.html?test&emu=8099';
const mk=async(nm,u)=>{const c=await b.newContext({...devices['iPhone 13']});await c.route('**/firebasejs/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(O+'node_modules/firebase/'+r.request().url().split('/').pop())}));
 await c.route('**/fonts.*',r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(nm+': '+e.message));
 await p.addInitScript(()=>{window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>window.__said.push(u.text),addEventListener(){}}});});
 await p.goto(u||url);return p;};
const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);
const st=p=>p.evaluate(()=>{const g=window.__dc.state();return g&&{cur:g.cur,turn:g.turn.map(d=>d.l).join(),sc:g.st.p.map(x=>x.score),over:g.over,leg:g.leg,log:g.log.length,names:g.names}});
const same=async(a,b2)=>JSON.stringify(await st(a))===JSON.stringify(await st(b2));
const until=async(p,f,a)=>p.waitForFunction(f,a,{timeout:8000}).then(()=>1,()=>0);
const dart=async(p,k,n)=>{await p.click('#add');await p.click(`#mult [data-k="${k}"]`);await p.click(`#pick [data-n="${n}"]`);};
const A=await mk('A'),B=await mk('B'),C=await mk('C');
await A.click('[data-act=online]');await A.fill('#onname','Greg');await A.waitForTimeout(350);await A.screenshot({path:O+'o1.png'});await A.uncheck('#oncam');
await A.click('.seg [data-v="301"]');await A.fill('#on-n','2');await A.click('#oncreate');
ok('room made',await until(A,()=>/^[A-Z2-9]{6}$/.test(document.getElementById('oncodeb').textContent)));
const code=await A.innerText('#oncodeb');
// bad code, then two joining at the very same moment
await B.click('[data-act=online]');await B.fill('#onname','<b>Anna</b>');await B.uncheck('#oncam');await B.fill('#oncode','ZZZZZZ');await B.click('#onform .onjoin .pri');
ok('bad code told',await until(B,()=>/No game with/.test(document.getElementById('onmsg').textContent)));
await B.fill('#onname',"Anna");await B.fill('#oncode','https://x/?join='+code.toLowerCase());ok('pasted link gives code',await B.inputValue('#oncode')===code);
const url2=url.replace('?test','?join='+code+'&test');
await C.goto(url2);ok('invite link opens join',await C.inputValue('#oncode')===code&&await C.isVisible('#online'));await C.goto(url);await C.click('[data-act=online]');await C.fill('#oncode',code);await C.fill('#onname','Ben');await C.uncheck('#oncam');
await Promise.all([B.click('#onform .onjoin .pri'),C.click('#onform .onjoin .pri')]);
ok('both joined at once',await until(A,()=>document.querySelectorAll('#onseats li').length===3));
await A.waitForTimeout(200);await A.screenshot({path:O+'o2.png'});
await C.click('#onleave');ok('leaving frees the seat',await until(A,()=>document.querySelectorAll('#onseats li').length===2));
await A.click('#ongo');ok('B gets the game',await until(B,()=>window.__dc.state()&&!document.getElementById('s-game').hidden));
ok('B cannot throw for A',await B.isDisabled('#add')&&await B.isDisabled('#next'));
await dart(A,3,20);ok('dart shows live',await until(B,()=>window.__dc.state().turn.length===1));await B.screenshot({path:O+'o3.png'});
await dart(A,3,20);await dart(A,3,20);ok('turn passes',await until(B,()=>window.__dc.state().cur===1)&&await same(A,B));
console.log('   B heard',await B.evaluate(()=>window.__said));
// A takes the turn back at the same moment B throws: one wins, both agree
await Promise.all([A.evaluate(()=>document.getElementById('undo').click()),B.evaluate(()=>window.__dc.addDart(5,1))]);await A.waitForTimeout(1500);ok('clash ends in agreement',await same(A,B));console.log('   ',JSON.stringify(await st(A)));
// the thrower loses the connection for a moment: the dart arrives afterwards
{const s0=await st(A),p=s0.cur?B:A,o=s0.cur?A:B;await p.context().setOffline(true);await p.evaluate(()=>window.__dc.addDart(1,1));await p.waitForTimeout(1500);await p.context().setOffline(false);ok('dart thrown offline arrives',await o.waitForFunction(([n,c])=>window.__dc.state().turn.length>n||window.__dc.state().cur!==c,[s0.turn?s0.turn.split(',').length:0,s0.cur],{timeout:20000}).then(()=>1,()=>0)&&await same(A,B));}
// play on by whoever's turn it is until the match (2 legs) is over, reload one phone midway
let reload=0;const aim=(l,k)=>{};
for(let i=0;i<120;i++){const s=await st(A);if(s.over!=null)break;
 if(s.leg!=null){await A.click('#nl');await until(B,()=>window.__dc.state().leg==null);continue;}
 if(i>=1&&!reload++){await B.reload();await B.click('#rgo');ok('B back after reload',await until(B,()=>window.__dc.Net.rev>0)&&await until(B,()=>window.__dc.state().online)&&(await B.waitForTimeout(300),await same(A,B)));}
 const p=s.cur?B:A;await until(p,c=>window.__dc.state().cur===c,s.cur);
 const n0=s.log;await p.evaluate(()=>{const D=window.__dc,G=D.state(),n=G.log.length;for(let k=0;k<3&&D.state().log.length===n;k++){const g=D.state(),l=g.st.p[g.cur].score-g.turn.reduce((a,d)=>a+d.v,0),q=(aimPlan(l,3-g.turn.length,true)[0]||{l:'20'}).l;const m=q==='Bull'||q[0]==='D'?2:q[0]==='T'?3:1;D.addDart(q==='Bull'||q==='25'?25:+q.replace(/\D/g,''),m);}});
 const o=p===A?B:A;if(!await until(o,n=>window.__dc.state().log.length>n,n0)){ok('sync at '+i,false);break;}}
const f=await st(A);ok('match over on both',f.over!=null&&await same(A,B));await B.waitForTimeout(300);await B.screenshot({path:O+'o4.png'});
await B.click('#rematch');ok('rematch reaches A',await until(A,()=>window.__dc.state().over==null&&window.__dc.state().log.length===0));
// Ben starts a local game: the online one must not take over
await A.click('#gback');await A.evaluate(()=>window.__dc.newGame({mode:'x01',opts:{start:'501',out:'double',legs:'1'},names:['Solo'],cam:false}));
if((await st(B)).cur===0){await A.evaluate(()=>0);}await B.waitForTimeout(300);ok('local game untouched',(await st(A)).names[0]==='Solo');
// new phone joins a running game under the old name; stranger cannot
const D=await mk('D');await D.click('[data-act=online]');await D.fill('#oncode',code);await D.fill('#onname','Zoli');await D.uncheck('#oncam');await D.click('#onform .onjoin .pri');ok('stranger refused',await until(D,()=>/already started/.test(document.getElementById('onmsg').textContent)));
await D.fill('#onname','anna');await D.click('#onform .onjoin .pri');ok('Anna back on a new phone',await until(D,()=>window.__dc.state()&&!document.getElementById('s-game').hidden));
// rules and hostile content
console.log('rules',await D.evaluate(async code=>{const f=firebase.firestore(),T=firebase.firestore.FieldValue.serverTimestamp(),d=f.collection('darts'),t=p=>p.then(()=>'ALLOWED',e=>e.code);const cur=(await d.doc(code).get()).data();
 return {skipRev:await t(d.doc(code).set({r:cur.r+2,j:'{}',t:T})),overwrite:await t(d.doc(code).set({r:1,j:'{}',t:T})),list:await t(d.get()),del:await t(d.doc(code).delete()),badCode:await t(d.doc('abc').set({r:1,j:'{}',t:T})),extra:await t(d.doc('AAAAAA').set({r:1,j:'{}',t:T,x:1})),big:await t(d.doc('AAAAAB').set({r:1,j:'x'.repeat(200000),t:T})),users:await t(f.collection('users').doc('a').get())}},code));
await D.evaluate(async code=>{const f=firebase.firestore(),d=f.collection('darts').doc(code),c=(await d.get({source:'server'})).data(),j=JSON.parse(c.j);const x='<img src=x onerror="window.__xss=1">';j.G.names[0]=x;j.G.st.p[0].score=x;j.G.st.p[0].last=x;j.G.msg=x;j.G.turn=[{n:20,m:1,v:20,l:x}];j.G.log=[{p:0,d:[[x,1]],s:x,r:x,c:3}];j.G.__proto__x=1;await d.set({r:c.r+1,j:JSON.stringify(j),t:firebase.firestore.FieldValue.serverTimestamp()});},code);
await B.waitForTimeout(800);await B.evaluate(()=>window.__dc.show('stats'));await B.waitForTimeout(300);ok('hostile room does nothing',!(await B.evaluate(()=>window.__xss||document.querySelector('#sb img,#stbody img')))&&!(await D.evaluate(()=>window.__xss)));

// darts thrown without a connection, and the page is closed before they are sent
{const D=await mk('D'),E=await mk('E'),go=(p,...l)=>p.evaluate(l=>l.forEach(([n,m])=>window.__dc.addDart(n,m)),l),sc=JSON.stringify,want=async(n,w)=>{let a,b2;for(let i=0;i<60;i++){[a,b2]=[await st(D),await st(E)];if(a&&b2&&sc([a.cur,a.turn,a.log])===sc(w)&&sc(a)===sc(b2))break;await D.waitForTimeout(200);}ok(n+' '+sc([a,b2].map(x=>x&&[x.cur,x.turn,x.log])),a&&b2&&sc([a.cur,a.turn,a.log])===sc(w)&&sc(a)===sc(b2));};
await D.click('[data-act=online]');await D.fill('#onname','Dan');await D.uncheck('#oncam');await D.click('#oncreate');await until(D,()=>/^[A-Z2-9]{6}$/.test(document.getElementById('oncodeb').textContent));const cd=await D.innerText('#oncodeb');
await E.click('[data-act=online]');await E.fill('#onname','Eve');await E.uncheck('#oncam');await E.fill('#oncode',cd);await E.click('#onform .onjoin .pri');await until(D,()=>document.querySelectorAll('#onseats li').length===2);await D.click('#ongo');await until(E,()=>window.__dc.state()&&!document.getElementById('s-game').hidden);
await go(D,[20,3]);await want('first dart',[0,'T20',0]);
await D.context().setOffline(true);await go(D,[19,3],[18,1]);await D.goto(url);await D.click('#rgo');await D.context().setOffline(false);await want('offline darts survive closing the page',[1,'',1]);
await E.goto(url);await E.evaluate(()=>{document.getElementById('rgo').click();window.__dc.addDart(7,1)});await want('a dart thrown right after opening again counts',[1,'7',1]);
// the other phone took its last dart back meanwhile: that is newer, so it wins
await go(E,[7,1],[7,1]);await want('turn over',[0,'',2]);await D.context().setOffline(true);await go(D,[3,1]);await D.goto(url);await E.click('#undo');await E.waitForTimeout(600);await D.click('#rgo');await D.context().setOffline(false);await want('the newer room wins',[1,'7,7',1]);}
console.log('errs',errs);await b.close();})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
