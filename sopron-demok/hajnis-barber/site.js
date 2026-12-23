import {THREE,$,$$,stage,mat,mesh,smooth,clamp,lerp,hoursTable,liveStatus,composer,maps,calm} from '../_kit/kit.js';
const H={2:['8:00-16:00'],3:['8:00-16:00'],4:['12:00-18:00'],5:['12:00-18:00'],6:['8:00-14:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps("Hajni's Barber Shop, Sopron, Mátyás király utca 13");
const L=['Férfi hajvágás','Gyerek hajvágás','Gépi vágás','Átmenetes gépi vágás','Borotválás','Szakáll- és bajuszigazítás','Szakállfestés'];
$('#list').innerHTML=L.map((x,i)=>`<label><input type="checkbox" name="s${i}" ${i===3?'checked':''}><span>${x}</span></label>`).join('');
composer($('#form'),{compose:()=>{const s=$$('#list input').map((c,i)=>c.checked?L[i].toLowerCase():'').filter(Boolean);return s.length?`„Szia! Időpontot szeretnék kérni: ${s.join(', ')}. Mikor tudnál fogadni?”`:'Jelölj be legalább egy szolgáltatást.'}});
const COL=['#2a1a12','#7a4320','#d9a441','#c2481f','#b9bcc2'];$('#cols').innerHTML=COL.map((c,i)=>`<button type="button" style="background:${c}" aria-label="${['Fekete','Barna','Szőke','Vörös','Ősz'][i]}" aria-pressed="${i===1}"></button>`).join('');
let guard=.28,ci=1;$$('#guard button').forEach(b=>b.onclick=()=>{guard=+b.dataset.g;$$('#guard button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
const st=stage($('#head'),{fov:26,pos:[0,.25,9.6],look:[0,-.05,0],tint:'#d8efff',env:.8,exposure:1.05});
if(st){const {scene}=st,R=new THREE.Group();scene.add(R);const sun=new THREE.DirectionalLight('#fff',2.1);sun.position.set(-3,5,6);scene.add(sun);
const skin=mat('#f0b48c',{roughness:.65});
// fej: kocka-gömb közti formázott gömb
const hp=(n)=>{const v=n.clone();const x=v.x,y=v.y,z=v.z;const jaw=smooth((-y-.05)/.9);return new THREE.Vector3(x*1.12*(1-.2*jaw),y*1.48,z*1.2+jaw*.1*(z>0?1:0))};
const hg=new THREE.SphereGeometry(1,64,48),a=hg.attributes.position,v=new THREE.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).normalize();const q=hp(v);a.setXYZ(i,q.x,q.y,q.z)}hg.computeVertexNormals();const head=mesh(hg,skin,null,null,R);
mesh(new THREE.CylinderGeometry(.55,.66,1.3,40),skin,[0,-1.7,-.12],null,R);
const cape=mesh(new THREE.LatheGeometry([[.6,-1.62],[.68,-1.7],[1.3,-2],[2.3,-2.5],[2.7,-3.6]].map(p=>new THREE.Vector2(...p)),64),mat('#fff',{roughness:.7,side:THREE.DoubleSide}),[0,0,-.1],null,R);cape.scale.z=.8;for(let i=0;i<9;i++)mesh(new THREE.BoxGeometry(.05,2.3,.03),mat('#d7263d'),[(i-4)*.36,-2.75,1.35-Math.abs(i-4)*.1],[-.62,0,0],R);
for(const s of[-1,1]){const e=mesh(new THREE.SphereGeometry(.26,24,18),skin,[s*1.12,-.02,-.05],null,R);e.scale.set(.5,1.15,.8);
 mesh(new THREE.SphereGeometry(.17,28,20),mat('#fff',{roughness:.2}),[s*.38,.14,1.06],null,R);const p=mesh(new THREE.SphereGeometry(.085,20,16),mat('#1b2a6b',{roughness:.15}),[s*.38,.14,1.18],null,R);p.userData.eye=s;R.userData['p'+s]=p}
const lids=[-1,1].map(s=>mesh(new THREE.SphereGeometry(.185,28,14,0,6.3,0,1.5),skin,[s*.38,.14,1.06],[.35,0,0],R));
const nose=mesh(new THREE.SphereGeometry(.2,28,20),mat('#e79b72',{roughness:.6}),[0,-.14,1.28],null,R);nose.scale.set(.95,1.15,1);
const mouth=mesh(new THREE.TorusGeometry(.2,.035,10,30,Math.PI),mat('#a23b3b'),[0,-.52,1.16],[0,0,Math.PI],R);
// szőrszálak
const N=innerWidth<800?5200:8200,hair=[];const G=new THREE.ConeGeometry(.034,1,5,1);G.translate(0,.5,0);const hm=mat('#fff',{roughness:.6});const I=new THREE.InstancedMesh(G,hm,N);const q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),M=new THREE.Matrix4(),sc=new THREE.Vector3();
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();let guardN=0;
while(hair.length<N&&guardN++<400000){const u=rnd()*2-1,f=rnd()*6.283,r=Math.sqrt(1-u*u),n=new THREE.Vector3(Math.cos(f)*r,u,Math.sin(f)*r),p=hp(n);const front=p.z>0;let k='';
 const hl=.62+.16*Math.abs(p.x)-(p.z<.35?1.2*smooth((.35-p.z)/.7):0);if(p.y>hl&&!(p.z>.4&&p.y<.62))k='h';
 else if(p.z<=.35&&p.z>-1&&p.y>-.9&&p.y>-.15-.5*smooth((.35-p.z)/.8)&&Math.abs(p.x)>.35)k='h';else if(p.z<-.2&&p.y>-.95)k='h';
 const mu=p.z>.8&&p.y>-.42&&p.y<-.24&&Math.abs(p.x)<.46;const lip=p.z>.85&&p.y<-.42&&p.y>-.66&&Math.abs(p.x)<.27;
 if(!k&&p.z>.05&&((p.y<-.36+.28*smooth((Math.abs(p.x)-.45)/.5)&&!lip&&p.y>-1.42)||mu))k=mu?'m':'b';
 if(!k&&p.z>.8&&p.y>.38&&p.y<.47&&Math.abs(p.x)>.16&&Math.abs(p.x)<.6)k='e';if(!k)continue;
 const d=n.clone();if(k==='h')d.add(new THREE.Vector3(p.x*.2,p.y>.6?.55:-.35,p.y>.6&&p.z>0?.25:-.1));else if(k==='b')d.set(n.x*.5,-.75,n.z*.75);else if(k==='m')d.set(Math.sign(p.x)*.8,-.4,.6);else d.set(Math.sign(p.x)*.7,.25,.6);
 d.x+=(rnd()-.5)*.35;d.y+=(rnd()-.5)*.35;d.z+=(rnd()-.5)*.35;d.normalize();
 const L0=k==='h'?.42+.34*smooth(p.y/1.4)+rnd()*.12:k==='b'?.4+.32*smooth((-p.y-.3)/1)+rnd()*.12:k==='m'?.3:.17;hair.push({p,d,k,L0,l:L0,t:L0,sh:.75+rnd()*.5,w:0})}
const cnt=hair.length;I.count=cnt;const put=i=>{const h=hair[i];q.setFromUnitVectors(up,h.d);const w=h.l<.03?.55:1;sc.set(w,Math.max(h.l,.012),w);M.compose(h.p,q,sc);I.setMatrixAt(i,M)};const paint=()=>{const c=new THREE.Color(COL[ci]),x=new THREE.Color();hair.forEach((h,i)=>{x.copy(c).multiplyScalar(h.sh);I.setColorAt(i,x)});I.instanceColor.needsUpdate=true};hair.forEach((_,i)=>put(i));paint();R.add(I);I.frustumCulled=false;
$$('#cols button').forEach((b,i)=>b.onclick=()=>{ci=i;$$('#cols button').forEach((x,j)=>x.setAttribute('aria-pressed',i===j));paint()});
// lehulló szálak
const F=260,fall=new THREE.InstancedMesh(G,mat('#fff',{roughness:.6}),F);fall.frustumCulled=false;const fp=[...Array(F)].map(()=>({y:-99,p:new THREE.Vector3(),v:new THREE.Vector3(),r:0,l:0}));scene.add(fall);let fi=0;const drop=(w,l)=>{const f=fp[fi++%F];f.p.copy(w);f.y=0;f.v.set((Math.random()-.5)*1.2,Math.random()*1.2,1+Math.random());f.r=Math.random()*6;f.l=l};
// gép
const cl=new THREE.Group();scene.add(cl);const body=mesh(new THREE.CapsuleGeometry(.2,.95,8,24),mat('#1b2a6b',{roughness:.3}),[0,-.75,0],null,cl);mesh(new THREE.BoxGeometry(.46,.2,.16),mat('#d9dde0',{metalness:1,roughness:.25}),[0,-.05,0],null,cl);for(let i=0;i<9;i++)mesh(new THREE.BoxGeometry(.025,.12,.1),mat('#eef1f3',{metalness:1,roughness:.2}),[-.2+i*.05,.1,0],null,cl);mesh(new THREE.BoxGeometry(.1,.26,.05),mat('#d7263d'),[0,-.6,.2],null,cl);cl.visible=false;
const cv=st.renderer.domElement,rc=new THREE.Raycaster(),nd=new THREE.Vector2();const at=e=>{const r=cv.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);rc.setFromCamera(nd,st.cam);return rc.intersectObject(head)[0]};
let on=false,lx=0,yaw=.35,yt=.35,cutN=0,mode='',wp=new THREE.Vector3(1.8,-.4,2);
const cut=(pt,rr)=>{let n=0;const l=R.worldToLocal(pt.clone());for(const h of hair){if(h.k==='e')continue;const m=h.k==='h'?h.p.distanceTo(l):Math.min(h.p.distanceTo(l),h.p.clone().addScaledVector(h.d,h.l*.6).distanceTo(l));if(m<rr&&h.t>guard*h.L0+.015){if(n<7&&Math.random()<.3)drop(R.localToWorld(h.p.clone()),h.l*.6);h.t=guard*h.L0;h.cut=1;n++}}cutN+=n;if(n&&cutN>1200)$('#tip').textContent='Megy ez. Hajni azért pontosabb.';return n};
cv.addEventListener('pointerdown',e=>{on=true;lx=e.clientX;const h=at(e);mode=h?'cut':'turn';try{cv.setPointerCapture(e.pointerId)}catch{}if(h){wp.copy(h.point);cut(h.point,.34)}});
cv.addEventListener('pointermove',e=>{const h=at(e);if(e.pointerType==='mouse'||on){cl.visible=true;if(h)wp.copy(h.point);else{const p=new THREE.Vector3(nd.x,nd.y,.5).unproject(st.cam).sub(st.cam.position).normalize();wp.copy(st.cam.position).addScaledVector(p,(1.3-st.cam.position.z)/p.z)}}if(!on)return;if(mode==='turn')yt+=(e.clientX-lx)*.01;else if(h)cut(h.point,.34);lx=e.clientX});
for(const k of['pointerup','pointercancel','pointerleave'])cv.addEventListener(k,e=>{on=false;if(k!=='pointerup'||e.pointerType!=='mouse')cl.visible=false});
$('.turn.a').onclick=()=>yt-=.8;$('.turn.b').onclick=()=>yt+=.8;
const grow=()=>{hair.forEach(h=>{h.t=h.L0;h.cut=0});cutN=0;$('#tip').textContent='Húzd végig a gépet a haján vagy a szakállán.'};$('#grow').onclick=grow;
$('#fade').onclick=()=>{hair.forEach((h,i)=>{if(h.k==='h'){h.t=h.L0*lerp(.03,.85,smooth((h.p.y+.35)/1.3));if(i%22===0)drop(R.localToWorld(h.p.clone()),.2)}else if(h.k==='b')h.t=h.L0*lerp(.12,.55,smooth((-h.p.y-.1)/.9))});$('#tip').textContent='Átmenet kész. Élőben is ilyen szép.'};
const mm=new THREE.Matrix4(),qq=new THREE.Quaternion(),ee=new THREE.Euler();let bl=3;
st.frame=(dt,t)=>{yaw=lerp(yaw,yt,Math.min(1,dt*6));R.rotation.y=yaw+(calm?0:Math.sin(t*.6)*.04);const w=st.w/st.h;R.scale.setScalar(clamp(w*.86,.7,.92));R.position.y=-.28;let ch=false;for(let i=0;i<cnt;i++){const h=hair[i];if(Math.abs(h.l-h.t)>.002){h.l=lerp(h.l,h.t,Math.min(1,dt*(h.t<h.l?18:2.2)));if(Math.abs(h.l-h.t)<=.002)h.l=h.t;put(i);ch=true}}if(ch)I.instanceMatrix.needsUpdate=true;
 bl-=dt;const b=bl<.12?1:0;if(bl<0)bl=2.5+Math.random()*3;lids.forEach(l=>l.rotation.x=b?1.5:.35);const lp=R.worldToLocal(wp.clone());for(const s of[-1,1]){const p=R.userData['p'+s];p.position.x=s*.38+clamp(lp.x*.04,-.06,.06);p.position.y=.14+clamp((lp.y-.1)*.04,-.05,.05)}
 cl.position.lerp(wp.clone().add(new THREE.Vector3(.04,-.1,.42)),Math.min(1,dt*16));cl.rotation.set(-.5,0,.35+(on&&mode==='cut'?Math.sin(t*70)*.02:0));
 fp.forEach((f,i)=>{if(f.y>-9){f.v.y-=9*dt;f.p.addScaledVector(f.v,dt);f.r+=dt*6;if(f.p.y<-4)f.y=-99}ee.set(f.r,f.r*.7,f.r);qq.setFromEuler(ee);sc.set(1,f.y>-9?Math.max(f.l,.08):.0001,1);mm.compose(f.y>-9?f.p:new THREE.Vector3(0,-99,0),qq,sc);fall.setMatrixAt(i,mm)});fall.instanceMatrix.needsUpdate=true;fall.material.color.set(COL[ci])};
window.__site={grow,state:()=>({cnt,cutN,mean:+(hair.reduce((s,h)=>s+h.t,0)/cnt).toFixed(3)})}}
