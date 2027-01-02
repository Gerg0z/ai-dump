// Runs every test of the app and says what is broken.   node test/app/all.js [seed]
// The first run downloads what it needs (Firebase SDK and emulators) into ~/.cache/darts-cam-test.
// Screenshots and full output end up in ~/.cache/darts-cam-test/out.
const {spawn,execSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os'),net=require('net');
const HERE=__dirname,APP=path.resolve(HERE,'../..'),TMP=path.join(os.homedir(),'.cache/darts-cam-test'),OUT=path.join(TMP,'out');
const SEED=process.argv[2]||String(Math.floor(Date.now()/1000)%100000);
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const env=Object.assign({},process.env,{DC_TMP:TMP,no_proxy:'127.0.0.1,localhost',NO_PROXY:'127.0.0.1,localhost'});
if(!env.NODE_PATH)env.NODE_PATH=execSync('npm root -g').toString().trim();
const kids=[];const stop=()=>kids.forEach(k=>{try{process.kill(-k.pid)}catch(e){}});process.on('exit',stop);['SIGINT','SIGTERM'].forEach(s=>process.on(s,()=>process.exit(1)));
const serve=(name,cmd,args)=>{const f=fs.openSync(path.join(OUT,name+'.log'),'w');kids.push(spawn(cmd,args,{cwd:TMP,env,detached:true,stdio:['ignore',f,f]}))};
const up=port=>new Promise((ok,no)=>{const t=Date.now(),go=()=>{const s=net.connect(port,'127.0.0.1');s.on('connect',()=>{s.end();ok()});s.on('error',()=>Date.now()-t>60000?no(new Error('nothing answers on port '+port)):setTimeout(go,400))};go()});
const run=(name,file,args,max)=>new Promise(ok=>{const t=Date.now();let o='';const k=spawn('node',[path.join(HERE,file),...args],{cwd:OUT,env,detached:true});kids.push(k);const add=d=>{o+=d};k.stdout.on('data',add);k.stderr.on('data',add);
 const w=setTimeout(()=>{o+='\nTIMEOUT';try{process.kill(-k.pid)}catch(e){}},max*1000);k.on('close',c=>{clearTimeout(w);fs.writeFileSync(path.join(OUT,name+'.txt'),o);ok({name,o,code:c,s:Math.round((Date.now()-t)/1000)})})});
(async()=>{
 if(!fs.existsSync(path.join(TMP,'node_modules/firebase'))||!fs.existsSync(path.join(TMP,'node_modules/firebase-tools'))||!fs.existsSync(path.join(TMP,'node_modules/jsqr'))){console.log('installing the Firebase tools…');fs.writeFileSync(path.join(TMP,'package.json'),'{"private":true}');execSync('npm install --no-audit --no-fund --silent firebase@10.12.2 firebase-tools@16 jsqr@1.4.0',{cwd:TMP,stdio:'inherit'})}
 const FB=path.join(TMP,'node_modules/firebase-tools/lib/bin/firebase.js'),JAR=path.join(TMP,'firestore.jar');
 // a version that runs on Java 21 (newer ones need Java 25)
 if(!fs.existsSync(JAR)){execSync(`curl -sSf -o ${JAR}.part https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar`,{stdio:'inherit'});fs.renameSync(JAR+'.part',JAR)}
 // the rules of the repository, and the same without the friends part (before it was published)
 const R=fs.readFileSync(path.join(APP,'firestore.rules'),'utf8'),wrap=r=>`rules_version = '2';\nservice cloud.firestore {\n match /databases/{database}/documents {\n${r}\n }\n}\n`;
 fs.writeFileSync(path.join(TMP,'t.rules'),wrap(R));fs.writeFileSync(path.join(TMP,'old.rules'),wrap(R.slice(0,R.indexOf('// profiles:'))));
 fs.writeFileSync(path.join(TMP,'firebase.json'),JSON.stringify({emulators:{auth:{port:9198,host:'127.0.0.1'},ui:{enabled:false},singleProjectMode:false}}));
 for(const p of [8099,8098,8123,9198])await new Promise((ok,no)=>{const s=net.connect(p,'127.0.0.1');s.on('connect',()=>no(new Error(`port ${p} is in use: another run is still going?`)));s.on('error',ok)});
 serve('fs','java',['-jar',JAR,'--host','127.0.0.1','--port','8099','--rules','t.rules']);serve('fs_old','java',['-jar',JAR,'--host','127.0.0.1','--port','8098','--rules','old.rules']);
 serve('auth','node',[FB,'emulators:start','--only','auth','--project','learnyourwords']);
 serve('web','python3',['-m','http.server','8123','--bind','127.0.0.1','--directory',path.resolve(APP,'..')]);
 await Promise.all([8099,8098,9198,8123].map(up));
 const S=+SEED,B='../bench.js',jobs=[['pals','pals.js',[],150],['bench','../bench.js',[SEED,'4'],280],['fuzz1','fuzz.js',[S,60],150],['acct','acct.js',[],150],['online','online.js',[],150],['fuzz2','fuzz.js',[S+1,60],150],['online_sets','online_s.js',[],150],['phonecam','phonecam.js',[],150],
  ['doubles',B,[SEED,'3','d'],280],['behind','../behind.js',[SEED,'4'],280],['missed','../behind.js',['842','1'],120],['loosetip',B,['1303','1','d'],120],['pullone','../behind.js',['4003','1','3'],120],['restart','../restart.js',['5','3'],140],['offguess','../behind.js',['861','1'],120],['fuzz3','fuzz.js',[S+2,60],150],['quiver',B,['19885','2','d'],200],['edge',B,['854','3','d'],200],['bullcam',B,[SEED,'4','b'],150],['norules','norules.js',[],90],...['app','camback','byhand','sets','teams','matches','bull','call','lines','botcam','up','clips','sound','full','count','modes','layout'].map(f=>[f,f+'.js',[],120]),['match','../match.js',[],90]];
 const res=[],n=Math.max(2,Math.min(3,os.cpus().length-1));let i=0;
 await Promise.all(Array.from({length:n},async()=>{while(i<jobs.length){const j=jobs[i++];res.push(await run(...j))}}));
 let bad=0;for(const r of res){const why=[];
  // the pop-up test needs apis.google.com, which many test machines cannot reach
  r.o.split('\n').forEach(l=>{if(/^FAIL/.test(l)&&!/pop-up opens/.test(l))why.push(l)});
  const e=/errs[ :]*(\[[\s\S]*?\]|.+)/.exec(r.o);if(e&&!/^\[\s*\]/.test(e[1]))why.push('page errors '+e[1].slice(0,300));
  if(r.code||/^(CRASH|TIMEOUT)/m.test(r.o))why.push('did not finish: '+r.o.trim().slice(-300));
  let note='';const t=/TOTAL (\d+)\/(\d+) exact.*?(\d+) missed, (\d+) false/.exec(r.o);
  if(t&&+t[2]){note=t[0];const min=r.name==='doubles'?.8:r.name==='edge'?.9:.86;if(t[1]/t[2]<min)why.push(`only ${t[1]} of ${t[2]} darts right (at least ${min*100}% expected)`);// (on the boards of 'edge' darts in the double ring were missed, 83% right; those of 'quiver' are the ones where a quivering dart was once counted twice)
   if(+t[4]>(r.name==='quiver'?0:1))why.push(t[4]+' darts that were not there')}
  if(r.name==='behind'){const st=/ST (\{.*\})/.exec(r.o);if(st){const x=JSON.parse(st[1]);note=`hidden darts: ${x.fin} of ${x.hid} right in the end`;if(x.fin/x.hid<.75)why.push(note);if(x.twice)why.push(x.twice+' throws counted twice')}else why.push('no result')}
  // on this board a dart goes unseen behind the first: it must be found once that one is out
  if(r.name==='loosetip'&&!/TOTAL 12\/12/.test(r.o))why.push('a point that is apart from its flight (dark barrel over the black ring) was lost');
  // three darts, one is pulled: the one behind it is looked at again (6 of 7 when that does not happen)
  if(r.name==='pullone'&&!(/"fin":(\d+)/.exec(r.o)?.[1]>=7))why.push('the dart behind a pulled one was not corrected');
  if(r.name==='restart'&&!/restart: 9 of 9 fine/.test(r.o))why.push('darts in the board were counted again, or pulling them did not end the turn, after the game was opened again');
  if(r.name==='offguess'&&!/"fin":7/.test(r.o))why.push('a hidden dart seen clearly, a little beside the guess, was not corrected');
  if(r.name==='missed'&&!/"extra":[1-9]/.test(r.o))why.push('the unseen dart was not found');
  if(/^fuzz/.test(r.name))note=(/seed.*/.exec(r.o)||[''])[0];
  console.log(why.length?'BROKEN':'fine  ',r.name.padEnd(12),(r.s+'s').padEnd(5),note);why.forEach(w=>console.log('        '+w));bad+=why.length?1:0}
 console.log(`\nseed ${SEED}: ${res.length-bad} of ${res.length} fine. Output and screenshots: ${OUT}`);process.exit(bad?1:0)
})().catch(e=>{console.log('could not run:',e.message);process.exit(2)});
