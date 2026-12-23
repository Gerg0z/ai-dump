// Fills in the holes, drinks and venue details from config.js, and runs the booking form.
{
const $ = id => document.getElementById(id), P = window.PLONK, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
$('list').innerHTML = P.holes.map(([n, par, what], i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><b>${esc(n)}</b><span>${esc(what)}</span><span>Par ${par}</span></li>`).join('');
const ph = P.plonkHour;
$('menu').innerHTML = Object.entries(P.drinks).map(([h, l]) => `<section><h3>${esc(h)}</h3><ul>${l.map(([n, d, p]) => `<li><b>${esc(n)}</b><span>${p ? esc(p) + ' Ft' : ''}</span>${d ? `<i>${esc(d)}</i>` : ''}</li>`).join('')}</ul></section>`).join('') + `<p class="hour">Plonk Hour: ${[ph.time, ph.days, ph.offer].filter(Boolean).map(esc).join(', ')}</p>`;
$('where').innerHTML = [['Where', [P.address, 'Sopron, Hungary'].filter(Boolean).map(esc).join(', ')], P.phone && ['Call', esc(P.phone)], P.hours.length && ['Open', P.hours.map(h => h.map(esc).join(' ')).join('<br>')]].filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
if (P.address) $('addr').textContent = `Social club, ${P.address}, Sopron`;

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, now = new Date();
$('date').min = iso(now); $('date').value = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
const picks = [...document.querySelectorAll('.pick input')];
$('form').addEventListener('input', () => { $('done').textContent = ''; picks[0].setCustomValidity(''); });
document.querySelector('#form [type=submit]').onclick = () => picks[0].setCustomValidity(picks.some(p => p.checked) ? '' : 'Pick at least one thing to play.');
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const g = picks.filter(p => p.checked).map(p => p.value), [y, m, d] = $('date').value.split('-'), n = +$('people').value;
  $('done').textContent = `${$('who').value.trim()}, ${n} ${n > 1 ? 'people' : 'person'} for ${g.length > 1 ? g.slice(0, -1).join(', ') + ' and ' + g.at(-1) : g[0]}, ${new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${$('time').value}. Online booking isn’t connected yet, so this hasn’t been sent.`;
});
}
