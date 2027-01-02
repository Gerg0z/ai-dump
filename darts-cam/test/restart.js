// The game is left and opened again in the middle of a turn (or the camera restarts), with darts in the board:
// pulling them, all together or one by one, must end the turn and never count as a dart; a new dart still counts.
// usage: node test/restart.js [seed] [boards]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const SEED=+(process.argv[2]||1),NS=+(process.argv[3]||6);
const src=fs.readFileSync(path.join(__dirname,'behind.js'),'utf8'),board=src.slice(src.indexOf('  const W=1280'),src.indexOf('  const DC=window.__dc;const P='));
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.resolve(__dirname,'../index.html')+'?test');await p.waitForTimeout(300);
const out=await p.evaluate(([SEED,NS,board])=>{let seed=SEED*7919+13;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*rnd();window.__shots=null;
 const B=new Function('rnd','rr',board+';return {cam,tf,frame,renderBase,cv,C:()=>C}')(rnd,rr),DC=window.__dc,P=(r,a)=>[r*Math.sin(a/57.3),-r*Math.cos(a/57.3)],res=[];let ok=0,tot=0;DC.CFG.voice=false;
 for(let sc=0;sc<NS;sc++){B.cam({yaw:rr(.44,.96),pitch:rr(-.2,.2),roll:rr(-.1,.1),dist:rr(650,1100),f:1100,cx:640,cy:360,jit:rr(.2,.8),noise:rr(4,14),flick:rr(0,.04),vig:rr(0,.35),cast:[rr(.8,1.15),rr(.85,1.05),rr(.6,1.1)],wall:[rr(40,200),rr(40,180),rr(30,160)].map(Math.round)});
  let m=0;for(let a=0;a<360;a+=5){const[u,v]=B.tf(...P(185,a));m=Math.max(m,Math.abs(u-640),Math.abs(v-360))}B.C().f*=rr(.78,.95)*360/m;B.renderBase();B.frame([]);DC.use(B.cv,1280,720);DC.show('cal');for(let k=0;k<10;k++){B.frame([]);DC.findOnce()}
  document.getElementById('calplay').click();
  for(let way=0;way<3;way++){DC.newGame({mode:'x01',opts:{start:'701',out:'single',n:'1'},names:['A','B'],cam:true});const see=(d,n,o)=>{for(let i=0;i<n;i++){B.frame(d,o||{});DC.step()}},turn=()=>DC.state().turn.map(d=>d.l).join();see([],14);
   const darts=[],mk=near=>{const[X,Y]=near?[near.X+rr(9,16)*(rnd()<.5?-1:1),near.Y+rr(-8,8)]:P(Math.sqrt(rnd())*150,rnd()*360),v=[rr(-.1,.1),-rr(.08,.35),1],n=Math.hypot(...v);return {X,Y,dx:v[0]/n,dy:v[1]/n,dz:v[2]/n,col:['#e23','#23e','#fd2','#2c4'][Math.floor(rnd()*4)],fw:rr(.6,1.1)}};
   const fly=near=>{darts.push(mk(near));see(darts,1,{wob:3});see(darts,14)};fly();fly();const two=turn();let say='';
   DC.show('home');DC.show('game');see(darts,16);if(turn()!==two)say+=' changed '+two+'>'+turn();
   if(way===2){fly(sc%2?darts[0]:null);if(DC.state().turn.length!==3||!turn().startsWith(two))say+=' third dart: '+two+'>'+turn()}
   const was=turn(),c=B.tf(0,0),hand=()=>({hand:[c[0]+rr(-60,60),c[1]+rr(-40,60),100,0]});
   if(way===1){see(darts,3,hand());darts.shift();see(darts,3,hand());see(darts,14);if(turn()!==was)say+=' after the first one is out '+was+'>'+(turn()||'ended')}
   see(darts,4,hand());darts.length=0;see([],4,hand());see([],16);if(turn()||DC.state().cur!==1)say+=' not ended: '+turn();
   // the next player's dart counts as usual
   else{fly();if(DC.state().turn.length!==1)say+=' next dart: '+turn()}
   tot++;if(say)res.push('sc'+sc+' '+['all at once','one by one','with a third dart'][way]+':'+say);else ok++}
  DC.show('home')}
 return res.concat(`restart: ${ok} of ${tot} fine`).join('\n')},[SEED,NS,board]);console.log(out);if(errs.length)console.log('errs',errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)});
