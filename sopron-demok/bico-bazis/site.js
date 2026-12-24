import {$,$$,composer,maps,ping} from '../_kit/kit.js';
$('#map').href=maps('Bicó-Bázis, Harka, Kikerics utca 2/B');
const P=[['Fék','Sípol, gyengén fog, vagy a kar a kormányig ér'],['Váltó','Ugrik a lánc, nem vált pontosan'],['Kerék','Imbolyog, dörzsöl, törött küllő'],['Hajtás','Nyikorog vagy kattog tekerés közben'],['Világítás','Lámpák, prizmák, KRESZ szerinti felszerelés'],['Nyereg','Süllyed, elfordul, kényelmetlen'],['E-bike rendszer','Elektromos hajtás hibája'],['Átvizsgálás','Nincs konkrét hiba, csak nézzétek át']];
$('#list').insertAdjacentHTML('beforeend',P.map((x,i)=>`<label><input type="checkbox" ${i?'':'checked'}><span><b>${x[0]}</b><br>${x[1]}</span></label>`).join(''));
composer($('#form'),{email:'bicobazis@bicobazis.hu',compose:d=>`Sziasztok!\n\nEgy kerékpárt vinnék szervizbe. Típusa: ${d.b.toLowerCase()}.\nAmit meg kellene nézni: ${$$('#list input').map((c,i)=>c.checked?P[i][0].toLowerCase().replace('átvizsgálás','általános átvizsgálás'):'').filter(Boolean).join(', ')||'általános átvizsgálás'}.${d.m?`\nMegjegyzés: ${d.m}`:''}\n\nMikor hozhatom Harkára?\n\n${d.nev||'…'}`});
$('#list').addEventListener('change',ping);
