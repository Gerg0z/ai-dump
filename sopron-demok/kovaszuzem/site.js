import {THREE,$,$$,stage,mat,mesh,smooth,clamp,lerp,through,hoursTable,status,sopronNow,composer,maps,calm,blob} from '../_kit/kit.js';
const wk=(a,b)=>({1:[a],2:[a],3:[a],4:[a],5:[a],...(b?{6:[b]}:{})});
const S=[['Ferenczy János utca','9400 Sopron, Ferenczy János u. 48/A','+36707753133',wk('7:00-18:00','7:00-13:00')],['Aranyhegy','9400 Sopron, Faller Jenő u. 1/A','+36301130340',wk('5:00-18:00')],['Bánfalva','9400 Sopron, Bánfalvi út 194.','+36301454453',null],['Pihenőkereszt','9400 Sopron, Balfi út 153.','+36301458447',null]];
const fmt=t=>t.replace(/^\+36(\d\d)(\d{3})(\d{4})$/,'06 $1 $2 $3');
$('#pick').innerHTML=S.map(s=>`<button type="button">${s[0]}</button>`).join('');
const pick=i=>{const [n,a,t,h]=S[i];$$('#pick button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));$('#sn').textContent=n;$('#sa').textContent=a;$('#sc').textContent=fmt(t);$('#sc').href='tel:'+t;$('#sm').href=maps('Kovászüzem '+a);if(h){hoursTable($('#sh'),h);const x=status(h,sopronNow());$('#ss').textContent=x.text??x}else{$('#sh').innerHTML='<p>Az aktuális nyitvatartást a megadott telefonszámon tudod meg.</p>';$('#ss').textContent=''}};
$$('#pick button').forEach((b,i)=>b.onclick=()=>pick(i));pick(0);
// ---- pult
const C='#c8752a',D='#8a4716',O='#eeb25a';const loaf=(c,d)=>`<ellipse cx="32" cy="36" rx="27" ry="18" fill="${c}"/><path d="M17 29q6 7 4 15M30 25q6 8 4 18M43 27q6 7 4 14" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/>`,snail=f=>`<circle cx="32" cy="33" r="23" fill="${O}"/><path d="M32 33a5 5 0 0 1 9 3 11 11 0 0 1-20 0 15 15 0 0 1 27-5" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/>`,cro=f=>`<path d="M6 42q2-26 26-26t26 26q-8 6-13-4-13-10-26 0-5 10-13 4z" fill="${O}"/><path d="M22 20l-3 16M32 17v15M42 20l3 16" stroke="${f}" stroke-width="4" stroke-linecap="round"/>`;
const G=[['Félfehér kenyér',loaf(O,'#fff3d6')],['Félbarna kenyér',loaf(C,'#f6d8a3')],['Teljes kiőrlésű rozs',loaf(D,'#d9a566')],['Croissant',cro(C)],['Kakaós csiga',snail('#4a2210')],['Fahéjas csiga',snail('#a5521b')],['Pisztáciás péksütemény',cro('#8fa83a')],['Sajtos kifli',cro('#fff0a8')],['Szendvics',`<rect x="7" y="15" width="50" height="15" rx="8" fill="${O}"/><path d="M7 33q6 6 12 0t13 0 13 0 12 0" stroke="#7a9c2e" stroke-width="6" fill="none"/><rect x="7" y="38" width="50" height="11" rx="6" fill="${C}"/>`]];
const N=G.map(()=>0);$('#goods').innerHTML=G.map(([n,s])=>`<button type="button" data-n="0"><svg viewBox="0 0 64 64" aria-hidden="true">${s}</svg><span>${n}</span><b></b></button>`).join('');
const c=composer($('#form'),{compose:()=>N.some(Boolean)?G.map(([n],i)=>N[i]?`${N[i]} × ${n}`:'').filter(Boolean).join('\n'):'Még üres. Koppints fent bármire.'});
const upd=()=>{$$('#goods button').forEach((b,i)=>{b.dataset.n=N[i];b.lastChild.textContent=N[i]||'';b.setAttribute('aria-label',`${G[i][0]}, ${N[i]} darab a listán`)});$('#form').dispatchEvent(new Event('input'))};
$$('#goods button').forEach((b,i)=>b.onclick=()=>{N[i]=N[i]>=9?0:N[i]+1;upd()});$('#empty').onclick=()=>{N.fill(0);upd()};upd();
// ---- kenyér
const ride=$('#ride');const TXT=[[0,'Egyszerű a recept. A többi idő kérdése.'],[.14,'A kovász dolgozik. Lassan, a maga tempójában.'],[.42,'Most jössz te. Húzd végig az ujjad a tésztán.'],[.72,'Be a kemencébe.'],[.9,'Kész. Ropog.']];let ti=-1;
const st=stage($('#loaf'),{fov:30,pos:[0,3.4,8.6],look:[0,.35,0],tint:'#ffe2b0',env:.42,exposure:1,shadows:true});
let prog=()=>0;const cuts=[];
if(st){const {scene}=st;const sun=new THREE.DirectionalLight('#ffe9c4',1.9);sun.position.set(-4,7,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=6;Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});scene.add(sun);
const R=new THREE.Group();scene.add(R);const fl=mesh(new THREE.CircleGeometry(6,48),new THREE.ShadowMaterial({opacity:.22}),[0,0,0],[-Math.PI/2,0,0],scene);fl.receiveShadow=true;
const W=512,dc=document.createElement('canvas');dc.width=dc.height=W;const dg=dc.getContext('2d',{willReadFrequently:true});const cutT=new THREE.CanvasTexture(dc);
const geo=new THREE.SphereGeometry(1,170,110);const base=geo.attributes.position.array.slice(),nP=geo.attributes.position.count;
const h2=(x,y,z)=>Math.sin(x*3.1+y*1.7)*Math.sin(z*2.7-y*2.1)*.5+Math.sin(x*6.3-z*4.9+y*3)*.25;
const m=mat('#fff',{roughness:.82});const U={uCut:{value:cutT},uBake:{value:0}};
m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vP;uniform sampler2D uCut;uniform float uBake;
float hs(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
.replace('#include <color_fragment>',`#include <color_fragment>
float n=ns(vP*5.)*.6+ns(vP*17.)*.4;float cu=vP.y>.05?texture2D(uCut,vP.xz/4.4+.5).r:0.;
vec3 raw=mix(vec3(.93,.82,.62),vec3(.99,.94,.84),smoothstep(.35,.7,n));
vec3 crust=mix(vec3(.42,.13,.025),vec3(.15,.04,.01),smoothstep(.3,.8,n)*.8+.25*smoothstep(.4,1.4,vP.y));crust=mix(crust,vec3(.95,.86,.7),smoothstep(.45,.75,ns(vP*vec3(9.,9.,9.)+4.))*.34*smoothstep(.3,1.1,vP.y));
vec3 cr=mix(vec3(.86,.72,.5),vec3(.82,.47,.17),uBake);diffuseColor.rgb=mix(mix(raw,crust,uBake),cr,smoothstep(.12,.7,cu));`)};
const loaf=mesh(geo,m,null,null,R);loaf.castShadow=loaf.receiveShadow=true;
// kovászkosár helyett sütőlapát
const wood=mat('#c98d4b',{roughness:.7});const peel=mesh(new THREE.CylinderGeometry(2.5,2.5,.12,80),wood,[0,-.06,0],null,R);peel.receiveShadow=true;mesh(new THREE.BoxGeometry(.55,.12,3.2),wood,[0,-.06,3.6],null,R);
let dirty=true,data=null,last=-1;const shape=(rise,bake)=>{data??=dg.getImageData(0,0,W,W).data;const p=geo.attributes.position.array,rad=lerp(1.32,1.72,rise)+bake*.12,hh=lerp(.5,1.02,rise)+bake*.28;
 for(let i=0;i<nP;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2];const flat=y<0?.16:1;const px=x*rad*(1+(y<0?.03:0)),pz=z*rad*.92;let py=y*hh*flat+.16*hh+h2(x,y,z)*.045*(1+bake);const l=1+h2(x*1.3,y,z*1.4)*.03;
  let q=0;if(y>.05){const u=clamp((px/4.4+.5)*W|0,0,W-1),v=clamp(((1-(pz/4.4+.5))*W)|0,0,W-1);q=data[(v*W+u)*4]/255}
  const o=q*(bake*.115-.07);p[i*3]=px*l+x*o*.4;p[i*3+1]=py+o;p[i*3+2]=pz*l+z*o*.4}
 geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()};
const stroke=(x0,z0,x1,z1)=>{dg.lineCap='round';const X=x=>(x/4.4+.5)*W,Z=z=>(1-(z/4.4+.5))*W;for(const [w,a] of[[12,.3],[7,.6],[3.5,1]]){dg.strokeStyle=`rgba(255,255,255,${a})`;dg.lineWidth=w;dg.beginPath();dg.moveTo(X(x0),Z(z0));dg.lineTo(X(x1),Z(z1));dg.stroke()}cutT.needsUpdate=true;data=null;dirty=true;cuts.push(1)};
const wipe=()=>{dg.fillStyle='#000';dg.fillRect(0,0,W,W);cutT.needsUpdate=true;data=null;dirty=true;cuts.length=0};wipe();
const pattern=()=>{wipe();stroke(0,-1.25,0,1.25);for(let i=0;i<5;i++){const z=-.75+i*.36;for(const s of[-1,1])stroke(s*.22,z+.18,s*(.92-Math.abs(i-2)*.12),z-.18)}};
$('#auto').onclick=pattern;$('#wipe').onclick=wipe;
const cv=st.renderer.domElement,rc=new THREE.Raycaster();let prev=null,can=false;const hit=e=>{const r=cv.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),st.cam);const h=rc.intersectObject(loaf)[0];return h?loaf.worldToLocal(h.point.clone()):null};
let on=false,yaw=0;cv.addEventListener('pointerdown',e=>{on=true;prev=can?hit(e):null;if(prev){cv.setPointerCapture(e.pointerId);stroke(prev.x,prev.z,prev.x+.01,prev.z)}});cv.addEventListener('pointermove',e=>{if(!on||!can)return;const h=hit(e);if(h&&prev)stroke(prev.x,prev.z,h.x,h.z);prev=h});for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>on=false);
cv.addEventListener('touchstart',e=>{if(can&&e.touches.length===1&&hit(e.touches[0]))e.preventDefault()},{passive:false});
const glow=new THREE.PointLight('#ff6a1a',0,14,1.6);glow.position.set(0,1.2,-3.4);scene.add(glow);let auto=false;
geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),3);geo.computeBoundingSphere=()=>{geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),3)};
st.frame=(dt,t)=>{const p=through(ride),rise=smooth((p-.08)/.3),bake=smooth((p-.72)/.17);can=p>.4&&p<.71;cv.classList.toggle('play',false);$('#tool').classList.toggle('on',can);
 let k=0;TXT.forEach(([a],i)=>{if(p>=a)k=i});if(k!==ti){ti=k;$('#say').textContent=TXT[k][1]}$('#bar').style.width=p*100+'%';
 if(p>.71&&!cuts.length&&!auto){auto=true;pattern()}if(p<.4)auto=false;
 const key=Math.round(rise*220)+bake*1000;if(dirty||Math.abs(key-last)>.5){last=key;dirty=false;U.uBake.value=bake;m.roughness=.82-.25*bake;shape(rise,bake)}
 const br=calm?0:Math.sin(t*1.6)*.008*rise*(1-bake);loaf.scale.set(1+br,1+br*2,1+br);glow.intensity=60*Math.sin(clamp((p-.7)/.2)*Math.PI);
 const top=smooth((p-.36)/.08)*(1-smooth((p-.7)/.08)),w=st.wide;R.rotation.y=(1-smooth((p-.3)/.12))*-1.05+smooth((p-.7)/.3)*.9;R.scale.setScalar(w?lerp(.82,1,top):.62);R.position.y=lerp(w?-.62:-.1,-.1,top);
 st.cam.position.set(0,lerp(3.4,7.2,top),lerp(8.6,5.6,top));st.cam.lookAt(0,lerp(.35,.2,top)-(w?.35:.0),0)};
window.__site={pattern,wipe,state:()=>({cuts:cuts.length,can,p:through(ride)})}}
