// A phone as the camera of a laptop: two browsers, a real video connection between them, the drawn board of ../behind.js in
// front of the phone. The laptop must find the board, score the darts, and get the phone back after either side reloads.
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');const O=process.env.DC_TMP+'/';
const src=fs.readFileSync(path.join(__dirname,'../behind.js'),'utf8'),board=src.slice(src.indexOf('  const W=1280'),src.indexOf('  const DC=window.__dc;const P='));
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x))};
const url='http://127.0.0.1:8123/darts-cam/index.html?test&emu=8099&emua=9198';
const mk=async(nm,o)=>{const c=await b.newContext(o);await c.route('**/firebasejs/**',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(O+'node_modules/firebase/'+r.request().url().split('/').pop())}));await c.route('**/fonts.*',r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(nm+': page error',false,e.message));return p};
const until=(p,f,ms=15000)=>p.waitForFunction(f,null,{timeout:ms}).then(()=>1,()=>0);
const L=await mk('laptop',{viewport:{width:1280,height:800}}),H=await mk('phone',{...devices['iPhone 13']});
await H.addInitScript(board=>{let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};window.__rr=(a,b)=>a+(b-a)*rnd();
 const start=()=>{const B=new Function('rnd','rr',board+';return {cam,tf,frame,renderBase,cv,C:()=>C}')(rnd,window.__rr);B.cam({yaw:.7,pitch:0,roll:.03,dist:850,f:1100,cx:640,cy:360,jit:.3,noise:6,flick:.01,vig:.1,cast:[1,1,1],wall:[90,80,75]});
  let m=0;for(let a=0;a<360;a+=5){const[u,v]=B.tf(185*Math.sin(a/57.3),-185*Math.cos(a/57.3));m=Math.max(m,Math.abs(u-640),Math.abs(v-360))}B.C().f*=.88*360/m;B.renderBase();window.__darts=[];window.__opt={};setInterval(()=>B.frame(window.__darts,window.__opt),90);return B.cv};
 window.__opened=0;navigator.mediaDevices.getUserMedia=async()=>{window.__cv=window.__cv||start();window.__opened++;return window.__cv.captureStream(20)};},board);
await Promise.all([L.goto(url),H.goto(url)]);await L.evaluate(()=>{__dc.CFG.voice=false});
// both sides, by tapping
// the home screen of a laptop shows the QR code straight away
await L.click('[data-go=lens]');ok('home on a laptop: the QR code',await until(L,()=>document.getElementById('phoneqr').getBoundingClientRect().width>150&&document.querySelector('#phoneqr path').getAttribute('d').length>500));await L.screenshot({path:'pc_home.png'});await L.click('#calback');await L.evaluate(()=>{__dc.CFG.phone='';__dc.Link.close()});
await L.click('[data-group=x01]');await L.click('#suform .pri');await L.click('#calphone');
ok('the laptop shows a code',await until(L,()=>/^[A-Z2-9]{6}$/.test(document.getElementById('phonecode').textContent)));const code=await L.textContent('#phonecode');ok('the code is in view',await L.evaluate(()=>document.getElementById('phonecode').getBoundingClientRect().top>60));await L.screenshot({path:'pc_wait.png'});
// the QR code, read from the screen by an independent reader
await L.addScriptTag({path:O+'node_modules/jsqr/dist/jsQR.js'});const shot=(await L.screenshot({path:'pc_qr.png'})).toString('base64');
const read=await L.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);return r&&r.data},shot);
ok('the QR code opens this app with the code',read===url.replace(/index.*/,'')+'?cam='+code,read);
// and a phone scans it: its camera sees the laptop's screen
const M=await mk('scanner',{...devices['iPhone 13']});await M.addInitScript(s=>{navigator.mediaDevices.getUserMedia=async()=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=1280;c.height=960;const x=c.getContext('2d');setInterval(()=>{x.fillStyle='#333';x.fillRect(0,0,1280,960);x.setTransform(.7,.06,-.05,.68,180,120);x.drawImage(i,0,0);x.setTransform(1,0,0,1,0,0)},80);return c.captureStream(15)}},shot);
await M.goto(url);await M.click('[data-go=lens]');ok('home on a phone: it scans the code and connects',await until(M,()=>__dc.Link.state==='live'));ok('the code came from the picture',await M.inputValue('#lensin')===code);await M.click('#lensx');ok('the camera is off again',await M.evaluate(()=>!__dc.Cam.src));await M.context().close();await until(L,()=>!__dc.Cam.src);
await H.click('[data-go=lens]');ok('ready to scan',await until(H,()=>!!__dc.Cam.src&&!document.getElementById('lenson').hidden));await H.screenshot({path:'pc_ready.png'});await H.fill('#lensin','ABC');await H.click('#lensgo');ok('a short code is refused',await H.isVisible('#lensmsg'));
await H.fill('#lensin','ABCDEF');await H.click('#lensgo');ok('a wrong code is explained',await until(H,()=>/No laptop/.test(document.getElementById('lensmsg').textContent)),await H.textContent('#lensmsg'));await H.screenshot({path:'pc_phone0.png'});
await H.fill('#lensin',code.toLowerCase());await H.click('#lensgo');
ok('connected',await until(H,()=>__dc.Link.state==='live')&&await until(L,()=>!!__dc.Cam.src),await L.evaluate(()=>[__dc.Link.state,__dc.Link.pc&&__dc.Link.pc.connectionState]));
ok('full size picture',await until(L,()=>__dc.Cam.w===1280),await L.evaluate(()=>[__dc.Cam.w,__dc.Cam.h]));
const see=async()=>{for(let i=0;i<30;i++){if(await L.evaluate(()=>{__dc.findOnce();__dc.calBanner();return __dc.calOk()&&!!__dc.look()}))return 1;await L.waitForTimeout(250)}return 0};
ok('the laptop finds the board',await see());ok('connection details are removed from the room',await until(L,()=>window.__dc.Link.code&&Net.read(__dc.Link.code).then(r=>!r.data.a&&!r.data.o.sdp)));for(let i=0;i<8;i++)await see();await L.screenshot({path:'pc_cal.png'});await H.screenshot({path:'pc_phone.png'});
await L.click('#calplay');
// the app's own clock is off in tests: turn it as it runs for real
await L.evaluate(()=>{window.__run=setInterval(()=>__dc.step(),90)});await L.waitForTimeout(2500);
const P=(r,a)=>[r*Math.sin(a/57.3),-r*Math.cos(a/57.3)],throwAt=async(r,a,col)=>{const n=await L.evaluate(()=>__dc.state().turn.length),[X,Y]=P(r,a);await H.evaluate(([X,Y,col])=>{const v=[.05,-.2,1],n=Math.hypot(...v);window.__darts.push({X,Y,dx:v[0]/n,dy:v[1]/n,dz:v[2]/n,col,fw:1})},[X,Y,col]);await L.waitForFunction(n=>__dc.state().turn.length>n,n,{timeout:7000}).catch(()=>{});await L.waitForTimeout(900)};
await throwAt(103,0,'#e23');await throwAt(135,90,'#23e');await throwAt(135,198,'#fd2');
const t=await L.evaluate(()=>__dc.state().turn.map(d=>d.l));ok('darts scored through the phone',t.join()==='T20,6,19',t);await L.screenshot({path:'pc_game.png'});
await H.evaluate(()=>{window.__darts.length=0});ok('pulled darts end the turn',await until(L,()=>__dc.state().cur===1&&!__dc.state().turn.length));
// the connection is lost with two darts in the board, and comes back: they are not counted again, and pulling them ends the turn
await throwAt(60,40,'#e23');await throwAt(135,300,'#23e');const two=await L.evaluate(()=>__dc.state().turn.map(d=>d.l).join());
await H.evaluate(()=>{__dc.Link.drop();__dc.Link.set('wait');__dc.Link.t0=0});await until(L,()=>!__dc.Cam.src);ok('lost in the middle of a turn, and back',await until(L,()=>!!__dc.Cam.src,30000));await L.waitForTimeout(4000);
ok('the darts in the board are still the same two',await L.evaluate(()=>__dc.state().turn.map(d=>d.l).join())===two&&two.split(',').length===2,[two,await L.evaluate(()=>__dc.state().turn.map(d=>d.l).join())]);
await H.evaluate(()=>{window.__darts.length=0});ok('pulling them ends the turn',await until(L,()=>__dc.state().cur===0&&!__dc.state().turn.length,8000),await L.evaluate(()=>[__dc.state().cur,__dc.state().turn.map(d=>d.l).join()]));
// the QR code is scanned: connected without typing or tapping
await H.goto(url+'&cam='+code);ok('scanned: the phone connects by itself',await until(H,()=>__dc.Link.state==='live',30000)&&await until(L,()=>!!__dc.Cam.src));await H.screenshot({path:'pc_scan.png'});await H.goto(url);
// the phone goes away and comes back
await H.reload();ok('the laptop notices that the phone is gone',await until(L,()=>!__dc.Cam.src),0);await L.screenshot({path:'pc_lost.png'});
await H.click('[data-go=lens]');ok('the phone still knows the code',await H.inputValue('#lensin')===code);await H.click('#lensgo');ok('the phone is back',await until(L,()=>!!__dc.Cam.src));
// the laptop goes away and comes back
await L.reload();await L.evaluate(()=>{__dc.CFG.voice=false});await L.click('#rgo');ok('the laptop is back, by itself',await until(L,()=>!!__dc.Cam.src,25000),await L.evaluate(()=>[__dc.Link.state,__dc.CFG.phone]));
// the phone's camera is opened again (another app, a call): same connection, the picture moves on
const moving=()=>L.evaluate(async()=>{const v=document.getElementById('vid'),a=v.currentTime;await new Promise(r=>setTimeout(r,900));return v.currentTime>a});
await H.evaluate(async()=>{__dc.Cam.stop();await __dc.Cam.start()});await L.waitForTimeout(1500);ok('the phone opens its camera again',await moving());
await L.click('#grecal');await L.click('#calphone');ok('back to the own camera',await L.evaluate(()=>!__dc.CFG.phone&&!__dc.Link.role));
await H.click('#lensx');ok('the phone stops its camera',await H.evaluate(()=>!__dc.Cam.src&&!__dc.Link.role));
console.log(bad?'FAIL':'all fine');await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
