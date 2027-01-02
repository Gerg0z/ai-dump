// statistics: insights from made-up games, and deleting one match takes its darts out of everything
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:320,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push(m.text()));
const ok=(n,v,x)=>console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x));await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');
await p.evaluate(()=>{const A=[],T=Date.now()-20*864e5,sc=v=>v.reduce((s,d)=>s+d[0]*d[1],0);
 for(let i=0;i<14;i++){const log=[],good=i>8;let s=501;for(let k=0;k<5;k++){const d=good?[[20,3],[20,1],[5,1]]:[[20,1],[5,1],[20,1]];log.push({p:0,d,s,r:sc(d),c:3},{p:1,d:[[1,1],[1,1],[1,1]],s:501-k*3,r:3,c:3});s-=sc(d)}
  log.push({p:0,d:[[20,2]].concat(i%2?[]:[[1,1]]).slice(0,1),s:40,r:40,c:1,w:1},{p:0,d:[[8,1]],s:16,r:8,c:1});
  A.push({id:'game'+(100+i),t:T+i*864e5,mode:'x01',dout:true,names:['Ann','Ben <b>'],bot:-1,lvl:'',over:i%3?0:1,log})}
 A.push({id:'cricket1',t:T+15*864e5,mode:'cricket',dout:false,names:['Ann','Cat','Dan','Eve'],team:[0,0,1,1],bot:-1,over:1,log:[{p:0,d:[[20,3],[20,1],[19,1]]},{p:2,d:[[18,1]]}]});
 __dc.arch(A);__dc.CFG.stWho='ann';__dc.show('stats')});
const txt=s=>p.$eval(s,e=>e.textContent),n=()=>p.$$eval('.match',e=>e.length),thrown=()=>p.evaluate(()=>[...document.querySelectorAll('.tile')].find(t=>/Darts thrown/.test(t.textContent)).querySelector('b').textContent);
const ins=await txt('.ins');ok('form',/getting better/.test(ins),ins);ok('best double and the one to practise',/best doubleD20: 14 of 14/.test(ins)&&/Practise this doubleD8: 0 of 14/.test(ins),ins);ok('miss to the left',/miss the 20 to the left/.test(ins),ins);ok('against Ben, name harmless',/against Ben <b>Won 9 of 14/.test(ins),ins);
ok('ten matches first',await n()===10);await p.click('#stmore');ok('then all',await n()===15);
ok('team game',/with Cat, vs Dan, vs Eve/.test(await txt('.match'))&&/Lost/.test(await txt('.match')),await txt('.match'));await p.click('.match summary');await p.waitForSelector('.match .sumtab');
ok('the numbers of a cricket game',/Ann3/.test(await txt('.match .sumtab')),await txt('.match .sumtab'));
await p.click('.match:nth-of-type(2) summary');await p.waitForSelector('.match:nth-of-type(2) .sumtab');ok('nothing sticks out at 320 px',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await p.screenshot({path:'matches.png',fullPage:true});
ok('cricket: only marks that count',await p.evaluate(()=>{const P=(p,...d)=>({p,d}),g=l=>({mode:'cricket',names:['A','B'],bot:-1,over:0,log:l});
 return JSON.stringify([cricketMarks(g([P(0,[20,3],[20,1],[5,1]),P(1,[20,3],[25,2],[0,0]),P(0,[20,3],[1,1],[19,2])])),cricketMarks(Object.assign(g([P(0,[20,2],[1,1],[1,1]),P(2,[18,3],[1,1],[1,1]),P(1,[20,2],[1,1],[1,1])]),{names:['A','B','C'],team:[0,0,1]}))])})==='[[[6,2],[5,1]],[[2,1],[2,1],[3,1]]]');
ok('marks in the overview, the list and the match',/Marks a turn5\.0/.test(await txt('#stbody .tiles'))&&/5\.0 marks a turn/.test(await txt('.match'))&&/Ann35\.0/.test(await txt('.match .sumtab')),[await txt('#stbody .tiles'),await txt('.match')]);
ok('profile: marks, and totals saved before there were any',await p.evaluate(()=>{const g={id:'c',t:2,mode:'cricket',names:['Ann','B'],bot:-1,over:0,log:[{p:0,d:[[20,3],[19,1],[5,1]]},{p:1,d:[[1,1]]}]},x={id:'x',t:1,mode:'x01',names:['Ann'],bot:-1,over:0,log:[{p:0,d:[[20,1]],s:301,r:20,c:1}]},a=tiny(g),b=tiny(x),T=profileSums(['Ann'],[a,b]);
 return b.r[0].length===17&&a.r[0].length===19&&T.cm===4&&T.ct===1&&T.pts===20&&T.lp===20&&T.games===2&&/Marks a turn<\/span><b>4\.0/.test(profileHTML(T))&&!/Marks/.test(profileHTML(profileSums(['Ann'],[b])))}));
const was=+await thrown();await p.click('.match .mdel');ok('asks first',await n()===15&&/again/.test(await txt('.match .mdel')));await p.click('.match .mdel');
ok('gone, with its darts',+await thrown()===was-3&&!(await p.evaluate(()=>__dc.all().arch.some(g=>g.id==='cricket1')||/cricket1/.test(localStorage['dcam-stats']))),[was,await thrown()]);
// a game played now: it is in My games too, and the finished game can't come back by itself
await p.evaluate(()=>{const D=__dc;D.newGame({mode:'x01',opts:{start:'301',out:'double',n:'1'},names:['Ann','Ben'],cam:false});for(let i=0;i<3;i++)D.addDart(20,1);document.getElementById('next').click();D.show('stats')});
ok('the game being played is listed',/In progress/.test(await txt('.match')));await p.click('.match summary');await p.click('.match .mdel');await p.click('.match .mdel');
ok('deleted from My games as well',await p.evaluate(()=>!__dc.all().games.length&&!__dc.state()));await p.reload();ok('still gone after a reload',await p.evaluate(()=>!__dc.all().games.length&&__dc.all().arch.length===14));
// the very last one
await p.evaluate(()=>{__dc.arch(__dc.all().arch.slice(0,1));__dc.show('stats')});await p.click('.match summary');await p.click('.match .mdel');await p.click('.match .mdel');ok('empty page after the last one',await p.isVisible('#stbody .emptyart'));
ok('no errors',!errs.length,errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)});
