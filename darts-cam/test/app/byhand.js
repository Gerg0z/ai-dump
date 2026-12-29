const {chromium,devices}=require('playwright');
(async()=>{try{
const b=await chromium.launch();
const p=await b.newPage({...devices['iPhone 13'],deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');await p.waitForTimeout(400);
// synthetic board
await p.evaluate(()=>{
  const W=1280,H=720,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');window.__c=c;
  const M=[1.55*Math.cos(.12),1.55*Math.sin(.12)*0.7,-1.55*Math.sin(.12),1.55*Math.cos(.12)*0.7,630,350];
  const tf=(bx,by)=>[M[0]*bx+M[2]*by+M[4],M[1]*bx+M[3]*by+M[5]];window.__tf=tf;
  const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  window.__board=()=>{x.setTransform(1,0,0,1,0,0);x.fillStyle='#6b5a44';x.fillRect(0,0,W,H);x.setTransform(...M);x.fillStyle='#111';x.beginPath();x.arc(0,0,225,0,7);x.fill();
    const rings=[[15.9,99,1],[99,107,3],[107,162,1],[162,170,2]];
    ORD.forEach((n,i)=>{const dk=i%2==0;for(const[r1,r2,m]of rings){x.fillStyle=m==1?(dk?'#1a1a1a':'#e9dcb5'):(dk?'#c8302c':'#1f8a4a');x.beginPath();const a1=(i*18-9-90)*Math.PI/180,a2=(i*18+9-90)*Math.PI/180;x.arc(0,0,r2,a1,a2);x.arc(0,0,r1,a2,a1,true);x.closePath();x.fill();}});
    x.fillStyle='#1f8a4a';x.beginPath();x.arc(0,0,15.9,0,7);x.fill();x.fillStyle='#c8302c';x.beginPath();x.arc(0,0,6.35,0,7);x.fill();x.setTransform(1,0,0,1,0,0);};
  window.__dart=([tx,ty],ang)=>{const dx=Math.cos(ang),dy=Math.sin(ang);const seg=(a,b2,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(tx+dx*a,ty+dy*a);x.lineTo(tx+dx*b2,ty+dy*b2);x.stroke();};
    seg(0,18,2.5,'#ccc');seg(18,48,8,'#555');seg(48,75,3.5,'#333');x.fillStyle='#2a7fff';const nx=-dy,ny=dx;x.beginPath();x.moveTo(tx+dx*72,ty+dy*72);x.lineTo(tx+dx*85+nx*16,ty+dy*85+ny*16);x.lineTo(tx+dx*105+nx*16,ty+dy*105+ny*16);x.lineTo(tx+dx*105-nx*16,ty+dy*105-ny*16);x.lineTo(tx+dx*85-nx*16,ty+dy*85-ny*16);x.closePath();x.fill();};
  __board();const DC=window.__dc;DC.use(c,W,H);
  window.__at=(r,a)=>{a*=Math.PI/180;return tf(r*Math.sin(a),-r*Math.cos(a))};window.__M=M;
});
let bad=0;const ok=(n,g,w)=>{const y=JSON.stringify(g)===JSON.stringify(w);if(!y)bad++;console.log(y?'ok  ':'FAIL',n,y?'':JSON.stringify(g)+' should be '+JSON.stringify(w))};
await p.evaluate(()=>window.__dc.show('home'));
await p.click('[data-group="x01"]');await p.click('#suform button[type=submit]');
await p.evaluate(()=>window.__dc.findOnce());await p.click('#calplay');
ok('the wires are measured',await p.evaluate(()=>!!window.__dc.gridOf()),true);
// the board is somewhere else now, and the points are put there by hand
await p.click('#grecal');await p.click('#calmode');
await p.evaluate(()=>{__M[4]+=45;__board();scrollTo(0,0)});
for(let i=0;i<4;i++){
  const q=await p.evaluate(i=>{const v=[...document.querySelectorAll('canvas')].find(c=>c.closest('#calview')),r=v.getBoundingClientRect(),f=window.__dc.cal()[i],[x,y]=__at(170,[9,99,189,279][i]);
    return [r.x+f[0]*r.width,r.y+f[1]*r.height,r.x+(x-280)/720*r.width,r.y+y/720*r.height]},i);
  await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move((q[0]+q[2])/2,(q[1]+q[3])/2);await p.mouse.move(q[2],q[3]);await p.mouse.up();
}
// left with the cross, not with Play
await p.click('#calx');await p.waitForTimeout(100);
ok('darts score where the points were put',await p.evaluate(()=>{const DC=window.__dc,st=n=>{for(let i=0;i<n;i++)DC.step()},ds=[];st(25);
  for(const [r,a,g] of [[103,0,-2],[166,90,-1.2],[166,36,-1.2]]){ds.push([__at(r,a),g]);__board();ds.forEach(d=>__dart(...d));st(8)}
  return DC.state().turn.map(d=>d.l)}),['T20','D6','D18']);
console.log('errs',errs);await b.close();process.exit(bad?1:0);}catch(e){console.log('FAIL',e.message);process.exit(1)}})();
