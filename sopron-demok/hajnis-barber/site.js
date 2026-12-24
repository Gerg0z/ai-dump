import {$,$$,hoursTable,liveStatus,composer,maps,ping} from '../_kit/kit.js';
const H={2:['8:00-16:00'],3:['8:00-16:00'],4:['12:00-18:00'],5:['12:00-18:00'],6:['8:00-14:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps("Hajni's Barber Shop, Sopron, Mátyás király utca 13");
const L=['Férfi hajvágás','Gyerek hajvágás','Gépi vágás','Átmenetes gépi vágás','Borotválás','Szakáll- és bajuszigazítás','Szakállfestés'];
$('#list').insertAdjacentHTML('beforeend',L.map((x,i)=>`<label><input type="checkbox" ${i?'':'checked'}><span>${x}</span></label>`).join(''));
composer($('#form'),{compose:()=>{const s=$$('#list input').map((c,i)=>c.checked?L[i].toLowerCase():'').filter(Boolean);return s.length?`„Szia! Időpontot szeretnék kérni: ${s.join(', ')}. Mikor tudnál fogadni?”`:'Jelölj be legalább egy szolgáltatást.'}});
$('#list').addEventListener('change',ping);
