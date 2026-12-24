import {$,hoursTable,liveStatus,composer,maps,choice,ping} from '../_kit/kit.js';
const d=['10:00-18:00'],H={2:d,3:d,4:d,5:d,6:d};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps('Skin City Tattoo, Sopron, Ferenczy János utca 36');
const S=['finom vonal','fekete virágminta','nagyobb kompozíció'];let s=0;
composer($('#form'),{email:'skincity36@gmail.com',compose:d=>`Sziasztok!\n\n${d.mi} miatt írok.\nTestrész: ${d.hova.toLowerCase()}. Méret: ${d.mek.toLowerCase()}.${d.mi.startsWith('Új')?`\nStílus: ${S[s]}.`:''}${d.ot?`\nAz ötlet: ${d.ot}`:''}\n\nMikor tudnánk személyesen egyeztetni?\n\n${d.nev||'…'}`});
choice('#sty',i=>{s=i;ping()});
