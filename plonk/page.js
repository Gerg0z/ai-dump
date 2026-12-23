// Scorecard, drinks list, venue details and booking form. Content comes from config.js.
{
const $ = id => document.getElementById(id), P = window.PLONK;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
document.querySelectorAll('.pc').forEach(e => e.textContent = P.discount);
document.querySelectorAll('.ph-time').forEach(e => e.textContent = P.plonkHour.time);
document.documentElement.classList.add('athero');

// ---- scorecard
const card = load('plonk-card') || { names: ['P1', 'P2', 'P3', 'P4'], s: P.holes.map(() => ['', '', '', '']) };
$('holes').tHead.innerHTML = `<tr><th class="h" scope="col">Hole</th><th class="n" scope="col">Name</th><th scope="col">Par</th>${card.names.map((n, i) => `<th scope="col"><input id="p${i}" maxlength="8" aria-label="Player ${i + 1} name" value="${esc(n)}"></th>`).join('')}</tr>`;
$('holes').tBodies[0].innerHTML = P.holes.map(([n, par], h) => `<tr><td class="h">${String(h + 1).padStart(2, '0')}</td><th class="n" scope="row">${esc(n)}</th><td>${par}</td>${[0, 1, 2, 3].map(i => `<td><input id="h${h}p${i}" inputmode="numeric" maxlength="2" aria-label="${esc(n)}, player ${i + 1}" value="${esc(card.s[h]?.[i] ?? '')}"></td>`).join('')}</tr>`).join('');
$('holes').tFoot.innerHTML = `<tr><td class="h"></td><th class="n" scope="row">Total</th><td>${P.holes.reduce((a, h) => a + h[1], 0)}</td>${[0, 1, 2, 3].map(i => `<td id="sum${i}"></td>`).join('')}</tr>`;
const tally = () => {
  const sums = [0, 1, 2, 3].map(i => { let t = 0, n = 0; P.holes.forEach(([, par], h) => { const e = $(`h${h}p${i}`), v = +e.value; e.classList.toggle('under', !!v && v < par); if (v) { t += v; n++; } card.s[h] ??= []; card.s[h][i] = e.value; }); card.names[i] = $('p' + i).value; return { t, n, i }; });
  const on = sums.filter(s => s.n), full = on.length > 0 && on.every(s => s.n === P.holes.length), low = Math.min(...on.map(s => s.t));
  sums.forEach(s => { $('sum' + s.i).textContent = s.n ? s.t : ''; $('sum' + s.i).classList.toggle('best', full && s.t === low); });
  const win = on.filter(s => s.t === low).map(s => card.names[s.i] || 'P' + (s.i + 1));
  $('lead').textContent = full && on.length > 1 ? (win.length > 1 ? `${win.join(' and ')} tie on ${low}. Settle it at the bar.` : `${win[0]} wins on ${low}. Losers buy the drinks.`) : 'Then the 19th hole: the bar.';
};
$('holes').addEventListener('input', e => { if (/^h/.test(e.target.id)) e.target.value = e.target.value.replace(/\D/g, ''); tally(); save('plonk-card', card); });
$('wipe').onclick = () => { document.querySelectorAll('#holes tbody input').forEach(e => e.value = ''); tally(); save('plonk-card', card); };
tally();

// ---- drinks
const ph = P.plonkHour, item = ([n, d, p]) => `<li><b>${esc(n)}</b><span>${p ? esc(p) + ' Ft' : ''}</span>${d ? `<i>${esc(d)}</i>` : ''}</li>`;
$('menu').innerHTML = Object.entries(P.drinks).map(([h, l]) => `<section><h3>${esc(h)}</h3><ul>${l.map(item).join('')}</ul></section>`).join('').replace('</section>', `</section><div class="hour"><b>Plonk Hour</b>${[ph.time, ph.days, ph.offer].filter(Boolean).map(esc).join(' · ')}</div>`);

// ---- venue
$('where').innerHTML = [['Where', [P.address, 'Sopron'].filter(Boolean).map(esc).join(', ')], P.phone && ['Call', esc(P.phone)], P.hours.length && ['Open', P.hours.map(h => h.map(esc).join(' ')).join('<br>')]].filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
if (P.address) $('addr').textContent = P.address + ', Sopron';

// ---- booking
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const now = new Date();
$('date').min = iso(now); $('date').value = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
const showOffer = () => {
  const c = $('offer').value.trim().toUpperCase(), mine = load('plonk-win')?.code;
  $('off').hidden = !c; $('off').textContent = c && c === mine ? `${P.discount}% off. You beat the Ball fair and square.` : 'We’ll check this code when we confirm your booking.';
};
window.plonkWin = code => { save('plonk-win', { code }); $('offer').value = code; showOffer(); };  // called by game.js
if (load('plonk-win')?.code) $('offer').value = load('plonk-win').code;
$('offer').addEventListener('input', showOffer);
showOffer();
const picks = [...document.querySelectorAll('.pick input')];
$('form').addEventListener('input', () => { $('done').textContent = ''; picks[0].setCustomValidity(''); });
document.querySelector('#form [type=submit]').onclick = () => picks[0].setCustomValidity(picks.some(p => p.checked) ? '' : 'Pick at least one thing to play.');
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const g = picks.filter(p => p.checked).map(p => p.value), [y, m, d] = $('date').value.split('-');
  const list = g.length > 1 ? g.slice(0, -1).join(', ') + ' and ' + g.at(-1) : g[0], n = +$('people').value;
  $('done').textContent = `${$('who').value.trim()}, ${n} ${n > 1 ? 'people' : 'person'} for ${list}, ${new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${$('time').value}. Online booking isn’t connected yet, so this hasn’t been sent.`;
});
}
