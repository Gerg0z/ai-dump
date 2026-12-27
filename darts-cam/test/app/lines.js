const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>window.__said.push(u.text),addEventListener(){},cancel(){}}});});
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');await p.waitForTimeout(300);
await p.evaluate(()=>window.__dc.show('set'));
await p.fill('#line-checkout','Good boy');await p.fill('#line-bust','You busted, {name}');
await p.click('#linetest');
console.log(await p.evaluate(()=>[window.__said, JSON.parse(localStorage.getItem('dcam-cfg')).lines]));
console.log(errs);await b.close();})();
