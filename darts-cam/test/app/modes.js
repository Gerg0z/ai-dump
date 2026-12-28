// Every game but X01 played through with exact results, and the finish advice for both ways to finish.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');
const r=await p.evaluate(()=>{const D=window.__dc,o=[];const ok=(n,a,b)=>o.push((JSON.stringify(a)===JSON.stringify(b)?'ok   ':'FAIL ')+n+' '+JSON.stringify(a)+(JSON.stringify(a)===JSON.stringify(b)?'':' want '+JSON.stringify(b)));
 D.CFG.voice=false;const $=i=>document.getElementById(i),X=[0,0];
 const turn=(...l)=>{const n=D.state().log.length;for(const[a,m]of l)if(D.state().over==null)D.addDart(a,m);if(D.state().over==null&&D.state().log.length===n&&D.state().turn.length)$('next').click();};
 const ng=(mode,opts,names)=>{D.newGame({mode,opts,names,cam:false});return D.state();};
 const txt=()=>document.querySelector('#s-game').innerText.replace(/\s+/g,' ');
 let G;
 // single out hints
 for(const [s,l] of [[1,'1'],[3,'3'],[57,'T19'],[60,'T20'],[40,'D20']]){G=ng('x01',{start:'301',out:'single',n:'1'},['A','B']);G.st.p[0].score=s;D.addDart(0,0);ok('any dart finishes: '+s,[...document.querySelectorAll('#hint .co')].map(c=>c.textContent),[l]);ok('and the empty slot',document.querySelector('#chips .aim').textContent,l+'out');}
 const V=[...new Set(SET.map(d=>d.v))],can=(s,k)=>V.some(v=>v===s||(k>1&&v<s&&can(s-v,k-1))),need=s=>[1,2,3].find(k=>can(s,k))||0;let w=[];
 for(let s=1;s<=180;s++){const c=checkout(s,3,false);if((c?c.length:0)!==need(s)||(c&&c.reduce((a,l)=>a+VAL(l),0)!==s))w.push(s);}ok('any dart: always the fewest darts',w,[]);
 w=[];for(let s=2;s<=170;s++){const c=checkout(s,3);if(c&&(c.reduce((a,l)=>a+VAL(l),0)!==s||!/^(D|Bull)/.test(c[c.length-1])))w.push(s);}ok('on a double: always ends on one',w,[]);
 ok('no finish',[159,162,163,165,166,168,169].filter(s=>checkout(s,3)),[]);ok('said out loud',[D.SAY.require('A',179,false),D.SAY.require('A',180,false),D.SAY.require('A',1,false),D.SAY.require('A',169,true),D.SAY.require('A',170,true)].map(t=>/require/.test(t)),[false,true,true,false,true]);
 G=ng('x01',{start:'301',out:'single',n:'1'},['A','B']);G.st.p[0].score=1;D.addDart(1,1);ok('single out: 1 left, hit 1',[D.state().over],[0]);
 // cricket
 ng('cricket',{rounds:'0'},['A','B']);const C=[20,19,18,17,16,15];
 turn([20,3],[20,1],[19,3]);turn([20,3],[19,3],X);G=D.state();ok('cricket points only while open',[G.st.p[0].pts,G.st.p[1].pts],[20,0]);
 turn([20,3],[18,3],[17,3]);ok('closed number gives nothing',D.state().st.p[0].pts,20);
 turn([18,3],[17,3],[16,3]);turn([16,3],[15,3],[25,2]);turn([15,3],[25,2],[25,1]);G=D.state();ok('all closed but behind: not won',[G.over,G.cur],[null,0]);
 turn([25,1]);ok('cricket won',D.state().over,0);
 ng('cricket',{rounds:'15'},['A','B']);for(let i=0;i<15;i++){turn(i?X:[20,1],X,X);turn(X,X,X);}ok('cricket round limit: more marks wins',D.state().over,0);
 ng('cricket',{rounds:'15'},['A','B']);for(let i=0;i<30;i++)turn(X,X,X);ok('cricket all level',D.state().over,-1);
 // killer
 G=ng('killer',{hit:'double',lives:'3'},['A','B','C']);let n=G.st.p.map(q=>q.n);ok('own numbers',new Set(n).size,3);
 turn([n[0],2],[n[1],2],[n[1],2]);turn(X,X,X);turn(X,X,X);G=D.state();ok('killer takes lives',G.st.p.map(q=>q.lives),[3,1,3]);
 turn([n[1],2],[n[2],2],X);G=D.state();ok('out player skipped',G.cur,2);turn(X,X,X);ok('back to A',D.state().cur,0);
 $('undo').click();$('undo').click();$('undo').click();G=D.state();ok('undo keeps skipping',[G.cur],[2]);
 turn(...(G.turn.length?[X,X,X].slice(G.turn.length):[X,X,X]));turn([n[2],2],[n[2],2]);G=D.state();ok('last one standing',[G.over,G.st.p.map(q=>q.lives)],[0,[3,0,0]]);
 // round numbers with an out player who started
 G=ng('killer',{hit:'any',lives:'3'},['A','B','C']);n=G.st.p.map(q=>q.n);turn(X,X,X);turn([n[1],1],[n[0],1],[n[0],3]);turn(X,X,X);const r0=D.state().round;turn(X,X,X);turn([n[0],1],X,X);G=D.state();ok('starter out',[G.st.p[0].lives,G.cur,r0],[0,2,2]);turn(X,X,X);G=D.state();ok('round goes on without the starter',[G.cur,G.round],[1,3]);
 G=ng('killer',{hit:'double',lives:'3'},['A','B','C','D','E']);ok('five players: everyone sees the numbers',[...document.querySelectorAll('#sb .pc:not(.on) .nm span')].map(e=>e.offsetHeight?e.textContent:''),G.st.p.slice(1).map(q=>'D'+q.n));
 // bobs
 ng('bobs',{},['A']);let k=0;while(D.state().over==null&&k++<30)turn(X,X,X);G=D.state();ok('bobs alone out',[G.st.p[0].pts,G.st.p[0].out,G.log.length],[-3,5,5]);
 ng('bobs',{},['A','B']);k=0;while(D.state().over==null&&k++<60){G=D.state();if(G.cur)turn(X,X,X);else turn(G.round>20?[25,2]:[G.round,2],X,X);}G=D.state();ok('bobs perfect-ish',[G.over,G.st.p[0].pts,G.st.p[0].hits,G.st.p[1].out],[0,27+420+50,21,5]);
 // shanghai, halve it, hiscore, atw
 ng('shanghai',{rounds:'7'},['A','B']);turn([1,1],[2,3],[1,3]);turn([1,1],[1,2],[1,3]);G=D.state();ok('shanghai',[G.st.p.map(q=>q.pts),G.over],[[4,6],1]);
 ng('shanghai',{rounds:'7'},['A','B']);for(let i=1;i<8;i++){turn([i,1],X,X);turn([i,2],X,X);}ok('shanghai by points',[D.state().st.p.map(q=>q.pts),D.state().over],[[28,56],1]);
 ng('halveit',{},['A','B']);const H=[[15,1],[16,1],[3,2],[17,1],[18,1],[2,3],[19,1],[20,1],[25,1]];for(let i=0;i<9;i++){turn(H[i],X,X);if(i===1)turn(H[0],X,X);else turn(H[i],X,X);}ok('halve-it',[D.state().st.p.map(q=>q.pts),D.state().over],[[142,118],0]);
 ng('hiscore',{rounds:'5'},['A','B']);for(let i=0;i<5;i++){turn([20,3],[20,3],[20,3]);turn([20,1],X,X);}ok('high score',[D.state().st.p.map(q=>q.pts),D.state().over],[[900,100],0]);
 ng('atw',{},['A']);for(let i=1;i<=18;i+=3)turn([i,1],[i+1,2],[i+2,3]);turn([19,1],[20,1],[25,1]);ok('around the world',[D.state().st.p[0].thrown,D.state().over],[21,0]);
 // training
 G=ng('c121',{},['A']);for(let i=0;i<3;i++)turn(X,X,X);ok('121 missed',[D.state().st.t,D.state().st.left,D.state().st.used,D.state().st.att],[121,121,0,1]);turn([20,3],[11,3],[14,2]);ok('121 made',[D.state().st.t,D.state().st.ok,D.state().st.top],[122,1,122]);
 G=ng('ckt',{range:'low'},['A']);G.st.t=40;turn([20,2]);ok('checkout practice',[D.state().st.ok,D.state().st.att],[1,1]);G=D.state();G.st.t=2;turn([20,1]);ok('bust counts as a try',[D.state().st.ok,D.state().st.att],[1,2]);
 return o});
r.forEach(l=>console.log(l));
// on its side without the camera: the buttons are on the screen, the scores beside them
for(const [w,h] of [[844,390],[667,375],[1280,800]]){await p.setViewportSize({width:w,height:h});
 for(const [m,o,n] of [['x01',{start:'501',out:'double',n:'1'},2],['killer',{hit:'double',lives:'3'},3],['halveit',{},2],['cricket',{rounds:'0'},2]]){
  const q=await p.evaluate(([m,o,n])=>{const D=window.__dc;D.newGame({mode:m,opts:o,names:['A','B','C'].slice(0,n),cam:false});D.addDart(20,1);scrollTo(0,0);const a=document.getElementById('next').getBoundingClientRect(),s=document.getElementById('sb').getBoundingClientRect(),t=document.querySelector('#s-game .turn').getBoundingClientRect();return {next:Math.round(a.bottom),beside:s.right<=t.left,wide:Math.round((t.right-s.left)/innerWidth*100)}},[m,o,n]);
  console.log(q.next<=h&&q.beside&&q.wide>85?'ok  ':'FAIL',`${w}x${h} ${m}`,JSON.stringify(q));}}console.log('errs',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
