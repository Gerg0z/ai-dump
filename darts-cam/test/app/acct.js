const {chromium,devices}=require('playwright');const fs=require('fs');const O=process.env.DC_TMP+'/';
(async()=>{const b=await chromium.launch();const errs=[];const T=Date.now();
const url='http://127.0.0.1:8123/darts-cam/index.html?test&emu=8099&emua=9198';
const mk=async(nm,init)=>{const c=await b.newContext({...devices['iPhone 13']});await c.route('**/firebasejs/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(O+'node_modules/firebase/'+r.request().url().split('/').pop())}));
 await c.route('**/fonts.*',r=>r.abort());if(init)await c.addInitScript(init);const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(nm+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errs.push(nm+' c: '+m.text().slice(0,160))});await p.goto(url);return p;};
const ok=(n,v,x)=>console.log(v?'ok  ':'FAIL',n,v&&!x?'':JSON.stringify(x??''));
const until=(p,f,a)=>p.waitForFunction(f,a,{timeout:9000}).then(()=>1,()=>0);
const saved=p=>until(p,()=>{const C=window.__dc.Cloud;return C.user&&C.state==='ok'&&!C.dirty()&&!C.run});
const login=(p,sub,name)=>p.evaluate(async([sub,name])=>{const C=window.__dc.Cloud;await C.load();await C.withToken(JSON.stringify({sub,email:sub+'@example.com',email_verified:true,name}));},[sub+T,name]);
const all=p=>p.evaluate(()=>{const a=window.__dc.all();return {g:a.games.map(g=>[g.id,g.over,g.log.length]),a:a.arch.map(g=>g.id)}});
const play=(p,names,win=true)=>p.evaluate(([names,win])=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'301',out:'double',n:'1'},names,cam:false});for(let i=0;i<6;i++)D.addDart(20,1);if(win){const G=D.state();G.st.p[G.cur].score=40;D.addDart(20,2);}else D.addDart(5,1);const id=D.state().id;D.show('home');return id},[names,win]);
// no internet when the sheet opens: the button tries again once it is back
{const N=await mk('N');await N.context().route('**/firebasejs/**',r=>r.abort());await N.click('#acctb');
ok('no internet: Try again',await until(N,()=>!document.getElementById('acgo').disabled&&document.getElementById('acgo').textContent==='Try again'&&!document.getElementById('acmsg').hidden));
await N.context().unroute('**/firebasejs/**');await N.context().route('**/firebasejs/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(O+'node_modules/firebase/'+r.request().url().split('/').pop())}));
await N.click('#acgo');ok('back online: one tap and Google is ready',await until(N,()=>!document.getElementById('acgo').disabled&&document.getElementById('acgo').textContent==='Sign in with Google'&&document.getElementById('acmsg').hidden&&!!window.__dc.Cloud.ready));await N.close();}
// a guest plays, then signs in
const A=await mk('A');const g1=await play(A,['Player 1','Tom']);
await A.click('#acctb');ok('button waits for Google, then works',await until(A,()=>!document.getElementById('acgo').disabled));await A.waitForTimeout(400);await A.screenshot({path:'c_in.png'});
await login(A,'greg','Greg Test');ok('A saved',await saved(A),await A.evaluate(()=>window.__dc.Cloud.state));await A.waitForTimeout(300);await A.screenshot({path:'c_out.png'});
ok('shows who',await A.inputValue('#acname')==='Greg');await A.click('#acout [data-acx]');
await A.screenshot({path:'c_home.png'});
ok('first name filled in',await A.evaluate(()=>window.__dc.CFG.names[0])==='Greg');
const g2=await play(A,['Greg','Anna'],false);ok('A saved unfinished',await saved(A));
// second phone gets it all
const B=await mk('B');await login(B,'greg','Greg Test');await saved(B);let s=await all(B);ok('B has both games',s.g.length===2&&s.a.length===1&&s.a[0]===g1,s);
ok('B home offers the unfinished one',await B.evaluate(()=>!document.getElementById('resume').hidden));
await B.click('#rgo');ok('  with its darts',await B.evaluate(()=>window.__dc.state().turn.length===1&&window.__dc.state().log.length===2));
// finish it on B, A sees it; settings follow
await B.evaluate(()=>{const D=window.__dc,G=D.state();G.turn=[];G.st.p[G.cur].score=40;D.addDart(20,2);D.show('set');const l=document.getElementById('line-checkout');l.value='Good one';l.dispatchEvent(new Event('input'));});ok('B saved',await saved(B));await B.waitForTimeout(100);await B.evaluate(()=>window.__dc.Cloud.sync());
await A.evaluate(()=>window.__dc.Cloud.sync());s=await all(A);ok('A sees it finished',s.g.find(g=>g[0]===g2)[1]!=null&&s.a.length===2,s);
ok('own line reached A',await A.evaluate(()=>(window.__dc.CFG.lines||{}).checkout)==='Good one');
// reload keeps the sign-in
await A.reload();ok('still signed in after reload',await saved(A)&&await A.evaluate(()=>window.__dc.Cloud.user.displayName==='Greg Test'));
// offline: played, then sent later
await A.context().setOffline(true);await A.evaluate(()=>firebase.firestore().disableNetwork());const g3=await play(A,['Greg','Leo']);await A.waitForTimeout(1500);
ok('offline game kept as unsaved',await A.evaluate(()=>window.__dc.Cloud.dirty()));
await A.context().setOffline(false);await A.evaluate(()=>firebase.firestore().enableNetwork());await A.evaluate(()=>window.__dc.Cloud.sync());ok('sent when back',await saved(A));
await B.evaluate(()=>window.__dc.Cloud.sync());s=await all(B);ok('B has it',s.a.includes(g3),s);
// discard reaches the other phone
const g4=await play(A,['Greg','X'],false);await A.evaluate(()=>window.__dc.Cloud.sync());await B.evaluate(()=>window.__dc.Cloud.sync());ok('B has g4',(await all(B)).g.some(g=>g[0]===g4));
await A.evaluate(()=>window.__dc.show('home'));await A.click('#rdrop');await saved(A);await B.evaluate(()=>window.__dc.Cloud.sync());ok('discard reaches B',!(await all(B)).g.some(g=>g[0]===g4));
// history cleared on A
await A.evaluate(()=>window.__dc.show('hist'));await A.click('#histclear');await A.click('#histclear');await saved(A);await B.evaluate(()=>window.__dc.Cloud.sync());s=await all(B);ok('cleared list on B, statistics stay',s.g.length===0&&s.a.length===3,s);
const C0=await mk('C0');await login(C0,'greg','Greg Test');await saved(C0);s=await all(C0);ok('new phone: same',s.g.length===0&&s.a.length===3,s);
// somebody else signs in on B after signing out
ok('sign out',await B.evaluate(()=>window.__dc.Cloud.signOut()));s=await all(B);ok('B is empty',!s.g.length&&!s.a.length&&!await B.evaluate(()=>window.__dc.CFG.names.length),s);
const g5=await play(B,['Guest','Y']);await login(B,'anna','Anna Other');await saved(B);s=await all(B);ok('Anna has only the guest game',s.a.length===1&&s.a[0]===g5,s);
// one match deleted in the statistics
await A.evaluate(()=>window.__dc.show('stats'));const del=await A.getAttribute('.match','data-id');await A.click('.match summary');await A.click('.match .mdel');await A.click('.match .mdel');await saved(A);await C0.evaluate(()=>window.__dc.Cloud.sync());s=await all(C0);ok('a deleted match leaves the other phone',s.a.length===2&&!s.a.includes(del),s);
// reset statistics
await A.evaluate(()=>window.__dc.show('stats'));await A.click('#streset');await A.click('#streset');await saved(A);await C0.evaluate(()=>window.__dc.Cloud.sync());s=await all(C0);ok('reset reaches the other phone',s.a.length===0,s);
const n=await A.evaluate(async()=>{const C=window.__dc.Cloud;return (await firebase.firestore().collection('dartsave').doc(C.user.uid).collection('games').get()).size});ok('and the account',n===0,n);
const g6=await play(A,['Greg','Z']);await saved(A);await C0.evaluate(()=>window.__dc.Cloud.sync());ok('new games count again',(await all(C0)).a.length===1);
// rules
console.log('rules',await B.evaluate(async()=>{const f=firebase.firestore(),me=firebase.auth().currentUser.uid,st=firebase.firestore.FieldValue.serverTimestamp(),d=f.collection('dartsave'),o={};const t=async(k,p)=>{try{await p();o[k]='ALLOWED'}catch(e){o[k]=e.code}};
 await t('own ok',()=>d.doc(me).collection('games').doc('abcdefgh').set({j:'',t:1,s:st}));
 await t('read other',()=>d.doc('other').get());await t('list other',()=>d.doc('other').collection('games').get());await t('write other',()=>d.doc('other').set({j:'',t:1,s:st}));await t('list accounts',()=>d.get());await t('all games',()=>f.collectionGroup('games').get());
 await t('extra field',()=>d.doc(me).set({j:'',t:1,s:st,x:1}));await t('huge',()=>d.doc(me).set({j:'x'.repeat(950000),t:1,s:st}));await t('bad id',()=>d.doc(me).collection('games').doc('A B').set({j:'',t:1,s:st}));return o}));
// erase
await C0.evaluate(()=>window.__dc.Cloud.erase());await login(C0,'greg','Greg Test');await saved(C0);ok('erase keeps this phone',(await all(C0)).a.length===1);
// a guest with more games than are kept in full signs in: the totals of the old ones reach the account
const F=await mk('F'),sums=p=>p.evaluate(()=>{const s=window.__dc.mySums();return [s.thrown,s.t180,s.games]});
await F.evaluate(()=>{const D=window.__dc,L=[];D.CFG.me='Fred';D.CFG.mine=['Fred'];for(let i=0;i<430;i++)L.push({id:'fold'+String(i).padStart(5,'0'),t:Date.now()-1e9+i*1000,mode:'x01',dout:true,names:['Fred','Tom'],bot:-1,lvl:'',over:0,log:[{p:0,d:[[20,3],[20,3],[20,3]],s:301,r:180,c:3},{p:1,d:[[1,1],[1,1],[1,1]],s:301,r:3,c:3}]});D.arch(L)});
const f0=await sums(F);ok('guest totals',f0[0]===1290&&f0[1]===430,f0);await login(F,'fred','Fred');ok('fred saved',await until(F,()=>{const C=window.__dc.Cloud;return C.user&&C.state==='ok'&&!C.dirty()&&!C.run})&&await saved(F));
const H=await mk('H');await login(H,'fred','Fred');await saved(H);await H.evaluate(()=>{const D=window.__dc;D.CFG.me='Fred';D.CFG.mine=['Fred']});ok('old totals on the second phone',String(await sums(H))===String(f0),[f0,await sums(H)]);
await F.evaluate(()=>window.__dc.Cloud.sync());ok('nothing counted twice',String(await sums(F))===String(f0),await sums(F));
ok('fred signs out',await F.evaluate(()=>window.__dc.Cloud.signOut()));await login(F,'fred','Fred');await saved(F);await F.evaluate(()=>{const D=window.__dc;D.CFG.me='Fred';D.CFG.mine=['Fred']});ok('totals survive signing out',String(await sums(F))===String(f0),[f0,await sums(F)]);
// no rules yet
const E=await mk('E');await login(E,'eve','Eve');await saved(E);
await E.evaluate(()=>{const C=window.__dc.Cloud;C.pass=()=>Promise.reject({code:'permission-denied'});return C.sync()});await E.click('#acctb');await E.waitForTimeout(200);console.log('msg:',await E.textContent('#acstate'));
// unsaved games block signing out
await E.evaluate(()=>{window.__dc.Cloud.touch('abcdefgh')});await E.click('#acbye');await E.waitForTimeout(300);console.log('msg:',await E.textContent('#acmsg'),'|',await E.textContent('#acbye'));
// real pop-up, as far as the emulator goes
const P=await mk('P');await P.click('#acctb');await until(P,()=>!document.getElementById('acgo').disabled);const pop=P.waitForEvent('popup',{timeout:5000}).catch(()=>null);await P.click('#acgo');const w=await pop;ok('pop-up opens',!!w,w&&w.url().slice(0,110));if(w)await w.close();
// app on the home screen goes to Google and back
const S=await mk('S',()=>{Object.defineProperty(navigator,'standalone',{value:true})});let gu='';await S.context().route('https://accounts.google.com/**',r=>{gu=r.request().url();r.fulfill({body:'google'})});await S.click('#acctb');await until(S,()=>!document.getElementById('acgo').disabled);await S.click('#acgo');await S.waitForTimeout(500);const q=new URL(gu||'http://x').searchParams;ok('home-screen app goes to Google',q.get('redirect_uri')==='http://127.0.0.1:8123/darts-cam/'&&q.get('state').length===32,q.get('redirect_uri'));
await S.goto(url+'#access_token=evil&state=wrong');await S.waitForTimeout(500);ok('foreign token refused',await S.evaluate(()=>!window.__dc.Cloud.user&&!location.hash&&window.__dc.Cloud.state==='off'));
console.log('errs',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
