// node render.js <width> <outdir> <part> <parts>  |  node render.js <width> <outdir> t1,t2,...
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [W,out,a,n]=process.argv.slice(2),FPS=24,DUR=56;fs.mkdirSync(out,{recursive:true});
(async()=>{const srv=http.createServer((q,r)=>{const p=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':p.endsWith('.js')?'text/javascript':'text/html'});r.end(d)})}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?w=${W}`);await p.waitForFunction('window.ready',null,{timeout:20000});
const save=async(t,f)=>fs.writeFileSync(path.join(out,f),Buffer.from((await p.evaluate(t=>window.frame(t),t)).split(',')[1],'base64'));
const t0=Date.now();let c=0;
if(n){for(let i=+a;i<FPS*DUR;i+=+n){const f=String(i).padStart(5,'0')+'.jpg';if(fs.existsSync(path.join(out,f)))continue;await save(i/FPS,f);c++}}else for(const t of a.split(',')){await save(+t,String(c++).padStart(3,'0')+'.jpg')}
console.log(c,'frames',((Date.now()-t0)/c).toFixed(0),'ms each');await b.close();srv.close()})()
