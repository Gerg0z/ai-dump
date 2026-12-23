// Everything below the 3D ride: price list, week, menu, dart game, booking form.
// Change the bar's details here.
{
const $ = id => document.getElementById(id);
const CUR = '€';
const GAMES = {
  darts: { name: 'Darts', price: 14, per: 'per board, per hour', text: 'Up to eight players on a board. 501, cricket, killer and round the clock are built into the scorer.', max: 8, unit: 'board' },
  pool: { name: 'Pool', price: 12, per: 'per table, per hour', text: 'Up to four players on a table. Eight-ball or nine-ball, with cues and chalk included.', max: 4, unit: 'table' },
  golf: { name: 'Mini golf', price: 9, per: 'per player, per round', text: 'Nine holes with putters in three sizes. Groups of up to six go round together.' },
};
const WEEK = [ // Sunday first, like Date.getDay()
  ['Sunday', 'Family golf', 'Under-12s putt free with a paying adult until 17:00'],
  ['Monday', 'Half-price tables', 'All pool tables are €6 an hour'],
  ['Tuesday', 'Darts league', 'Teams of four, first throw at 19:00'],
  ['Wednesday', 'Match night', 'Football on every screen from 20:00'],
  ['Thursday', 'Eight-ball knockout', '€5 entry, 16 players, starts at 19:30'],
  ['Friday', 'Late golf', 'Lights down, music up, last tee at 00:30'],
  ['Saturday', 'Big screen Saturday', 'Doors at 12:00, live sport all day'],
];
const MENU = {
  Food: [['Depot burger', 'Two patties, pickles, burger sauce', 13], ['Wings', 'Ten, hot or honey mustard', 11], ['Loaded fries', 'Cheese, jalapeños, spring onion', 8], ['Fried halloumi roll', 'Chilli jam, slaw', 11]],
  Drinks: [['House lager', 'Half litre', 5], ['Pale ale', 'Half litre', 6], ['Pitcher', '1.8 litres of lager', 17], ['Alcohol-free beer', 'Bottle', 4]],
};
$('prices').innerHTML = Object.values(GAMES).map(g => `<div><h3>${g.name}</h3><p>${g.text}</p><div class="price">${CUR}${g.price}<small>${g.per}</small></div></div>`).join('');
const now = new Date();
$('days').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<li${d === now.getDay() ? ' class="now"' : ''}><span>${d === now.getDay() ? 'Today' : WEEK[d][0]}</span><b>${WEEK[d][1]}</b><span>${WEEK[d][2]}</span></li>`).join('');
$('menus').innerHTML = Object.entries(MENU).map(([h, l]) => `<div><h3>${h}</h3><ul>${l.map(([n, t, p]) => `<li><span>${n}<small>${t}</small></span><b>${CUR}${p}</b></li>`).join('')}</ul></div>`).join('');

// ---- dart game (real board measurements, in mm)
const N = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const pt = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
const arc = (r0, r1, i, c) => { const a = (i - .5) * Math.PI / 10, b = a + Math.PI / 10; return `<path fill="${c}" d="M${pt(r0, a)}L${pt(r1, a)}A${r1} ${r1} 0 0 1 ${pt(r1, b)}L${pt(r0, b)}A${r0} ${r0} 0 0 0 ${pt(r0, a)}"/>`; };
let s = '<circle r="228" fill="#1d1416"/><g stroke="#cfc6b8" stroke-width="1">';
N.forEach((n, i) => { const o = i % 2, a = o ? '#f3e2bf' : '#1d1416', b = o ? '#1e8a4c' : '#d62b25'; s += arc(16, 99, i, a) + arc(99, 107, i, b) + arc(107, 162, i, a) + arc(162, 170, i, b); });
s += '<circle r="16" fill="#1e8a4c"/><circle r="6.4" fill="#d62b25"/></g><g fill="#fff6ea" font-family="Instrument,sans-serif" font-weight="700" font-size="25" text-anchor="middle">';
N.forEach((n, i) => { const a = i * Math.PI / 10; s += `<text x="${199 * Math.sin(a)}" y="${-199 * Math.cos(a) + 9}">${n}</text>`; });
$('board').innerHTML = s + '</g><g id="hits"></g><g id="aim" fill="none" stroke="#fff" stroke-width="5"><circle r="15" stroke="#2a0a10" stroke-width="9"/><circle r="15"/><path d="M-28 0h14M14 0h14M0-28v14M0 14v14"/></g>';
const hit = (x, y) => {
  const r = Math.hypot(x, y), n = N[Math.round((Math.atan2(x, -y) * 10 / Math.PI + 20)) % 20];
  return r < 6.4 ? [50, 'Bull'] : r < 16 ? [25, '25'] : r > 170 ? [0, 'Miss'] : r > 162 ? [2 * n, 'D' + n] : r > 99 && r < 107 ? [3 * n, 'T' + n] : [n, '' + n];
};
let darts = [], best = 0, t0 = performance.now(), ax = 0, ay = 0, visible = false;
try { best = +localStorage.getItem('sinkers-best') || 0; } catch {}
const showBest = () => { if (best) $('best').textContent = 'Best: ' + best; };
showBest();
const sway = t => { t = (t - t0) / 1000; ax = 78 * Math.sin(t * 1.9) + 34 * Math.sin(t * 3.1 + 1); ay = -62 + 74 * Math.sin(t * 2.3 + 2) + 30 * Math.cos(t * 3.7); $('aim').setAttribute('transform', `translate(${ax.toFixed(1)} ${ay.toFixed(1)})`); };
const loop = t => { if (!visible) return; if (darts.length < 3) sway(t); requestAnimationFrame(loop); };
const seen = new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !visible) { visible = true; requestAnimationFrame(loop); } visible = v; });
seen.observe($('board'));
const throwDart = () => {
  if (darts.length === 3) { darts = []; $('hits').innerHTML = ''; $('aim').style.display = ''; }
  else {
    darts.push(hit(ax, ay));
    $('hits').innerHTML += `<g transform="translate(${ax} ${ay})"><path d="M0 0L9 12" stroke="#2a0a10" stroke-width="5"/><path d="M9 12l4 20 7-7 9 0z" fill="#f7b718" stroke="#2a0a10" stroke-width="2"/><circle r="3" fill="#fff"/></g>`;
  }
  const sum = darts.reduce((a, d) => a + d[0], 0);
  $('score').textContent = sum;
  [...$('throws').children].forEach((li, i) => li.textContent = darts[i] ? darts[i][1] : '–');
  const end = darts.length === 3;
  $('throw').textContent = end ? 'Throw again' : 'Throw';
  if (end) { $('aim').style.display = 'none'; if (sum > best) { best = sum; try { localStorage.setItem('sinkers-best', best); } catch {} } showBest(); }
};
$('throw').onclick = throwDart;
$('board').onpointerdown = throwDart;

// ---- booking
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const OPEN = [[12, 23], [16, 24], [16, 24], [16, 24], [16, 24], [15, 26], [12, 26]];
const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
$('date').min = iso(now); $('date').value = iso(tomorrow);
const day = () => { const [y, m, d] = $('date').value.split('-'); return y ? new Date(y, m - 1, d) : tomorrow; };
const game = () => document.querySelector('[name=game]:checked').value;
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const refresh = () => {
  const g = GAMES[game()], golf = !g.max, d = day().getDay(), h = golf ? 1 : +$('hours').value, p = Math.min(24, Math.max(1, +$('people').value || 1));
  $('hours').disabled = golf;
  const [o, c] = OPEN[d], keep = $('time').value, list = [];
  for (let t = o; t <= c - h; t += .5) list.push(`${String(Math.floor(t) % 24).padStart(2, '0')}:${t % 1 ? '30' : '00'}`);
  $('time').innerHTML = list.map(t => `<option>${t}</option>`).join('');
  $('time').value = list.includes(keep) ? keep : list.includes('19:00') ? '19:00' : list[0];
  const units = golf ? 0 : Math.ceil(p / g.max), rate = game() === 'pool' && d === 1 ? g.price / 2 : g.price;
  $('what').textContent = golf ? `${plural(p, 'player')}, one round` : `${plural(units, g.unit)} for ${plural(h, 'hour')}`;
  $('sum').textContent = CUR + (golf ? p * rate : units * h * rate);
};
$('form').addEventListener('input', () => { $('done').textContent = ''; refresh(); });
$('form').addEventListener('change', refresh);
refresh();
$('form').addEventListener('submit', e => {
  e.preventDefault();
  $('done').textContent = `${GAMES[game()].name} for ${$('who').value.trim()}, ${day().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${$('time').value}. This is a sample site, so nothing was sent.`;
});
}
