// The announcer must be heard again after the phone broke its sound output, or the phone's voice steps in.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs');const R=require('path').resolve(__dirname,'../..')+'/';
let novoice=false;const S=http.createServer((q,r)=>{const f=R+(q.url.split('?')[0].slice(1)||'index.html');fs.readFile(f,(e,d)=>{if(novoice&&/voice/.test(f))e=1;r.writeHead(e?404:200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(e?'':d)})}).listen(8126);
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x))};
await Promise.all([
 ['all is well',()=>{},1],
 ['its clock stands still',()=>{const c=__dc.Clips.ctx,t=c.currentTime;Object.defineProperty(c,'currentTime',{get:()=>t})},1],
 ['interrupted, and it never comes back',()=>{const c=__dc.Clips.ctx;Object.defineProperty(c,'state',{get:()=>'interrupted'});c.resume=()=>new Promise(()=>{})},1],
 ['a clip never finishes decoding',()=>{__dc.Clips.buf={};__dc.Clips.ctx.decodeAudioData=()=>new Promise(()=>{})},1],
 ['no sound output at all',()=>{window.__all=1},0],
].map(async([n,brk,clip])=>{const p=await b.newPage();p.on('pageerror',e=>ok(n,false,e.message));
 await p.addInitScript(()=>{window.__ph=[];window.__cl=0;Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},speak:u=>__ph.push(u.text),cancel(){}}});
  const st=AudioBufferSourceNode.prototype.start,g=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime').get,d=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get;
  Object.defineProperty(BaseAudioContext.prototype,'state',{get(){return window.__all?'interrupted':d.call(this)}});const rs=AudioContext.prototype.resume;AudioContext.prototype.resume=function(){return window.__all?new Promise(()=>{}):rs.call(this)};
  AudioBufferSourceNode.prototype.start=function(t){const c=this.context;if(c.state==='running'&&Object.getOwnPropertyDescriptor(c,'currentTime')===undefined)__cl++;return st.call(this,t)};localStorage.setItem('dcam-cfg',JSON.stringify({v2:1,lang:'en',voice:true}))});
 await p.goto('http://127.0.0.1:8126/?test');await p.mouse.click(5,5);await p.waitForFunction(()=>__dc.Clips.bytes&&__dc.Clips.ctx.state==='running',null,{timeout:8000});
 await p.evaluate(brk);await p.evaluate(()=>__dc.speak('60'));await p.waitForTimeout(6000);
 const r=await p.evaluate(()=>({cl:__cl,ph:__ph.filter(x=>x.trim())}));ok(n+(clip?': announcer':': phone voice'),clip?r.cl===1&&!r.ph.length:!r.cl&&r.ph.join()==='60',r);
 if(!clip){await p.evaluate(()=>{window.__all=0});await p.mouse.click(5,5);await p.waitForTimeout(300);await p.evaluate(()=>__dc.speak('41'));await p.waitForTimeout(1000);ok('a tap brings the announcer back',await p.evaluate(()=>__cl===1),await p.evaluate(()=>[__cl,__ph]))}
 else if(n==='all is well'){await p.evaluate(()=>{__dc.newGame({mode:'x01',opts:{start:'301',out:'double',n:'1'},names:['A','B'],cam:false});__dc.show('game')});await p.click('#snd');const off=await p.evaluate(()=>__dc.CFG.voice);await p.click('#snd');await p.waitForTimeout(500);ok('the speaker button turns it off and on',off===false&&await p.evaluate(()=>__dc.CFG.voice&&__cl>1),off)}
 await p.close()}));
novoice=true;{const p=await b.newPage();await p.addInitScript(()=>{window.__ph=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},speak:u=>__ph.push(u.text),cancel(){}}})});await p.goto('http://127.0.0.1:8126/?test');await p.mouse.click(5,5);await p.waitForTimeout(500);await p.evaluate(()=>__dc.speak('60'));await p.waitForTimeout(300);const r=await p.evaluate(()=>__ph);ok('recordings missing: phone voice, woken by the tap',r.join('|')===' |60',r)}
console.log(bad?'FAIL':'all fine');await b.close();S.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)});
