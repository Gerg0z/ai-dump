import {$,$$,hoursTable,liveStatus,composer,maps,choice,ping} from '../_kit/kit.js';
// Hours as painted on the bar's own door
const H={2:['17:00-24:00'],3:['16:00-24:00'],4:['16:00-24:00'],5:['16:00-2:00'],6:['16:00-2:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps("Shelby's Gin Bar, Sopron, Várkerület 22");
const G=[['Citrusos gin','Friss és könnyű, jó első italnak. Lime vagy grapefruit illik hozzá.'],['Virágos gin','Illatos, lágyabb karakter. Rozmaring vagy uborka emeli ki.'],['Fűszeres gin','Melegebb, testesebb íz. Narancshéjjal kerek.'],['Bogyós gin','Gyümölcsös és könnyen iható. Friss bogyókkal a legjobb.'],['Klasszikus borókás gin','Száraz és tiszta, sallang nélkül. Egy szelet lime elég bele.']],T=['száraz tonikkal','mediterrán tonikkal','grapefruitos tonikkal','bodzás tonikkal'];
let g=0,t=0;const im=$$('#ph img');const upd=()=>{im.forEach((x,i)=>x.hidden=i!==g);$('#nm').textContent=`${G[g][0]} ${T[t]}`;$('#ds').textContent=G[g][1];ping()};
composer($('#form'),{email:'shelbysginbar@gmail.com',compose:d=>`Sziasztok!\n\nAsztalt szeretnék foglalni: ${d.fo}, ${d.nap}, ${d.ora}.\nAmi érdekelne: ${G[g][0].toLowerCase()} ${T[t]}.\n\nVan szabad helyetek?\n\n${d.nev||'…'}`});
choice('#gin',i=>{g=i;upd()});choice('#ton',i=>{t=i;upd()});
