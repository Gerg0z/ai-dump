// Shared 3D kit: renderer, low-poly people, the ball mascot, captions, tags and the shot timeline.
import * as T from 'three';
export {T};
const W=+new URLSearchParams(location.search).get('w')||1080,H=Math.round(W*16/9);
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const out=document.getElementById('c');out.width=W;out.height=H;const g2=out.getContext('2d');
export const S=new T.Scene(),cam=new T.PerspectiveCamera(40,9/16,.1,900);
const hemi=new T.HemisphereLight(0xdfeaff,0x8d8a80,2.2);S.add(hemi);
const sun=new T.DirectionalLight(0xfff0d8,2.7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;S.add(sun,sun.target);
export const M=(c,o={})=>new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85,...o});
export const mesh=(g,c,p,par,o)=>{const m=new T.Mesh(g,c.isMaterial?c:M(c,o));m.position.set(...p);m.castShadow=m.receiveShadow=true;par&&par.add(m);return m};
export const box=(w,h,d,c,p,par)=>mesh(new T.BoxGeometry(w,h,d),c,p,par);
export const ball=(r,c,p,par,s=[1,1,1],n=10)=>{const m=mesh(new T.SphereGeometry(r,n,Math.ceil(n*.7)),c,p,par);m.scale.set(...s);return m};
export const cyl=(a,b,h,c,p,par,n=9)=>mesh(new T.CylinderGeometry(a,b,h,n),c,p,par);
export const grp=(par,p=[0,0,0])=>{const g=new T.Group();g.position.set(...p);par.add(g);return g};
export const txt=(s,w,h,fg,bg,size=.7)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=fg;x.font=`900 ${h*size}px Inter`;x.textAlign='center';x.textBaseline='middle';x.fillText(s,w/2,h*.53);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:t,transparent:!bg,side:T.DoubleSide})};
export const sm=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)},lin=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k;
let seed=7;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---------- characters (about 2.3 tall, facing +z) ----------
export function eyes(par,r,x,y,z){const e=[];for(const s of[-1,1]){const g=grp(par,[s*x,y,z]);const w=ball(r,0xffffff,[0,0,0],g,[1,1,.75],16);w.material.flatShading=false;const p=ball(r*.52,0x15151c,[0,0,r*.5],g,[1,1,.6],14);const h=ball(r*.16,0xffffff,[r*.16,r*.2,r*.84],g);h.castShadow=p.castShadow=false;e.push({p,h,r})}
 return(dx,dy)=>e.forEach(o=>{o.p.position.set(dx*o.r*.38,dy*o.r*.38,o.r*.5);o.h.position.set(dx*o.r*.38+o.r*.16,dy*o.r*.38+o.r*.2,o.r*.84)})}
export function person(o){const g=new T.Group(),skin=o.skin||0xf0b48c,b=grp(g);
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
export const HP=Math.PI/2;
export const run=(t,f=17,a=1.05)=>({legs:[Math.sin(t*f)*a,-Math.sin(t*f)*a],arms:[[-Math.sin(t*f)*1.2-.3,.25],[Math.sin(t*f)*1.2-.3,.25]],body:[.28,0,0],y:Math.abs(Math.cos(t*f))*.14,brow:.35,eyes:[0,0]});
export const at=(o,x,y,z,r=0)=>{o.visible=true;o.position.set(x,y,z);o.rotation.set(0,r,0);return o};
export const C=(p,l,f=40)=>{cam.position.set(...p);cam.lookAt(...l);cam.fov=f;cam.updateProjectionMatrix()};
// football with real pentagon panels; face:true gives the channel mascot. pose(eyes, browAngle, mouthOpen)
let ballTex;function panels(){if(ballTex)return ballTex;const f=(1+Math.sqrt(5))/2,V=[];for(const a of[-1,1])for(const b of[-f,f])V.push(new T.Vector3(0,a,b),new T.Vector3(a,b,0),new T.Vector3(b,0,a));V.forEach(v=>v.normalize());
 const n=V.filter(v=>v!==V[0]&&v.dot(V[0])>.4),m=n.find(v=>v!==n[0]&&v.dot(n[0])>.4),face=V[0].clone().add(n[0]).add(m).normalize(),Q=new T.Quaternion().setFromUnitVectors(face,new T.Vector3(0,0,1));V.forEach(v=>v.applyQuaternion(Q));
 const u0=V.filter(v=>v.z>.5).sort((a,b)=>b.z-a.z)[0],sp=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),HP-Math.atan2(u0.y,u0.x));V.forEach(v=>v.applyQuaternion(sp));
 const w=768,h=384,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),d=new T.Vector3(),k=new T.Vector3();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w*Math.PI*2,p=j/h*Math.PI;d.set(-Math.cos(u)*Math.sin(p),Math.cos(p),Math.sin(u)*Math.sin(p));const o=[...V].sort((a,b)=>b.dot(d)-a.dot(d)),v=o[0],g=d.clone().divideScalar(d.dot(v)).sub(v);let m=-9;for(const n of V)if(n!==v&&n.dot(v)>.4)m=Math.max(m,-g.dot(n.clone().addScaledVector(v,-n.dot(v)).normalize()));
  k.crossVectors(v,o[1]).normalize();im.data.set([...(m<.2957?[30,32,46]:Math.abs(d.dot(k))<.013?[120,126,148]:[250,250,252]),255],(j*w+i)*4)}
 x.putImageData(im,0,0);ballTex=new T.CanvasTexture(c);ballTex.colorSpace=T.SRGBColorSpace;return ballTex}
export function football(r,face){const g=new T.Group(),m=mesh(new T.SphereGeometry(1.5,40,28),new T.MeshStandardMaterial({map:panels(),roughness:.6}),[0,0,0],g);g.scale.setScalar(r/1.5);
 if(face){const lk=eyes(g,.46,.5,.22,1.3);for(const s of[-1,1])ball(.5,0x1e202e,[s*.5,.22,1.2],g,[1,1,.75],20);const br=[-1,1].map(s=>box(.74,.2,.24,0xff7a2e,[s*.52,.93,1.36],g)),mo=box(.5,.13,.14,0x7a2430,[.05,-.52,1.45],g);
  g.pose=(e=[0,0],b=0,o=1)=>{lk(...e);br[0].rotation.z=-b;br[1].rotation.z=b;mo.scale.y=o}}
 return g}
// Shots: [[start, fn, {sky, fog}]]. start is a script line number, or [line, chunk] for a cut inside a line.
// fn(t, k, abs): seconds since the shot began, progress 0..1, and absolute time. Set st.tag / st.shake inside it.
export const st={};
const tagCol=[['#141a3a','#ffd93d'],['#ffd93d','#141a3a'],['#e5304a','#fff'],['#4b2bb0','#fff']];
export async function play({shots,actors,each}){
 const TL=await(await fetch('build/timeline.json')).json(),caps=TL.lines.flatMap(l=>l.chunks);
 const time=s=>Array.isArray(s)?TL.lines[s[0]].chunks[s[1]].a:s===0?0:TL.lines[s].a;
 const L=shots.map(([s,fn,o={}])=>({a:time(s),fn,o}));L.forEach((s,i)=>s.b=L[i+1]?.a??TL.dur);
 if(L.some(s=>s.b<=s.a))throw Error('shots are out of order');
 window.shotTimes=L.map(s=>s.a+(s.b-s.a)*.6);window.dur=TL.dur;
 window.frame=t=>{st.tag=null;st.shake=0;actors.forEach(o=>o.visible=false);
  const s=L.findLast(s=>t>=s.a);each?.(t);s.fn(t-s.a,(t-s.a)/(s.b-s.a),t);
  const sky=s.o.sky??0x8fd0f7;S.background=new T.Color(sky);S.fog=new T.Fog(s.o.fog??sky,s.o.near??70,s.o.far??220);
  const dir=new T.Vector3();cam.getWorldDirection(dir);const r=s.o.shadow??16,f=cam.position.clone().addScaledVector(dir,r*.9);sun.target.position.copy(f);sun.position.copy(f).add(new T.Vector3(...(s.o.sun??[22,46,34])));const sc=sun.shadow.camera;sc.left=sc.bottom=-r;sc.right=sc.top=r;sc.near=1;sc.far=170;sc.updateProjectionMatrix();
  if(st.shake){cam.position.x+=Math.sin(t*90)*st.shake;cam.position.y+=Math.cos(t*77)*st.shake*.7}
  R.render(S,cam);g2.drawImage(R.domElement,0,0);const u=W/1080;g2.textAlign='center';g2.textBaseline='middle';
  if(st.tag){g2.font=`900 ${34*u}px Inter`;const ws=st.tag.map(x=>g2.measureText(x[0]).width+44*u);let x=(W-ws.reduce((a,b)=>a+b))/2;st.tag.forEach((s,i)=>{const c=tagCol[s[1]];g2.fillStyle=c[0];g2.fillRect(x,250*u,ws[i]+1,68*u);g2.fillStyle=c[1];g2.fillText(s[0],x+ws[i]/2,286*u);x+=ws[i]})}
  const c=caps.find(c=>t>=c.a&&t<c.b);if(c){let z=76*u;g2.font=`900 ${z}px Inter`;const w=g2.measureText(c.s).width;if(w>W*.86)z*=W*.86/w;z*=.86+.14*Math.min(1,(t-c.a)/.09);g2.font=`900 ${z}px Inter`;g2.lineJoin='round';g2.lineWidth=z*.26;g2.strokeStyle='#10152e';g2.strokeText(c.s,W/2,1370*u);g2.fillStyle=c.y?'#ffd93d':'#fff';g2.fillText(c.s,W/2,1370*u)}
  return out.toDataURL('image/jpeg',.93)};
 await document.fonts.load('900 40px Inter');window.frame(0);window.ready=1}
