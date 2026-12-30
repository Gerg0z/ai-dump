// node render.js <episode> preview            -> build/preview.jpg, one frame per shot
// node render.js <episode> <part> <parts>     -> build/fr/*.jpg
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const [ep,a,n]=process.argv.slice(2),root=path.join(__dirname,'..'),b0=path.join(root,'episodes',ep,'build'),pre=a=='preview',dir=path.join(b0,pre?'pv':'fr');
if(pre)fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
(async()=>{const srv=http.createServer((q,r)=>{const p=path.join(root,path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':'text/html'});r.end(d)})}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{const p=await b.newPage();p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
await p.goto(`http://127.0.0.1:${srv.address().port}/kit/index.html?ep=${ep}&w=${pre?360:1080}`);await p.waitForFunction('window.ready||window.fail',null,{timeout:40000});const f=await p.evaluate('window.fail');if(f)throw Error(f);
const save=async(t,f)=>fs.writeFileSync(path.join(dir,f),Buffer.from((await p.evaluate(t=>window.frame(t),t)).split(',')[1],'base64'));
if(pre){const ts=await p.evaluate('window.shotTimes');for(const[i,t]of ts.entries())await save(t,String(i).padStart(3,'0')+'.jpg');execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',path.join(dir,'%03d.jpg'),'-vf',`scale=270:-1,tile=6x${Math.ceil(ts.length/6)}`,'-frames:v','1',path.join(b0,'preview.jpg')])}
else{const N=Math.round(await p.evaluate('window.dur')*24);for(let i=+a;i<N;i+=+n)await save(i/24,String(i).padStart(5,'0')+'.jpg')}
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)})
