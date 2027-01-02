import {T,S,M,mesh,box,ball,cyl,grp,txt,sm,lin,mix,rnd,eyes,person,HP,run,at,C,football,st,play} from 'kit';
const PI=Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs;
const hair=0x3a2416,tag=(...a)=>st.tag=a;
// people
const baggio=person({skin:0xe8b088,shirt:0x1f5fd0,shorts:0xffffff,socks:0x1f5fd0,num:'10',hair,style:'short'});S.add(baggio);
const back=mesh(new T.PlaneGeometry(.44,.44),txt('10',128,128,'#fff',null,.85),[0,1.13,-.32],baggio.b);back.rotation.y=PI;back.castShadow=false;
ball(.13,0x1f5fd0,[0,.5,-.56],baggio.h);ball(.17,hair,[0,.34,-.68],baggio.h,[1,1.5,1]);ball(.12,hair,[0,.06,-.7],baggio.h,[.9,1.6,.9]); // the divine ponytail
const keeper=person({shirt:0xffc02e,shorts:0x22252f,socks:0x22252f,skin:0xd99a6c,hair:0x22180f,style:'short',gloves:0xff6a3c});S.add(keeper);
const neil=person({shirt:0xf3f4f7,shorts:0xf3f4f7,long:1,socks:0xdfe2e8,boots:0x8d93a0,skin:0xf0b48c,hair:0xc09a5a,style:'short',gloves:0xc9ced8});S.add(neil);
ball(.72,0xf3f4f7,[0,.44,-.27],neil.h,[1,1,.95],14);const rim=mesh(new T.TorusGeometry(.58,.07,8,24),0xe2b23c,[0,.44,.18],neil.h);box(.8,.9,.4,0xdfe2e8,[0,1.15,-.45],neil.b);box(.3,.2,.06,0x3f7fc4,[0,1.15,.33],neil.b);
const crew=[0xffffff,0xf1e3b0,0xcfe3f5].map((s,i)=>{const p=person({shirt:s,shorts:0x4a4f5e,long:1,socks:0x4a4f5e,hair:[0x5a3a22,0x22180f,0xb98a4a][i],style:'short'});box(.1,.5,.05,[0xd8323f,0x22252f,0x2456c4][i],[0,1.12,.31],p.b);S.add(p);return p});
const fb=football(.42),face=football(.42,true);S.add(fb,face);
// stadium
const pitch=grp(S);box(160,1,120,0x58b14c,[0,-.5,0],pitch);for(let i=0;i<9;i++)box(60,.02,4,0x66c159,[0,.005,-30+i*8],pitch);
const line=(w,d,x,z)=>{const m=box(w,.02,d,0xffffff,[x,.03,z],pitch);m.castShadow=false};line(60,.16,0,-7);line(18,.16,0,0);line(.16,7,-9,-3.5);line(.16,7,9,-3.5);cyl(.16,.16,.03,0xffffff,[0,.03,3.6],pitch);
for(const x of[-4.5,4.5])cyl(.11,.11,4,0xffffff,[x,2,-7],pitch);const bar=cyl(.11,.11,9.2,0xffffff,[0,4,-7],pitch);bar.rotation.z=HP;
for(let i=0;i<19;i++)box(.03,4,.03,0xe6ecf2,[-4.5+i*.5,2,-9],pitch);for(let i=0;i<9;i++)box(9,.03,.03,0xe6ecf2,[0,i*.5,-9],pitch);
const shirts=[0x1f5fd0,0xffffff,0xffd21f,0x2c9a55,0xe5304a,0x8fc3ff];for(let r=0;r<7;r++){box(70,1.3,2,0x8f99ab,[0,1+r*1.1,-17-r*2],pitch);for(let i=0;i<44;i++){const x=-32+i*1.5+(r%2)*.7;ball(.36,[0xf0b48c,0xa86f48,0xd99a6c][(i+r)%3],[x,2.75+r*1.1,-17-r*2],pitch,[1,1,1],6);box(.75,.7,.5,shirts[(i*5+r*3)%6],[x,2.1+r*1.1,-17-r*2],pitch)}}
// Apollo 11, with feelings
const rocket=grp(S),rb=grp(rocket);cyl(1.15,1.15,7,0xf6f7fa,[0,4.6,0],rb,14);cyl(.75,1.15,1.6,0xe9ecf2,[0,8.9,0],rb,14);cyl(.12,.75,1.7,0xf6f7fa,[0,10.5,0],rb,14);cyl(.05,.05,1.2,0xe5304a,[0,11.8,0],rb);cyl(1.17,1.17,.5,0x1a1d2b,[0,3.1,0],rb,14);cyl(1.17,1.17,.4,0x1a1d2b,[0,7.7,0],rb,14);cyl(.9,1.3,1,0x3b4150,[0,.7,0],rb,12);
for(let i=0;i<4;i++){const f=grp(rb,[0,1.9,0]);f.rotation.y=PI/4+i*HP;box(1.1,1.7,.14,0xe5304a,[1.5,-.1,0],f)}{const m=mesh(new T.PlaneGeometry(1.5,.62),txt('USA',256,106,'#e5304a',null,.9),[0,4.1,1.17],rb);m.castShadow=false}
const rl=eyes(rb,.44,.5,6.2,.95),rbr=[-1,1].map(s=>box(.62,.14,.16,0x3b4150,[s*.5,6.95,1.12],rb)),rm=box(.55,.13,.14,0x5b2320,[0,5.35,1.14],rb);
const flame=grp(rb,[0,.1,0]);{const a=mesh(new T.ConeGeometry(.95,3.4,9),new T.MeshBasicMaterial({color:0xff8a2a}),[0,-1.6,0],flame),b=mesh(new T.ConeGeometry(.5,2.1,9),new T.MeshBasicMaterial({color:0xffe26a}),[0,-1,.35],flame);a.rotation.x=b.rotation.x=PI;a.castShadow=b.castShadow=false}
const rface=(e=[0,0],w=0,o=1)=>{rl(...e);rbr[0].rotation.z=-w;rbr[1].rotation.z=w;rm.scale.y=o};
const pad=grp(S,[300,0,0]);box(160,1,90,0xd9c48f,[0,-.5,0],pad);box(200,.5,60,0x2f9fd6,[0,-.4,-60],pad);box(7,.8,7,0x9aa1ad,[-1.2,.3,0],pad);for(const x of[-4.3,-3.1])for(const z of[-.6,.6])box(.16,12,.16,0xd8323f,[x,6.5,z],pad);for(let i=0;i<8;i++){box(1.4,.14,1.4,0xd8323f,[-3.7,1+i*1.6,0],pad);if(i%3==1)box(1.6,.2,.3,0xd8323f,[-2.5,1+i*1.6,0],pad)}
// space
const stars=grp(S);for(let i=0;i<260;i++){const a=rnd()*PI*2,y=(rnd()-.5)*170,r=120,s=.18+rnd()*.3,m=mesh(new T.OctahedronGeometry(s),new T.MeshBasicMaterial({color:i%5?0xffffff:0xffe08a,fog:false}),[cos(a)*r,y,sin(a)*r],stars);m.castShadow=false}
const earth=grp(S);ball(7,0x2f8fe0,[0,0,0],earth,[1,1,1],24);for(const[a,b,s]of[[.3,.5,3],[-.5,.1,2.4],[.9,-.5,2.6],[-.2,-.8,2],[2.6,.3,3],[-1.4,.5,2.6]]){ball(s,0x4cae5a,[sin(a)*cos(b)*5.6,sin(b)*5.6,cos(a)*cos(b)*5.6],earth,[1,.85,1],10)}
const moon=grp(S),mb=grp(moon);ball(3,0xd9d8d2,[0,0,0],mb,[1,1,1],22);for(const[a,b,s]of[[.95,.5,.62],[-1,.15,.5],[-.75,-.75,.6],[.35,1.05,.55],[.85,-.55,.42],[-.45,1.0,.35],[1.35,0,.5]]){const d=new T.Vector3(sin(a)*cos(b),sin(b),cos(a)*cos(b)),m=cyl(s,s,.1,0xbdbbb3,d.clone().multiplyScalar(2.96).toArray(),mb,14);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d)}
const ml=eyes(mb,.66,.78,.55,2.62),mbr=[-1,1].map(s=>box(.95,.2,.25,0x8f8d86,[s*.8,1.58,2.72],mb)),mm=box(.9,.17,.2,0x6b4048,[0,-.62,2.98],mb),mh=[-1,1].map(s=>ball(.62,0xe9e8e2,[s*2.9,-1.4,1.6],mb,[1,1,1],12));
const mface=(e=[0,0],w=0,o=1,h)=>{ml(...e);mbr[0].rotation.z=-w;mbr[1].rotation.z=w;mm.scale.y=o;mh.forEach((m,i)=>m.position.set(...(h||[3.1,-1.3,1.2]).map((v,j)=>j?v:v*(i?1:-1))))};
// on the Moon
const surf=grp(S,[600,0,0]);box(200,1,140,0xc6c4bc,[0,-.5,0],surf);for(let i=0;i<26;i++){const r=.5+rnd()*1.6,x=-16+rnd()*32,z=-16+rnd()*22;if(abs(x)<3.6&&z>-4)continue;cyl(r,r,.05,0xaaa79e,[x,.02,z],surf,16);const t=mesh(new T.TorusGeometry(r,.13,6,18),0xd6d4cc,[x,.03,z],surf);t.rotation.x=HP}
for(let i=0;i<12;i++)ball(4+rnd()*4,0xb5b3aa,[-44+i*8,-1,-30-rnd()*9],surf,[1.3,.9,1],9);
const lander=grp(S);box(2.6,1.5,2.4,0xd9a93a,[0,1.9,0],lander);cyl(.8,1.3,1.5,0xd3d7df,[0,3.4,0],lander,8);box(.7,.8,.1,0x22252f,[0,1.95,1.22],lander);for(const x of[-1,1])for(const z of[-1,1]){const l=cyl(.08,.08,2.1,0x8d93a0,[x*1.6,.95,z*1.5],lander);l.rotation.set(-z*.35,0,x*.35);cyl(.36,.36,.1,0x8d93a0,[x*1.95,.06,z*1.85],lander)}{const d=cyl(.7,.1,.3,0xf3f4f7,[1,4.5,0],lander,12);d.rotation.z=-.5}
const flag=grp(S);cyl(.055,.055,3,0xf3f4f7,[0,1.5,0],flag);const cloth=mesh(new T.ShapeGeometry(new T.Shape([new T.Vector2(0,0),new T.Vector2(1.25,-.45),new T.Vector2(0,-.9)])),new T.MeshStandardMaterial({color:0xffd21f,side:T.DoubleSide}),[.05,3,0],flag);
const arc=mesh(new T.RingGeometry(1.5,1.66,24,1,-HP,HP),new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide}),[0,.06,0],flag);arc.rotation.x=-HP;{const a=box(9,.03,.16,0xffffff,[4.5,.05,0],flag),b=box(.16,.03,9,0xffffff,[0,.05,4.5],flag);a.castShadow=b.castShadow=false}arc.rotation.z=0;
// Houston
const room=grp(S,[900,0,0]);box(40,1,30,0x59647a,[0,-.5,0],room);box(40,16,1,0x3a4763,[0,8,-5],room);box(6.4,3.6,.2,0x141a2e,[0,5.6,-4.4],room);{const m=mesh(new T.PlaneGeometry(5.9,3.1),txt('GOAL KICK',640,336,'#ffd93d','#173a6b',.3),[0,5.6,-4.28],room);m.castShadow=false}
for(const x of[-2.2,0,2.2]){box(2,1.1,1.1,0xb9c0cc,[x,.55,1.5],room);box(1,.7,.5,0x2b3040,[x,1.35,1.6],room);for(let i=0;i<4;i++)box(.2,.14,.06,[0xe5304a,0xffd93d,0x3bb273,0x2f8fe0][i],[x-.6+i*.4,.75,2.07],room)}
const cup=grp(S);cyl(.3,.42,.25,0x3b7a4a,[0,.12,0],cup);cyl(.16,.3,.7,0xe9b93a,[0,.55,0],cup);ball(.36,0xf2c84a,[0,1.1,0],cup);
const cols=[0x2c9a55,0xffffff,0xe5304a];const conf=[];for(let i=0;i<60;i++){const m=box(.16,.16,.03,cols[i%3],[0,-9,0],S);m.castShadow=false;conf.push({m,x:-6+rnd()*12,z:1+rnd()*8,o:rnd()})}
const clouds=grp(S);for(let i=0;i<14;i++){const g=grp(clouds,[(i%2?1:-1)*(3+rnd()*4),-26+i*5,-5-rnd()*6]);for(let j=0;j<4;j++)ball(1+rnd()*.7,0xffffff,[j*1.2-1.8,rnd()*.5,0],g,[1.2,.8,.8],8)}
const space={sky:0x0c1233,near:150,far:400,sun:[10,20,46]},SP=[1200,0,0];
const inSpace=()=>at(stars,...SP);
const kp=q=>({legs:[mix(1.1,-1.35,q),.15],arms:[[mix(.8,-1.1,q),.9],[mix(-1,.9,q),.9]],body:[mix(.2,-.18,q),0,0],brow:.4}); // legs[0] is the right leg

play({
actors:[baggio,keeper,neil,...crew,fb,face,pitch,rocket,pad,stars,earth,moon,surf,lander,flag,room,cup,clouds],
each(){conf.forEach(o=>o.m.visible=false);rface();mface();rb.position.set(0,0,0);rb.rotation.set(0,0,0);flame.visible=false;mb.rotation.set(0,0,0);fb.scale.setScalar(.28);fb.rotation.set(0,0,0)},
shots:[
[0,(t,k)=>{pitch.visible=true;at(baggio,0,0,5);baggio.pose({arms:[[.2,.6],[.2,.6]],brow:.35,head:[.05,sin(t*2)*.12,0],y:abs(sin(t*5))*.03});at(fb,.95,.42,5.7);C([.3,2.3,mix(11.4,10.2,k)],[.12,1.75,5])}],
[[0,2],(t,k)=>{inSpace();at(moon,1200,0,0);mface([0,-.5],-.3,1+2*sm(.8,1.3,t));mb.rotation.z=sin(t*2)*.04;C([1200,.4,mix(15,12.6,k)],[1200,.1,0],42)},space],
[1,(t,k)=>{pad.visible=true;at(rocket,300,.7,0);rface([0,0],.2);C([mix(309,306,k),4,mix(27,24,k)],[299.4,6.8,0],44);tag(['SPACE RACE',0],['1969',1])},{shadow:24}],
[2,(t,k)=>{pad.visible=true;at(rocket,300,.7,0);rface([sin(t*2)*.3,.1],.25);rm.scale.x=1.5;C([300.6,7.4,mix(12.5,10.6,k)],[299.9,7.2,0],44);tag(['USA',0],['ROCKET',1])}],
[3,(t,k)=>{pitch.visible=true;at(baggio,-.55,0,4.4,.15);rm.scale.x=1;baggio.pose({arms:[[.25,.75],[.25,.75]],brow:.35,eyes:[0,.1],y:abs(sin(t*6))*.03});at(fb,.65,.42,5);C([.1,2.1,mix(12.6,11.4,k)],[.1,1.8,4],42);tag(['ITALY',0],['PENALTY',1])}],
[4,(t,k)=>{pitch.visible=true;at(keeper,0,0,-6.6);keeper.pose({arms:[[-.3,1.3+sin(t*9)*.25],[-.3,1.3+sin(t*9)*.25]],legs:[.1,-.1],y:abs(sin(t*9))*.1,browY:.05});at(baggio,mix(-.9,-.1,k),0,mix(9,4.6,k),PI);baggio.pose({...run(t,15,.95)});at(fb,.1,.28,3.6);C([mix(2.4,2,k),3.1,mix(15.6,13,k)],[.1,2.1,0],44)}],
[5,(t,k)=>{pitch.visible=true;const q=sm(0,.14,t),f=Math.max(0,t-.1);at(keeper,0,0,-6.6);keeper.pose({arms:[[-.3,1.4],[-.3,1.4]],head:[-.5*sm(.2,.5,t),0,0],eyes:[0,.9*sm(.1,.4,t)],browY:.08,mo:3});at(baggio,-.15,0,4.5,PI);baggio.pose(kp(q));baggio.h.rotation.x=-.3*sm(.2,.8,t);at(fb,.1,.28+f*12,3.6-f*14);fb.rotation.set(-f*16,0,0);st.shake=.25*Math.exp(-t*7);C([1.9,2.6,mix(14.6,14.2,k)],[.45,2.9,0],46);if(t>.9)tag(['OVER',2])}],
[6,(t,k)=>{pitch.visible=true;const d=sm(.35,1.05,t),z=sm(.9,1.1,t);at(keeper,mix(.3,1.15,d),0,-5.6);keeper.rotation.z=mix(0,1.5,d);keeper.pose({arms:[[-.2,mix(.5,2.9,d)],[-.2,mix(.5,2.9,d)]],y:0,mo:2+z,browY:.06,eyes:[0,.2]});keeper.position.y=sin(d*PI)*1.3+.4*d;C([0,2.2,mix(6.2,5,k)],[0,1.8,-6],42);if(t>1.1)tag(['EFFORT',0],['10',1])}],
[7,(t,k)=>{at(clouds,0,0,0);clouds.position.y=mix(8,-14,k);at(face,sin(t*6)*.12,0,0);face.scale.setScalar(.85);face.rotation.set(0,sin(t*3)*.15,sin(t*5)*.1);face.pose([0,.7],-.25,1+2*abs(sin(t*3)));C([0,-.9,mix(9,8,k)],[0,.3,0],40);tag(['ALTITUDE',0],[Math.round(mix(9,384,k))+',000 M',1]);st.shake=.03}],
[8,(t,k)=>{inSpace();at(earth,1191,-15,-24);at(rocket,1198.9,-6.4+k*.6,0);flame.visible=true;flame.scale.y=.85+sin(t*40)*.15;const y=mix(-9,11,sm(.1,.95,k));rface([.75,mix(-1,1,sm(.2,.85,k))],-.35,1+3*sm(.4,.6,k));at(face,1202.2,y,1.2);face.scale.setScalar(.62);face.rotation.set(0,-.35,sin(t*8)*.15);face.pose([-.7,0],.2,1);C([1200.2,0,19],[1200.2,.1,0],42);tag(['OVERTAKING',0],['ON THE RIGHT',2])},space],
[9,(t,k)=>{room.visible=true;crew.forEach((p,i)=>{at(p,897.8+i*2.2,.35,.2,(1-i)*.1);const g=t>.55;p.pose({arms:g?[[-2.75,-.25],[-2.75,-.25]]:[[-.6,.1],[-.6,.1]],mo:g?3.5:1,mw:g?1.3:1,browY:g?.09:0,head:[0,sin(t*5+i*2)*.1,0],eyes:[sin(t*3+i)*.3,0]})});C([900,3.2,mix(14.2,13,k)],[900,2.8,0],44);tag(['HOUSTON',0],['PROBLEM',2])},{sky:0x3a4763}],
[10,(t,k)=>{at(stars,600,20,0);surf.visible=true;const b=t*1.15,y=t<.9?mix(9,.62,(t/.9)**2):.62+abs(sin((t-.9)*3))*1.3*Math.exp(-(t-.9)*1.2);at(face,600,y,0);at(earth,591,15,-50);face.scale.setScalar(.62);face.pose([sin(t*3)*.7,.1],-.25,1.5);face.rotation.set(0,sin(t*2)*.2,0);C([600.8,2.3,mix(11.4,10,k)],[600,2.3,0],42);tag(['MOON',0],['POPULATION 1',1])},space],
[11,(t,k)=>{at(stars,600,20,0);surf.visible=true;at(lander,597.6,mix(3.5,0,sm(0,.8,t)),-4.5,.25);const s=sm(.5,2.1,t);at(neil,mix(598.6,600.9,s),abs(sin(t*3.2))*.7*(1-sm(1.9,2.2,t)),mix(-2,1,s),.1);neil.pose({arms:[[-.3,.6],[-2.6+sin(t*10)*.2,.4]],legs:[sin(t*6)*.4,-sin(t*6)*.4],browY:.04,mo:1.5});at(face,602,.5,-3,-.3);face.scale.setScalar(.5);face.pose([-.7,.3],0,1);C([600,3,mix(15.4,14,k)],[600,2.7,-1],42);tag(['ARMSTRONG',0],['2ND PLACE',1])},space],
[12,(t,k)=>{at(stars,600,20,0);surf.visible=true;at(neil,599.2,0,.3,.55);const p=sm(.25,.55,t);at(flag,600.15,mix(1,0,p),.9);flag.children.forEach((c,i)=>i&&(c.visible=false));neil.pose({arms:[[0,.2],[mix(-1.9,-1.1,p),-.25]],brow:.3,eyes:[.5,0]});st.shake=.12*Math.exp(-Math.max(0,t-.5)*9)*(t>.5?1:0);C([600.1,1.5,mix(7.8,7.2,k)],[599.8,1.35,0],40)},space],
[13,(t,k)=>{at(stars,600,20,0);surf.visible=true;at(flag,599.1,0,-.2);flag.children.forEach(c=>c.visible=true);cloth.rotation.y=sin(t*3)*.25;at(neil,601.1,0,-.9,-.45);neil.pose({arms:[[0,.15],[0,.15]],eyes:[-.8,mix(0,.5,sm(.3,.7,t))],head:[0,-.25,0],browY:.08});at(fb,599.55,.34,.3);fb.scale.setScalar(.23);C([600.1,3,mix(12.6,11.2,k)],[600.1,2.1,0],42);if(t>.7)tag(['CORNER',1])},space],
[14,(t,k)=>{pitch.visible=true;at(baggio,0,0,4);const s=abs(sin(t*6));baggio.pose({arms:[[-2.8,.45],[-2.8,.45]],y:s*.35,mo:3,mw:1.5,browY:.05});at(cup,1.35,0,4.6);at(rocket,-2.7,-1.5,-4);rface([.7,-.7],-.55);conf.forEach(o=>{o.m.visible=true;o.m.position.set(o.x,7-((o.o+t*.28)%1)*7,o.z);o.m.rotation.set(t*5+o.o*9,t*4,o.o*6)});C([mix(-.8,.8,k),2.6,mix(13.8,12.6,k)],[0,2.5,3.4],42);tag(['ITALY',0],['1',1],['USA',0],['0',2])}],
[15,(t,k)=>{inSpace();at(moon,1200,0,0);const h=sm(.3,.8,t);mb.rotation.z=sin(t*2.4)*.07;mface([0,-.85],-.12,1,[mix(3,1.12,h),-1.75,mix(1.6,3.3,h)]);mm.scale.x=1.4;at(face,1200+sin(t*2.4)*.13,-1.85,3.5);face.scale.setScalar(.8);face.rotation.set(-.1,0,sin(t*2.4)*.07);face.pose([sin(t*2)*.5,.9],-.3,1);C([1200,-.2,mix(15.4,12.8,k)],[1200,-.15,0],42);if(t>.9)tag(['BALL',0],['NOT RETURNED',2])},space]
]});
