// Every screen at seven phone sizes: nothing off the side, no cut-off button or match score.
const {chromium}=require('playwright');const O=require('path').join(require('os').homedir(),'.cache/darts-cam-test/out');require('fs').mkdirSync(O,{recursive:true});let bad=0,seen=0;(async()=>{const b=await chromium.launch();
const sizes=[[320,568],[360,740],[430,932],[568,320],[740,360],[932,430],[820,1180]];
await Promise.all(sizes.map(async([w,h])=>{const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true});p.on('pageerror',e=>{bad++;console.log('FAIL error',w,e.message)});await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');
 const chk=async k=>{await p.waitForTimeout(900);const r=await p.evaluate(()=>{const o=[],W=innerWidth;if(document.documentElement.scrollWidth>W+1)o.push('page wider '+document.documentElement.scrollWidth);
  const scr=e=>{for(let a=e;a&&a!==document.body;a=a.parentElement){const s=getComputedStyle(a);if(/auto|scroll/.test(s.overflowX)&&a.scrollWidth>a.clientWidth)return true}return false};
  const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&r.height&&s.visibility!=='hidden'&&+s.opacity>.1};
  for(const e of document.querySelectorAll('button,h1,h2,h3,p,span,b,small,label,.sc,.nm,td,th,input')){if(!vis(e)||e.closest('[hidden]'))continue;const r=e.getBoundingClientRect(),t=(e.textContent||e.id).trim().slice(0,30);if(!t)continue;
   if((r.right>W+1||r.left<-1)&&!scr(e))o.push('off side: '+t+' '+Math.round(r.left)+'-'+Math.round(r.right));
   const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
   if(own&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).display!=='inline'&&(getComputedStyle(e).textOverflow!=='ellipsis'||e.matches('.nm span')))o.push('text too wide: '+t+' '+e.scrollWidth+'>'+e.clientWidth);
   if(e.tagName==='BUTTON'&&own&&e.scrollHeight>e.clientHeight+3)o.push('text too tall: '+t);
   if(e.tagName==='BUTTON'&&(r.height<30||r.width<24))o.push('tiny button: '+t+' '+Math.round(r.width)+'x'+Math.round(r.height));}
  // the buttons under the darts: room on both sides of the text
  for(const e of document.querySelectorAll('.acts button')){if(!vis(e)||e.closest('[hidden]'))continue;const g=document.createRange();g.selectNodeContents(e);const t=g.getBoundingClientRect(),q=e.getBoundingClientRect();if(t.left-q.left<4||q.right-t.right<4)o.push('button text at the edge: '+e.textContent+' '+Math.round(t.width)+' in '+Math.round(q.width))}
  for(const e of document.querySelectorAll('#sb:not(.many) .ctab'))if(vis(e)&&!e.closest('[hidden]')&&e.scrollWidth>e.clientWidth+1)o.push('cricket: not every player in view '+e.scrollWidth+'>'+e.clientWidth);
  const cx=document.createElement('canvas').getContext('2d');   // the chosen text of a list, next to its arrow (about 16 px)
  for(const e of document.querySelectorAll('select')){if(!vis(e)||e.closest('[hidden]')||!e.selectedOptions[0])continue;const s=getComputedStyle(e);cx.font=s.font;const t=e.selectedOptions[0].text,n=cx.measureText(t).width+16,room=e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight);if(n>room)o.push('list text cut off: '+t+' '+Math.round(n)+'>'+Math.round(room))}
  for(const e of document.querySelectorAll('svg text')){if(!vis(e)||e.closest('[hidden]'))continue;const r=e.getBoundingClientRect(),v=e.ownerSVGElement.getBoundingClientRect();if(r.right>v.right+1||r.left<v.left-1)o.push('drawing text cut off: '+e.textContent)}
  // the help when the camera can't be opened, inside its box
  for(const e of document.querySelectorAll('.camerr')){if(!vis(e)||e.closest('[hidden]')||!e.textContent)continue;const r=e.getBoundingClientRect().bottom,q=e.closest('.camoff').parentElement.getBoundingClientRect().bottom;if(r>q+1)o.push('camera help cut off '+Math.round(r)+'>'+Math.round(q))}
  return [...new Set(o)].slice(0,8)});seen++;await p.screenshot({path:`${O}/w${w}_${k}.png`});r.forEach(l=>{bad++;console.log(`FAIL ${w}x${h} ${k}: ${l}`)});};
 await p.evaluate(()=>{const D=window.__dc;D.CFG.voice=false;D.CFG.me='Maximilian';D.CFG.mine=['Maximilian'];for(let g=0;g<3;g++){D.newGame({mode:'x01',opts:{start:'301',out:'double',n:'1'},names:['Maximilian','Bartholomew'],cam:false});for(const[n,m]of[[20,3],[20,3],[20,3],[20,1],[5,1],[1,1],[20,3],[11,3],[14,2]])D.addDart(n,m);}
  document.querySelectorAll('.ov,[role=dialog]').forEach(e=>{});});
 await chk('over');
 for(const s of ['home','hist','stats','set','cal','lens']){await p.evaluate(s=>{document.getElementById('overov').hidden=true;try{window.__dc.show(s)}catch(e){console.log(e)}},s);await chk(s);}
 await p.evaluate(()=>window.__dc.show('home'));
 for(const m of ['x01','cricket','training','party']){const ok=await p.evaluate(m=>{const e=document.querySelector(`#s-home [data-g="${m}"],#s-home [data-group="${m}"]`);if(e){e.click();return 1}},m);if(!ok){bad++;console.log('FAIL no button',m);continue}await chk('setup_'+m);await p.keyboard.press('Escape');await p.evaluate(()=>{const c=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Cancel'&&b.offsetParent);c&&c.click()});await p.waitForTimeout(400);}
 const N=['Maximilian','Bartholomew','Alexandra','Zoe','Christopher','Bence'];
 for(const[m,o,n,tm]of[['x01',{start:'701',out:'double',n:'5',by:'sets',first:'best'},2],['x01',{start:'701',out:'double',n:'5',by:'sets'},6],['cricket',{rounds:'0'},4],['x01',{start:'701',out:'double',n:'5',by:'sets'},2,[['Maximilian','Bartholomew'],['Alexandra-Charlotte','Christopher-Anthony']]],['ckt',{range:'high'},1],['c121',{},1],['atw',{},3],['hiscore',{rounds:'10'},3],['shanghai',{rounds:'20'},4],['killer',{hit:'any',lives:'3'},6]]){await p.evaluate(([m,o,N,tm])=>{const D=window.__dc;D.newGame({mode:m,opts:o,names:tm?tm.map(t=>t.join(' & ')):N,tm,cam:false});D.addDart(20,3);D.addDart(25,2)},[m,o,N.slice(0,n),tm]);await chk('g_'+m+n+(tm?'t':''));}
 await p.evaluate(()=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['A','B'],cam:true});D.show('game')});await chk('g_cam');
 await p.evaluate(()=>document.getElementById('add').click());await chk('pad');
 const low=await p.evaluate(()=>[...document.querySelectorAll('#pick button')].filter(b=>b.offsetParent&&b.getBoundingClientRect().bottom>innerHeight+1).map(b=>b.textContent));if(low.length){bad++;console.log(`FAIL ${w}x${h}: below the edge when entering a dart: ${low}`)}
}));console.log(bad?'FAIL':'ok  ',`${seen} screens, ${bad} flaws`);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)});
