const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');
await p.evaluate(()=>{const D=window.__dc;D.newGame({mode:'x01',opts:{start:'501',out:'double',legs:'1'},names:['Greg','Computer'],cam:true,bot:1,lvl:'medium'});D.addDart(20,1);D.addDart(5,1);D.addDart(1,1);});
const s=()=>p.evaluate(()=>{const g=window.__dc.state();return [g.cur,g.turn.length,g.round,g.st.p.map(x=>x.score).join('/')].join(' ')});
console.log('done, waits for pull:',await s());await p.click('#next');console.log('bot turn:',await s(),await p.isDisabled('#next'));
await p.waitForTimeout(6500);console.log('back to you:',await s(),errs);await b.close();})();
