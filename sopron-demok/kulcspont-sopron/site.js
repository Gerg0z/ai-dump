import {$,hoursTable,liveStatus,composer,maps,choice,ping} from '../_kit/kit.js';
const d='9:00-17:00',H={1:[d],2:[d],3:[d],4:[d],5:[d],6:['9:00-12:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps('Kulcspont, Sopron, Kodály Zoltán tér 16');
const A={k:0,e:0,d:0};
composer($('#form'),{compose:()=>{const L=[];if(A.e===2)L.push(A.k===2?'Eredeti kulcs nélkül előbb telefonáljon, és készítse elő az autó papírjait.':'Eredeti kulcs nélkül előbb telefonáljon, és kérdezze meg, van-e megoldás.');else L.push('Vigye magával az eredeti kulcsot.');if(A.e===1)L.push('Ha van kevésbé kopott példány, inkább azt vigye.');if(A.k===2&&A.e<2)L.push('Írja fel az autó típusát és évjáratát.');if(A.k===3)L.push('Készítsen fotót a zárról.');L.push(A.d===3?'Nagyobb mennyiségnél érdemes előre telefonálni.':`Kért darabszám: ${A.d+1}.`);return L.map(x=>'• '+x).join('\n')}});
for(const n of['k','e','d'])choice('#'+n,i=>{A[n]=i;ping()});
