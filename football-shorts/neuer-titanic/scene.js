import * as T from 'three';
import {CAPS} from './caps.js';
const q=new URLSearchParams(location.search),W=+q.get('w')||1080,H=W*16/9;
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const out=document.getElementById('c');out.width=W;out.height=H;const g2=out.getContext('2d');
const S=new T.Scene(),cam=new T.PerspectiveCamera(40,9/16,.1,900);
const hemi=new T.HemisphereLight(0xbfd8ff,0x35507a,2.0);S.add(hemi);
const sun=new T.DirectionalLight(0xfff0d8,2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;S.add(sun,sun.target);
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85,...o});
const mesh=(g,c,p,par,o)=>{const m=new T.Mesh(g,c.isMaterial?c:M(c,o));m.position.set(...p);m.castShadow=m.receiveShadow=true;par&&par.add(m);return m};
const box=(w,h,d,c,p,par)=>mesh(new T.BoxGeometry(w,h,d),c,p,par);
const ball=(r,c,p,par,s=[1,1,1],n=10)=>{const m=mesh(new T.SphereGeometry(r,n,Math.ceil(n*.7)),c,p,par);m.scale.set(...s);return m};
const cyl=(a,b,h,c,p,par,n=9)=>mesh(new T.CylinderGeometry(a,b,h,n),c,p,par);
const grp=(par,p=[0,0,0])=>{const g=new T.Group();g.position.set(...p);par.add(g);return g};
const txt=(s,w,h,fg,bg,size=.7)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=fg;x.font=`900 ${h*size}px Inter`;x.textAlign='center';x.textBaseline='middle';x.fillText(s,w/2,h*.53);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:t,transparent:!bg,side:T.DoubleSide})};
const sm=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)},lin=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---------- characters (about 2.3 tall, facing +z) ----------
function eyes(par,r,x,y,z){const e=[];for(const s of[-1,1]){const g=grp(par,[s*x,y,z]);const w=ball(r,0xffffff,[0,0,0],g,[1,1,.75],16);w.material.flatShading=false;const p=ball(r*.52,0x15151c,[0,0,r*.5],g,[1,1,.6],14);const h=ball(r*.16,0xffffff,[r*.16,r*.2,r*.84],g);h.castShadow=p.castShadow=false;e.push({p,h,r})}
 return(dx,dy)=>e.forEach(o=>{o.p.position.set(dx*o.r*.38,dy*o.r*.38,o.r*.5);o.h.position.set(dx*o.r*.38+o.r*.16,dy*o.r*.38+o.r*.2,o.r*.84)})}
function person(o){const g=new T.Group(),skin=o.skin||0xf0b48c,b=grp(g);
 const legs=[-1,1].map(s=>{const l=grp(b,[s*.21,.78,0]);cyl(.17,.16,.34,o.shorts,[0,-.12,0],l);cyl(.12,.11,.3,o.long?o.shorts:skin,[0,-.36,0],l);cyl(.13,.12,.2,o.socks,[0,-.55,0],l);box(.24,.16,.42,o.boots||0x1a1d2b,[0,-.7,.07],l);return l});
 const tor=cyl(.36,.4,.72,o.shirt,[0,1.1,0],b,8);tor.scale.z=.74;
 if(o.num){const n=mesh(new T.PlaneGeometry(.4,.4),txt(o.num,128,128,o.numc||'#fff',null,.85),[0,1.13,.32],b);n.castShadow=false}
 if(o.buttons)for(let i=0;i<3;i++)for(const s of[-1,1])ball(.04,0xf5c542,[s*.12,1.32-i*.18,.29],b);
 const arms=[-1,1].map(s=>{const a=grp(b,[s*.42,1.38,0]);ball(.17,o.shirt,[0,0,0],a);cyl(.13,.11,.42,o.sleeve||o.shirt,[0,-.22,0],a);cyl(.09,.09,.16,o.sleeve||skin,[0,-.46,0],a);ball(o.gloves?.2:.14,o.gloves||skin,[0,-.62,0],a,[1,1.1,.8]);if(o.gloves){for(let i=-1;i<2;i++)box(.09,.2,.1,o.gloves,[i*.1,-.8,0],a);box(.24,.08,.2,0x22252f,[0,-.48,0],a)}return a});
 const h=grp(b,[0,1.5,0]);const sk=ball(.52,skin,[0,.42,0],h,[.95,1,.88],12);ball(.1,skin,[0,.34,.48],h,[1,.9,1],8);for(const s of[-1,1])ball(.11,skin,[s*.5,.38,0],h,[.6,1,.9],8);
 const look=eyes(h,.17,.2,.47,.38);const br=[-1,1].map(s=>{const m=box(.25,.065,.08,o.brow||o.hair||0x5a3a22,[s*.2,.7,.44],h);return m});
 const mouth=box(.2,.045,.05,0x5b2320,[0,.16,.43],h);
 if(o.style=='neuer'){const hc=M(o.hair);ball(.53,hc,[0,.58,-.09],h,[.98,.82,.86],10);for(let i=0;i<6;i++){const m=box(.2,.2,.34,hc,[-.36+i*.145,.93-Math.abs(i-2.4)*.025,.17],h);m.rotation.set(-.35,.1,.12*(i-2.5)*-1)}for(const s of[-1,1])box(.07,.26,.2,hc,[s*.47,.55,.13],h)}
 if(o.style=='cap'){cyl(.58,.5,.2,o.capc,[0,.95,0],h,12);cyl(.5,.5,.12,0x14161f,[0,.82,0],h,12);box(.6,.05,.3,0x14161f,[0,.78,.5],h);ball(.07,0xf5c542,[0,.92,.53],h)}
 if(o.style=='flat'){ball(.55,o.capc,[0,.72,-.02],h,[1.02,.5,1],10);box(.6,.06,.3,o.capc,[0,.72,.5],h)}
 if(o.style=='short')ball(.53,o.hair,[0,.6,-.08],h,[.98,.78,.88],10);
 if(o.beard){const m=M(o.beard);ball(.4,m,[0,.08,.16],h,[1.05,.75,.85],9);mouth.position.set(0,.2,.5);for(const s of[-1,1])ball(.13,m,[s*.12,.25,.47],h,[1.2,.6,.7],8)}
 if(o.band)cyl(.145,.14,.1,o.band,[0,-.2,0],arms[1]);
 return Object.assign(g,{b,legs,arms,h,look,br,mouth,pose(p={}){const z=p.arms||[[0,.12],[0,.12]];arms[0].rotation.set(z[0][0],0,-z[0][1]);arms[1].rotation.set(z[1][0],0,z[1][1]);const l=p.legs||[0,0];legs[0].rotation.x=l[0];legs[1].rotation.x=l[1];h.rotation.set(...(p.head||[0,0,0]));b.rotation.set(...(p.body||[0,0,0]));b.position.y=p.y||0;look(...(p.eyes||[0,0]));const w=p.brow||0;br[0].rotation.z=-w;br[1].rotation.z=w;br.forEach(m=>m.position.y=.7+(p.browY||0));mouth.scale.set(p.mw||1,p.mo||1,1)}})}
const NEU={shirt:0x27b36a,sleeve:0x1f9d5b,shorts:0x1c7f4a,socks:0x27b36a,gloves:0xff7a2e,num:'1',hair:0xd9a94f,brow:0xb4853a,style:'neuer',boots:0xf4f4f4};
const neu=person(NEU);S.add(neu);
const cap=person({shirt:0x1b2747,shorts:0x1b2747,long:1,socks:0x1b2747,buttons:1,beard:0xf1f1ee,brow:0xe4e4e0,style:'cap',capc:0xf7f7f2});S.add(cap);
const ref=person({shirt:0xf3d21b,shorts:0x15161c,socks:0x15161c,skin:0xc98a5e,hair:0x2b1c14,style:'short'});S.add(ref);
const rower=person({shirt:0x8a5a3a,sleeve:0x8a5a3a,shorts:0x3b3f4d,long:1,socks:0x3b3f4d,style:'flat',capc:0x5b6170,beard:0x9c6a3c,brow:0x7a4f2a});
const tele=grp(rower.h,[.2,.47,.55]);const t1=cyl(.1,.13,.5,0xd8a531,[0,0,.25],tele);t1.rotation.x=Math.PI/2;const t2=cyl(.14,.16,.4,0xb5832a,[0,0,.65],tele);t2.rotation.x=Math.PI/2;

// ---------- sea, sky ----------
const seaG=new T.PlaneGeometry(420,420,84,84);seaG.rotateX(-Math.PI/2);const seaM=M(0x1d62b0,{roughness:.55,side:T.DoubleSide});const sea=new T.Mesh(seaG,seaM);sea.receiveShadow=true;S.add(sea);const sp=seaG.attributes.position,s0=sp.array.slice();
const stars=grp(S);for(let i=0;i<170;i++){const a=rnd()*6.28,e=.03+rnd()*1.1;const m=new T.Mesh(new T.OctahedronGeometry(.7+rnd()*.9),new T.MeshBasicMaterial({color:0xfff6d0,fog:false}));m.position.set(Math.cos(a)*Math.cos(e)*380,Math.sin(e)*380,Math.sin(a)*Math.cos(e)*380);stars.add(m)}
const moon=new T.Mesh(new T.IcosahedronGeometry(22,2),new T.MeshBasicMaterial({color:0xfff3c4,fog:false}));moon.position.set(-300,150,-120);stars.add(moon);

// ---------- ship (bow toward +x, deck at y=4) ----------
const ship=grp(S);
const hull=(y0,h,c,grow)=>{const s=new T.Shape();s.moveTo(-26,-3.4-grow);s.lineTo(14,-4-grow);s.lineTo(21,-3-grow);s.lineTo(28+grow,0);s.lineTo(21,3+grow);s.lineTo(14,4+grow);s.lineTo(-26,3.4+grow);s.lineTo(-29,0);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);return mesh(g,c,[0,y0,0],ship)};
hull(-2,3,0xb2382e,-.15);hull(1,2.4,0x20232f,0);hull(3.4,.5,0xf6f3ea,.08);hull(3.9,.1,0xd49a5c,-.1);
for(let i=0;i<20;i++)box(.04,.012,7,0xb57f45,[-24+i*2.1,4.005,0],ship);
for(let i=0;i<17;i++)for(const s of[-1,1]){const p=cyl(.24,.24,.1,0xffe08a,[-22+i*2.2,2.3,s*(3.66+i*.022)],ship,10);p.rotation.x=Math.PI/2;p.material.emissive.set(0xffc84a);p.material.emissiveIntensity=.7}
const deckY=[[-20,24,2.4,5.4],[-19,21,2,4.6],[-17.5,18,1.4,3.6]];let yy=4;deckY.forEach(([x,l,h,d])=>{box(l,h,d,0xf6f3ea,[x+l/2,yy+h/2,0],ship);box(l+.6,.2,d+.6,0xe2b978,[x+l/2,yy+h,0],ship);for(let i=0;i<l/2-1;i++)for(const s of[-1,1]){const w=box(.8,.7,.06,0xffdf80,[x+1.4+i*2,yy+h*.5,s*(d/2+.02)],ship);w.material.emissive.set(0xffb83a);w.material.emissiveIntensity=.6}for(let i=-1;i<2;i++){const w=box(.06,.75,.9,0xffdf80,[x+l+.02,yy+h*.55,i*1.35],ship);w.material.emissive.set(0xffb83a);w.material.emissiveIntensity=.6}yy+=h+.1});
const fun=[-15,-10.5,-6,-1.5].map(x=>{const f=grp(ship,[x,yy,0]);cyl(1.05,1.15,4.2,0xeaa53a,[0,2,0],f,12);cyl(1.08,1.06,1.1,0x1a1c26,[0,4.5,0],f,12);f.rotation.z=.12;return f});
const smoke=[];fun.slice(0,4).forEach((f,i)=>{for(let k=0;k<5;k++){const m=ball(.8,0xc9d2e2,[0,0,0],ship,[1,1,1],7);m.castShadow=false;smoke.push({m,x:f.position.x-.6,k:k/5+i*.07})}});
cyl(.1,.16,11,0x8a5a34,[-23,9,0],ship);
for(let i=0;i<13;i++)for(const s of[-1,1]){const x=5+i*1.3,z=x<14?3.85:x<21?mix(3.85,2.9,(x-14)/7):0;if(z){cyl(.05,.05,.8,0xffffff,[x,4.4,s*z],ship,5)}}
for(const s of[-1,1]){const r=cyl(.04,.04,9,0xffffff,[9.5,4.8,s*3.85],ship,5);r.rotation.z=Math.PI/2}
for(const s of[-1,1]){const n=mesh(new T.PlaneGeometry(6.5,1.3),txt('TITANIC',640,128,'#f5d27a',null,.85),[17.6,2.45,s*3.62],ship);n.rotation.y=s>0?.142:Math.PI-.142;n.position.z=s*3.63;n.castShadow=false}
// penalty box on the deck
const L=0xffffff;box(6,.03,.14,L,[12,4.03,-2.5],ship);box(6,.03,.14,L,[12,4.03,2.5],ship);box(.14,.03,5.1,L,[15,4.03,0],ship);box(.14,.03,5.1,L,[9,4.03,0],ship);const spot=cyl(.13,.13,.03,L,[13.6,4.03,0],ship);
// goal behind him
const goal=(par,x)=>{const g=grp(par,[x,4,0]);for(const s of[-1,1])cyl(.09,.09,2.7,L,[0,1.35,s*2],g);const b=cyl(.09,.09,4.1,L,[0,2.7,0],g);b.rotation.x=Math.PI/2;for(let i=0;i<9;i++){cyl(.018,.018,2.7,0xdfe8f5,[-.8,1.35,-2+i*.5],g,4)}for(let i=0;i<6;i++){const r=cyl(.018,.018,4,0xdfe8f5,[-.8,.1+i*.5,0],g,4);r.rotation.x=Math.PI/2}return g};goal(ship,8.9);
const sheet=grp(ship,[0,0,0]);{const r=cyl(.05,.05,9,0xe8d9b0,[17,9.3,0],sheet,5);r.rotation.x=Math.PI/2;for(const s of[-1,1])cyl(.1,.12,5.6,0x8a5a34,[17,6.7,s*4],sheet);const g=new T.PlaneGeometry(7,4,14,8);const m=mesh(g,M(0xffffff,{side:T.DoubleSide,emissive:0x99a4b8,emissiveIntensity:.35}),[17,7.3,0],sheet);m.rotation.y=Math.PI/2;sheet.sh=m;sheet.b0=g.attributes.position.array.slice()}

// ---------- iceberg with face, and what is underwater ----------
const berg=grp(S,[76,0,0]);const ice=M(0xd9f2ff),ice2=M(0xa9dcf5);
function rock(r,det,c,p,par,s,j){let g=new T.IcosahedronGeometry(r,det);const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),n=1+j*Math.sin(x*1.7+y*2.3)*Math.cos(z*1.9+x);a.setXYZ(i,x*n,y*n,z*n)}g.computeVertexNormals();const m=mesh(g,c,p,par);m.scale.set(...s);return m}
rock(7,1,ice,[0,5,0],berg,[1,1.25,1.05],.08);rock(4,1,ice2,[1,11.5,1.5],berg,[.8,1.2,.8],.1);rock(4.5,1,ice2,[1.5,2,-6],berg,[1,1,1],.1);rock(4,1,ice,[1,1.5,6.5],berg,[1,.9,1],.1);
const bf=grp(berg,[-6.6,6.6,0]);bf.rotation.y=-Math.PI/2;const blook=eyes(bf,1.15,1.5,.6,.2);const bbr=[-1,1].map(s=>box(1.9,.45,.5,0x5aa3cf,[s*1.5,2.1,.6],bf));const bm=box(1.8,.4,.4,0x2f5f86,[0,-1.6,.1],bf);
const under=grp(S,[76,0,0]);rock(13,1,M(0x9fd6f2),[0,-11,0],under,[1,.85,.85],.07);rock(8,1,M(0x86c6e8),[4,-19,2],under,[1.1,.6,.9],.08);
const bl=[-1,1].map(s=>{const l=grp(under,[s*5,-20,4]);cyl(1.5,1.4,7,0xc8ecff,[0,-3,0],l);cyl(1.6,1.5,2.6,0xe23b3b,[0,-6,0],l);box(2.6,1.5,4.4,0x1a1d2b,[0,-8,.9],l);return l});
const bar=[-1,1].map(s=>{const l=grp(under,[s*9.5,-15,8]);cyl(1,.9,8.5,0xc8ecff,[0,-3.5,0],l);ball(1.7,0xc8ecff,[0,-8.2,0],l);return l});
const bubbles=[];for(let i=0;i<26;i++){const m=ball(.25+rnd()*.5,M(0xe6f8ff,{transparent:true,opacity:.7}),[0,0,0],S);m.castShadow=false;bubbles.push({m,x:62+rnd()*28,z:14+rnd()*8,o:rnd()})}
const fish=[];for(let i=0;i<5;i++){const f=grp(S);ball(.8,0xff9a3d,[0,0,0],f,[1.4,.8,.5]);const t=mesh(new T.ConeGeometry(.6,.9,4),0xff7b22,[-1.4,0,0],f);t.rotation.z=-Math.PI/2;ball(.2,0xffffff,[.7,.2,.38],f);ball(.1,0x111111,[.78,.2,.54],f);fish.push(f)}
// floes, chunks, splash
const floe=[[62,10],[60,18],[84,20],[45,-14]].map(([x,z])=>{const m=cyl(2.4,2.7,.5,0xe8f7ff,[x,.25,z],S,8);return m});
const chunks=[];for(let i=0;i<26;i++)chunks.push({m:rock(.3+rnd()*.5,0,ice,[0,-50,0],S,[1,1,1],.1),v:[-3-rnd()*9,5+rnd()*9,(rnd()-.5)*12]});
const drops=[];for(let i=0;i<22;i++){const m=ball(.12+rnd()*.13,0xeaf7ff,[0,-50,0],S,[1,1,1],6);m.castShadow=false;drops.push({m,a:rnd()*6.28,v:.5+rnd(),o:rnd()})}
// rowing boat
const boat=grp(S,[48,0,30]);{const s=new T.Shape();s.moveTo(-2.4,-.7);s.lineTo(1.3,-.8);s.lineTo(2.7,0);s.lineTo(1.3,.8);s.lineTo(-2.4,.7);const h=(y,d,c,k)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.rotateX(-Math.PI/2);const m=mesh(g,c,[0,y,0],boat);m.scale.set(k,1,k)};h(-.2,.6,0x8a4f2a,1);h(.4,.18,0xd89a55,1.08);h(.42,.18,0x5a3218,.9);cyl(.05,.06,3.2,0xdedede,[-1.9,2,0],boat);const f=mesh(new T.PlaneGeometry(1.7,.85),txt('VAR',256,128,'#fff','#4b2bb0',.75),[-1,3.1,0],boat);boat.f=f;boat.o=[-1,1].map(k=>{const o=grp(boat,[.1,.7,k*.8]);const c=cyl(.05,.05,3,0xd8b078,[0,0,k*1.1],o);c.rotation.x=Math.PI/2;box(.35,.05,.8,0xd8b078,[0,0,k*2.6],o);return o});rower.position.set(-.3,.1,0);boat.add(rower)}
// ---------- New York ----------
const ny=grp(S,[1000,0,0]);const cs=[0xd98f5c,0xc9715a,0xe5b678,0x9b7fae,0xb96f86];for(let i=0;i<34;i++){const w=5+rnd()*5,h=10+rnd()*34,x=-62-rnd()*26,z=-70+i*4.2;box(w,h,w,cs[i%5],[x,h/2,z],ny);if(i%3==0)mesh(new T.ConeGeometry(w*.6,8,4),0x5b7f8c,[x,h+4,z],ny);for(let k=0;k<h/4-1;k++)for(let j=-1;j<2;j++)box(.1,1.5,1,0xffe9a0,[x+w/2+.05,3+k*4,z+j*w*.28],ny)}
{const g=grp(ny,[-14,0,-24]);const c=M(0x6fc0a3);cyl(4,5,7,0xd8c6a0,[0,3.5,0],g,8);cyl(1.4,2.6,9,c,[0,11.5,0],g,8);ball(1.4,c,[0,17.4,0],g);for(let i=0;i<7;i++){const s=mesh(new T.ConeGeometry(.22,1.7,4),c,[Math.sin(i*.4-1.2)*1.6,18.4+Math.cos(i*.4-1.2)*1.2,0],g);s.rotation.z=-(i*.4-1.2)}const a=cyl(.5,.6,6,c,[1.9,18,0],g);a.rotation.z=-.3;ball(.9,0xffc23a,[2.9,21.6,0],g);const e=eyes(g,.42,.5,17.6,1.1);e(.8,-.3);g.rotation.y=.95}
// ---------- Greenland ----------
const gl=grp(S,[2000,0,0]);cyl(160,160,1,0xf2f8ff,[0,-.5,0],gl,24);for(let i=0;i<14;i++){const h=22+rnd()*26,m=mesh(new T.ConeGeometry(15+rnd()*9,h,5),0x9fc3e6,[-85+i*13,h/2-2,-75-rnd()*14],gl);const t=mesh(new T.ConeGeometry(6.5,h*.36,5),0xffffff,[m.position.x,h*.83-2,m.position.z],gl);t.rotation.y=m.rotation.y=i}
{const g=grp(gl,[0,-4,-9]);const k=goal(g,0);k.rotation.y=-Math.PI/2;k.scale.setScalar(1.35)}
const ig=grp(gl,[-7,0,-13]);ball(3,0xffffff,[0,0,0],ig,[1,1,1],12);const dr=cyl(1,1,2.4,0xdcecf8,[.6,.5,2.8],ig);dr.rotation.x=Math.PI/2;const dk=cyl(.75,.75,.1,0x24405e,[.6,.5,4.03],ig);dk.rotation.x=Math.PI/2;
function bear(x,z,n){const g=grp(gl,[x,0,z]);const w=0xfbfaf4;const b=ball(.95,0xd8232f,[0,1.25,0],g,[1,1.1,.85],10);const nn=mesh(new T.PlaneGeometry(.8,.8),txt(n,128,128,'#fff',null,.85),[0,1.35,.86],g);nn.castShadow=false;for(const s of[-1,1]){cyl(.32,.36,.6,w,[s*.45,.3,.05],g);ball(.36,w,[s*.45,.14,.25],g,[1,.6,1.3],8)}const ar=[-1,1].map(s=>{const a=grp(g,[s*.9,1.75,0]);cyl(.26,.22,.95,w,[0,-.45,0],a);ball(.27,w,[0,-.95,0],a);return a});const h=grp(g,[0,2.35,.1]);ball(.66,w,[0,.3,0],h,[1,.92,.95],10);ball(.33,w,[0,.12,.6],h,[1,.8,1],8);ball(.12,0x1c1c22,[0,.24,.9],h);for(const s of[-1,1])ball(.2,w,[s*.48,.85,-.05],h,[1,1,.6],8);const lk=eyes(h,.17,.24,.46,.5);return{g,ar,h,lk}}
const bears=[bear(-2.5,-1.8,'5'),bear(2.5,-1.8,'4'),bear(-1.35,-4.2,'2'),bear(1.45,-4.2,'6')];
const neuG=person({...NEU,shirt:0xd8232f,sleeve:0xd8232f,shorts:0xb01a26,socks:0xd8232f,num:'3'});gl.add(neuG);
const snow=[];for(let i=0;i<70;i++){const m=new T.Mesh(new T.OctahedronGeometry(.05+rnd()*.05),new T.MeshBasicMaterial({color:0xffffff}));gl.add(m);snow.push({m,x:-7+rnd()*14,z:-8+rnd()*14,o:rnd()})}

// ---------- shots ----------
const HP=Math.PI/2,bow=y=>[[-.3,.2],[-.3,.2]];
const run=(t,f=17,a=1.05)=>({legs:[Math.sin(t*f)*a,-Math.sin(t*f)*a],arms:[[-Math.sin(t*f)*1.2-.3,.25],[Math.sin(t*f)*1.2-.3,.25]],body:[.28,0,0],y:Math.abs(Math.cos(t*f))*.14,brow:.35,eyes:[0,0]});
const at=(o,x,y,z,r=0)=>{o.visible=true;o.position.set(x,y,z);o.rotation.set(0,r,0)};
const C=(p,l,f=40)=>{cam.position.set(...p);cam.lookAt(...l);if(cam.fov!=f){cam.fov=f}cam.updateProjectionMatrix()};
let tag=null,shake=0,uw=0,fx={};
const SH=[
[0,1.68,(t,k)=>{at(neu,12,4,0,HP);neu.pose({arms:[[-1.9+Math.sin(t*14)*.12,.45],[-1.9-Math.sin(t*14)*.12,.45]],brow:.3,eyes:[0,0],head:[0,Math.sin(t*3)*.08,0],y:Math.abs(Math.sin(t*7))*.05});C([mix(18.6,16.6,k),5.7,.5],[12,5.45,0])}],
[1.68,3.68,(t,k)=>{at(neu,19,4,0,HP);neu.pose({arms:[[0,1.3],[0,1.3]],eyes:[0,.2]});C([mix(47,42,k),mix(3.4,4.4,k),mix(17,13,k)],[13,8,0],42)}],
[3.68,8,(t,k)=>{at(neu,12,4,0,HP);C([mix(66,58,k),mix(17,13,k),mix(58,48,k)],[2,7.5,0],38);tag=[['NORTH ATLANTIC',0],['14 APR 1912',1]]}],
[8,9.93,(t,k)=>{at(neu,12,4,0,HP);C([mix(-26,-20,k),24,mix(9,7,k)],[50,3,0],42);tag=[['DISTANCE TO ICEBERG',0],[`${Math.round(mix(600,400,k))} YDS`,1]]}],
[9.93,11.28,(t,k)=>{bbr.forEach((b,i)=>b.rotation.z=(i?1:-1)*.38);blook(0,-.1);C([mix(38,46,k),mix(4,6,k),3],[72,7.5,0],40)}],
[11.28,14.4,(t,k)=>{at(neu,12.4,4,-.6,HP);neu.pose({eyes:[t>13?.8:.2,0],head:[0,.35,0],browY:t>13.4?.07:0});at(cap,13.4,4,3.05,HP+.9);const p=Math.sin(t*16)*.12;cap.pose({arms:[[-1.15+p,-.25],[0,.2]],mo:1+2.2*Math.abs(Math.sin(t*13)),brow:.4,eyes:[-.7,-.1],head:[0,-.35,0]});C([mix(26.4,25,k),8.2,2.2],[12.6,5.1,1.3],41)}],
[14.4,17.5,(t,k)=>{at(neu,12,4,0,HP);neu.pose({head:[0,Math.sin((t-14.4)*4.6)*.42,0],brow:-.1,eyes:[Math.sin((t-14.4)*4.6)*-.7,0],mw:.7});C([mix(16.8,15.5,k),5.75,.3],[12,5.6,0]);tag=[['MINUTES IN BOX',0],['0',1]]}],
[17.5,18.86,(t,k)=>{const x=mix(12.8,17.2,k);at(neu,x,4,0,HP);neu.pose({...run(t,11,.7),body:[.05,0,0],brow:.2});C([20.6,5.5,mix(8.6,7.6,k)],[15.4,5,0],40);if(k>.5)tag=[['OUT OF THE BOX',2]]}],
[18.86,20.2,(t,k)=>{const x=mix(26,42,k),y=4+7*k-10.4*k*k;at(neu,x,y,0,HP);neu.pose({arms:[[-2.7,.4],[-2.7,.4]],legs:[-.9,.7],body:[.35,0,0],brow:.35,mo:4});C([mix(36,45,k),5,mix(11,9,k)],[mix(26.5,40.5,k),mix(6,2.6,k),0],50)}],
[20.2,22.98,(t,k)=>{const x=mix(43,55,k);at(neu,x,-.15,2,HP);neu.pose(run(t,21,1.15));fx.run=x;C([x+7.6-k,2.4,4.6],[x,1.5,1.7],40);tag=[['YARDS OFF LINE',0],[`${Math.round(mix(40,400,lin(0,.4,k)))}`,1]]}],
[22.98,26.62,(t,k)=>{const j=lin(22.98,25.45,t),x=mix(54,66.6,j*(2-j)*.35+j*.65);at(neu,x,-.1,1.5,HP);neu.pose({body:[-1.12,0,0],y:.05,legs:[-.42,-.32],arms:[[.7,.9],[-2.2,.8]],brow:.45,mo:3,head:[.75,0,0]});if(t<25.45)fx.run=x+.3;blook(-.4,-.8);bbr.forEach((b,i)=>b.rotation.z=(i?1:-1)*(t>25.45?-.35:.3));const c=Math.min(x,64);C([mix(52,55.5,k),mix(3.4,2.6,k),mix(17,12.5,k)],[c+1.5,2.6,0],44);if(t>25.45){fx.hit=t-25.45;shake=.55*Math.exp(-(t-25.45)*5);berg.rotation.z=-.1*sm(25.45,25.8,t);tag=[['TWO-FOOTED',2]]}}],
[26.62,28.06,(t,k)=>{at(neu,62,.5,10,0);const u=.72+Math.sin(t*9)*.04;neu.pose({arms:[[-2.95,.42],[-2.95,.42]],mo:3.4,mw:1.4,browY:.08,eyes:[0,.4],y:Math.abs(Math.sin(t*9))*.22});C([62.6,2.2,mix(18.4,17.4,k)],[62,2.35,10]);tag=[['BALLS WON',0],['1',1]]}],
[28.06,29.6,(t,k)=>{at(neu,62,.5,10,0);const d=t>28.9;neu.pose({arms:[[-1.25,-.18],[-1.25,-.18]],head:[d?0:.32,0,0],eyes:d?[0,.1]:[0,-.9],browY:d?.1:.03,mw:.6});C([62,mix(3.1,3,k),mix(14.6,13.8,k)],[62,2.25,10]);tag=[['BALLS WON',0],[t>28.7?'0':'1',t>28.7?2:1]]}],
[29.6,31.46,(t,k)=>{berg.rotation.z=-.1-1.15*sm(29.9,31.1,t);berg.position.y=-2.5*sm(29.9,31.1,t);blook(Math.sin(t*20)*.5,.8);bbr.forEach((b,i)=>b.rotation.z=(i?1:-1)*-.45);bm.scale.set(.8,3.5,1);fx.big=lin(30.7,31.4,t);C([mix(47,50,k),15,33],[75.5,5.5,0],42)}],
[31.46,36.1,(t,k)=>{uw=1;const s=Math.sin(t*5);bl[0].rotation.set(-.55+s*.12,0,.12);bl[1].rotation.set(s*.18,0,.1);bar[0].rotation.set(-.35,0,.62+s*.04);bar[1].rotation.set(-.45,0,-.95+s*.04);C([76+mix(-5,5,k),mix(-9,-15,k),72],[76,-14.5,0],42);tag=[['UNDERWATER',0],['90%',1]];if(t>35.1)tag=[['DIVE?',0],['???',2]]}],
[36.1,38.58,(t,k)=>{at(ref,60,.5,18,0);const p=t*1.55*Math.PI,a=Math.max(-1,Math.min(1,Math.sin(p)*1.5)),b=Math.max(-1,Math.min(1,Math.cos(p)*1.5));ref.pose({arms:[[-1.75-b*.5,.5+a*.35],[-1.75-b*.5,.5+a*.35]],brow:.3,eyes:[0,0]});fx.rect=k;C([60.5,2.3,mix(26.4,25.2,k)],[60,2,18],40)}],
[38.58,40.52,(t,k)=>{at(ref,60,.5,18,0);const u=t>39.4;ref.pose({arms:[[-1.5,.1],[0,.15]],eyes:u?[.9,.1]:[0,0],head:[0,u?.35:0,0],browY:u?.08:0,mw:.6});C([60,2.7,mix(22.9,22.1,k)],[60,2.35,18],40);tag=[['VAR CHECK',3],['1912',1]]}],
[40.52,43.56,(t,k)=>{const r=Math.sin(t*4);boat.position.set(mix(47,49,k),.05+Math.sin(t*2.6)*.1,30);boat.rotation.set(Math.sin(t*2.2)*.06,-1.05,0);boat.o.forEach((o,i)=>o.rotation.set((i?1:-1)*.22,r*.45,0));rower.rotation.y=HP;rower.pose({arms:[[-2.0,-.45],[-1.1+r*.3,.1]],head:[0,Math.sin(t*1.7)*.35,0],eyes:[0,0],browY:.05});fx.boat=1;C([49.2,3.2,mix(41.5,39.6,k)],[48.2,1.85,30],40);tag=[['VAR ROOM',3],['CHECKING…',1]]}],
[43.56,44.84,(t,k)=>{at(ref,60,.5,18,0);const s=Math.sin(lin(43.7,44.7,t)*Math.PI*3);ref.pose({arms:[[-1.15,.45+s*.75],[-1.15,.45+s*.75]],mo:4,brow:.35,head:[0,s*.15,0]});C([60,2.4,mix(24.6,23.8,k)],[60,2.1,18],40);tag=[['NO FOUL',1]]}],
[44.84,46.62,(t,k)=>{ship.position.set(mix(60,80,k),0,-22);berg.rotation.z=-1.25;berg.position.y=-2.5;blook(-.8,.7);bbr.forEach((b,i)=>b.rotation.z=(i?1:-1)*-.45);at(cap,ship.position.x+22,4,-18.6,.5);cap.pose({arms:[[0,.15],[-2.6+Math.sin(t*12)*.3,.5]],mo:3});C([mix(104,101,k),17,mix(42,39,k)],[82,5.5,-8],50)}],
[46.62,49.72,(t,k)=>{ship.position.set(mix(990,996,k),0,0);sheet.visible=true;at(cap,ship.position.x+20.5,4,1.6,1.1);cap.pose({arms:[[-2.6+Math.sin(t*10)*.3,.5],[-2.6-Math.sin(t*10)*.3,.5]],mo:3});C([1000+mix(49,43,k),mix(8,9.5,k),mix(23,18,k)],[1000+4,10.2,-2],46);tag=t>47.9?[['CLEAN SHEETS',0],['1',1]]:[['NEW YORK',0]]}],
[49.72,51.53,(t,k)=>{at(cap,13.2,4,2.9,HP+.9);cap.pose({arms:[[0,.2],[0,.2]],head:[.1,-.5+Math.sin(t*3)*.15,0],eyes:[-.8,-.3],browY:.06,mw:.6});C([mix(24.4,26.4,k),mix(8.2,9,k),2],[12,5,1.1],41);tag=[['STILL OUT OF BOX',2]]}],
[51.53,60,(t,k)=>{const kk=lin(51.53,56,t);const c=Math.sin(t*6);neuG.pose({arms:t>53.2?[[-2.6,.5+c*.1],[-2.6,.5+c*.1]]:[[-.9,-.5],[-.9,-.5]],browY:t>53.2?.08:0,brow:t>53.2?0:.25,mo:t>53.2?3:1,eyes:[Math.sin(t*2)*.4,0],y:t>53.2?Math.abs(c)*.12:0});bears.forEach((b,i)=>{const j=t>53.2?Math.abs(Math.sin(t*6+i)):0;b.g.position.y=j*.25;b.ar.forEach((a,s)=>a.rotation.set(0,0,(s?1:-1)*(t>53.2?2.5+Math.sin(t*9+i)*.2:.25)));b.lk(i%2?-.7:.7,-.2)});C([2000+mix(-.8,.6,kk),2.9,mix(8.4,14,sm(0,1,kk))],[2000,mix(1.9,2.3,kk),0],42);tag=t>52.2?[['GREENLAND',0],['LEFT BACK',1]]:null}]];
const day={46.62:[0xffc48a,0xffd9ae],51.53:[0x7cc4f5,0xbfe2fa]};

function draw2d(t){g2.drawImage(R.domElement,0,0);const u=W/1080;
 if(tag){g2.font=`900 ${34*u}px Inter`;g2.textBaseline='middle';const col=[['#141a3a','#ffd93d'],['#ffd93d','#141a3a'],['#e5304a','#fff'],['#4b2bb0','#fff']];const ws=tag.map(x=>g2.measureText(x[0]).width+44*u);let x=(W-ws.reduce((a,b)=>a+b))/2;g2.textAlign='center';tag.forEach((s,i)=>{const c=col[s[1]];g2.fillStyle=c[0];g2.fillRect(x,250*u,ws[i]+1,68*u);g2.fillStyle=c[1];g2.fillText(s[0],x+ws[i]/2,286*u);x+=ws[i]})}
 if(fx.rect!=null){const k=Math.min(1,fx.rect*1.7),x=250*u,y=560*u,w=580*u,h=440*u,P=2*(w+h);g2.strokeStyle='#fff';g2.lineWidth=14*u;g2.setLineDash([P*k,P]);g2.strokeRect(x,y,w,h);g2.setLineDash([]);if(k==1){g2.fillStyle='#fff';g2.font=`900 ${64*u}px Inter`;g2.textAlign='center';g2.textBaseline='middle';g2.fillText('VAR',W/2,y-56*u)}}
 const c=CAPS.find(c=>t>=c.a&&t<c.b);if(c){let z=76*u;g2.font=`900 ${z}px Inter`;const w=g2.measureText(c.s).width;if(w>W*.86)z*=W*.86/w;z*=.86+.14*Math.min(1,(t-c.a)/.09);g2.font=`900 ${z}px Inter`;g2.textAlign='center';g2.textBaseline='middle';g2.lineJoin='round';g2.lineWidth=z*.26;g2.strokeStyle='#10152e';g2.strokeText(c.s,W/2,1370*u);g2.fillStyle=c.y?'#ffd93d':'#fff';g2.fillText(c.s,W/2,1370*u)}}
window.frame=t=>{
 tag=null;shake=0;uw=0;fx={};for(const o of[neu,cap,ref])o.visible=false;sheet.visible=false;ship.position.set(0,0,0);berg.rotation.z=0;berg.position.y=0;bm.scale.set(1,1,1);boat.position.set(48,-90,30);
 const s=SH.find(s=>t>=s[0]&&t<s[1])||SH.at(-1);s[2](t,(t-s[0])/(s[1]-s[0]));
 const d=day[s[0]],bg=uw?0x1467a8:d?d[0]:0x1c3f86;S.background=new T.Color(bg);S.fog=new T.Fog(uw?0x1467a8:d?d[1]:0x2a5aa8,uw?50:d?90:120,uw?150:d?330:340);
 stars.visible=!d&&!uw;hemi.intensity=d?2.3:2.0;sun.intensity=d?2.8:2.5;sun.color.set(d?0xfff0d8:0xe6eeff);seaM.color.set(uw?0x58b8ec:d?0x3b8fc9:0x1f68ba);
 const cx=cam.position,dir=new T.Vector3();cam.getWorldDirection(dir);const dist=Math.min(40,cx.distanceTo(s[0]==0?neu.position:neu.visible?neu.position:ref.visible?ref.position:cap.visible?cap.position:new T.Vector3(0,0,0)));const f=cx.clone().addScaledVector(dir,dist);const r=dist<13?9:dist<24?20:55;sun.target.position.copy(f);sun.position.copy(f).add(new T.Vector3(28,46,30));const sc=sun.shadow.camera;sc.left=sc.bottom=-r;sc.right=sc.top=r;sc.near=1;sc.far=160;sc.updateProjectionMatrix();
 sea.visible=s[0]!=51.53;sea.position.set(Math.round(f.x/5)*5,0,Math.round(f.z/5)*5);const ox=sea.position.x,oz=sea.position.z;for(let i=0;i<sp.count;i++){const x=s0[i*3]+ox,z=s0[i*3+2]+oz;sp.array[i*3+1]=Math.sin(x*.55+t*1.6)*.16+Math.cos(z*.7+t*1.3+x*.2)*.17-.1}sp.needsUpdate=true;
 ship.rotation.x=0;smoke.forEach(o=>{const k=(o.k+t*.16)%1;o.m.position.set(o.x-k*11,yy+5.3+k*4.5,Math.sin(o.k*9)*.8);o.m.scale.setScalar(.6+k*1.7)});
 {const a=sheet.sh.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,Math.sin(a.getX(i)*1.1+t*5)*.28*(1-(a.getY(i)+2)/4));a.needsUpdate=true;sheet.sh.geometry.computeVertexNormals()}
 under.visible=!!uw;bubbles.forEach(b=>{b.m.visible=!!uw;b.m.position.set(b.x+Math.sin(t*2+b.o*9)*.5,-36+((b.o+t*.22)%1)*36,b.z)});fish.forEach((o,i)=>{o.visible=!!uw;const k=(i*.23+t*.09)%1;o.position.set(56+k*42,-5.5-i*5.2+Math.sin(t*3+i)*.5,20+i);o.scale.setScalar(.95)});
 floe.forEach((m,i)=>{m.position.y=.2;m.visible=i==0?s[0]==26.62||s[0]==28.06:i==1?ref.visible:s[0]<20});
 chunks.forEach(c=>{if(fx.hit!=null){const h=fx.hit;c.m.position.set(67+c.v[0]*h,2+c.v[1]*h-11*h*h,1+c.v[2]*h);c.m.rotation.set(h*7,h*5,0)}else c.m.position.y=-60});
 drops.forEach(o=>{const k=(o.o+t*2.6)%1;if(fx.run)o.m.position.set(fx.run-1.2*k*o.v+Math.cos(o.a)*.4,.1+(3.2*k-3.6*k*k)*o.v*.8,1.8+Math.sin(o.a)*(.4+k*1.3));else if(fx.big>0&&fx.big<1){const b=fx.big;o.m.position.set(84+Math.cos(o.a)*(4+b*9),(16*b-17*b*b)*o.v,Math.sin(o.a)*(4+b*9))}else o.m.position.y=-60;o.m.scale.setScalar(fx.big?5:1)});
 if(shake){cam.position.x+=Math.sin(t*90)*shake;cam.position.y+=Math.cos(t*77)*shake*.7}
 snow.forEach(o=>o.m.position.set(o.x+Math.sin(t+o.o*9)*.4,7-((o.o+t*.17)%1)*7,o.z));
 R.render(S,cam);draw2d(t);return out.toDataURL('image/jpeg',.93)};
document.fonts.load('900 40px Inter').then(()=>window.ready=1);
