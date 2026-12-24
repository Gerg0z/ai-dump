export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const NAPOK=['vasárnap','hétfő','kedd','szerda','csütörtök','péntek','szombat'];
const mins=s=>{const[h,m]=s.split(':').map(Number);return h*60+(m||0)};
const fmt=m=>{m%=1440;return `${m/60|0}:${String(m%60).padStart(2,'0')}`};
// Current weekday and minute in Sopron, whatever the visitor's own time zone is
export function sopronNow(d=new Date()){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Budapest',weekday:'short',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));
  return{date:`${p.month}-${p.day}`,day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),min:+p.hour*60+ +p.minute,sec:+p.second,h:+p.hour,m:+p.minute};
}
// hours: {1:['9:00-12:00','13:00-16:00'],5:['18:00-2:00']}  (0 = Sunday; closing after midnight is allowed)
// Fixed public holidays plus 24 and 31 December, when posted hours usually do not apply
const UNNEP=['1-1','3-15','5-1','8-20','10-23','11-1','12-24','12-25','12-26','12-31'];
export function status(hours,now=sopronNow()){
  if(UNNEP.includes(now.date))return{open:false,text:'Ma ünnepi nyitvatartás lehet, érdemes előtte telefonálni'};
  const sp=d=>(hours[d]||[]).map(x=>{let[a,b]=x.split('-').map(mins);if(b<=a)b+=1440;return[a,b]});
  for(const[a,b]of sp((now.day+6)%7))if(b>1440&&now.min<b-1440)return{open:true,text:`Most nyitva, ${fmt(b)}-ig`};
  for(const[a,b]of sp(now.day)){if(now.min>=a&&now.min<b)return{open:true,text:`Most nyitva, ${fmt(b)}-ig`};}
  for(let i=0;i<8;i++){const d=(now.day+i)%7;for(const[a]of sp(d))if(i||a>now.min)return{open:false,text:`Most zárva, nyitás ${i===0?'ma':i===1?'holnap':NAPOK[d]} ${fmt(a)}`};}
  return{open:false,text:'Zárva'};
}
export function hoursTable(el,hours){
  const t=sopronNow().day;
  el.innerHTML='<table class="hrs"><tbody>'+[1,2,3,4,5,6,0].map(d=>`<tr class="${d===t?'ma':''}"><th scope="row">${NAPOK[d][0].toUpperCase()+NAPOK[d].slice(1)}</th><td>${hours[d]?hours[d].map(x=>x.replace('-','–')).join('<br>'):'Zárva'}</td></tr>`).join('')+'</tbody></table><p class="unn">Ünnepnapokon a nyitvatartás eltérhet.</p>';
}
export function liveStatus(hours,sel='[data-status]'){const f=()=>{const s=status(hours);$$(sel).forEach(e=>{e.textContent=s.text;e.classList.toggle('open',s.open)})};f();setInterval(f,30000)}
// Contact form: writes a message the visitor sends from their own mail app or copies. Nothing is sent from here.
export function composer(form,{email,compose}){
  const out=$('[data-out]',form),say=$('[data-say]',form);
  const text=()=>compose(Object.fromEntries(new FormData(form)));
  const upd=()=>out.textContent=text(); form.addEventListener('input',upd);form.addEventListener('change',upd);upd();
  form.addEventListener('submit',e=>{e.preventDefault();
    if(email){location.href=`mailto:${email}?subject=${encodeURIComponent(form.dataset.subject||'Érdeklődés')}&body=${encodeURIComponent(text())}`;say.textContent='Megnyílik a levelezőprogram. Az üzenet onnan küldhető el.';}});
  $('[data-copy]',form)?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(text());say.textContent='A szöveg a vágólapra került.';}
    catch{const r=document.createRange();r.selectNodeContents(out);const s=getSelection();s.removeAllRanges();s.addRange(r);say.textContent='A szöveg kijelölve, innen másolható.';}});
  return upd;
}
export const maps=q=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
// Row of choices: exactly one pressed
export const choice=(sel,fn,start=0)=>{const b=$$(sel+' button');const go=i=>{b.forEach((x,j)=>x.setAttribute('aria-pressed',i===j));fn(i)};b.forEach((x,i)=>x.addEventListener('click',()=>go(i)));go(start);return go};
export const ping=()=>$('#form')?.dispatchEvent(new Event('input'));
