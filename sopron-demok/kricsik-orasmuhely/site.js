import {THREE,$,$$,stage,mat,mesh,smooth,clamp,lerp,through,hoursTable,liveStatus,composer,sopronNow,tex,maps,calm,drag} from '../_kit/kit.js';
const HOURS={2:['9:00-12:00','13:00-16:00'],3:['9:00-12:00','13:00-16:00'],4:['9:00-12:00','13:00-16:00'],5:['9:00-12:00','13:00-16:00'],6:['10:00-14:00']};
hoursTable($('#hours'),HOURS);liveStatus(HOURS);$('#map').href=maps('Kricsik Órásműhely, Sopron, Várkerület 25');
const W=[['Svájci szerkezet, soproni kéz','A mechanikus óra évekig jár panasz nélkül, aztán egyszer csak késni kezd. Ilyenkor nem csere kell, hanem szerviz.',['Teljes szerkezeti szerviz','Tisztítás, olajozás, beállítás','Hibafeltárás, javítás']],
['A mindennapi órád','Hordod, leejted, vizes lesz. Hozd be, és megmondjuk, mit érdemes vele csinálni.',['Javítás és karbantartás','Alkatrészek cseréje','Őszinte vélemény, megéri-e']],
['Nagyapa órája','Fiókból előkerült, régóta áll? A vintage órákat nem csak megjavítani lehet, hanem restaurálni is.',['Vintage órák restaurálása','Régi szerkezetek életre keltése','Állapotfelmérés']]];
const show=i=>{$('#wt').textContent=W[i][0];$('#wd').textContent=W[i][1];$('#wl').innerHTML=W[i][2].map(x=>`<li>${x}</li>`).join('');$$('.tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))};
$$('.tabs button').forEach((b,i)=>b.onclick=()=>{show(i);$('#tipus').selectedIndex=i;$('#form').dispatchEvent(new Event('input'))});show(0);
composer($('#form'),{email:'kricsik@gmail.com',compose:d=>`Jó napot kívánok!\n\nEgy órát szeretnék megnézetni. Típusa: ${d.tipus.toLowerCase()}${d.marka?`, márkája: ${d.marka}`:''}.\nA probléma: ${d.baj.toLowerCase()}.\n\nMikor vihetem be a Várkerület 25-be?\n\nKöszönettel:\n${d.nev||'…'}`});
const p2=n=>String(n).padStart(2,'0');setInterval(()=>{const n=sopronNow();$('#clock').textContent=`${n.h}:${p2(n.m)}:${p2(n.sec)}`},250);
// ---- watch
const st=stage($('#watch'),{fov:30,pos:[0,0,11],tint:'#6f8078',env:1.05,exposure:1.05});
if(st){const {scene}=st,G=new THREE.Group(),R=new THREE.Group();R.add(G);scene.add(R);
const steel=mat('#d8dcda',{metalness:1,roughness:.22}),brass=mat('#d9ae58',{metalness:1,roughness:.28}),gold=mat('#e9c983',{metalness:1,roughness:.18}),ruby=mat('#c2185b',{roughness:.1,emissive:'#5a0826'}),blue=mat('#2147a8',{metalness:.9,roughness:.25});
const L=[];const layer=z=>{const g=new THREE.Group();g.userData={z0:z};G.add(g);L.push(g);return g};
const cyl=(r1,r2,h,m,p,par,seg=96)=>mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m,p,[Math.PI/2,0,0],par);
const key=new THREE.DirectionalLight('#fff',1.6);key.position.set(3,5,8);scene.add(key);
// tok
const cas=layer(-.1);{const prof=[[2.02,-.42],[2.3,-.4],[2.44,-.2],[2.46,.1],[2.34,.3],[2.16,.38],[2.02,.34],[2.02,-.42]].map(a=>new THREE.Vector2(...a));mesh(new THREE.LatheGeometry(prof,128),steel,null,[Math.PI/2,0,0],cas);
 for(const sx of[-1,1])for(const sy of[-1,1]){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.5,0);s.quadraticCurveTo(.5,.7,.32,1.05);s.lineTo(.08,1.05);s.quadraticCurveTo(0,.6,0,0);const g=new THREE.ExtrudeGeometry(s,{depth:.34,bevelSize:.05,bevelThickness:.05,bevelSegments:3});const m=mesh(g,steel,[sx>0?.86:-1.36,sy*1.92,-.3],null,cas);m.scale.y=sy}
 }
const crown=new THREE.Group();crown.position.set(2.62,0,-.05);cas.add(crown);{const n=28,sh=new THREE.Shape();for(let i=0;i<=n*2;i++){const a=i/n*Math.PI,r=i%2?.27:.31;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(r,0)}mesh(new THREE.ExtrudeGeometry(sh,{depth:.3,bevelSize:.02,bevelThickness:.03}),steel,[-.05,0,0],[0,Math.PI/2,0],crown)}
const strapM=mat('#6b3a22',{roughness:.75});for(const sy of[-1,1]){const g=new THREE.BoxGeometry(1.66,3.4,.2,8,24,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i)+1.7;a.setZ(i,a.getZ(i)-(y*y)*.12);a.setX(i,a.getX(i)*(1-y*.05))}g.computeVertexNormals();const m=mesh(g,strapM,[0,sy*(2.62+1.7),-.2],[0,0,sy<0?Math.PI:0],cas);m.userData.strap=1}
// üveg
const glass=layer(.44);mesh(new THREE.SphereGeometry(5.2,64,24,0,7,0,.41),new THREE.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.13,roughness:.02,metalness:0,clearcoat:1,envMapIntensity:1.6,depthWrite:false}),[0,0,-4.82],[Math.PI/2,0,0],glass);mesh(new THREE.TorusGeometry(2.08,.09,20,128),steel,null,null,glass);
// mutatók
const hands=layer(.24);const hand=(len,w,m,tail)=>{const s=new THREE.Shape();s.moveTo(-w,-tail);s.lineTo(w,-tail);s.lineTo(w*1.2,len*.72);s.lineTo(0,len);s.lineTo(-w*1.2,len*.72);const g=new THREE.Group();mesh(new THREE.ExtrudeGeometry(s,{depth:.025,bevelSize:.008,bevelThickness:.012}),m,null,null,g);hands.add(g);return g};
const hH=hand(1.08,.062,gold,.2),hM=hand(1.62,.045,gold,.24),hS=hand(1.72,.013,blue,.45);hM.position.z=.05;hS.position.z=.1;cyl(.1,.1,.2,gold,[0,0,.07],hands,32);
// számlap
const dial=layer(.12);const face=(g,w)=>{const c=w/2,r=g.createRadialGradient(c,c,20,c,c,c);r.addColorStop(0,'#1f7a62');r.addColorStop(1,'#0a3a2d');g.fillStyle=r;g.fillRect(0,0,w,w);g.save();g.translate(c,c);for(let i=0;i<360;i++){g.rotate(Math.PI/180);g.fillStyle=`rgba(255,255,255,${.015+.02*(i%3)})`;g.fillRect(-1,0,2,c)}g.restore();g.fillStyle='#f3e7c8';g.textAlign='center';g.font='400 56px Gilda,serif';g.fillText('Kricsik',c,c-190);g.font='600 25px Jost,sans-serif';g.fillText('SOPRON',c,c+210);g.translate(c,c);for(let i=0;i<60;i++){g.fillRect(-(i%5?1.5:3),-c+20,i%5?3:6,i%5?16:22);g.rotate(Math.PI/30)}};const dt=tex(1024,1024,face);
mesh(new THREE.CircleGeometry(2.04,128),mat('#fff',{map:dt,metalness:.35,roughness:.35}),null,null,dial);cyl(2.04,2.04,.04,brass,[0,0,-.03],dial);
document.fonts?.load('56px Gilda').then(()=>document.fonts.load('600 25px Jost')).then(()=>{const g=dt.image.getContext('2d');g.setTransform(1,0,0,1,0,0);face(g,1024);dt.needsUpdate=true}).catch(()=>{});
for(let i=0;i<12;i++){const a=i*Math.PI/6;const b=mesh(new THREE.BoxGeometry(i%3?.075:.13,i%3?.26:.4,.07),gold,[Math.sin(a)*1.62,Math.cos(a)*1.62,.03],[0,0,-a],dial)}
// kerekek
const gear=(r,n,m,hub,par,p,h=.09)=>{const s=new THREE.Shape(),t=.055+r*.03;for(let i=0;i<n;i++){const a=i/n*6.2832,d=6.2832/n;[[0,r],[.22,r+t],[.45,r+t],[.62,r]].forEach(([k,q],j)=>{const x=Math.cos(a+d*k)*q,y=Math.sin(a+d*k)*q;i||j?s.lineTo(x,y):s.moveTo(x,y)})}
 if(r>.35)for(let k=0;k<4;k++){const h=new THREE.Path(),a=k*1.5708;h.absarc(0,0,r*.78,a+.16,a+1.41,false);h.absarc(0,0,r*.3,a+1.2,a+.37,true);s.holes.push(h)}
 const g=new THREE.Group();g.position.set(...p);mesh(new THREE.ExtrudeGeometry(s,{depth:h,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:10}),m,null,null,g);cyl(hub,hub,h+.22,steel,[0,0,h/2],g,24);cyl(hub*.6,hub*.6,h+.28,ruby,[0,0,h/2],g,20);par.add(g);return g};
const train=layer(-.2);const gs=[[gear(.86,60,brass,.11,train,[-.75,.7,0]),1],[gear(.56,40,gold,.09,train,[.66,.92,.03]),-1.5],[gear(.5,36,brass,.08,train,[1.12,-.08,0]),1.72],[gear(.36,26,gold,.07,train,[.5,-.62,.05]),-2.4],[gear(.4,28,steel,.08,train,[-.2,-.28,.04]),2.1]];
// billegő
const bal=layer(-.22);const bw=new THREE.Group();bw.position.set(-.95,-.95,0);bal.add(bw);mesh(new THREE.TorusGeometry(.72,.055,16,90),gold,null,null,bw);for(let i=0;i<3;i++)mesh(new THREE.BoxGeometry(1.4,.07,.05),gold,null,[0,0,i*1.0472],bw);for(let i=0;i<12;i++)cyl(.045,.045,.12,steel,[Math.cos(i*.5236)*.79,Math.sin(i*.5236)*.79,0],bw,14);cyl(.09,.09,.3,ruby,[0,0,0],bw,24);
const sp=new THREE.Mesh(new THREE.BufferGeometry(),blue);sp.position.set(-.95,-.95,.1);bal.add(sp);class Sp extends THREE.Curve{constructor(k){super();this.k=k}getPoint(t){const a=t*31.4*this.k,r=.1+.46*t;return new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0)}}
const sg=[...Array(9)].map((_,i)=>new THREE.TubeGeometry(new Sp(.94+i*.015),260,.011,5));
// alaplemez
const plate=layer(-.36);const pt=tex(512,512,(g,w)=>{g.fillStyle='#c9ccca';g.fillRect(0,0,w,w);g.lineWidth=1;for(let y=0;y<18;y++)for(let x=0;x<18;x++){g.strokeStyle='rgba(60,70,66,.25)';for(let r=3;r<24;r+=3){g.beginPath();g.arc(x*30,y*30,r,0,7);g.stroke()}}});cyl(2,2,.1,steel,null,plate);mesh(new THREE.CircleGeometry(2,96),mat('#fff',{map:pt,metalness:.85,roughness:.35}),[0,0,.055],null,plate);
[[1.5,1],[-1.6,.2],[.2,-1.6],[1.2,-1.2],[-.1,1.75]].forEach(([x,y])=>{cyl(.13,.13,.06,blue,[x,y,.08],plate,24);mesh(new THREE.BoxGeometry(.2,.025,.02),mat('#0a1433'),[x,y,.115],[0,0,x],plate)});
const back=layer(-.48);cyl(2.18,2.1,.1,steel,null,back);
// kibontás: melyik réteg mennyire mozdul (tok, üveg, mutatók, számlap, kerekek, billegő, lemez, hátlap)
const OUT=[-1.35,3.3,2.45,1.65,.55,-.25,-.95,-2.2],WHEN=[.3,.08,.24,.3,.42,.42,.42,.42];
let energy=0,wound=0,ph=0,spin=0,yaw=0,seg=0;const ride=$('#ride'),caps=$$('.cap');
const wind=()=>{wound=Math.min(1,wound+.2);energy=1;$('#wn').textContent=Math.round(wound*100)+'%'};$('#wind').onclick=wind;
drag(st.renderer.domElement,dx=>yaw=clamp(yaw+dx*.005,-1,1));
st.frame=(dt,t)=>{const p=through(ride);const k=p<.12?0:p<.32?1:p<.52?2:p<.74?3:4;if(k!==seg||!caps[k].classList.contains('on')){seg=k;caps.forEach((c,i)=>c.classList.toggle('on',i===k))}
 const wide=st.wide,open=smooth((p-.1)/.6);
 L.forEach((g,i)=>g.position.z=g.userData.z0+OUT[i]*smooth((p-WHEN[i])/.24)*(i===1?1:1)*(p>0?1:0));
 const fade=smooth((p-.68)/.12);L[1].visible=p<.8;L[2].visible=L[3].visible=p<.86;L[1].position.x=L[2].position.x=L[3].position.x=0;L[1].position.y=fade*5;L[2].position.y=fade*4.6;L[3].position.y=fade*4.4;
 const n=sopronNow(),s=n.sec+(Date.now()%1000)/1000,sw=Math.floor(s*6)/6;hS.rotation.z=-sw*Math.PI/30;hM.rotation.z=-(n.m+s/60)*Math.PI/30;hH.rotation.z=-((n.h%12)+n.m/60)*Math.PI/6;
 wound=Math.max(0,wound-dt*.012);energy=lerp(energy,wound>0||p<.7?.75:.12,dt*2);ph+=dt*(calm?2:11);const osc=Math.sin(ph)*energy;bw.rotation.z=osc*2;sp.geometry=sg[clamp(Math.round((osc+1)*4),0,8)];spin+=dt*(calm?.05:.35)*(.2+energy);gs.forEach(([g,v])=>g.rotation.z=spin*v);crown.rotation.x+=dt*energy*(wound>.9?2:0);
 cas.children.forEach(c=>{if(c.userData.strap)c.visible=true});
 const f=smooth((p-.76)/.18);
 R.position.set(wide?lerp(2.15,1.7,open):0,wide?0:lerp(1.45,1.3,open),0);R.scale.setScalar(wide?1:.62);
 R.rotation.set(lerp(-.12,-.5,open)+(calm?0:Math.sin(t*.5)*.03),lerp(-.3,-.95,open)+yaw+(calm?0:Math.sin(t*.4)*.06),lerp(0,.1,open));
 if(f>0){R.rotation.x=lerp(R.rotation.x,-.12,f);R.rotation.y=lerp(R.rotation.y,-.25+yaw,f);const z=wide?1.55:.95;R.scale.multiplyScalar(lerp(1,z/(wide?1:.62)*.9,f));R.position.x+=f*(wide?1.1:.75);R.position.y+=f*(wide?.9:.5)}
};
window.__site={wind,state:()=>({wound,seg,z:L.map(g=>+g.position.z.toFixed(2))})}}
