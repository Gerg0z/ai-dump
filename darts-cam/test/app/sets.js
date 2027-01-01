// match rules, played dart by dart through the real app
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const D=window.__dc,out=[],ok=(n,a,b)=>out.push((JSON.stringify(a)===JSON.stringify(b)?'ok   ':'FAIL ')+n+' '+JSON.stringify(a)+(JSON.stringify(a)===JSON.stringify(b)?'':' want '+JSON.stringify(b)));
const play=(o,names,wins)=>{D.newGame({mode:'x01',opts:Object.assign({start:'501',out:'double'},o),names,cam:false});D.show('game');const st=[],heads=[];
  for(const w of wins){const G=D.state();st.push(G.cur);if(G.over!=null){st.push('OVER EARLY');break}G.cur=w;G.st.p[w].score=40;D.addDart(20,2);heads.push(document.getElementById('lt').textContent);if(D.state().leg!=null)document.getElementById('nl').click();}
  const G=D.state();return {over:G.over,legs:G.st.p.map(q=>q.legs),sets:G.st.p.map(q=>q.sets),st,heads}};
let a=play({first:'first',n:'2',by:'sets'},['A','B'],[0,1,0,0,1,1,1,0,0,0]);ok('first to 2 sets winner',a.over,0);ok('  sets',a.sets,[2,1]);ok('  starters',a.st,[0,1,0,1,1,0,1,0,1,0]);ok('  headings',[a.heads[2],a.heads[3]],['A wins the leg!','A wins the set!']);
a=play({first:'first',n:'4',by:'legs'},['A','B'],[0,1,0,1,1,1]);ok('first to 4 legs',[a.over,a.legs],[1,[2,4]]);
a=play({first:'best',n:'5',by:'legs'},['A','B'],[0,0,0]);ok('best of 5, 3-0',a.over,0);
a=play({first:'best',n:'4',by:'legs'},['A','B'],[0,1,0,1]);ok('best of 4, 2-2 draw',[a.over,document.getElementById('ot').textContent],[-1,'It’s a draw!']);
a=play({first:'best',n:'5',by:'legs'},['A','B','C'],[0,1,0,2,2]);ok('best of 5, three players 2-1-2 draw',a.over,-1);
a=play({first:'best',n:'5',by:'legs'},['A','B','C'],[0,0,1,2]);ok('best of 5, 2-1-1 goes on',a.over,null);
a=play({first:'best',n:'3',by:'sets'},['A','B'],[1,1,1,1,1,1]);ok('best of 3 sets',[a.over,a.sets],[1,[0,2]]);
a=play({legs:'2'},['A','B'],[0,0]);ok('old option',a.over,0);
// undo over the set line
D.newGame({mode:'x01',opts:{start:'501',out:'double',first:'first',n:'2',by:'sets'},names:['A','B'],cam:false});let G=D.state();G.st.p[0].legs=2;G.st.p[0].score=40;D.addDart(20,2);ok('set won',D.state().st.p[0].sets,1);document.getElementById('wu').click();G=D.state();ok('undo',[G.st.p[0].sets,G.st.p[0].legs,G.leg],[0,2,null]);
// an old saved game
D.newGame({mode:'x01',opts:{legs:'3'},names:['A','B'],cam:false});G=D.state();delete G.st.n;delete G.st.by;delete G.st.first;delete G.st.ss;G.st.legsTo=2;G.st.p.forEach(q=>{delete q.sets;q.score=40});D.addDart(20,2);ok('old save leg',D.state().leg,0);document.getElementById('nl').click();G=D.state();G.cur=0;G.st.p[0].score=40;D.addDart(20,2);ok('old save over',D.state().over,0);
// 12 players once round in every mode
const N=Array.from({length:12},(_,i)=>'Pl'+(i+1));
for(const [m,o] of [['x01',{start:'501',out:'double',n:'1'}],['cricket',{rounds:'0'}],['atw',{}],['bobs',{}],['hiscore',{rounds:'7'}],['killer',{hit:'double',lives:'3'}],['shanghai',{rounds:'7'}],['halveit',{}]]){try{D.newGame({mode:m,opts:o,names:N,cam:false});D.show('game');for(let i=0;i<12*3;i++)D.addDart(1,0);const G=D.state();ok('12 in '+m,[G.names.length,G.st.p.length,G.cur,G.round,document.querySelectorAll('#sb .pc,#sb thead span').length,document.documentElement.scrollWidth<=innerWidth],[12,12,0,2,12,true])}catch(e){out.push('FAIL '+m+' '+e.message)}}
return out});
console.log(r.join('\n'));
// the setup sheet by hand
await p.evaluate(()=>window.__dc.show('home'));await p.click('[data-group=x01]');for(let i=0;i<10;i++)await p.click('#padd');console.log('players',await p.textContent('#npn'),'add hidden',await p.isHidden('#padd'));
await p.fill('#p3','Zoe');await p.fill('#p12','Max');await p.click('[data-x="4"]');console.log(await p.textContent('#npn'),'p3',await p.inputValue('#p3'),'p11',await p.inputValue('#p11'));
await p.click('.step [data-s="1"]');await p.click('.step [data-s="1"]');await p.click('.mrow button[data-v=sets]');console.log(await p.inputValue('#o-n'),await p.textContent('#o-say'));
await p.screenshot({path:'s_set.png'});await p.evaluate(()=>document.querySelector('#names').scrollIntoView({block:'end'}));await p.screenshot({path:'s_pl.png'});
const q=await p.$('.step [data-s="1"]');await q.scrollIntoViewIfNeeded();const bb=await q.boundingBox();await p.mouse.move(bb.x+20,bb.y+15);await p.mouse.down();await p.waitForTimeout(2200);await p.mouse.up();console.log('held to',await p.inputValue('#o-n'));
await p.fill('#o-n','0');await p.evaluate(()=>document.activeElement.blur());console.log('0 ->',await p.inputValue('#o-n'));await p.fill('#o-n','25');
await p.click('#subotw .seg button[data-v="4"]');console.log('with bot',await p.textContent('#npn'));await p.evaluate(()=>{const c=document.getElementById('sucam');if(c.checked)c.click()});await p.click('#suform .pri');await p.waitForTimeout(300);
console.log(await p.evaluate(()=>{const G=window.__dc.state();return JSON.stringify([G.names,G.st.n,G.st.by,G.st.first,G.bot,document.getElementById('round').textContent])}));
// pictures
const N=['Greg','Tom','Anna','Zoe','Bence','Maximilian','Kate','Leo','Nora','Adam','Ivy','Sam'];
await p.evaluate(N=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'501',out:'double',n:'3',by:'sets'},names:N,cam:false});D.show('game');const G=D.state();G.cur=2;G.st.p.forEach((q,i)=>{q.score=501-i*37;q.legs=i%3;q.sets=i%2});D.addDart(20,3)},N);await p.waitForTimeout(500);await p.screenshot({path:'s_g12.png'});
await p.evaluate(()=>{const D=window.__dc,G=D.state();G.turn=[];G.st.p[2].score=40;G.st.p[2].legs=2;D.addDart(20,2)});await p.waitForTimeout(400);await p.screenshot({path:'s_leg.png'});
await p.evaluate(N=>{const D=window.__dc;D.newGame({mode:'cricket',opts:{rounds:'0'},names:N,cam:false});D.state().cur=7;D.addDart(20,3)},N);await p.waitForTimeout(400);await p.screenshot({path:'s_c12.png'});
await p.evaluate(N=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'301',out:'double',n:'1'},names:N,cam:false});for(let r=0;r<3;r++)for(let i=0;i<12;i++){for(let k=0;k<3;k++)D.addDart(20-((i+k)%5),1)}const G=D.state();G.st.p[G.cur].score=40;D.addDart(20,2)},N);await p.waitForTimeout(3200);await p.screenshot({path:'s_over.png'});
await p.setViewportSize({width:844,height:390});await p.evaluate(N=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'501',out:'double',n:'3',by:'sets'},names:N,cam:false});D.state().cam=true;D.addDart(20,3)},N);await p.waitForTimeout(400);await p.screenshot({path:'s_L.png'});
{const cut=[];for(const [w,h] of [[667,375],[740,360],[844,390],[932,430]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150);cut.push(...await p.evaluate(w=>[...document.querySelectorAll('#sb .pc .nm span')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>w+': '+e.textContent+' '+e.scrollWidth+'/'+e.clientWidth),w));}
console.log(cut.length?'FAIL':'ok  ','sets and legs readable on its side',cut.length,cut.slice(0,3).join(' | '));await p.setViewportSize({width:844,height:390});}

console.log('errs',errs);await b.close()})();
