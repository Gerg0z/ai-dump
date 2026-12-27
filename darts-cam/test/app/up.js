const {chromium,devices}=require('playwright');const O=process.env.DC_TMP+'/';
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const o=window.setTimeout;window.setTimeout=(f,t,...a)=>o(f,t>=1000&&t<=1700?t/40:t,...a);window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>window.__said.push(u.text),addEventListener(){}}});});
const url='file://'+require('path').resolve(__dirname,'../..')+'/index.html?test';await p.goto(url);
const st=()=>p.evaluate(()=>window.__dc.state());
const enter=async(k,n)=>{await p.click('#add');await p.click(`#mult [data-k="${k}"]`);await p.click(`#pick [data-n="${n}"]`);};
await p.click('[data-group=x01]');await p.waitForTimeout(400);
await p.click('.seg [data-v="6"]');await p.uncheck('#sucam');await p.screenshot({path:O+'u1.png'});
await p.click('#suform .pri');
// 180, undo across the bot, then keep going
for(let i=0;i<3;i++)await enter(3,20);
await p.waitForFunction(()=>{const g=window.__dc.state();return g.cur===0&&g.round===2});
let g=await st();console.log('after r1',g.names,g.st.p.map(x=>x.score),g.log.length);
await p.click('#undo');g=await st();console.log('undo',g.cur,g.turn.length,g.st.p.map(x=>x.score),g.log.length);
await enter(3,20);
await p.waitForFunction(()=>{const g=window.__dc.state();return g.cur===0&&g.round===2});
for(let i=0;i<3;i++)await enter(3,20);
await p.waitForFunction(()=>{const g=window.__dc.state();return g.over!=null||(g.cur===0&&g.round===3)});
await enter(3,20);await enter(3,19);await p.screenshot({path:O+'u2.png'});await enter(2,12);await p.waitForTimeout(500);
g=await st();console.log('9-darter over',g.over,g.st.p.map(x=>x.score));await p.screenshot({path:O+'u3.png'});
await p.click('#ostats');await p.waitForTimeout(300);console.log((await p.innerText('.tiles')).replace(/\n/g,' '));
// every mode, random darts, through the real input path
await p.evaluate(()=>{window.__r=[];});
for(const [m,n,o] of [['bobs',2,{}],['bobs',1,{}],['hiscore',2,{rounds:'5'}],['killer',3,{hit:'any',lives:'3'}],['killer',4,{hit:'double',lives:'3'}],['cricket',2,{rounds:'15'}],['x01',2,{start:'301',out:'double',legs:'1'}]]){
 await p.evaluate(([m,n,o])=>window.__dc.newGame({mode:m,opts:o,names:['Greg','Anna','Ben','Cili'].slice(0,n),cam:false}),[m,n,o]);
 const r=await p.evaluate(()=>{const DC=window.__dc,$=i=>document.getElementById(i);let k=0;while(DC.state().over==null&&k++<9000){const G=DC.state(),tg={bobs:()=>[G.round>20?25:G.round,2],killer:()=>[G.st.p[(G.cur+k)%G.names.length].n,2],cricket:()=>[[20,19,18,17,16,15,25][k%7],1],x01:()=>[20,1],hiscore:()=>[20,3]}[G.mode]();
   if(G.mode==='x01'){const l=G.st.p[G.cur].score-G.turn.reduce((a,d)=>a+d.v,0);const c=checkout(l,3);if(l<=170&&c){const q=c[0];tg[0]=q==='Bull'||q==='25'?25:+q.replace(/\D/g,'');tg[1]=q==='Bull'||q[0]==='D'?2:q[0]==='T'?3:1;}}
   const R=tg[1]===2?166:tg[1]===3?103:130,i=ORD.indexOf(tg[0])*Math.PI/10,g=()=>(Math.random()+Math.random()+Math.random()-1.5)*36;const X=(tg[0]===25?0:R*Math.sin(i))+g(),Y=(tg[0]===25?0:-R*Math.cos(i))+g();const [a,b]=scoreAt(X,Y);DC.addDart(a,b,{x:Math.round(X),y:Math.round(Y)});}
   return [DC.state().mode,k,DC.state().over,$('ot').textContent,$('os').textContent,DC.state().log.length].join(' | ')});console.log(r);
 if(m==='killer'||m==='bobs'){await p.evaluate(([m,n,o])=>{window.__dc.newGame({mode:m,opts:o,names:['Greg','Anna','Ben','Cili'].slice(0,n),cam:false});},[m,n,o]);await p.screenshot({path:O+'u_'+m+n+'.png'});}
}
for(let i=0;i<8;i++)await p.evaluate(()=>{const DC=window.__dc;DC.newGame({mode:'x01',opts:{start:'301',out:'double',legs:'1'},names:['Greg','Anna'],cam:false});let k=0;while(DC.state().over==null&&k++<3000){const G=DC.state(),l=G.st.p[G.cur].score-G.turn.reduce((a,d)=>a+d.v,0),a=aimPlan(l,3-G.turn.length,true)[0];const q=a?a.l:'T20',n=+q.replace(/\D/g,'')||25,R=q==='Bull'||q==='25'?0:q[0]==='D'?166:q[0]==='T'?103:130,t=Math.max(0,ORD.indexOf(n))*Math.PI/10,g=()=>(Math.random()+Math.random()+Math.random()-1.5)*28,X=R*Math.sin(t)+g(),Y=-R*Math.cos(t)+g(),[e,f]=scoreAt(X,Y);DC.addDart(e,f,{x:Math.round(X),y:Math.round(Y)});}});
await p.goto(url);await p.evaluate(()=>{window.__dc.CFG.stWho='greg';window.__dc.show('stats');});await p.waitForTimeout(400);
await p.click('#heat [data-k="T20"]',{force:true,position:{x:3,y:3}}).catch(()=>{});console.log(await p.innerText('#heatread'));
await p.screenshot({path:O+'u4.png',fullPage:true});
await p.evaluate(()=>window.__dc.show('home'));await p.click('[data-group=training]');await p.waitForTimeout(400);await p.screenshot({path:O+'u5.png'});
console.log('said',(await p.evaluate(()=>window.__said)).slice(0,5),'errs',errs);await b.close();})();
