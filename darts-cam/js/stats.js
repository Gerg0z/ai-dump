/* Darts cam — statistics and the computer opponent.
   Every finished turn is one record in G.log:
   {p: player index, d: [[n, m, x, y]…]} (x, y in mm from the bullseye, only for camera darts)
   and for X01 also {s: score before, r: points taken, c: darts counted, w: leg won, b: bust}. */

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const oneDart = left => left === 50 || (left <= 40 && left > 1 && left % 2 === 0);

const sideOf = (g, i) => g.team ? g.team[i] : i;   // in a team game "over" is the team that won
// cricket: [marks that counted, turns] of every player, by playing the game again
function cricketMarks(g) {
  let p = MODES.cricket.init({}, [...new Set(g.names.map((_, i) => sideOf(g, i)))]).p;
  const out = g.names.map(() => [0, 0]);
  for (const v of g.log || []) {
    const s = sideOf(g, v.p); out[v.p][1]++;
    for (const [n, m] of v.d) {
      const q = cricketRun({st:{p}, cur:s}, [{n, m}]).ps;
      if (n) out[v.p][0] += (q[s].marks[n] || 0) - (p[s].marks[n] || 0) + (q[s].pts - p[s].pts) / n;
      p = q;
    }
  }
  return out;
}
const perRound = (m, r) => r ? (m / r).toFixed(1) : '–';
// everything about one player over a list of games ({mode, names, bot, start, dout, over, log, t})
function playerStats(name, list) {
  const S = {games:0, wins:0, versus:0, x01:0, pts:0, darts:0, f9p:0, f9d:0, att:0, hit:0, hi:0, legs:0, t180:0, t140:0, t100:0,
    top:0, dbl:{}, seg:{}, xy:[], thrown:0, trend:[], cr:0, cm:0, ct:0};
  for (const g of list) {
    const me = g.names.findIndex((n, i) => i !== g.bot && sameName(n, name));
    if (me < 0 || !(g.log || []).some(v => v.p === me)) continue;
    S.games++;
    if (g.names.length > 1 && g.over != null) { S.versus++; if (g.over === sideOf(g, me)) S.wins++; }
    if (g.mode === 'cricket') { const [m, t] = cricketMarks(g)[me]; S.cr++; S.cm += m; S.ct += t; }
    let vis = 0, gp = 0, gd = 0;
    for (const v of g.log) {
      if (v.p === me) {
        for (const [n, m, x, y] of v.d) {
          const k = lab(n, m);
          S.seg[k] = (S.seg[k] || 0) + 1; S.thrown++;
          if (x != null) S.xy.push([x, y]);
        }
        if (v.s == null && v.d.length === 3 && v.d.every(d => d[0] === 20 && d[1] === 3)) S.t180++;
        if (v.s != null) {
          vis++; gp += v.r; gd += v.c;
          if (vis <= 3) { S.f9p += v.r; S.f9d += v.c; }
          if (v.r > S.top) S.top = v.r;
          if (v.r === 180) S.t180++; else if (v.r >= 140) S.t140++; else if (v.r >= 100) S.t100++;
          if (v.w) { S.legs++; S.hi = Math.max(S.hi, v.r); }
          if (g.dout) {
            let left = v.s;
            for (const [n, m] of v.d) {
              if (oneDart(left)) {
                const k = left === 50 ? 'Bull' : 'D' + left / 2, q = S.dbl[k] = S.dbl[k] || {att:0, hit:0};
                S.att++; q.att++;
                if (m === 2 && n * m === left) { S.hit++; q.hit++; }
              }
              left -= n * m;
              if (left < 2) break;
            }
          }
        }
      }
      if (v.w) vis = 0;      // a leg was won, by anyone: the next leg starts
    }
    if (gd) { S.x01++; S.pts += gp; S.darts += gd; S.trend.push({t:g.t, avg:gp / gd * 3}); }
  }
  S.trend.sort((a, b) => a.t - b.t);
  return S;
}
/* One player's numbers in one game, small enough to keep for every game ever played: the full
   games are only kept for a while, but "darts thrown" must never go down. */
const SUMS = ['games', 'wins', 'versus', 'x01', 'pts', 'darts', 'f9p', 'f9d', 'att', 'hit', 'hi', 'legs', 't180', 't140', 't100', 'top', 'thrown', 'cm', 'ct', 'lp', 'ld'];
const TINY = SUMS.slice(0, -2);
const tiny = g => ({t:g.t, n:g.names.map((n, i) => i === g.bot ? '' : n), r:g.names.map((n, i) => {
  if (i === g.bot) return 0;
  const S = playerStats('me', [Object.assign({}, g, {bot:-1, names:g.names.map((_, j) => j === i ? 'me' : '\u0000' + j)})]);
  return (S.ct ? TINY : TINY.slice(0, -2)).map(k => S[k]);   // (the cricket marks came later: totals saved before have no room for them)
})});
// a profile: everything played under any of these names; lp and ld are the last ten X01 games
function profileSums(names, list) {
  const T = {}; SUMS.forEach(k => { T[k] = 0; });
  const is = names.map(n => n.trim().toLowerCase()), last = [];
  for (const g of list.slice().sort((a, b) => a.t - b.t)) {
    let me = -1;
    for (const k of is) { me = g.n.findIndex(n => n && n.trim().toLowerCase() === k); if (me >= 0) break; }
    const r = me < 0 ? null : g.r[me]; if (!r) continue;
    TINY.forEach((k, i) => { T[k] = k === 'hi' || k === 'top' ? Math.max(T[k], r[i]) : T[k] + (r[i] || 0); });
    if (r[5]) last.push(r);
  }
  last.slice(-10).forEach(r => { T.lp += r[4]; T.ld += r[5]; });
  return T;
}
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
function profileHTML(T) {
  const tile = (l, v, sub, c) => `<div class="tile${c ? ' ' + c : ''}"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  return '<div class="tiles">' + tile('Darts thrown', num(T.thrown), `${num(T.games)} game${T.games === 1 ? '' : 's'}`, 'big') + tile('180s', num(T.t180), `${num(T.t140)} × 140+ · ${num(T.t100)} × 100+`, 'big') +
    tile('3-dart average', avg3(T.pts, T.darts), 'all X01 games') + tile('Last 10 games', avg3(T.lp, T.ld), 'X01 average') +
    tile('First 9 average', avg3(T.f9p, T.f9d)) + tile('Checkout', pct(T.hit, T.att), T.hi ? `best finish ${T.hi}` : '') +
    tile('Games won', T.versus ? pct(T.wins, T.versus) : '–', `${num(T.wins)} of ${num(T.versus)}`) + tile('Legs won', num(T.legs)) + (T.ct ? tile('Marks a turn', perRound(T.cm, T.ct), 'Cricket') : '') + '</div>';
}
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';

/* ---------- drawings ---------- */
function boardHeat(S) {
  const max = Math.max(1, ...Object.entries(S.seg).filter(([k]) => k !== 'Miss').map(([, v]) => v));
  const P = (r, a) => { a = a * Math.PI / 180; return (r * Math.sin(a)).toFixed(1) + ' ' + (-r * Math.cos(a)).toFixed(1); };
  const heat = k => { const v = S.seg[k] || 0; return v ? (0.12 + 0.88 * Math.sqrt(v / max)).toFixed(2) : 0; };
  const cell = (k, d) => `<g data-k="${k}"><path d="${d}" fill="#1b1f26"/><path d="${d}" fill="#3d9bff" fill-opacity="${heat(k)}"/></g>`;
  let s = '';
  ORD.forEach((n, i) => {
    const a = i * 18 - 9, b = a + 18;
    const wedge = (r1, r2) => `M${P(r1, a)}L${P(r2, a)}A${r2} ${r2} 0 0 1 ${P(r2, b)}L${P(r1, b)}A${r1} ${r1} 0 0 0 ${P(r1, a)}Z`;
    s += cell(String(n), wedge(16, 98) + wedge(108, 160)) + cell('T' + n, wedge(98, 108)) + cell('D' + n, wedge(160, 170));
    const [x, y] = P(184, i * 18).split(' ');
    s += `<text x="${x}" y="${y}" class="bn">${n}</text>`;
  });
  const disc = (k, r) => `<g data-k="${k}"><circle r="${r}" fill="#1b1f26"/><circle r="${r}" fill="#3d9bff" fill-opacity="${heat(k)}"/></g>`;
  s += disc('25', 16) + disc('Bull', 6.4);
  s += S.xy.slice(-300).filter(([x, y]) => Math.hypot(x, y) < 196).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" class="hitdot"/>`).join('');
  return `<svg viewBox="-198 -198 396 396" id="heat" role="img" aria-label="Where your darts land, darker to brighter blue for more hits">${s}</svg>`;
}
function trendLine(tr) {
  const T = tr.slice(-20), W = 340, H = 130, L = 30, R = 44, top = 14, bot = 112;
  let lo = Math.min(...T.map(p => p.avg)), hi = Math.max(...T.map(p => p.avg));
  lo = Math.max(0, Math.floor((lo - 4) / 10) * 10); hi = Math.ceil((hi + 4) / 10) * 10;
  const X = i => L + (W - L - R) * i / (T.length - 1), Y = v => bot - (bot - top) * (v - lo) / (hi - lo);
  const grid = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.08)"/><text x="${L - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`).join('');
  const last = T[T.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" id="trend" role="img" aria-label="Three-dart average per game, latest ${last.avg.toFixed(1)}">${grid}` +
    `<path d="M${T.map((p, i) => X(i).toFixed(1) + ' ' + Y(p.avg).toFixed(1)).join('L')}" fill="none" stroke="#3d9bff" stroke-width="2" stroke-linejoin="round"/>` +
    T.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.avg)}" r="4" fill="#3d9bff" stroke="#14171c" stroke-width="2"/><rect data-i="${i}" x="${X(i) - (W - L - R) / (T.length - 1) / 2}" y="0" width="${(W - L - R) / (T.length - 1)}" height="${H}" fill="transparent"/>`).join('') +
    `<text x="${W - R + 7}" y="${Y(last.avg) + 4}" class="lastv">${last.avg.toFixed(1)}</text></svg>`;
}
// what the numbers say, in words; only when there are enough darts behind it
const day = t => new Date(t).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'});
const rival = (g, i) => i === g.bot ? BOT_NAME[botLevel(g.lvl) || 4] : g.names[i];
function insights(S, name, list) {
  const out = [], add = (t, x) => out.push(`<li><b>${t}</b><span>${x}</span></li>`), tr = S.trend, mean = a => a.reduce((s, p) => s + p.avg, 0) / a.length;
  if (tr.length >= 8) {
    const now = mean(tr.slice(-5)), before = mean(tr.slice(0, -5)), d = now - before, x = `${now.toFixed(1)} a turn in your last 5 games, ${before.toFixed(1)} before that.`;
    add(d > 1.5 ? 'You are getting better' : d < -1.5 ? 'A bit below your usual' : 'You are steady', x);
  }
  if (tr.length >= 3) { const b = tr.reduce((a, p) => p.avg > a.avg ? p : a); add('Your best game', `Average ${b.avg.toFixed(1)} on ${day(b.t)}.`); }
  const D = Object.entries(S.dbl).filter(([, q]) => q.att >= 6).sort((a, b) => b[1].hit / b[1].att - a[1].hit / a[1].att), best = D[0], weak = D[D.length - 1];
  const say = ([k, q]) => `${k}: ${q.hit} of ${q.att} darts`;
  if (best && best[1].hit) add('Your best double', say(best) + '. Leave it when you can.');
  if (D.length > 1 && weak[1].hit / weak[1].att < best[1].hit / best[1].att) add('Practise this double', say(weak) + '.');
  const bed = n => (S.seg[n] || 0) + (S.seg['D' + n] || 0) + (S.seg['T' + n] || 0), c = bed(20), l = bed(5), r = bed(1);
  if (c >= 30) add('Your treble 20', `${pct(S.seg.T20 || 0, c)} of your darts in the 20 hit the treble.`);
  if (c >= 30 && l + r >= 15 && Math.max(l, r) >= 1.5 * Math.min(l, r)) add(`You miss the 20 to the ${l > r ? 'left' : 'right'}`, `${l} darts in the 5, ${r} in the 1. Aim a touch more to the ${l > r ? 'right' : 'left'}.`);
  const vs = {};
  list.forEach(g => {
    const me = g.names.findIndex((n, i) => i !== g.bot && sameName(n, name));
    if (me < 0 || g.team || g.over == null || g.names.length !== 2) return;
    const n = rival(g, 1 - me), q = vs[n.trim().toLowerCase()] = vs[n.trim().toLowerCase()] || {n, k:0, w:0};
    q.k++; if (g.over === me) q.w++;
  });
  const top = Object.values(vs).sort((a, b) => b.k - a.k)[0];
  if (top && top.k >= 3) add(`You against ${esc(top.n)}`, `Won ${top.w} of ${top.k} games.`);
  return out.length ? `<div class="panel"><h3>Insights</h3><ul class="ins">${out.join('')}</ul></div>` : '';
}
// the games behind the numbers, newest first; a game opens when it is tapped
function matchRows(name, list, title) {
  return list.slice().reverse().map(g => {
    const me = g.names.findIndex((n, i) => i !== g.bot && sameName(n, name)), s = playerStats(name, [g]);
    const res = g.over == null ? 'In progress' : g.names.length < 2 ? 'Finished' : g.over < 0 ? 'Draw' : g.over === sideOf(g, me) ? 'Won' : 'Lost';
    const others = g.names.map((_, i) => i).filter(i => i !== me).map(i => (g.team && g.team[i] === g.team[me] ? 'with ' : 'vs ') + rival(g, i)).join(', ');
    return `<details class="match" data-id="${esc(g.id)}"><summary><span><b>${esc(title(g))}</b><small>${esc(others || 'Alone')}</small><small>${esc(day(g.t))}</small></span><span class="mres ${res === 'Won' ? 'won' : ''}">${res}<small>${s.darts ? 'avg ' + avg3(s.pts, s.darts) : s.cr ? perRound(s.cm, s.ct) + ' marks a turn' : s.thrown + ' darts'}</small></span></summary></details>`;
  });
}
function matchHTML(g) {
  return (g.mode === 'x01' ? gameSummary(g) : hitTable(g)) + '<button type="button" class="mdel">Delete this match</button>';
}
function hitTable(g) {
  const cr = g.mode === 'cricket';
  const most = (i, n) => { const s = playerStats(n, [Object.assign({}, g, {bot:-1, names:g.names.map((_, j) => j === i ? n : '\u0000' + j)})]), t = Object.entries(s.seg).filter(([k]) => k !== 'Miss').sort((a, b) => b[1] - a[1])[0];
    return `<tr><th>${esc(rival(g, i))}</th><td>${s.thrown}</td>${cr ? `<td>${perRound(s.cm, s.ct)}</td>` : ''}<td>${t ? `${t[0]} (${t[1]}×)` : '–'}</td></tr>`; };
  return `<table class="sumtab"><thead><tr><th></th><th>Darts</th>${cr ? '<th>Marks a turn</th>' : ''}<th>Hit most</th></tr></thead><tbody>${g.names.map((n, i) => most(i, n)).join('')}</tbody></table>`;
}
function statsHTML(S, more = '', rows = '') {
  if (!S.games) return '<p class="empty">Nothing here for this period yet. Finish a game and your numbers show up.</p>';
  const tile = (l, v, sub) => `<div class="tile"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  let h = '<div class="tiles">';
  if (S.x01) h += tile('3-dart average', avg3(S.pts, S.darts), `${S.x01} X01 game${S.x01 > 1 ? 's' : ''}`) + tile('First 9 average', avg3(S.f9p, S.f9d)) +
    tile('Checkout', pct(S.hit, S.att), `${S.hit} of ${S.att} darts at a double`) + tile('Best finish', S.hi || '–', `${S.legs} leg${S.legs === 1 ? '' : 's'} won`);
  h += tile('Games won', S.versus ? pct(S.wins, S.versus) : '–', `${S.wins} of ${S.versus}`) + tile('Darts thrown', S.thrown);
  if (S.x01) h += tile('Best turn', S.top) + tile('180 · 140+ · 100+', `${S.t180} · ${S.t140} · ${S.t100}`);
  if (S.cr) h += tile('Marks a turn', perRound(S.cm, S.ct), `${S.cr} Cricket game${S.cr > 1 ? 's' : ''}`);
  h += '</div>' + more;
  if (S.trend.length > 1) h += `<div class="panel"><h3>Average per game</h3>${trendLine(S.trend)}<p class="read" id="trendread">Tap a point to see the game. Oldest on the left.</p></div>`;
  h += `<div class="panel"><h3>Where your darts land</h3>${boardHeat(S)}<p class="read" id="heatread">Brighter means more hits${S.xy.length ? '; the dots are darts seen by the camera' : ''}. Tap a bed for its count.</p></div>`;
  const D = Object.entries(S.dbl).sort((a, b) => b[1].att - a[1].att);
  if (D.length) h += `<div class="panel"><h3>Your doubles</h3><table class="dtab"><thead><tr><th>Double</th><th>Hit</th><th>Darts</th><th>Rate</th><th></th></tr></thead><tbody>` +
    D.map(([k, q]) => `<tr><th>${k}</th><td>${q.hit}</td><td>${q.att}</td><td>${pct(q.hit, q.att)}</td><td class="bar1"><i style="width:${q.hit / q.att * 100}%"></i></td></tr>`).join('') + '</tbody></table></div>';
  return h + rows;
}
// the table shown when a game ends
function gameSummary(g) {
  const ss = g.names.map((n, i) => playerStats(n, [Object.assign({}, g, {bot:-1, names:g.names.map((x, j) => j === i ? n : '\u0000' + j)})]));
  if (g.names.length > 3) return `<div class="sumw"><table class="sumtab"><thead><tr><th></th><th>Average</th><th>First 9</th><th>Finish</th><th>Best turn</th></tr></thead><tbody>` +
    ss.map((s, i) => [s, i]).sort((a, b) => (sideOf(g, b[1]) === g.over) - (sideOf(g, a[1]) === g.over) || b[0].pts / (b[0].darts || 1) - a[0].pts / (a[0].darts || 1))
      .map(([s, i]) => `<tr><th>${esc(i === g.bot ? BOT_NAME[botLevel(g.lvl) || 4] : g.names[i])}</th><td>${avg3(s.pts, s.darts)}</td><td>${avg3(s.f9p, s.f9d)}</td><td>${s.hi || '–'}</td><td>${s.top}</td></tr>`).join('') + '</tbody></table></div>';
  const row = (l, f) => `<tr><th>${l}</th>${ss.map(s => `<td>${f(s)}</td>`).join('')}</tr>`;
  return `<table class="sumtab"><thead><tr><th></th>${g.names.map((n, i) => `<th>${esc(i === g.bot ? BOT_NAME[botLevel(g.lvl) || 4] : n)}</th>`).join('')}</tr></thead><tbody>` +
    row('Average', s => avg3(s.pts, s.darts)) + row('First 9', s => avg3(s.f9p, s.f9d)) + row('Checkout', s => s.att ? `${s.hit}/${s.att}` : '–') +
    row('Best finish', s => s.hi || '–') + row('Best turn', s => s.top) + row('100+', s => s.t100 + s.t140 + s.t180) + '</tbody></table>';
}

/* ---------- the computer opponent ---------- */
// how far its darts stray (mm, standard deviation) from where it aims
// ten levels; the average is what each one scores a turn over many games of 501
const BOTS = {1:37.5, 2:28.8, 3:22.9, 4:18.3, 5:15.6, 6:13.2, 7:11.4, 8:9.6, 9:7.9, 10:6.6};
// every level has its own character
const BOT_NAME = {1:'Eggbert', 2:'Whirly', 3:'Rookie', 4:'The Prof', 5:'Dash', 6:'Old Ned', 7:'Smooth', 8:'Spike', 9:'Hoot-9000', 10:'King Hoot'};
const BOT_AVG = {1:20, 2:27, 3:35, 4:43, 5:51, 6:60, 7:69, 8:78, 9:88, 10:98};
// the four levels there used to be, for saved games and settings
const botLevel = l => ({easy:'2', medium:'4', hard:'6', pro:'8'})[l] || (BOTS[l] ? String(l) : '');
// form: {scored, darts} so far in the leg and turn: points so far this turn. A real player of
// a level has better and worse turns, but doesn't score like a pro all night: when it runs
// ahead of its average its aim loosens, when it falls behind it tightens.
function botDart(left, k, dout, level, rnd = Math.random, form = null) {
  const lv = botLevel(level) || '4', goal = BOT_AVG[lv];
  let sd = BOTS[lv];
  if (form && form.darts >= 3) sd *= Math.min(1.9, Math.max(0.72, Math.pow(form.scored / form.darts * 3 / goal, 0.9)));
  const cap = Math.max(45, goal * 1.9 + 15);
  const a = aimPlan(left, k, dout)[0], l = a ? a.l : left > 60 ? 'T20' : '1';
  let x = 0, y = 0;
  if (l !== 'Bull' && l !== '25') {
    const n = +l.replace(/\D/g, ''), r = l[0] === 'T' ? 103 : l[0] === 'D' ? 166 : 134, t = ORD.indexOf(n) * Math.PI / 10;
    x = r * Math.sin(t); y = -r * Math.cos(t);
  } else if (l === '25') x = 11;
  const g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()) * sd;
  let d = scoreAt(x + g(), y + g());
  // a big turn far above its level is luck: now and then, not every other turn
  if (form && form.turn + d[0] * d[1] > cap && left > 60 && rnd() < 0.85) for (let i = 0; i < 6 && form.turn + d[0] * d[1] > cap; i++) d = scoreAt(x + g(), y + g());
  return d;
}
