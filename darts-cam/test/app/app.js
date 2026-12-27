const {chromium,devices}=require('playwright');
(async()=>{
const b=await chromium.launch();
const p=await b.newPage({...devices['iPhone 13'],deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');await p.waitForTimeout(400);
await p.screenshot({path:'h1.png',fullPage:true});
// synthetic board
const out=await p.evaluate(()=>{
  const W=1280,H=720,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');window.__c=c;
  const M=[1.55*Math.cos(.12),1.55*Math.sin(.12)*0.7,-1.55*Math.sin(.12),1.55*Math.cos(.12)*0.7,660,350];
  const tf=(bx,by)=>[M[0]*bx+M[2]*by+M[4],M[1]*bx+M[3]*by+M[5]];window.__tf=tf;
  const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  window.__board=()=>{x.setTransform(1,0,0,1,0,0);x.fillStyle='#6b5a44';x.fillRect(0,0,W,H);x.setTransform(...M);x.fillStyle='#111';x.beginPath();x.arc(0,0,225,0,7);x.fill();
    const rings=[[15.9,99,1],[99,107,3],[107,162,1],[162,170,2]];
    ORD.forEach((n,i)=>{const dk=i%2==0;for(const[r1,r2,m]of rings){x.fillStyle=m==1?(dk?'#1a1a1a':'#e9dcb5'):(dk?'#c8302c':'#1f8a4a');x.beginPath();const a1=(i*18-9-90)*Math.PI/180,a2=(i*18+9-90)*Math.PI/180;x.arc(0,0,r2,a1,a2);x.arc(0,0,r1,a2,a1,true);x.closePath();x.fill();}});
    x.fillStyle='#1f8a4a';x.beginPath();x.arc(0,0,15.9,0,7);x.fill();x.fillStyle='#c8302c';x.beginPath();x.arc(0,0,6.35,0,7);x.fill();x.setTransform(1,0,0,1,0,0);};
  window.__dart=([tx,ty],ang)=>{const dx=Math.cos(ang),dy=Math.sin(ang);const seg=(a,b2,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(tx+dx*a,ty+dy*a);x.lineTo(tx+dx*b2,ty+dy*b2);x.stroke();};
    seg(0,18,2.5,'#ccc');seg(18,48,8,'#555');seg(48,75,3.5,'#333');x.fillStyle='#2a7fff';const nx=-dy,ny=dx;x.beginPath();x.moveTo(tx+dx*72,ty+dy*72);x.lineTo(tx+dx*85+nx*16,ty+dy*85+ny*16);x.lineTo(tx+dx*105+nx*16,ty+dy*105+ny*16);x.lineTo(tx+dx*105-nx*16,ty+dy*105-ny*16);x.lineTo(tx+dx*85-nx*16,ty+dy*85-ny*16);x.closePath();x.fill();};
  __board();
  const DC=window.__dc; DC.use(c,W,H); DC.show('cal'); DC.findOnce();
  const P=(r,a)=>{a=a*Math.PI/180;return[r*Math.sin(a),-r*Math.cos(a)]};
  const truth=[9,99,189,279].map(a=>{const[u,v]=tf(...P(170,a));return[u/W,v/H]});
  const got=DC.cal();
  return {found:DC.calOk(), err: got? Math.max(...got.map((g,i)=>Math.hypot((g[0]-truth[i][0])*W,(g[1]-truth[i][1])*H))).toFixed(1)+'px':'none', msg:document.getElementById('calmsg').textContent};
});
console.log('auto-find',JSON.stringify(out));
await p.waitForTimeout(200);await p.screenshot({path:'cal.png'});
// start x01 via UI: go home, open X01 sheet, start with camera -> cal -> play
await p.evaluate(()=>window.__dc.show('home'));
await p.click('[data-group="x01"]');await p.screenshot({path:'setup.png'});
await p.click('#suform button[type=submit]');await p.waitForTimeout(100);
await p.evaluate(()=>window.__dc.findOnce());
await p.click('#calplay');await p.waitForTimeout(100);
const g=await p.evaluate(()=>{
  const DC=window.__dc,c=window.__c,tf=window.__tf,P=(r,a)=>{a=a*Math.PI/180;return[r*Math.sin(a),-r*Math.cos(a)]};
  const steps=n=>{for(let i=0;i<n;i++)DC.step()};const darts=[];const out=[];
  steps(6);
  const thr=(r,a,ang)=>{darts.push([tf(...P(r,a)),ang]);__board();darts.forEach(d=>__dart(...d));steps(1);steps(6);const t=DC.state().turn;out.push(t.length?t.at(-1).l:'-');};
  thr(103,0,-2.0);thr(103,3,-1.4);thr(103,18*12,-1.1); // T20 T20 T19
  const ctx=c.getContext('2d');ctx.fillStyle='#d9a07a';ctx.fillRect(450,120,380,480);steps(3);darts.length=0;__board();steps(1);steps(6);
  out.push('P1 '+DC.state().st.p[0].score+' cur '+DC.state().cur);
  return out.join(' ');
});
console.log('x01 camera:',g);
await p.waitForTimeout(150);await p.screenshot({path:'game.png',fullPage:true});
// cricket manual
await p.click('#gback');await p.click('[data-group="cricket"]');await p.uncheck('#sucam');await p.click('#suform button[type=submit]');
await p.waitForTimeout(300);console.log('after cricket start', await p.evaluate(()=>JSON.stringify({sb:document.getElementById('sb').innerHTML.slice(0,60),add:document.getElementById('add').disabled,who:document.getElementById('who').textContent,mode:window.__dc.state().mode,turn:window.__dc.state().turn.length,over:window.__dc.state().over,leg:window.__dc.state().leg})), errs);
const pick=async(m,n)=>{await p.click('#add',{timeout:3000});if(m>1)await p.click(`#mult [data-k="${m}"]`);await p.click(`#pick [data-n="${n}"]`);};
await pick(3,20);await pick(1,20);await pick(2,19);
await pick(1,5);await pick(1,5);await pick(1,5);
await pick(1,20);
await p.waitForTimeout(100);await p.screenshot({path:'cricket.png',fullPage:true});
console.log('cricket', await p.evaluate(()=>JSON.stringify(window.__dc.state().st.p.map(q=>[q.marks[20],q.marks[19],q.pts]))));
// halve-it manual quick
await p.click('#gback');await p.click('[data-group="party"]');await p.click('#sumodew .seg [data-v="halveit"]');await p.uncheck('#sucam');await p.click('#suform button[type=submit]');
await pick(1,15);await pick(3,15);await pick(1,1); // p1 60
await p.click('#next'); // p2 no darts -> halved 0
await pick(1,2);await p.click('#next'); // p1 miss 16 -> halved 30
console.log('halveit', await p.evaluate(()=>JSON.stringify(window.__dc.state().st.p.map(q=>q.pts))), await p.textContent('#hint'));
await p.click('#gback');await p.screenshot({path:'home2.png',fullPage:true});
await p.click('#tabs [data-go="hist"]');await p.screenshot({path:'hist.png',fullPage:true});
console.log('errs',errs);await b.close();})();
