const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({...devices['iPhone 13'],deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__said=[];const ss={speak:u=>__said.push(u.lang+': '+u.text),getVoices:()=>[],addEventListener(){}};Object.defineProperty(window,'speechSynthesis',{value:ss});});
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');await p.waitForTimeout(300);
const run=async(lang,cam)=>{await p.evaluate(([l,c])=>{__said.length=0;const D=window.__dc;D.CFG.lang=l;D.newGame({mode:'x01',opts:{start:'301',out:'double',legs:'1'},names:['Greg','Anna'],cam:c});},[lang,cam]);
  const pick=async(m,n)=>{await p.click('#add');await p.click(`#mult [data-k="${m}"]`);await p.click(`#nums [data-n="${n}"],#pick [data-n="${n}"]`);};
  await pick(3,20);await pick(3,20);await pick(3,20);           // 180 -> Greg 121
  if(cam)await p.click('#next');
  await pick(1,20);await pick(1,5);await pick(1,1);              // Anna 26 -> 275
  if(cam)await p.click('#next');
  await pick(3,20);await pick(3,11);                            // Greg 121-93 = 28
  await p.waitForTimeout(100);await p.screenshot({path:`call_${lang}.png`});
  await pick(1,10);                                             // 18 left after turn? 28-10=18
  if(cam)await p.click('#next');
  return await p.evaluate(()=>__said.join('\n'));};
console.log(await run('en',false));console.log('---');console.log(await run('hu',true));
console.log(errs);await b.close();})();
