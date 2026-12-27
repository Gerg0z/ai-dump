const {chromium,devices}=require('playwright');const fs=require('fs');const O=process.env.DC_TMP+'/';
(async()=>{const b=await chromium.launch();const errs=[];const T=Date.now();
const url='http://127.0.0.1:8123/darts-cam/index.html?test&emu=8099&emua=9198';
const mk=async(nm,q='')=>{const c=await b.newContext({...devices['iPhone 13']});await c.route('**/firebasejs/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(O+'node_modules/firebase/'+r.request().url().split('/').pop())}));
 await c.route('**/fonts.*',r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push(nm+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errs.push(nm+' c: '+m.text().slice(0,200))});await p.goto(url+q);return p};
const ok=(n,v,x)=>console.log(v?'ok  ':'FAIL',n,v&&!x?'':JSON.stringify(x??''));
const until=(p,f,a)=>p.waitForFunction(f,a,{timeout:9000}).then(()=>1,()=>0);
const pals=p=>until(p,()=>window.__dc.Pals.state==='ok'&&!window.__dc.Cloud.dirty());
const login=(p,sub,name)=>p.evaluate(async([sub,name])=>{const C=window.__dc.Cloud;await C.load();await C.withToken(JSON.stringify({sub,email:sub+'@example.com',email_verified:true,name}));},[sub+T,name]);
const game=(p,names,me)=>p.evaluate(([names,me])=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names,cam:false});
 for(let i=0;i<3;i++)D.addDart(20,3);for(let i=0;i<3;i++)D.addDart(5,1);for(let i=0;i<3;i++)D.addDart(20,3);for(let i=0;i<3;i++)D.addDart(5,1);D.addDart(20,3);D.addDart(19,3);D.addDart(12,2);const o=D.state().over;D.show('home');return o},[names,me]);
const A=await mk('A'),B=await mk('B');
await A.evaluate(()=>{window.__dc.CFG.names[0]='Greg'});ok('9-darter counted as a win',await game(A,['Greg','Tom'])===0);
await login(A,'greg','Greg Test');await login(B,'anna','Anna Other');ok('both ready',await pals(A)&&await pals(B),[await A.evaluate(()=>window.__dc.Pals.state),await B.evaluate(()=>window.__dc.Pals.state)]);
let s=await A.evaluate(()=>window.__dc.mySums());ok('numbers',s.thrown===9&&s.t180===2&&s.wins===1&&s.pts===501&&s.darts===9,s);
// picture
await A.click('#acctb');await A.waitForTimeout(300);await A.setInputFiles('#acfile',require('path').resolve(__dirname,'../../art/win.webp'));
ok('picture set',await until(A,()=>!!window.__dc.CFG.pic),await A.evaluate(()=>(window.__dc.CFG.pic||'').length));await A.waitForTimeout(500);await A.screenshot({path:'f1.png'});
await A.setInputFiles('#acfile',__filename);await A.waitForTimeout(400);ok('not a picture: says so',await A.isVisible('#acmsg'));
await A.fill('#acname','Gregory');await A.press('#acname','Enter');s=await A.evaluate(()=>window.__dc.mySums());ok('renamed, old games still count',s.thrown===9);
ok('names list',(await A.textContent('#acas')).includes('Greg'));
// friends
await A.click('#actabs [data-t=friends]');const code=await A.evaluate(()=>window.__dc.Pals.code);ok('code',/^[A-Z2-9]{8}$/.test(code),code);await A.waitForTimeout(200);await A.screenshot({path:'f2.png'});
const add=async(p,t)=>{await p.fill('#frin',t);await p.click('#frgo');await until(p,()=>!document.getElementById('frgo').disabled&&!document.getElementById('frmsg').hidden);await p.waitForTimeout(150);return p.textContent('#frmsg')};
ok('own code',/own code/.test(await add(A,code)));ok('unknown code',/Nobody/.test(await add(A,'ABCDEFGH')));ok('short code',/full friend code/.test(await add(A,'ABC')));
await B.click('.li[data-acct=friends]');ok('request',/Request sent/.test(await add(B,'https://x/?friend='+code)),await B.textContent('#frmsg'));
ok('A sees who asks',await until(A,()=>/Anna/.test(document.getElementById('frlist').textContent)&&/Accept/.test(document.getElementById('frlist').textContent)));await A.waitForTimeout(200);await A.screenshot({path:'f3.png'});
// invites are refused before they are friends
const auid=await A.evaluate(()=>window.__dc.Pals.uid),buid=await B.evaluate(()=>window.__dc.Pals.uid);
const tr=(p,f,a)=>p.evaluate(`(async()=>{const P=window.__dc.Pals,a=${JSON.stringify(a||0)};try{await (${f})(P,a);return 'ALLOWED'}catch(e){return e.code||e.message}})()`);
const ST='firebase.firestore.FieldValue.serverTimestamp()';
ok('no invite before accepting',await tr(B,'(P,a)=>P.invite(a,"ABCDEF","x")',auid)==='permission-denied');
ok('asker cannot accept',await tr(B,'(P,a)=>P.accept(a)',auid)==='permission-denied');
await A.click('[data-yes]');ok('friends on both',await until(A,()=>window.__dc.Pals.friends().length===1)&&await until(B,()=>window.__dc.Pals.friends().length===1));
await until(B,()=>window.__dc.Pals.friends()[0].st);await B.waitForTimeout(700);await B.evaluate(()=>window.__dc.Pals.refresh());await B.waitForTimeout(500);
const f=await B.evaluate(()=>{const f=window.__dc.Pals.friends()[0];return [f.name,f.pic.length>100,f.st.t180,f.st.thrown]});ok('B sees name, picture, numbers',JSON.stringify(f)==='["Gregory",true,2,9]',f);
await B.click('.frb');await B.waitForTimeout(300);await B.screenshot({path:'f4.png'});
// invite: B plays with A
await B.click('[data-play]');await B.waitForTimeout(200);await B.screenshot({path:'f5.png'});await B.evaluate(()=>{const c=document.getElementById('oncam');if(c.checked)c.click()});await B.click('#oncreate');
ok('invited',await until(B,()=>/Invited/.test(document.getElementById('onfr').textContent)));await B.waitForTimeout(200);await B.screenshot({path:'f6.png'});
ok('A gets the invitation',await until(A,()=>!document.getElementById('invb').hidden));await A.waitForTimeout(300);await A.screenshot({path:'f7.png'});
await A.evaluate(()=>{window.__dc.CFG.last.cam=false});await A.click('#invgo');ok('A is in',await until(A,()=>!document.getElementById('onroom').hidden)&&await until(B,()=>document.querySelectorAll('#onseats li').length===2));await B.waitForTimeout(200);await B.screenshot({path:'f8.png'});
await B.click('#ongo');ok('game on both',await until(A,()=>window.__dc.state()&&window.__dc.state().online&&!document.getElementById('s-game').hidden)&&await until(B,()=>!document.getElementById('s-game').hidden));
await B.waitForTimeout(400);await B.screenshot({path:'f9.png'});ok('pictures on the scoreboard',await B.evaluate(()=>document.querySelectorAll('#sb .av img').length)===1);
ok('invitation gone',await until(A,()=>window.__dc.Pals.inv.length===0));
// closed lobby withdraws the invitation
await B.evaluate(()=>window.__dc.show('home'));await A.evaluate(()=>window.__dc.show('home'));await B.click('.li[data-acct=friends]');await B.click('[data-play]');await B.click('#oncreate');ok('second invite',await until(A,()=>!document.getElementById('invb').hidden));await B.click('#onleave');ok('withdrawn when closed',await until(A,()=>document.getElementById('invb').hidden));
// lifetime counter beyond 400 games
s=await A.evaluate(()=>{const D=window.__dc,a=D.all().arch.find(x=>x.over===0),n0=D.mySums().thrown;const L=[];for(let i=0;i<450;i++)L.push(Object.assign({},a,{id:'zz'+String(i).padStart(6,'0'),t:1000+i}));D.arch(D.all().arch.concat(L));return [n0,D.mySums().thrown,D.all().arch.length,D.mySums().t180,JSON.stringify(localStorage['dcam-old']).length]});ok('450 more games all counted, 400 kept',s[1]===s[0]+450*9&&s[2]===400&&s[3]===902,s);
// rules
const C=await mk('C','&friend='+code);ok('friend link asks to sign in',await C.isVisible('#acinfr'));await login(C,'eve','Eve');await pals(C);await C.waitForTimeout(300);ok('and keeps the code',await C.inputValue('#frin')===code);
const R=[['read a profile without being friends','(P,a)=>P.col("dartspro").doc(a).get({source:"server"})'],['list profiles','P=>P.col("dartspro").get({source:"server"})'],['list codes','P=>P.col("dartscode").get({source:"server"})'],['all friendships','P=>P.col("dartsfr").get({source:"server"})'],
['invite a stranger','(P,a)=>P.invite(a,"ABCDEF","x")'],['read invites of others','(P,a)=>P.col("dartsinv").doc(a).collection("in").get({source:"server"})'],['write a profile of another','(P,a)=>P.col("dartspro").doc(a).set({n:"x",p:"",c:"ABCDEFGH",j:"{}",s:'+ST+'})'],
['pre-accepted friendship','(P,a)=>P.fr(a).set({m:P.pair(P.uid,a),f:P.uid,ok:true,s:'+ST+'})'],['request in another name','(P,a)=>P.fr(a).set({m:P.pair(P.uid,a),f:a,ok:false,s:'+ST+'})'],['code for another','(P,a)=>P.col("dartscode").doc("ABCDEFGH").set({u:a})'],['huge picture','P=>P.col("dartspro").doc(P.uid).set({n:"x",p:"x".repeat(70000),c:"ABCDEFGH",j:"{}",s:'+ST+'})']];
for(const [n,fn] of R){const r=await tr(C,fn,auid);ok('refused: '+n,r==='permission-denied',r)}
ok('refused: friendship of two others',await tr(C,'(P,a)=>P.col("dartsfr").doc(a.join("_")).set({m:a,f:P.uid,ok:false,s:'+ST+'})',[auid,buid].sort())==='permission-denied');
// remove, erase, sign out
await B.click('.li[data-acct=friends]');await B.click('.frb');await B.click('.frd [data-no]');await B.click('.frd [data-no]');ok('removed on both',await until(A,()=>window.__dc.Pals.list.length===0)&&await until(B,()=>window.__dc.Pals.list.length===0));
await B.evaluate(()=>window.__dc.Cloud.erase());ok('erase, then sign-out state',await until(B,()=>window.__dc.Pals.state==='off'));
const D=await mk('D');await login(D,'greg','Greg Test');await pals(D);s=await D.evaluate(()=>[window.__dc.CFG.me,!!window.__dc.CFG.pic,window.__dc.Pals.code]);ok('other phone: same name, picture, code',s[0]==='Gregory'&&s[1]&&s[2]===code,s);
ok('sign out',await D.evaluate(()=>window.__dc.Cloud.signOut()));ok('nothing left',await D.evaluate(()=>!window.__dc.CFG.me&&!window.__dc.CFG.pic&&!window.__dc.Pals.uid));
console.log('errs',errs,Math.round((Date.now()-T)/1000)+'s');await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
