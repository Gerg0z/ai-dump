import {T,S,M,mesh,box,ball,cyl,grp,txt,sm,lin,mix,rnd,eyes,person,HP,run,at,C,football,st,play} from 'kit';
const PI=Math.PI,sin=Math.sin,abs=Math.abs;
// people
const carlos=person({skin:0x9a6240,shirt:0xffd21f,shorts:0x2456c4,socks:0xffffff,num:'6',numc:'#1c8a45',brow:0x2a1a12,boots:0x1a1d2b});S.add(carlos);carlos.legs.forEach(l=>l.scale.set(1.35,1,1.35));
const ref=person({shirt:0x17181f,shorts:0x17181f,socks:0x17181f,skin:0xf0b48c,hair:0x8a5a2c,style:'short'});S.add(ref);
const card=box(.34,.48,.04,0xffe03a,[0,-.95,0],ref.arms[1]);
const fans=[[0xc94b4b,0x5a3a22],[0x3f7fc4,0xd9a94f],[0x5fae62,0x222222],[0xb07cc9,0x8a4b22],[0xe0913a,0xd9c07a],[0x3aa6a0,0x3a2416]].map(([s,h],i)=>{const p=person({shirt:s,shorts:0x3a4a6b,long:1,socks:0x3a4a6b,hair:h,style:i%3==1?'flat':'short',capc:0x5b6170});S.add(p);return p});
const pole=person({shirt:0xffffff,sleeve:0xd8323f,shorts:0x6b5a45,long:1,socks:0x6b5a45,style:'flat',capc:0x8a6a45,beard:0x9c6a3c});S.add(pole);
const fb=football(.42),face=football(.42,true);S.add(fb,face);
// Berlin
const berlin=grp(S);box(160,1,120,0xb9b2a6,[0,-.5,0],berlin);for(let i=0;i<60;i++)box(1.6,.03,.9,i%2?0xada598:0xc6bfb2,[-20+rnd()*40,.01,1+rnd()*26],berlin);
const hc=[0xe8b98a,0xd98f7a,0xcfc08d,0x9fb7c9,0xd7a3a0,0xb8c79a];
const house=(x,z,f,i)=>{const h=9+rnd()*7,g=grp(berlin,[x,0,z]);box(7.6,h,6,hc[i%6],[0,h/2,0],g);const r=mesh(new T.ConeGeometry(5.6,3,4),0xa3503f,[0,h+1.5,0],g);r.rotation.y=PI/4;r.scale.z=.8;for(let y=2;y<h-1;y+=2.6)for(const s of[-2.3,0,2.3])box(1.1,1.5,.12,0x4d6680,[s,y,f*3.02],g)};
for(let i=0;i<11;i++){house(-42+i*8.4,-15,1,i);house(-42+i*8.4,36,-1,i+2)}
{const g=grp(berlin,[9,0,-34]);cyl(.7,1.5,34,0xd6dbe2,[0,17,0],g);ball(3.1,0xaeb9c8,[0,33,0],g);cyl(.2,.5,13,0xe5304a,[0,42,0],g)}
// the wall, made of nervous defenders
const wall=grp(S),segs=[];const paint=[0xe5304a,0x2f8fe0,0xffc83d,0x3bb273,0xb05cd6,0xff7a2e];
for(let i=0;i<13;i++){const g=grp(wall,[(i-6)*2.5,0,0]),b=grp(g);box(2.42,4.6,.7,0xcfd2d6,[0,2.3,0],b);const c=cyl(.42,.42,2.42,0xbfc3c9,[0,4.65,0],b);c.rotation.z=HP;box(2.42,.35,1.7,0xb4b8be,[0,.17,0],b);
 const p=box(1.1+rnd()*.8,.8+rnd()*.5,.04,paint[i%6],[(rnd()-.5)*.5,1.05+rnd()*.3,.36],b);p.rotation.z=(rnd()-.5)*.5;
 const f=grp(b,[0,3.25,.36]),lk=eyes(f,.36,.45,.2,.08);const br=[-1,1].map(s=>box(.55,.13,.14,0x6b7078,[s*.45,.75,.15],f)),mo=box(.55,.12,.1,0x4a2b30,[0,-.52,.03],f);
 const hands=[-1,1].map(s=>{const a=grp(b,[s*1.15,2.5,.25]);const u=cyl(.13,.12,1.5,0xbfc3c9,[-s*.42,-.55,.3],a);u.rotation.z=-s*.72;ball(.25,0xe9ecef,[-s*.93,-1.12,.42],a);return a});
 g.b=b;g.face=(e=[0,0],w=0,o=1)=>{lk(...e);br[0].rotation.z=-w;br[1].rotation.z=w;mo.scale.y=o};g.hands=hands;segs.push(g)}
const wallPose=(f)=>segs.forEach((g,i)=>{g.b.position.set(0,0,0);g.b.rotation.set(0,0,0);f?f(g,i):g.face([0,0],-.25)});
// Portugal, Poland, the therapist
const sign=(par,s,x,z,bg)=>{const g=grp(par,[x,0,z]);for(const k of[-1,1])cyl(.09,.09,3,0x8a5a34,[k*1.5,1.5,0],g);box(4.3,1.25,.14,0x5a3a22,[0,3,0],g);const m=mesh(new T.PlaneGeometry(4.1,1.05),txt(s,640,164,'#fff',bg,.62),[0,3,.09],g);m.castShadow=false;return g};
const port=grp(S,[300,0,0]);box(90,1,40,0xf6dc9a,[0,-.5,0],port);box(200,.6,60,0x2a9fd6,[0,-.45,-46],port);sign(port,'PORTUGAL',-.5,-3,'#1c8a45');
for(const[x,z]of[[-6,-6],[5.5,-7],[8,-3]]){const g=grp(port,[x,0,z]);const k=cyl(.22,.35,6.5,0x9a6a3c,[0,3.2,0],g);k.rotation.z=.08;for(let i=0;i<7;i++){const l=mesh(new T.ConeGeometry(.5,3.2,4),0x3bab58,[Math.cos(i*.9)*1.3-.25,6.3,sin(i*.9)*1.3],g);l.scale.z=.3;l.rotation.set(0,-i*.9,-1.9)}}
{const g=grp(port,[4.2,0,-1.5]);cyl(.06,.06,3.4,0xffffff,[0,1.7,0],g);mesh(new T.ConeGeometry(1.7,.8,8),0xe5304a,[0,3.5,0],g);box(1,.12,2.2,0x2f8fe0,[1.2,.2,.3],g)}
const pol=grp(S,[600,0,0]);box(120,1,90,0x79c25a,[0,-.5,0],pol);sign(pol,'POLAND',1.5,-2,'#d8323f');for(let i=0;i<9;i++){const g=grp(pol,[-22+i*5.6,0,-15-rnd()*8]);cyl(.3,.4,2,0x7a5230,[0,1,0],g);mesh(new T.ConeGeometry(2,5,7),0x2f8a4a,[0,4,0],g)}
{const g=grp(pol,[-4.6,0,-5]);ball(.95,0xffffff,[0,1.35,0],g,[1.5,.9,.9]);for(const x of[-.9,.9])for(const z of[-.4,.4])cyl(.13,.13,1,0x2b2b30,[x,.5,z],g);const h=grp(g,[1.6,1.9,0]);ball(.5,0xffffff,[0,0,0],h,[1,1,.9]);const l=eyes(h,.17,.2,.12,.36);l(.6,.9);ball(.3,0xf2a7a7,[0,-.22,.36],h,[1.2,.8,.7]);ball(.4,0x2b2b30,[-.6,1.75-2.1,.62],h,[1,.8,.3])}
const room=grp(S,[900,0,0]);box(30,1,20,0xb98a5e,[0,-.5,0],room);box(30,14,1,0x7fb3a6,[0,7,-4],room);cyl(3.4,3.4,.06,0xd9695f,[0,.03,.6],room,20);
{const g=grp(room,[-.7,0,0]);box(3.8,.7,1.6,0x7a4bb0,[0,.75,0],g);box(1.1,1.2,1.6,0x8a59c2,[-1.75,1.2,0],g).rotation.z=.35;for(const x of[-1.6,1.6])for(const z of[-.6,.6])cyl(.09,.07,.4,0x4a2f1c,[x,.2,z],g);box(1.5,1.1,.1,0xf4efe2,[.6,4.9,-3.4],room);box(1.2,.8,.12,0x2f8fe0,[.6,4.9,-3.38],room);const p=grp(room,[-3,0,-2.4]);cyl(.4,.3,.8,0xd9824a,[0,.4,0],p);for(let i=0;i<5;i++){const l=mesh(new T.ConeGeometry(.22,1.7,4),0x3bab58,[sin(i*1.3)*.3,1.4,Math.cos(i*1.3)*.3],p);l.rotation.set(Math.cos(i*1.3)*.5,0,-sin(i*1.3)*.5)}}
const doc=person({shirt:0x8a6f4d,shorts:0x4a4f5e,long:1,socks:0x4a4f5e,hair:0xd8d8d8,style:'short',beard:0xe4e4e0,brow:0xcfcfcf});S.add(doc);box(.6,.75,.06,0xf4efe2,[-.1,-.75,.2],doc.arms[0]);
const conf=[];for(let i=0;i<60;i++){const m=box(.16,.16,.03,paint[i%6],[0,-9,0],S);m.castShadow=false;conf.push({m,x:-7+rnd()*14,z:1+rnd()*9,o:rnd()})}
const dust=[];for(let i=0;i<24;i++){const m=ball(.5,0xe2ddd2,[0,-9,0],S,[1,1,1],6);m.castShadow=false;dust.push({m,x:-9+i*.8,o:rnd()})}
const berl=()=>{berlin.visible=wall.visible=true};
const roll=(b,x,y,z,sp)=>{b.visible=true;b.position.set(x,y,z);b.rotation.set(sp,0,0)};
const kickPose=(k)=>({legs:[.15,mix(1.1,-1.35,k)],arms:[[mix(-1,.9,k),.9],[mix(.8,-1.1,k),.9]],body:[mix(.2,-.18,k),0,0],brow:.45,mo:2,eyes:[0,-.3]});

play({
actors:[carlos,ref,pole,doc,...fans,fb,face,berlin,wall,port,pol,room],
each(){card.visible=false;wall.position.set(0,0,0);wallPose();conf.forEach(o=>o.m.visible=false);dust.forEach(o=>o.m.visible=false)},
shots:[
[0,(t,k)=>{berl();at(carlos,0,0,5);carlos.pose({arms:[[.2,.75],[.2,.75]],brow:.38,head:[.05,sin(t*2)*.07,0],y:abs(sin(t*5))*.03});roll(fb,.75,.42,5.9,0);C([.25,2.35,mix(11.2,10,k)],[.1,1.75,5])}],
[[0,2],(t,k)=>{berl();wallPose((g,i)=>g.face([0,-.1],-.35,1));at(carlos,0,0,9,PI);carlos.pose({arms:[[.2,.75],[.2,.75]]});roll(fb,.5,.42,7.6,0);C([mix(-4,-2.5,k),mix(3,4,k),19],[0,3,0],42)}],
[1,(t,k)=>{berl();at(carlos,0,0,9,PI);C([mix(-19,-15,k),13,mix(27,25,k)],[1,6.5,-6],46);st.tag=[['BERLIN',0],['1989',1]]},{shadow:30}],
[2,(t,k)=>{berl();wallPose((g,i)=>{g.face([sin(t*2+i)*.6,0],-.3,1);g.b.position.y=abs(sin(t*6+i*1.4))*.05});C([mix(-6,6.5,k),3.2,9.4],[mix(-3.5,4.5,k),2.8,0],42);st.tag=[['WALL',0],['155 KM',1]]}],
[3,(t,k)=>{berl();at(carlos,-1.15,0,6.6,.35);const p=sin(t*14)*.12;carlos.pose({arms:[[-1.5+p,.75],[0,.2]],brow:.4,mo:1+2*abs(sin(t*12)),eyes:[.6,0]});at(ref,1.15,0,6.4,-.4);ref.pose({arms:[[-.9,-.2],[-.9,-.2]],eyes:[-.6,0],browY:.05});C([0,2.8,mix(16.2,15.2,k)],[0,2.1,6.4],42)}],
[[3,2],(t,k)=>{berl();const z=-3.2*sm(0,1.6,t);wall.position.z=z;wallPose((g,i)=>{g.face([0,.3],-.4,1.5);g.b.position.y=abs(sin(t*13+i))*.18*(k<.9?1:0);g.b.rotation.z=sin(t*13+i)*.03});at(ref,mix(-1.6,-1,k),0,3.4+z*.75,PI);ref.pose({arms:[[-1.55,.15],[-1.55,.15]],legs:[sin(t*13)*.6,-sin(t*13)*.6]});C([4.8,3.5,13],[.2,2.2,0],44);st.tag=[['BACK',0],['10 YARDS',1]]}],
[4,(t,k)=>{berl();const z=mix(8,17,k*k);at(carlos,0,0,z,PI);carlos.pose({...run(-t,12,.6),body:[0,0,0],brow:.35});roll(fb,0,.42,5.5,0);C([2.6,2.2,2.4],[0,1.4,mix(8,12,k)],44)}],
[5,(t,k)=>{port.visible=true;at(carlos,300.9,0,mix(1,2,k),.12);carlos.pose({arms:[[.15,.75],[.15,.75]],brow:.35,y:abs(sin(t*6))*.04});C([300,3.1,mix(14.6,13.4,k)],[299.9,2.6,0],42);st.tag=[['RUN-UP',0],['2,300 KM',1]]}],
[6,(t,k)=>{port.visible=true;const x=mix(296.5,302.5,k);at(carlos,x,0,3,HP);carlos.pose({...run(t,22,1.2),mo:2});C([x+4.4,1.9,8.6],[x+.2,1.5,2.6],40);st.tag=[['SPEED',0],['ILLEGAL',2]]}],
[[6,1],(t,k)=>{berl();const q=sm(0,.14,t),f=Math.max(0,t-.1);at(carlos,.5,0,5.9,PI);carlos.pose(kickPose(q));fb.visible=true;fb.position.set(.25+f*5,.42+f*21,4.8-f*15);fb.rotation.set(-f*20,0,f*9);fb.scale.setScalar(.28*(1+.1));if(t<.16)fb.scale.set(.36,.3,.18);else fb.scale.setScalar(.28);st.shake=.3*Math.exp(-t*7);wallPose(g=>g.face([.2,mix(-.4,1,sm(.12,.5,t))],-.4,2.5));carlos.h.rotation.x=-.35*sm(.2,.7,t);C([-3.4,2,mix(12.6,12,k)],[.35,1.75,5],44)}],
[7,(t,k)=>{pol.visible=true;at(pole,598.9,0,2.6,.1);const kk=lin(.05,.95,k),bx=mix(593,608,kk),by=4.4+sin(kk*PI)*1.7;pole.pose({arms:[[0,.15],[-2.5,.35]],eyes:[mix(-.9,.9,kk),.6],head:[-.25,mix(-.5,.5,kk),0],mo:2,browY:.07});fb.visible=true;fb.scale.setScalar(.36);fb.position.set(bx,by,1);fb.rotation.set(0,0,-t*14);C([600.2,2.6,15],[600.2,3.1,0],42);st.tag=[['SHOTS ON TARGET',0],['0',2]]}],
[8,(t,k)=>{berl();wallPose((g,i)=>{const s=sin(t*19+i*1.7);g.face([i%2?.5:-.5,-.4],-.2,3+s*2);g.b.rotation.z=s*.05;g.b.position.y=abs(s)*.14});fans.slice(0,4).forEach((p,i)=>{at(p,-2.7+i*1.8,0,3.6,(i-1.5)*-.12);const s=sin(t*17+i);p.pose({arms:[[-1.1,-.35],[-1.1,-.35]],body:[.16+s*.09,0,0],mo:4+s,mw:1.5,browY:.06,eyes:[0,-.1]})});C([0,3,mix(14.6,13.6,k)],[0,2.5,1],42);st.tag=[['HA HA HA',1]]}],
[9,(t,k)=>{const y=mix(26,14,k);berlin.visible=true;face.visible=true;face.scale.setScalar(.95);face.position.set(sin(t*9)*.16,y,-6);face.rotation.set(0,sin(t*3)*.12,sin(t*7)*.12);face.pose([0,-.1],.5,2.2);C([0,y+.5,mix(3.4,1.4,k)],[0,y+.1,-6],40);st.shake=.05;st.tag=[['RETURN TO SENDER',2]]},{near:60,far:160}],
[10,(t,k)=>{berl();const j=sm(0,.35,t);wallPose((g,i)=>{const d=lin(i*.015,.38+i*.015,t);g.b.position.y=1.9*sin(d*HP);g.face([0,-.8],-.45,3)});C([mix(5,4.4,k),1.7,14],[.3,3.6,0],46);st.tag=[['WALL',0],['JUMPING',2]]}],
[11,(t,k)=>{berl();wallPose((g,i)=>{g.b.position.y=1.9;const n=t>1.1;g.face(n?[i%2?.8:-.8,-.1]:[0,-.7],-.5,.8)});C([0,5.1,mix(7.8,6.7,k)],[0,5,0],42);if(t>.75)st.tag=[['REGRET',2]]}],
[12,(t,k)=>{berl();wallPose((g,i)=>{g.b.position.y=1.9;g.face([mix(-.2,.2,k),-1],-.5,2)});const z=mix(6.5,-7,k);face.visible=true;face.scale.setScalar(.33);face.position.set(0,.5,z);face.rotation.set(0,PI*.12,0);face.position.y=.5+abs(sin(t*8))*.12;face.pose([.5,.5],.3,1.5);C([mix(2.6,2.2,k),1.1,mix(11.5,8.5,k)],[0,1.6,-1],44);st.tag=k>.5?[['GOAL',1]]:null}],
[13,(t,k)=>{berl();const h=.35;wallPose((g,i)=>{const s=.15+abs(i-6)*.11,f=lin(s+.5,s+1.05,t);g.b.rotation.x=-1.5*f*f;g.b.position.y=1.9*(1-sm(0,h,t));g.face([0,.2],-.55,.8)});if(t<1.6&&t>h)st.shake=.05;if(t>1)dust.forEach(o=>{const d=lin(1+o.o*.5,2.6+o.o*.5,t);o.m.visible=d>0&&d<1;o.m.position.set(o.x,.3+d*2.4,-3.5+o.o*3);o.m.scale.setScalar(.4+d*2)});C([mix(5,4,k),mix(4.4,5.6,k),mix(16.5,15.5,k)],[0,2.4,-1],46);if(t>1.5)st.tag=[['WALL',0],['0–1',1]]},{shadow:22}],
[14,(t,k)=>{berlin.visible=true;fans.forEach((p,i)=>{const s=abs(sin(t*7+i));at(p,-2.9+i*1.16,0,i%2?2:3.4,(i-2.5)*-.1);p.pose({arms:[[-2.7,.35+s*.2],[-2.7,.35+s*.2]],y:s*.32,mo:3.5,mw:1.4,browY:.05})});conf.forEach(o=>{o.m.visible=true;o.m.position.set(o.x,8-((o.o+t*.28)%1)*8,o.z);o.m.rotation.set(t*5+o.o*9,t*4,o.o*6)});C([mix(-1,1,k),2.8,mix(13.4,12.4,k)],[0,2.3,2],44);st.tag=[['GERMANY',0],['1–0',1]]}],
[15,(t,k)=>{berlin.visible=true;at(ref,1.05,0,5,-.5);card.visible=true;ref.pose({arms:[[0,.15],[-2.75,.12]],brow:.4,mo:1+2*abs(sin(t*11)),eyes:[-.6,0]});at(carlos,-1.1,0,5.2,.5);const s=sin(t*10)*.1;carlos.pose({arms:[[-.7,.75+s],[-.7,.75+s]],browY:.09,mo:3.2,eyes:[.6,.1],head:[0,sin(t*7)*.15,0]});C([.15,2.9,mix(15,14,k)],[.15,2.4,5],42);st.tag=t>1.7?[['TOO QUICK',2]]:[['BOOKED',1]]}],
[16,(t,k)=>{room.visible=true;at(doc,901.6,0,1.2,-.75);doc.pose({arms:[[-1.1,-.1],[-1.5+sin(t*9)*.08,-.35]],eyes:[-.6,-.1],head:[0,-.2,0]});face.visible=true;face.scale.setScalar(.62);face.position.set(899,2.02+sin(t*2.5)*.03,.2);face.rotation.set(-.12,.22,.18);face.pose([sin(t*1.3)*.5,.8],-.35,1);C([900.2,3,mix(13,11.4,k)],[900.2,2.5,0],42);if(t>1)st.tag=[['OVERTHINKING',0],['SESSION 1,989',1]]},{sky:0x7fb3a6}]
]});
