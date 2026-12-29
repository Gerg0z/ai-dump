// Darts cam test bench: realistic synthetic camera + real-footage replay.
// usage: node test/bench.js [seed] [scenarios] [d]   (needs playwright)
// b: three players throw for the bull with the camera; who starts?
// d: every dart near the double ring, through a lens that bends the picture (d0: without the correction for that)
// Renders a dartboard seen from the left with sensor noise, shimmer, flicker, colour casts,
// 3D darts and a hand pulling them, runs calibration + detection, and reports accuracy.
const {chromium}=require('playwright');
const SEED=+(process.argv[2]||1), NS=+(process.argv[3]||6), DBL=/^d/.test(process.argv[4]||''), OFF=process.argv[4]==='d0', BULL=process.argv[4]==='b';
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:390,height:844}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));
await p.goto('file://'+require('path').resolve(__dirname,'../index.html')+'?test');await p.waitForTimeout(300);
const out=await p.evaluate(async([SEED,NS,DBL,OFF,BULL])=>{if(OFF)measureRings=measureGrid=()=>null;window.__cs=[];window.__ft=[];window.__gdbg=1;window.__athr=15;window.__shots=[];
  let seed=SEED*7919+13;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const rr=(a,b)=>a+(b-a)*rnd();
  const W=1280,H=720,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});
  // board texture with number ring and logo-ish marks, 2 px/mm
  const S=2,BW=1000,bc=document.createElement('canvas');bc.width=bc.height=BW;const bx=bc.getContext('2d');
  const ORD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  bx.setTransform(S,0,0,S,BW/2,BW/2);bx.fillStyle='#141414';bx.beginPath();bx.arc(0,0,240,0,7);bx.fill();
  bx.strokeStyle='#3a3a3a';bx.lineWidth=14;bx.beginPath();bx.arc(0,0,232,0,7);bx.stroke();
  const rings=[[15.9,99,1],[99,107,3],[107,162,1],[162,170,2]];
  ORD.forEach((n,i)=>{const dk=i%2==0;for(const[r1,r2,m]of rings){bx.fillStyle=m==1?(dk?'#1c1c1c':'#e4d6ae'):(dk?'#c4302b':'#20884a');bx.beginPath();const a1=(i*18-9-90)*Math.PI/180,a2=(i*18+9-90)*Math.PI/180;bx.arc(0,0,r2,a1,a2);bx.arc(0,0,r1,a2,a1,true);bx.closePath();bx.fill();}
    bx.save();const a=(i*18-90)*Math.PI/180;bx.translate(Math.cos(a)*190,Math.sin(a)*190);bx.rotate(a+Math.PI/2);bx.fillStyle='#ddd';bx.font='bold 22px sans-serif';bx.textAlign='center';bx.textBaseline='middle';bx.fillText(String(n),0,0);bx.restore();});
  bx.fillStyle='#20884a';bx.beginPath();bx.arc(0,0,15.9,0,7);bx.fill();bx.fillStyle='#c4302b';bx.beginPath();bx.arc(0,0,6.35,0,7);bx.fill();
  // wires
  bx.strokeStyle='#b9b9b9';bx.lineWidth=0.8;for(const r of [6.35,15.9,99,107,162,170]){bx.beginPath();bx.arc(0,0,r,0,7);bx.stroke();}
  for(let i=0;i<20;i++){const a=(i*18-9-90)*Math.PI/180;bx.beginPath();bx.moveTo(Math.cos(a)*15.9,Math.sin(a)*15.9);bx.lineTo(Math.cos(a)*170,Math.sin(a)*170);bx.stroke();}
  const tex=bx.getImageData(0,0,BW,BW).data;
  let C;const cam=o=>{C=o};
  const tf=(X,Y,Z=0)=>{let cx=X*Math.cos(C.yaw)+Z*Math.sin(C.yaw),cz=C.dist+X*Math.sin(C.yaw)-Z*Math.cos(C.yaw),cy=Y;
    const y2=cy*Math.cos(C.pitch)-cz*Math.sin(C.pitch)+C.dist*Math.sin(C.pitch), z2=cy*Math.sin(C.pitch)+cz*Math.cos(C.pitch);let u=C.f*cx/z2,v=C.f*y2/z2;const r=Math.cos(C.roll),s=Math.sin(C.roll);return[C.cx+u*r-v*s,C.cy+u*s+v*r]};
  let base=null;
  const renderBase=()=>{const src=[[-260,-260],[260,-260],[260,260],[-260,260]],Hi=homog(src.map(q=>tf(...q)),src);
    const img=x.createImageData(W,H),d=img.data,wall=C.wall;
    for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const j=(y*W+xx)*4;let r=wall[0],g=wall[1],bl=wall[2];const[px,py]=ap(Hi,xx+.5,y+.5);
      if(px*px+py*py<240*240){const tx=Math.floor(px*S+BW/2),ty=Math.floor(py*S+BW/2);if(tx>=0&&ty>=0&&tx<BW&&ty<BW){const k=(ty*BW+tx)*4;r=tex[k];g=tex[k+1];bl=tex[k+2];}}
      // light falloff + colour cast
      const fall=1-C.vig*(((xx-640)/640)**2+((y-360)/360)**2);
      d[j]=r*C.cast[0]*fall;d[j+1]=g*C.cast[1]*fall;d[j+2]=bl*C.cast[2]*fall;d[j+3]=255;}
    const c2=document.createElement('canvas');c2.width=W;c2.height=H;c2.getContext('2d').putImageData(img,0,0);base=c2;};
  // a dart stuck at board point (X,Y): point, barrel, shaft, flight, seen in 3D
  const drawDart=(dt,wob=0)=>{const{X,Y,dx,dy,col}=dt;const L=t=>tf(X+dx*t+wob*t*0.02,Y+dy*t,t*dt.dz);
    const ppm=Math.hypot(...[0,1].map(i=>tf(X+1,Y)[i]-tf(X,Y)[i]));
    const seg=(a,b2,w,c)=>{const p1=L(a),p2=L(b2);x.strokeStyle=c;x.lineWidth=Math.max(1,w*ppm*C.cast[0]);x.lineCap='round';x.beginPath();x.moveTo(...p1);x.lineTo(...p2);x.stroke();};
    seg(0,24,2.2,'#c9c9c9');seg(24,70,7,'#4a4d52');seg(70,104,4,'#151515');
    const f1=L(102),f2=L(145),nx=-(f2[1]-f1[1]),ny=f2[0]-f1[0],nn=Math.hypot(nx,ny)||1,fw=15*ppm*dt.fw;
    x.fillStyle=col;x.beginPath();x.moveTo(...f1);x.lineTo(f1[0]+nx/nn*fw*.6,f1[1]+ny/nn*fw*.6);x.lineTo(f2[0]+nx/nn*fw,f2[1]+ny/nn*fw);x.lineTo(f2[0]-nx/nn*fw,f2[1]-ny/nn*fw);x.lineTo(f1[0]-nx/nn*fw*.6,f1[1]-ny/nn*fw*.6);x.closePath();x.fill();};
  const frame=(darts,opts={})=>{const j=C.jit;x.setTransform(1,0,0,1,0,0);x.drawImage(base,rr(-j,j),rr(-j,j));
    darts.forEach((d,i)=>drawDart(d,opts.wob&&i===darts.length-1?opts.wob:0));
    if(opts.hand){const h=opts.hand;x.fillStyle='#c99a7c';x.beginPath();x.ellipse(h[0],h[1],h[2],h[2]*0.45,h[3],0,7);x.fill();x.fillRect(h[0]-h[2]*0.2,h[1],h[2]*0.5,500);}
    // sensor noise + exposure flicker
    const im=x.getImageData(0,0,W,H),d=im.data,fl=1+rr(-C.flick,C.flick),ns=C.noise;
    for(let i=0;i<d.length;i+=4){const n=(rnd()-.5)*ns;d[i]=d[i]*fl+n;d[i+1]=d[i+1]*fl+n;d[i+2]=d[i+2]*fl+n;}
    if(C.k1){   // the lens: straight lines bend, more towards the edge of the picture
      const o=new Uint8ClampedArray(d);
      for(let y=1;y<H-1;y++)for(let q=280;q<1000;q++){const u=(q-640)/360,v=(y-360)/360,m=1+C.k1*(u*u+v*v),X=640+u*m*360+C.k2*u*v*360,Y=360+v*m*360+C.k2*v*v*360;if(X<0||Y<0||X>=W-1||Y>=H-1)continue;
        const x0=X|0,y0=Y|0,fx=X-x0,fy=Y-y0,j=(y*W+q)*4,i=(y0*W+x0)*4;for(let c=0;c<3;c++)d[j+c]=(o[i+c]*(1-fx)+o[i+4+c]*fx)*(1-fy)+(o[i+W*4+c]*(1-fx)+o[i+W*4+4+c]*fx)*fy;}}
    x.putImageData(im,0,0);};
  const DC=window.__dc;const P=(r,a)=>{a=a*Math.PI/180;return[r*Math.sin(a),-r*Math.cos(a)]};
  const res=[];let tot=0,ok=0,missed=0,falseD=0,near=0;const log=[];
  for(let sc=0;sc<NS;sc++){
    cam({yaw:rr(25,55)*Math.PI/180,pitch:rr(-12,12)*Math.PI/180,roll:rr(-6,6)*Math.PI/180,dist:rr(650,1100),f:rr(900,1300),cx:640+rr(-30,30),cy:360+rr(-25,25),
      jit:rr(0.2,0.8),noise:rr(4,14),flick:rr(0,0.04),vig:rr(0,0.35),cast:[rr(.8,1.15),rr(.85,1.05),rr(.6,1.1)],wall:[rr(40,200),rr(40,180),rr(30,160)].map(Math.round)});
    C.k1=DBL?rr(.03,.08)*(rnd()<.5?-1:1):0;C.k2=DBL?rr(-.03,.03):0;
    // scale focal so the board fills ~70-90% of the square
    // like a player following the on-screen advice: the whole board inside the square, filling most of it
    const fit=()=>{let m=0;for(let a=0;a<360;a+=5){const[u,v]=tf(...P(185,a));m=Math.max(m,Math.abs(u-640),Math.abs(v-360));}return m;};
    C.f*=rr(0.78,0.95)*360/fit();
    renderBase();frame([]);DC.use(cv,W,H);DC.show('cal');for(let k=0;k<10;k++){frame([]);DC.findOnce();}
    const g=DC.guidance()[0];let calErr=-1;if(window.__shots){const c2=document.createElement('canvas');c2.width=c2.height=360;c2.getContext('2d').drawImage(cv,280,0,720,720,0,0,360,360);window.__shots.push(c2.toDataURL('image/jpeg',.8));}
    if(DC.calOk()){calErr=Math.max(...[9,99,189,279].map((t,i)=>{const[u,v]=tf(...P(170,t));const q=DC.cal()[i];return Math.hypot(q[0]*720-(u-280),q[1]*720-v)}));const Hc=homog(CAL_B,DC.cal());const pb=ap(Hc,0,0),tb=tf(0,0);window.__dbg=' bullErr '+Math.hypot(pb[0]*720-(tb[0]-280),pb[1]*720-tb[1]).toFixed(1)+' ptsErr '+[9,99,189,279].map((t,i)=>{const[u,v]=tf(...P(170,t));const q=DC.cal()[i];return Math.hypot(q[0]*720-(u-280),q[1]*720-v).toFixed(0)}).join(',')+' look '+JSON.stringify(DC.look(),(k,v)=>typeof v=='number'?+v.toFixed(2):v);}
    if(window.__gdbg&&(calErr>10||calErr<0)){const c3=document.createElement('canvas');c3.width=c3.height=480;const x3=c3.getContext('2d');x3.drawImage(cv,280,0,720,720,0,0,480,480);const px=x3.getImageData(0,0,480,480).data;
      window.__shots.push(c3.toDataURL());window.__colDbg=[];window.__gl=gainSets(px).map(k=>{const f=findBoardWith(px,480,480,k);if(!f)return 'null';if(!f.persp)return 'nopersp ell '+[f.cx,f.cy,f.a,f.b].map(v=>v.toFixed(0)).join(',')+' cut '+f.cut.toFixed(2);return 'score '+f.persp.score+' err '+[9,99,189,279].map((t,i)=>{const[u,v]=tf(...P(170,t));const q=f.persp.pts[i];return Math.hypot(q[0]*720-(u-280),q[1]*720-v).toFixed(0)}).join(',')+' ell '+[f.cx,f.cy,f.a,f.b].map(v=>v.toFixed(0)).join(',');});const tp=[9,99,189,279].map(t=>{const[u,v]=tf(...P(170,t));return[(u-280)/720*480,v/720*480]});const Ht=homog(CAL_B,tp),bt=ap(Ht,0,0),Hti=homog(tp,CAL_B);const R=0.33*480*0.5;const[qx,qy]=ap(Hti,bt[0],bt[1]-R);window.__gl.push('TRUE up '+(Math.atan2(qx,-qy)*57.3).toFixed(1)+' roll '+(C.roll*57.3).toFixed(1));}
    if(window.__colDbg&&window.__colDbg.length){for(const cm of window.__colDbg){const o=document.createElement('canvas');o.width=o.height=480;const ox=o.getContext('2d'),im=ox.createImageData(480,480);for(let i=0;i<480*480;i++){im.data[i*4]=cm[i]==1?255:0;im.data[i*4+1]=cm[i]==2?255:0;im.data[i*4+3]=255;}ox.putImageData(im,0,0);window.__shots.push(o.toDataURL());}window.__colDbg=null;}
    if(window.__gl){res.push('GAINS '+window.__gl.join(' | '));window.__gl=null;}
    if(DC.calOk()){const Hc=homog(CAL_B,DC.cal()),ps=cameraPose(Hc);const pr=ps.proj(0,0,ps.front*100),t=tf(0,0,100),t0=tf(0,0);const pr2=ps.proj(100,0,ps.front*100),t2=tf(100,0,100);
     res.push('POSE f '+ps.f.toFixed(2)+' true '+(C.f/720).toFixed(2)+' front '+ps.front+' proj '+pr.map(v=>(v*720).toFixed(0))+' true '+[(t[0]-280).toFixed(0),t[1].toFixed(0)]+' base '+[(t0[0]-280).toFixed(0),t0[1].toFixed(0)]+' | '+pr2.map(v=>(v*720).toFixed(0))+' vs '+[(t2[0]-280).toFixed(0),t2[1].toFixed(0)]);}
    document.getElementById('calplay').click();DC.newGame({mode:'x01',opts:{start:'701',out:'single',legs:'1'},names:['A','B'],cam:true});
    // a second or so of quiet board before the first dart, as when a game starts
    for(let k=0;k<14;k++){frame([]);DC.step();}
    if(BULL){
      DC.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['A','B','C'],cam:true,first:'bull'});for(let k=0;k<14;k++){frame([]);DC.step();}
      const say=[],real={};let q=[0,1,2],go=0;
      while(DC.state().bull&&go++<9){
        const G=DC.state(),who=G.cur,rd=G.bull.i;q=G.bull.q.slice();const R=rr(2,70),A=rnd()*360,[X,Y]=P(R,A),dt={X,Y,dx:rr(-.1,.1),dy:-rr(.08,.35),dz:.95,col:['#e23','#23e','#fd2'][go%3],fw:rr(.6,1.1)};real[who]=R;
        frame([dt],{wob:3});DC.step();for(let s=0;s<14;s++){frame([dt]);DC.step();}
        const d=DC.state().turn[0];tot++;
        if(DC.state().turn.length!==1||DC.state().cur!==who){missed++;say.push(`FAIL dart ${go}: turn ${DC.state().turn.length}, cur ${DC.state().cur}`);if(!d)DC.addDart(...scoreAt(X,Y),{x:X,y:Y,mm:R});}
        else{const e=Math.abs(d.mm-R);if(e<5)ok++;else near++;say.push(`${'ABC'[who]} ${R.toFixed(0)}mm seen ${d.mm}`);}
        // every other time the hand rests in the picture for a moment after pulling
        const rest=go%2,hp=[tf(0,0)[0]+(rest?rr(-50,50):0),tf(0,0)[1]+(rest?rr(-50,50):0),rest?rr(90,130):110,0];for(let s=0;s<6;s++){frame([dt],{hand:hp});DC.step();}for(let s=0;s<(rest?9:4);s++){frame([],{hand:hp});DC.step();}for(let s=0;s<16;s++){frame([]);DC.step();}
        const N=DC.state();if(N.turn.length||(N.bull&&N.cur===who&&N.bull.i===rd))say.push('FAIL pulling the dart did not move on');
        if(N.turn.length)break;
      }
      const N=DC.state(),best=Math.min(...q.map(p=>real[p]));say.push(N.bull?'FAIL never ended':`${'ABC'[N.cur]} starts`);
      if(!N.bull&&real[N.cur]>best+8)say.push('FAIL not the closest');
      say.forEach(l=>{if(/^FAIL/.test(l))res.push(l+' (sc'+sc+')')});res.push('sc'+sc+' '+say.join(', '));DC.show('home');continue;
    }
    let sok=0,stot=0,sfalse=0;const bad=[];
    for(let turn=0;turn<4;turn++){const darts=[];
      for(let k=0;k<3;k++){
        const r=DBL?rr(154,176):Math.sqrt(rnd())*168,a=rnd()*360,[X,Y]=P(r,a),[n,m]=scoreAt(X,Y);
        const th=rr(-0.35,0.35),tilt=rr(0.08,0.4);const v=[Math.sin(th)*0.3,-tilt,1],vn=Math.hypot(...v);
        const dt={X,Y,dx:v[0]/vn,dy:v[1]/vn,dz:v[2]/vn,col:['#e23','#23e','#fd2','#2c4','#eee','#111'][Math.floor(rnd()*6)],fw:rr(0.6,1.1)};
        const before=DC.state().turn.length;window.__sd=[];window.__ext=[];
        darts.push(dt);
        frame(darts,{wob:3});DC.step();frame(darts,{wob:-2});DC.step();
        const sts=[];for(let s=0;s<14;s++){frame(darts);DC.step();sts.push(document.querySelector('#s-game .status').textContent.slice(0,12));}
        const t=DC.state().turn;stot++;tot++;
        const got=t.length>before?t[t.length-1]:null;
        if(t.length>before+1){sfalse+=t.length-before-1;falseD+=t.length-before-1;}
        if(got){const t0=tf(X,Y),t1=tf(X+dt.dx*100,Y+dt.dy*100,dt.dz*100),tl=[t1[0]-t0[0],t1[1]-t0[1]],tn=Math.hypot(...tl)||1,gv=[got.ix*720+280-t0[0],got.iy*720-t0[1]];const aa=(gv[0]*tl[0]+gv[1]*tl[1])/tn;if(Math.abs(aa)>15)res.push('EXT a'+aa.toFixed(0)+' darts '+darts.map(q=>tf(q.X,q.Y)).map(q=>[(q[0]-280)/1.5,q[1]/1.5].map(v=>v.toFixed(0)).join(',')).join(' ')+' prev '+(window.__pt||[]).map(q=>tf(q.X,q.Y)).map(q=>[(q[0]-280)/1.5,q[1]/1.5].map(v=>v.toFixed(0)).join(',')).join(' ')+' k'+k+' turn'+turn+' sts '+sts.join('/')+' '+window.__ext.slice(-30).join(' ')+' true '+[(t0[0]-280)/720*480,t0[1]/720*480].map(v=>v.toFixed(1))+' dir '+[tl[0]/tn,tl[1]/tn].map(v=>v.toFixed(2)));if(window.__gdbg&&Math.abs(aa)>(window.__athr||3.5)){const o=document.createElement('canvas');o.width=o.height=240;const ox=o.getContext('2d');ox.imageSmoothingEnabled=false;ox.drawImage(cv,t0[0]-40,t0[1]-40,80,80,0,0,240,240);const dot=(px,py,c)=>{ox.fillStyle=c;ox.fillRect((px-t0[0]+40)*3-2,(py-t0[1]+40)*3-2,5,5);};dot(t0[0],t0[1],'#0f0');dot(got.ix*720+280,got.iy*720,'#f00');window.__shots.push(o.toDataURL());}(window.__aa=window.__aa||[]).push([(gv[0]*tl[0]+gv[1]*tl[1])/tn,(gv[0]*-tl[1]+gv[1]*tl[0])/tn,tn]);}
        if(got&&DBL){const[gx,gy]=[got.x,got.y];(window.__rad=window.__rad||[]).push([Math.hypot(gx,gy)-r,r]);}
        if(!got){missed++;bad.push('{'+window.__sd.join(' ')+'}'+lab(n,m)+'->none['+[...new Set(sts)].join('/')+' r'+r.toFixed(0)+' t'+t.length+']');}
        else if(got.l===lab(n,m)){ok++;sok++;}
        else {const[gx,gy]=ap(homog(DC.cal(),CAL_B),got.ix,got.iy);const e=Math.hypot(gx-X,gy-Y);if(e<8)near++;const t0=tf(X,Y),t1=tf(X+dt.dx*100,Y+dt.dy*100,dt.dz*100),tl=[t1[0]-t0[0],t1[1]-t0[1]],tn=Math.hypot(...tl)||1,gv=[got.ix*720+280-t0[0],got.iy*720-t0[1]];
          if(false){const o=document.createElement('canvas');o.width=o.height=240;const ox=o.getContext('2d');ox.imageSmoothingEnabled=false;ox.drawImage(cv,t0[0]-40,t0[1]-40,80,80,0,0,240,240);const dot=(px,py,c)=>{ox.fillStyle=c;ox.fillRect((px-t0[0]+40)*3-2,(py-t0[1]+40)*3-2,5,5);};dot(t0[0],t0[1],'#0f0');dot(got.ix*720+280,got.iy*720,'#f00');window.__shots.push(o.toDataURL());}
          bad.push((t.length>before+1?'{'+t.slice(before).map(d=>d.l+'@'+[d.ix*720+280-t0[0],d.iy*720-t0[1]].map(v=>v.toFixed(0))).join(' ')+'}':'')+lab(n,m)+'->'+got.l+'('+e.toFixed(0)+'mm a'+((gv[0]*tl[0]+gv[1]*tl[1])/tn).toFixed(0)+' p'+((gv[0]*-tl[1]+gv[1]*tl[0])/tn).toFixed(0)+' L'+tn.toFixed(0)+')');}
      }
      window.__pt=darts.slice();
      // takeout: hand reaches in, darts removed, hand leaves
      const hp=[tf(0,0)[0]+rr(-60,60),tf(0,0)[1]+rr(-60,60),rr(90,150),rr(-1,1)];
      for(let s=0;s<6;s++){frame(darts,{hand:hp});DC.step();}
      darts.length=0;for(let s=0;s<4;s++){frame([],{hand:hp});DC.step();}
      for(let s=0;s<16;s++){frame([]);DC.step();}
      if(DC.state().turn.length){log.push('sc'+sc+' takeout not seen');DC.state().turn.length=0;}
    }
    res.push(`sc${sc} yaw ${(C.yaw*57.3).toFixed(0)} pitch ${(C.pitch*57.3).toFixed(0)} noise ${C.noise.toFixed(0)} jit ${C.jit.toFixed(1)} | cal ${calErr.toFixed(1)}px${calErr>10?window.__dbg:''} "${g.slice(0,34)}" | ${sok}/${stot} false ${sfalse} | ${bad.join(' ')}`);
    DC.show('home');
  }
  window.__S=window.__shots;return res.join('\n')+'\n'+log.join('\n')+'\nAXIS '+(()=>{const A=window.__aa||[];const m=f=>A.reduce((s,v)=>s+f(v),0)/A.length;return 'vals '+A.map(v=>v[0].toFixed(0)).sort((a,b)=>a-b).join(',')+' a mean '+m(v=>v[0]).toFixed(2)+' sd '+Math.sqrt(m(v=>v[0]*v[0])-m(v=>v[0])**2).toFixed(2)+' p mean '+m(v=>v[1]).toFixed(2)+' sd '+Math.sqrt(m(v=>v[1]*v[1])-m(v=>v[1])**2).toFixed(2)+' n '+A.length})()+(window.__rad?(()=>{const R=window.__rad.map(q=>q[0]).filter(v=>Math.abs(v)<12),m=R.reduce((a,b)=>a+b,0)/R.length;return `\nradial error mean ${m.toFixed(2)} sd ${Math.sqrt(R.reduce((a,b)=>a+(b-m)**2,0)/R.length).toFixed(2)} mm, n ${R.length}`})():'')+`\nTOTAL ${ok}/${tot} exact (${(ok/tot*100).toFixed(0)}%), ${near} near-miss <8mm, ${missed} missed, ${falseD} false`;
},[SEED,NS,DBL,OFF,BULL]);
console.log(out);const shots=await p.evaluate(()=>window.__S||[]);shots.forEach((u,i)=>require('fs').writeFileSync(require('path').join(require('os').tmpdir(),'dcam-shot'+i+'.jpg'),Buffer.from(u.split(',')[1],'base64')));console.log('errs',errs.slice(0,5));await b.close();})();
