import {$,hoursTable,liveStatus,composer,maps} from '../_kit/kit.js';
const d=['9:00-12:00','13:00-16:00'],H={2:d,3:d,4:d,5:d,6:['10:00-14:00']};hoursTable($('#hours'),H);liveStatus(H);$('#map').href=maps('Kricsik Órásműhely, Sopron, Várkerület 25');
composer($('#form'),{email:'kricsik@gmail.com',compose:d=>`Jó napot kívánok!\n\nEgy órát szeretnék megnézetni. Típusa: ${d.tipus.toLowerCase()}${d.marka?`, márkája: ${d.marka}`:''}.\nA probléma: ${d.baj.toLowerCase()}.\n\nMikor vihetem be a Várkerület 25-be?\n\nKöszönettel:\n${d.nev||'…'}`});
