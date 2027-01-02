// Teams: made by tapping, they share a score and take turns; everyone keeps their own numbers.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});let bad=0;p.on('pageerror',e=>{bad++;console.log('FAIL page error',e.message)});
const ok=(n,a,w)=>{const g=JSON.stringify(a)===JSON.stringify(w);if(!g)bad++;console.log(g?'ok  ':'FAIL',n,g?'':JSON.stringify(a)+' want '+JSON.stringify(w))};
await p.goto('file://'+require('path').resolve(__dirname,'../..')+'/index.html?test');
const st=f=>p.evaluate(f),who=()=>p.textContent('#who'),dart=(...d)=>p.evaluate(d=>d.forEach(([n,m])=>__dc.addDart(n,m)),d),nums=()=>p.$$eval('.tmb',l=>l.map(x=>x.textContent).join(''));
await st(()=>{__dc.CFG.voice=false});await p.click('[data-group=party]');ok('not in party games',await p.isVisible('#sutmw'),false);await p.click('#sux');
await p.click('[data-group=x01]');ok('off at first',[await p.inputValue('#suteams'),await nums()],['','']);
await p.click('#sutmw button[data-v="2"]');ok('two teams make four players',await nums(),'1212');
for(const[i,n]of ['Ann','Ben','Cat','Dan'].entries())await p.fill('#p'+(i+1),n);
await p.click('[data-tm="1"]');await p.click('[data-tm="3"]');ok('moved by tapping',await nums(),'1111');
await st(()=>{const c=document.getElementById('sucam');if(c.checked)c.click()});await p.click('#suform .pri');
ok('one team alone cannot start',[await p.isVisible('#setup'),/same team/.test(await p.textContent('#tmsay'))],[true,true]);
await p.click('[data-tm="3"]');await p.click('[data-tm="2"]');await p.screenshot({path:'teams_setup.png'});await p.click('#names [data-x="0"]');ok('teams move along when one is taken out',await nums(),'122');await p.click('#padd');await p.click('#suform .pri');
let G=await st(()=>__dc.state());ok('teams',[G.names,G.tm.map(t=>t.length)],[['Ben & Ann','Cat & Dan'],[2,2]]);
const seen=[];for(let i=0;i<5;i++){seen.push(await who());await dart([20,1],[20,1],[20,1])}
ok('they take turns',seen,['Ben to throw','Cat to throw','Ann to throw','Dan to throw','Ben to throw']);
ok('one score for a team',await st(()=>__dc.state().st.p.map(x=>x.score)),[321,381]);await p.screenshot({path:'teams_game.png'});
await p.click('#undo');ok('undo gives the turn back',[await who(),await st(()=>__dc.state().turn.length)],['Ben to throw',2]);await dart([20,1]);
await st(()=>{const G=__dc.state();G.st.p[1].score=40});await dart([20,2]);
ok('the team wins',[await p.textContent('#ot'),await p.$$eval('#osum th',l=>l.map(x=>x.textContent).filter(x=>/^(Ann|Ben|Cat|Dan)$/.test(x)).sort().join())],['Cat & Dan win!','Ann,Ben,Cat,Dan']);await p.waitForTimeout(700);await p.screenshot({path:'teams_over.png'});
ok('everyone keeps their own numbers',await st(()=>{const a=__dc.all().arch;return ['Ben','Ann','Cat','Dan'].map(n=>{const s=playerStats(n,a);return [s.thrown,s.pts,s.wins,s.versus,s.legs]})}),[[6,120,0,1,0],[3,60,0,1,0],[4,100,1,1,1],[3,60,1,1,0]]);
await p.click('#rematch');ok('play again keeps the teams',[await st(()=>__dc.state().tm.length),await who()],[2,'Ben to throw']);
await p.click('#gback');await p.click('[data-group=cricket]');await p.click('#suform .pri');await dart([20,3],[1,1],[1,1]);await dart([1,1],[1,1],[1,1]);await dart([20,1],[1,1],[1,1]);ok('cricket: shared marks and points',await st(()=>{const q=__dc.state().st.p[0];return [q.marks[20],q.pts]}),[3,20]);
await st(()=>__dc.newGame({mode:'x01',opts:{start:'501',out:'double',n:'1'},names:['Ann & Ben','Computer'],tm:[['Ann','Ben'],['Computer']],cam:false,bot:1,lvl:'3'}));await dart([20,1],[20,1],[20,1]);
ok('against the computer',await st(()=>{const s=__dc.slim(__dc.state());return [s.names,s.bot,s.team]}),[['Ann','Ben','Computer'],2,[0,0,1]]);
console.log(bad?'FAIL':'all fine');await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
