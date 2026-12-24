import {$,hoursTable,liveStatus,composer,maps,choice,ping} from '../_kit/kit.js';
const d='9:00-17:00',H={1:[d],2:[d],3:[d],4:[d],5:['9:00-16:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps('Horváth László kárpitos, Sopron, Győri út 4');
const C=[['smaragdzöld',null],['téglavörös',[150,54,42]],['tengerkék',[38,84,124]],['mustár',[196,142,40]],['homok',[206,190,162]],['szilva',[98,46,80]],['púder',[212,154,148]],['grafit',[72,76,82]],['konyak',[156,92,48]]];
$('#cols').innerHTML=C.map(c=>`<button type="button" aria-label="${c[0]}" style="--c:${c[1]?`rgb(${c[1]})`:'rgb(24,78,70)'}"></button>`).join('');
let cur=0,draw=()=>{};
composer($('#form'),{email:'horvathlaszlo.karpitos@gmail.com',compose:d=>`Jó napot kívánok!\n\nKárpitozáshoz kérnék árajánlatot.\nBútor: ${d.mi.toLowerCase()}, ${d.db||1} db, ${d.kor==='Nem tudom'?'a korát nem tudom':d.kor.toLowerCase()}.\nElképzelt szín: ${C[cur][0]}.\n\nFotót mellékelek. Mikor vihetem be?\n\nKöszönettel:\n${d.nev||'…'}`});
choice('#cols',i=>{cur=i;$('#cn').textContent='Kiválasztott szín: '+C[i][0];draw();ping()});
// Recolours only the fabric of the photographed sofa: keeps the photo's own light and folds
Promise.all([$('#s0').decode(),$('#s1').decode()]).then(()=>{const c=$('#sofa'),W=c.width,HH=c.height,g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage($('#s1'),0,0,W,HH);const m=g.getImageData(0,0,W,HH).data;g.drawImage($('#s0'),0,0,W,HH);const src=g.getImageData(0,0,W,HH),s=src.data;
  draw=()=>{const k=C[cur][1];if(!k){g.putImageData(src,0,0);return}const o=new ImageData(new Uint8ClampedArray(s),W,HH),q=o.data,lum=(k[0]*.3+k[1]*.59+k[2]*.11)/255,e=.82-.5*lum;
    const T=new Float32Array(256).map((_,i)=>Math.min(1.5,Math.pow(i/76,e)));
    for(let i=0;i<q.length;i+=4){const a=m[i]/255;if(!a)continue;const t=T[(s[i]*.3+s[i+1]*.59+s[i+2]*.11)|0];for(let j=0;j<3;j++)q[i+j]=s[i+j]*(1-a)+k[j]*t*a}g.putImageData(o,0,0)};draw()});
