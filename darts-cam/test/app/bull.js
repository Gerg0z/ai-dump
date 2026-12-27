const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');await p.waitForTimeout(200);
const ok=(n,a,b)=>console.log((JSON.stringify(a)===JSON.stringify(b)?'ok   ':'FAIL ')+n,JSON.stringify(a));
const st=()=>p.evaluate(()=>{const G=window.__dc.state();return {cur:G.cur,starter:G.starter,bull:!!G.bull,q:G.bull&&G.bull.q,turn:G.turn.length,round:G.round,log:G.log.length}});
const thr=(x,y,cam=1)=>p.evaluate(([x,y])=>{const D=window.__dc;D.addDart(...scoreAt(x,y),{x,y,mm:Math.hypot(x,y),ix:.5,iy:.5});const G=D.state();},[x,y]);
const nx=()=>p.click('#next');
await p.evaluate(()=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'501',out:'double',n:'2'},names:['A','B','C'],cam:true,first:'bull'})});
ok('starts with the bull',(await st()).bull,true);await p.screenshot({path:'b1.png'});
await thr(20,0);await p.screenshot({path:'b2.png'});ok('one dart ends the go',await p.isDisabled('#add'),true);await nx();await thr(0,8);await nx();await thr(9,0);await nx();
let s=await st();ok('B and C level, throw again',[s.bull,s.q,s.cur],[true,[1,2],1]);await p.screenshot({path:'b3.png'});
await thr(30,0);await nx();await p.click('#undo');await p.click('#undo');ok('undo in the bull',[(await st()).cur,(await st()).turn],[1,0]);
await thr(60,0);await nx();await thr(0,40);await nx();s=await st();ok('C starts',s,{cur:2,starter:2,bull:false,q:null,turn:0,round:1,log:0});await p.waitForTimeout(100);await p.screenshot({path:'b4.png'});
await p.evaluate(()=>{const D=window.__dc;for(let i=0;i<3;i++)D.addDart(20,1)});await nx();s=await st();ok('then A, same round',[s.cur,s.round],[0,1]);
await p.evaluate(()=>{const D=window.__dc;for(let i=0;i<3;i++)D.addDart(20,1)});await nx();await p.evaluate(()=>{const D=window.__dc;for(let i=0;i<3;i++)D.addDart(20,1)});await nx();s=await st();ok('round 2 with C',[s.cur,s.round],[2,2]);
await p.evaluate(()=>{const D=window.__dc,G=D.state();G.st.p[2].score=40;D.addDart(20,2)});await p.click('#nl');ok('next leg: A',(await st()).cur,0);
// everybody misses
await p.evaluate(()=>window.__dc.newGame({mode:'cricket',opts:{rounds:'0'},names:['A','B'],cam:true,first:'bull'}));await nx();await nx();ok('two misses: again',(await st()).q,[0,1]);
await thr(5,0);await nx();await thr(7,0);await nx();s=await st();ok('in the bull beats just outside',[s.bull,s.cur],[false,0]);
// by hand, through the setup
await p.evaluate(()=>window.__dc.show('home'));await p.click('[data-group=x01]');await p.click('#sufirstw button[data-v=bull]');await p.evaluate(()=>{const c=document.getElementById('sucam');if(c.checked)c.click();document.getElementById('sufirstw').scrollIntoView({block:'center'})});await p.screenshot({path:'b5.png'});
await p.click('#suform .pri');await p.waitForTimeout(200);await p.screenshot({path:'b6.png'});await p.click('#bullp [data-p="1"]');s=await st();ok('tapped player starts',[s.bull,s.cur,s.starter],[false,1,1]);
await p.click('#undo');ok('undo brings the choice back',(await st()).bull,true);
// the computer throws too
await p.evaluate(()=>window.__dc.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['A','Computer'],cam:true,bot:1,lvl:'8',first:'bull'}));await thr(50,0);await nx();await p.waitForTimeout(2600);s=await st();ok('computer threw, game on',[s.bull,s.log],[false,0]);console.log('starter',s.starter);
await p.evaluate(()=>window.__dc.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['A','B'],cam:true}));ok('off: normal',(await st()).bull,false);
await p.setViewportSize({width:844,height:390});await p.evaluate(()=>window.__dc.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['A','B'],cam:true,first:'bull'}));await p.waitForTimeout(200);await p.screenshot({path:'b7.png'});
console.log('errs',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)});
