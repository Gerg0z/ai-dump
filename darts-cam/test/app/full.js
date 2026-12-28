// The phone's storage is full: the newest games must still be saved, and the counters must not go down.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const url='file://'+require('path').resolve(__dirname,'../..')+'/index.html?test';await p.goto(url);
const ok=(n,v,x)=>console.log(v?'ok  ':'FAIL',n,JSON.stringify(x??''));
const a=await p.evaluate(()=>{const D=window.__dc;D.CFG.voice=false;D.CFG.me='A';D.CFG.mine=['A'];localStorage.setItem('dcam-cfg',JSON.stringify(D.CFG));
 // 390 games of about seven legs, thrown with the camera
 const L=[];for(let i=0;i<390;i++){const log=[];for(let v=0;v<210;v++)log.push({p:v%2,d:[[20,3,-12,-103],[20,1,14,-131],[5,1,-41,-120]],s:501,r:85,c:3});L.push({id:'fu'+String(i).padStart(6,'0'),t:1e12+i*1e6,mode:'x01',dout:true,names:['A','B'],bot:-1,lvl:'',over:0,log});}
 const size=JSON.stringify(L).length;D.arch(L);
 const before=D.mySums().thrown;
 D.newGame({mode:'x01',opts:{start:'301',out:'double',n:'1'},names:['A','B'],cam:false});
 for(const [n,m] of [[20,3],[20,3],[20,3],[20,1],[20,1],[20,1],[20,3],[11,3],[14,2]])D.addDart(n,m);
 const done=D.state().id;D.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['A','B'],cam:false});D.addDart(20,3);
 return {mb:(size/1e6).toFixed(1),before,after:D.mySums().thrown,done,live:D.state().id}});
await p.reload();
const z=await p.evaluate(()=>{const D=window.__dc,g=D.all();return {thrown:D.mySums().thrown,games:g.games.map(x=>x.id),arch:g.arch.map(x=>x.id),n:g.arch.length}});
ok(`${a.mb} million characters of games: the running game is still there`,z.games.includes(a.live));
ok('the finished one too',z.arch.includes(a.done),z.n);
ok('darts thrown did not go down',z.thrown===a.before+6&&a.after===z.thrown,[a.before,a.after,z.thrown]);
console.log('errs',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
