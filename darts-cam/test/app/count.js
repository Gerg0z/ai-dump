const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');
const r=await p.evaluate(()=>{const D=window.__dc,o=[];const ok=(n,a,b)=>o.push((JSON.stringify(a)===JSON.stringify(b)?'ok   ':'FAIL ')+n+' '+JSON.stringify(a)+(JSON.stringify(a)===JSON.stringify(b)?'':' want '+JSON.stringify(b)));
 D.CFG.voice=false;D.CFG.me='A';D.CFG.mine=['A'];const $=i=>document.getElementById(i),d=(...l)=>l.forEach(([n,m])=>D.addDart(n,m)),T=[20,3],S=[20,1],X=[0,0];
 const ng=(mode,opts,names)=>D.newGame({mode,opts,names,cam:false});
 // 301: T20x3, B 60, bust, win
 ng('x01',{start:'301',out:'double',n:'2',by:'legs',first:'first'},['A','B']);
 d(T,T,T);d(S,S,S);d([20,3],[19,3],[20,1]);/*121-60-57=4 ; 20 busts*/let G=D.state();ok('bust keeps the score',G.st.p[0].score,121);
 d(S,S,S);d(T,[11,3],[14,2]);G=D.state();ok('121 out wins the leg',[G.leg,G.st.p[0].legs],[0,1]);
 let q=D.mySums();ok('after leg 1',[q.thrown,q.t180,q.pts,q.darts,q.hi,q.legs,q.x01],[9,1,301,9,121,1,1]);
 $('wu').click();G=D.state();ok('undo the winning dart',[G.leg,G.turn.length,G.st.p[0].legs,G.log.length],[null,2,0,4]);
 d([14,2]);$('nl').click();G=D.state();ok('leg 2: B starts',[G.cur,G.starter,G.round],[1,1,1]);
 d(S,S,S);d(T,T,T);d(S,S,S);d(T,[11,3],[14,2]);G=D.state();ok('match over',[G.over,G.st.p[0].legs],[0,2]);
 q=D.mySums();ok('sums',[q.thrown,q.t180,q.pts,q.darts,q.legs,q.wins,q.versus,q.f9p,q.f9d],[15,2,602,15,2,1,1,602,15]);ok('kept once',D.all().arch.length,1);
 $('undo').click();ok('undone match leaves the archive',[D.all().arch.length,D.state().over],[0,null]);d([14,2]);ok('and comes back',D.all().arch.length,1);
 // win with the first dart of a turn
 ng('x01',{start:'301',out:'double',n:'1'},['A']);G=D.state();G.st.p[0].score=40;d([20,2]);G=D.state();ok('one dart win counts one dart',[G.over,G.log[0].c,G.log[0].d.length],[0,1,1]);
 // skipped turn
 ng('x01',{start:'301',out:'double',n:'1'},['A','B']);const t0=D.mySums().thrown;d(S);$('next').click();G=D.state();ok('Next after one dart: next player',[G.cur,G.st.p[0].score,D.mySums().thrown-t0],[1,281,1]);
 $('undo').click();G=D.state();ok('undo of Next',[G.cur,G.turn.length],[0,1]);
 // change a dart
 d(T);document.querySelector('#chips [data-i="0"]').click();$('mult').querySelector('[data-k="3"]').click();$('nums').querySelector('[data-n="19"]').click();G=D.state();ok('fixed dart',[G.turn[0].l,G.turn[1].l,$('tt').textContent],['T19','T20','117']);
 // fixing the first dart so that the turn is now a win or a bust
 ng('x01',{start:'301',out:'double',n:'1'},['A','B']);G=D.state();G.st.p[0].score=60;d(S,S);document.querySelector('#chips [data-i="0"]').click();$('mult').querySelector('[data-k="2"]').click();$('nums').querySelector('[data-n="20"]').click();G=D.state();ok('fix to bust (D20 then 20 = 0 without a double)',[G.over,!!document.querySelector('#chips .bust'),G.cur,G.turn.length],[null,true,0,2]);
 // cricket 180 counts
 const n0=D.mySums().t180;ng('cricket',{rounds:'0'},['A','B']);d(T,T,T);ok('three T20 in cricket',D.mySums().t180-n0,1);
 // same name twice, odd names
 ng('x01',{start:'301',out:'double',n:'1'},['A ','a']);d(S,S,S);d(S,S,S);ok('no crash with twin names',D.state().names.length,2);
 // the game to go on with is the one played last, not the one started last
 ng('x01',{start:'301',out:'double',n:'1'},['Old','A']);const g1=D.state();ng('x01',{start:'301',out:'double',n:'1'},['New','A']);D.state().updated=Date.now()-864e5;g1.updated=Date.now()+1;D.show('home');ok('home offers the game played last',$('rwho').textContent,'Old vs A');
 D.show('hist');ok('one day',document.querySelector('.hrow small').textContent,'1 day ago');
 D.show('stats');D.show('hist');D.show('home');return o});
r.forEach(l=>console.log(l));console.log('errs',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
