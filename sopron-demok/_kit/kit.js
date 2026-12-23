import * as THREE from 'three';
export {THREE};
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAPOK=['vasárnap','hétfő','kedd','szerda','csütörtök','péntek','szombat'];
const mins=s=>{const[h,m]=s.split(':').map(Number);return h*60+(m||0)};
const fmt=m=>{m%=1440;return `${m/60|0}:${String(m%60).padStart(2,'0')}`};
// Current weekday and minute in Sopron, whatever the visitor's own time zone is
export function sopronNow(d=new Date()){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Budapest',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));
  return{day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),min:+p.hour*60+ +p.minute,sec:+p.second,h:+p.hour,m:+p.minute};
}
// hours: {1:['9:00-12:00','13:00-16:00'],5:['18:00-2:00']}  (0 = Sunday; closing after midnight is allowed)
export function status(hours,now=sopronNow()){
  const sp=d=>(hours[d]||[]).map(x=>{let[a,b]=x.split('-').map(mins);if(b<=a)b+=1440;return[a,b]});
  for(const[a,b]of sp((now.day+6)%7))if(b>1440&&now.min<b-1440)return{open:true,text:`Most nyitva, ${fmt(b)}-ig`};
  for(const[a,b]of sp(now.day)){if(now.min>=a&&now.min<b)return{open:true,text:`Most nyitva, ${fmt(b)}-ig`};}
  for(let i=0;i<8;i++){const d=(now.day+i)%7;for(const[a]of sp(d))if(i||a>now.min)return{open:false,text:`Most zárva, nyitás ${i===0?'ma':i===1?'holnap':NAPOK[d]} ${fmt(a)}`};}
  return{open:false,text:'Zárva'};
}
export function hoursTable(el,hours){
  const t=sopronNow().day;
  el.innerHTML='<table class="hrs"><tbody>'+[1,2,3,4,5,6,0].map(d=>`<tr class="${d===t?'ma':''}"><th scope="row">${NAPOK[d][0].toUpperCase()+NAPOK[d].slice(1)}</th><td>${hours[d]?hours[d].map(x=>x.replace('-','–')).join('<br>'):'Zárva'}</td></tr>`).join('')+'</tbody></table>';
}
export function liveStatus(hours,sel='[data-status]'){const f=()=>{const s=status(hours);$$(sel).forEach(e=>{e.textContent=s.text;e.classList.toggle('open',s.open)})};f();setInterval(f,30000)}
// Contact form: writes a message the visitor sends from their own mail app or copies. Nothing is sent from here.
export function composer(form,{email,compose}){
  const out=$('[data-out]',form),say=$('[data-say]',form);
  const text=()=>compose(Object.fromEntries(new FormData(form)));
  const upd=()=>out.textContent=text(); form.addEventListener('input',upd);form.addEventListener('change',upd);upd();
  form.addEventListener('submit',e=>{e.preventDefault();
    if(email){location.href=`mailto:${email}?subject=${encodeURIComponent(form.dataset.subject||'Érdeklődés')}&body=${encodeURIComponent(text())}`;say.textContent='Megnyitjuk a levelezőt. Az üzenet akkor megy el, ha ott elküldöd.';}});
  $('[data-copy]',form)?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(text());say.textContent='Kimásoltuk. Illeszd be üzenetbe, vagy olvasd fel telefonon.';}
    catch{const r=document.createRange();r.selectNodeContents(out);const s=getSelection();s.removeAllRanges();s.addRange(r);say.textContent='Kijelöltük a szöveget, innen másolhatod.';}});
  return upd;
}
// Soft studio light for reflections, built in code so nothing has to be downloaded
function studio(renderer,tint){
  const s=new THREE.Scene();s.background=new THREE.Color(tint||'#8a8a8a');
  const box=(x,y,z,w,h,i,c='#fff')=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  box(0,9,0,9,9,5);box(-9,3,4,4,9,4);box(9,2,3,3,8,2.5);box(0,2,10,8,3,1.6);box(0,-9,0,18,18,.25);
  const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.03).texture;p.dispose();return t;
}
export function stage(canvas,{fov=32,pos=[0,0,8],look=[0,0,0],tint,env=1,exposure=1,shadows=false}={}){
  const box=canvas.parentElement;let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}
  catch{const d=document.createElement('div');d.className='nogl';d.textContent='Ez a készülék nem tudja megjeleníteni a 3D-s részt, de az oldal minden más része működik.';canvas.replaceWith(d);return null}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=exposure;
  if(shadows){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap}
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(fov,1,.1,100);scene.environment=studio(renderer,tint);scene.environmentIntensity=env;
  cam.position.set(...pos);cam.lookAt(...look);
  const st={renderer,scene,cam,w:1,h:1,wide:true,frame:null,onsize:null,visible:false};
  const size=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;st.w=w;st.h=h;st.wide=w>700&&w/h>1;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();st.onsize?.(st);st.dirty=true};
  new ResizeObserver(size).observe(box);size();
  let last=0,t=0;const loop=now=>{if(!st.visible)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;t+=dt;st.frame?.(dt,t,st);renderer.render(scene,cam);requestAnimationFrame(loop)};
  const wake=v=>{const on=v&&!document.hidden;if(on&&!st.visible){st.visible=true;last=performance.now();requestAnimationFrame(loop)}else if(!on)st.visible=false};
  let seen=false;new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;wake(seen)},{rootMargin:'80px'}).observe(box);
  document.addEventListener('visibilitychange',()=>wake(seen));
  st.once=()=>{st.frame?.(0,t,st);renderer.render(scene,cam)};
  return st;
}
export const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.5,metalness:0,...o});
export function mesh(geo,m,p,r,parent){const x=new THREE.Mesh(geo,m);if(p)x.position.set(...p);if(r)x.rotation.set(...r);parent?.add(x);return x}
export function blob(size=4,opacity=.35,color='0,0,0'){ // soft contact shadow
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,`rgba(${color},${opacity})`);r.addColorStop(1,`rgba(${color},0)`);g.fillStyle=r;g.fillRect(0,0,128,128);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;return m;
}
export function tex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
// Horizontal drag that still lets a phone scroll the page vertically
export function drag(el,fn,end){let x,y,on=false;
  el.addEventListener('pointerdown',e=>{on=true;x=e.clientX;y=e.clientY;try{el.setPointerCapture(e.pointerId)}catch{}});
  el.addEventListener('pointermove',e=>{if(!on)return;fn(e.clientX-x,e.clientY-y,e);x=e.clientX;y=e.clientY});
  const up=e=>{if(on){on=false;end?.(e)}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
export function ray(st,e,objs){const r=st.renderer.domElement.getBoundingClientRect(),c=new THREE.Raycaster();c.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),st.cam);return c.intersectObjects(objs,true)}
// 0..1 while a tall section with a sticky stage scrolls past
export const through=el=>{const r=el.getBoundingClientRect(),d=r.height-innerHeight;return d>0?clamp(-r.top/d):0};
export const maps=q=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
