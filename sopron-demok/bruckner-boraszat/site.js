import {$,hoursTable,liveStatus,composer,maps} from '../_kit/kit.js';
const H={3:['15:00-21:00'],4:['15:00-21:00'],5:['15:00-22:00'],6:['15:00-22:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps('Bruckner Borászat, Sopron, Kossuth Lajos utca 6');
composer($('#form'),{email:'bruckner.boraszat@gmail.com',compose:d=>`Jó napot kívánok!\n\nAsztalt szeretnék foglalni ${d.fo||'…'} főre, ${d.nap} ${d.ora} órára.\n\nKérem, írják meg, hogy van-e szabad hely.\n\nKöszönettel:\n${d.nev||'…'}`});
