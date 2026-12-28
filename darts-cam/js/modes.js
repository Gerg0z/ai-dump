/* Darts cam — game modes.
   Each mode keeps its own state in G.st. The app owns whose turn it is (G.cur),
   the round number (G.round) and the darts of the current turn (G.turn).
   preview(G, darts) is pure: it says what the turn so far would do.
   commit(G, darts) applies a finished turn and may return {winner}, {leg} or {say}. */

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sumV = ds => ds.reduce((a, d) => a + d.v, 0);
const avg3 = (pts, n) => n ? (pts / n * 3).toFixed(1) : '–';

function x01Eval(start, dout, darts) {
  let s = start;
  for (let i = 0; i < darts.length; i++) {
    const d = darts[i], ns = s - d.v;
    if (ns < 0 || (dout && ns === 1) || (ns === 0 && dout && d.m !== 2)) return {left:start, bust:true, at:i, done:true};
    if (ns === 0) return {left:0, win:true, at:i, done:true};
    s = ns;
  }
  return {left:s, done:darts.length >= 3};
}

/* best checkout route */
const SET = [], DBL = [];
{
  let r = 0;
  for (let n = 20; n >= 10; n--) SET.push({l:'T'+n, v:3*n, r:r++});
  for (let n = 20; n >= 1; n--) SET.push({l:String(n), v:n, r:r++});
  SET.push({l:'25', v:25, r:r++}, {l:'Bull', v:50, r:r++});
  for (let n = 9; n >= 1; n--) SET.push({l:'T'+n, v:3*n, r:r++});
  for (let n = 20; n >= 1; n--) SET.push({l:'D'+n, v:2*n, r:r++});
  [20,16,8,18,12,10,4,6,14,2,19,17,15,13,11,9,7,5,3,1].forEach((n, i) => DBL.push({l:'D'+n, v:2*n, r:i}));
  DBL.splice(10, 0, {l:'Bull', v:50, r:9.5});
}
const coMemo = {};
// (dout: the last dart has to be a double; without it any dart may finish)
function checkout(s, k, dout = true) {
  const key = s + '_' + k + dout, last = dout ? DBL : SET, w = dout ? 2 : 0.5;
  if (key in coMemo) return coMemo[key];
  let best = null, bs = 1e9;
  const tryc = (sc, list) => { if (sc < bs) { bs = sc; best = list.map(d => d.l); } };
  for (let c = 1; c <= k && !best; c++) for (const d of last) {
    const rest = s - d.v;
    if (c === 1 && rest === 0) tryc(d.r*w, [d]);
    if (c === 2) for (const a of SET) if (a.v === rest) tryc(a.r + d.r*w, [a, d]);
    if (c === 3) for (const a of SET) { const r2 = rest - a.v; if (r2 <= 0) continue; for (const b of SET) if (b.v === r2) tryc(a.r + b.r + d.r*w, [a, b, d]); }
  }
  return coMemo[key] = best;
}
const topOut = dout => dout ? 170 : 180;
function coHint(left, dartsLeft, dout = true) {
  if (left > topOut(dout) || dartsLeft < 1) return '';
  const c = checkout(left, dartsLeft, dout);
  return c ? 'Checkout: ' + c.join(' · ') : `No finish from ${left} with ${dartsLeft} dart${dartsLeft > 1 ? 's' : ''}`;
}

// what to aim at with the darts still in hand: the checkout if there is one, else a dart
// that leaves a finish for the darts after it, else treble 20 to score
const VAL = l => l === 'Bull' ? 50 : l === '25' ? 25 : l[0] === 'T' ? 3 * +l.slice(1) : l[0] === 'D' ? 2 * +l.slice(1) : +l;
function aimPlan(left, k, dout) {
  if (k < 1 || left < (dout ? 2 : 1)) return [];
  let c = left <= topOut(dout) ? checkout(left, k, dout) : null;
  if (!c && k > 1 && left <= 230) {
    const d = SET.find(d => left - d.v >= (dout ? 2 : 1) && checkout(left - d.v, k - 1, dout));
    if (d) c = [d.l, ...checkout(left - d.v, k - 1, dout)];
  }
  // no finish this turn: score big, or set up a good double for the next one
  if (!c && left > 100) c = ['T20'];
  if (!c) {
    const good = [32, 40, 16, 36, 24, 20, 8, 28, 12, 38, 34, 30, 26, 22, 18, 14, 10, 6, 4, 2];
    let bestD = null, bi = 99;
    for (const d of SET) { const gi = good.indexOf(left - d.v); if (gi >= 0 && gi < bi) { bi = gi; bestD = d; } }
    c = bestD ? [bestD.l] : left - 60 >= 2 ? ['T20'] : [];
  }
  let r = left;
  return c.map(l => ({l, rest:(r -= VAL(l))}));
}

// checkout route under a player's score, when it can be finished in three darts
const route = (left, dout) => { const c = left <= topOut(dout) && left > 0 ? checkout(left, 3, dout) : null; return c ? `<span class="route">${c.map(x => `<i>${x}</i>`).join('')}</span>` : ''; };
// one player card: colour avatar, name and details, big score on the right
const PCOL = ['#dc2f40', '#1f6fd6', '#0d8052', '#b06400', '#a83fc4', '#0b7a8c', '#c22f7d', '#5a7013', '#8a5a2b', '#6a5be0', '#56657d', '#c2441a'];
const MAXP = 12;
// a player's own picture, if there is one (set by the app)
let faceOf = () => '';
const letter = n => { const p = faceOf(n); return p ? `<img src="${p}" alt="">` : esc((n || '?').trim().charAt(0).toUpperCase() || '?'); };
const card = (G, i, big, sub, tag) =>
  `<div class="pc${i === G.cur && G.over == null ? ' on' : ''}" style="--pc:${PCOL[i % PCOL.length]};--o:${(i - G.cur + G.names.length) % G.names.length}">${i === G.bot ? `<div class="av bot"><img src="art/l${botLevel(G.lvl) || 4}.webp" alt=""></div>` : `<div class="av">${letter(G.names[i])}</div>`}` +
  `<div><div class="nm">${esc(i === G.bot ? BOT_NAME[botLevel(G.lvl) || 4] : G.names[i])}${tag ? `<span>${tag}</span>` : ''}</div><div class="st">${sub}</div></div><div class="sc">${big}</div></div>`;

// index of the highest score, or -1 for a tie
function best(arr) {
  const m = Math.max(...arr);
  return arr.filter(v => v === m).length > 1 ? -1 : arr.indexOf(m);
}

const CN = [20,19,18,17,16,15,25];
function cricketRun(G, darts) {
  const ps = JSON.parse(JSON.stringify(G.st.p)), me = ps[G.cur];
  let win = false, at = -1;
  darts.forEach((d, i) => {
    if (win || !CN.includes(d.n) || !d.m) return;
    for (let k = 0; k < d.m; k++) {
      if (me.marks[d.n] < 3) me.marks[d.n]++;
      else if (ps.some((q, j) => j !== G.cur && q.marks[d.n] < 3)) me.pts += d.n;
    }
    if (CN.every(n => me.marks[n] >= 3) && ps.every((q, j) => j === G.cur || me.pts >= q.pts)) { win = true; at = i; }
  });
  return {ps, win, at, done:win || darts.length >= 3};
}

const HT = [15, 16, 'D', 17, 18, 'T', 19, 20, 'B'];
const hName = t => t === 'D' ? 'any double' : t === 'T' ? 'any treble' : t === 'B' ? 'the bull' : String(t);
const hHit = (t, d) => t === 'D' ? d.m === 2 : t === 'T' ? d.m === 3 : t === 'B' ? d.n === 25 : d.n === t;

const FIN = {low:[2, 60], mid:[61, 100], high:[101, 170], all:[2, 170]};
function rndFinish(range) {
  const [a, b] = FIN[range] || FIN.mid;
  for (;;) { const s = a + Math.floor(Math.random() * (b - a + 1)); if (checkout(s, 3)) return s; }
}

/* X01 matches: first to / best of any number of legs or sets; a set goes to the first with
   three legs. Older saved games only know "legs to win". */
const SETLEGS = 3, MAXN = 999;
const matchN = v => Math.max(1, Math.min(MAXN, Math.floor(+v) || 1));
const matchOf = s => s.n ? s : {n:s.legsTo || 1, by:'legs', first:'first'};
const matchText = o => { const n = matchN(o.n || o.legs), u = o.by === 'sets' ? 'set' : 'leg'; return `${o.first === 'best' ? 'Best of' : 'First to'} ${n} ${u}${n > 1 ? 's' : ''}`; };
// the match after a leg: the winner's number, -1 for a draw, null when it goes on. A "best of"
// ends as soon as nobody can catch the leader any more, or when all of it is played
function matchWinner(won, m) {
  const top = Math.max(...won), i = won.indexOf(top);
  if (m.first !== 'best') return top >= m.n ? i : null;
  const left = m.n - won.reduce((a, b) => a + b, 0), second = Math.max(0, ...won.filter((_, j) => j !== i));
  if (top - second > left) return i;
  return left <= 0 ? (won.filter(v => v === top).length > 1 ? -1 : i) : null;
}

/* Throwing for the bull: one dart each, the closest starts the game. While it goes on the game
   has G.bull = {q: who throws, in order, i: whose go it is, mm: {player: distance}}. */
const bullMm = d => !d ? 200 : d.mm != null && d.x != null ? d.mm : d.n === 25 ? (d.m === 2 ? 3 : 11) : !d.m ? 200 : d.m === 3 ? 103 : d.m === 2 ? 166 : 60;
const bullZone = mm => mm <= RAD.bull ? 0 : mm <= RAD.obull ? 1 : 2;
// the closest, or everyone who is level with the closest (the camera can't split 2 mm)
function bullBest(q, mm) {
  const c = q.slice().sort((a, b) => mm[a] - mm[b])[0];
  return q.filter(p => p === c || (bullZone(mm[p]) === bullZone(mm[c]) && mm[p] - mm[c] < 2) || (mm[p] >= 200 && mm[c] >= 200));
}
const BULLOFF = {
  preview: (G, d) => ({done:d.length > 0}),
  board(G, pv) {
    const b = G.bull, mm = Object.assign({}, b.mm); if (pv.done && b.q[b.i] === G.cur) mm[G.cur] = bullMm(G.turn[0]);
    const seen = b.q.filter(p => mm[p] != null), top = seen.length ? bullBest(seen, mm) : [];
    return G.names.map((n, i) => {
      const v = mm[i], out = !b.q.includes(i);
      return card(G, i, v == null ? '–' : v >= 200 ? 'Miss' : v < 10 ? v.toFixed(1) : Math.round(v),
        out ? 'Not closest' : v == null ? 'One dart at the bull' : v >= 200 ? 'Off the board' : 'mm from the middle', top.includes(i) ? 'Closest' : '');
    }).join('');
  },
};

const MODES = {
  x01: {
    name:'X01', group:'main', min:1, max:MAXP, bot:true,
    desc:'301, 501 or 701. Count down to exactly zero.',
    opts:[
      {id:'start', label:'Start score', ch:[['301','301'],['501','501'],['701','701']], def:'501'},
      {id:'out', label:'Finish', ch:[['double','On a double'],['single','Any dart']], def:'double'},
      {id:'first', label:'Match', ch:[['first','First to'],['best','Best of']], def:'first', match:true},
      {id:'n', label:'How many', num:true, def:'1', match:true},
      {id:'by', label:'Legs or sets', ch:[['legs','Legs'],['sets','Sets']], def:'legs', match:true},
    ],
    title: G => String(G.st.start),
    init: (o, names) => ({start:+o.start, dout:o.out === 'double', n:matchN(o.n || o.legs), by:o.by === 'sets' ? 'sets' : 'legs', first:o.first === 'best' ? 'best' : 'first', ss:0, p:names.map(() => ({score:+o.start, legs:0, sets:0, thrown:0, pts:0, last:null}))}),
    preview: (G, d) => x01Eval(G.st.p[G.cur].score, G.st.dout, d),
    commit(G, d) {
      const s = G.st, p = s.p[G.cur], e = x01Eval(p.score, s.dout, d), t = sumV(d);
      p.thrown += e.win ? e.at + 1 : Math.max(3, d.length);
      if (!e.bust) { p.pts += p.score - e.left; p.score = e.left; }
      p.last = e.bust ? 'bust' : String(t);
      if (e.win) {
        const m = matchOf(s), sets = m.by === 'sets';
        p.legs++; s.end = null;
        if (sets && p.legs >= SETLEGS) { p.sets++; s.end = s.p.map(q => q.legs); s.p.forEach(q => { q.legs = 0; }); }
        const w = matchWinner(s.p.map(q => sets ? q.sets : q.legs), m);
        return w != null ? {winner:w} : {leg:G.cur, set:!!s.end};
      }
      return {say:e.bust ? 'Bust' : t === 180 ? 'One hundred and eighty' : String(t)};
    },
    // everyone takes turns at starting a leg, and at starting a set
    newLeg(G) {
      const s = G.st;
      if (s.end) { s.ss = ((s.ss || 0) + 1) % G.names.length; G.cur = G.starter = s.ss; s.end = null; }
      s.p.forEach(p => { p.score = s.start; p.last = null; });
    },
    next: G => { const l = G.st.p[G.cur].score; return l <= topOut(G.st.dout) && checkout(l, 3, G.st.dout) ? `${G.names[G.cur]}, you require ${l}` : `${G.names[G.cur]} to throw`; },
    board: (G, pv) => G.st.p.map((p, i) => card(G, i, i === G.cur && G.over == null ? pv.left : p.score,
      `Avg ${avg3(p.pts, p.thrown)}${p.last ? ' · last ' + p.last : ''}` + route(i === G.cur && G.over == null ? pv.left : p.score, G.st.dout), matchOf(G.st).by === 'sets' ? `Sets\u00a0${p.sets}\u00a0· Legs\u00a0${p.legs}` : matchOf(G.st).n > 1 ? `Legs ${p.legs}` : '')).join(''),
    hint: (G, pv) => !pv.done ? coHint(pv.left, 3 - G.turn.length, G.st.dout) : '',
    plan: (G, pv) => pv.done || pv.bust ? [] : aimPlan(pv.left, 3 - G.turn.length, G.st.dout),
    result(G) {
      const m = matchOf(G.st), who = i => i === G.bot ? BOT_NAME[botLevel(G.lvl) || 4] : G.names[i], k = m.by === 'sets' ? 'sets' : 'legs';
      if (m.n > 1 || k === 'sets') return (k === 'sets' ? 'Sets: ' : 'Legs: ') + G.st.p.map((p, i) => `${who(i)} ${p[k]}`).join(', ');
      return G.names.length > 4 ? '' : G.st.p.map((p, i) => `${who(i)}: avg ${avg3(p.pts, p.thrown)}`).join(' · ');
    },
  },

  cricket: {
    name:'Cricket', group:'main', min:1, max:MAXP,
    desc:'Close 15 to 20 and the bull with three marks each. Extra hits score points while an opponent still has the number open.',
    opts:[{id:'rounds', label:'Round limit', ch:[['0','None'],['15','15 rounds'],['20','20 rounds']], def:'0'}],
    title: () => 'Cricket',
    init: (o, names) => ({rounds:+o.rounds, p:names.map(() => ({marks:Object.fromEntries(CN.map(n => [n, 0])), pts:0}))}),
    preview: (G, d) => cricketRun(G, d),
    commit(G, d) {
      const r = cricketRun(G, d);
      G.st.p = r.ps;
      return r.win ? {winner:G.cur} : {say:`${r.ps[G.cur].pts} points`};
    },
    roundEnd(G) {
      if (!G.st.rounds || G.round <= G.st.rounds) return null;
      return best(G.st.p.map(p => p.pts * 1000 + CN.reduce((a, n) => a + Math.min(3, p.marks[n]), 0)));
    },
    board(G, pv) {
      const ps = pv.ps, mk = m => m <= 0 ? '' : m === 1 ? '/' : m === 2 ? '✕' : '⊗';
      const on = i => i === G.cur && G.over == null ? ' class="on"' : '';
      return `<div class="ctab"><table><thead><tr><th></th>${ps.map((p, i) => `<th${on(i)}><span>${esc(G.names[i])}</span></th>`).join('')}</tr></thead><tbody>` +
        CN.map(n => `<tr><th>${n === 25 ? 'Bull' : n}</th>${ps.map((p, i) => `<td${on(i)}>${mk(p.marks[n])}</td>`).join('')}</tr>`).join('') +
        `<tr class="pts"><th>Points</th>${ps.map((p, i) => `<td${on(i)}>${p.pts}</td>`).join('')}</tr></tbody></table></div>`;
    },
    hint(G, pv) {
      const open = CN.filter(n => pv.ps[G.cur].marks[n] < 3).map(n => n === 25 ? 'Bull' : n);
      return open.length ? 'Still open: ' + open.join(', ') : 'All closed. Score more points than your opponents.';
    },
    result: G => G.st.p.map((p, i) => `${G.names[i]}: ${p.pts} points`).join(' · '),
  },

  atw: {
    name:'Around the World', group:'training', min:1, max:MAXP,
    desc:'Hit 1 to 20 in order, then the bull. Single, double or treble all count.',
    opts:[],
    title: () => 'Around the World',
    init: (o, names) => ({p:names.map(() => ({t:1, thrown:0}))}),
    preview(G, d) {
      let t = G.st.p[G.cur].t, win = false, at = -1;
      for (let i = 0; i < d.length; i++) {
        if ((t <= 20 && d[i].n === t) || (t === 21 && d[i].n === 25)) t++;
        if (t > 21) { win = true; at = i; break; }
      }
      return {t, win, at, done:win || d.length >= 3};
    },
    commit(G, d) {
      const p = G.st.p[G.cur], e = this.preview(G, d);
      p.thrown += e.win ? e.at + 1 : Math.max(3, d.length);
      p.t = e.t;
      return e.win ? {winner:G.cur} : {say:`Next ${e.t === 21 ? 'bull' : e.t}`};
    },
    board: (G, pv) => G.st.p.map((p, i) => {
      const t = i === G.cur && G.over == null ? pv.t : p.t;
      return card(G, i, t > 21 ? 'Done' : t === 21 ? 'Bull' : t, `${p.thrown} darts · ${Math.min(t - 1, 21)} of 21 hit`);
    }).join(''),
    hint: (G, pv) => pv.t > 21 ? '' : `Aim for ${pv.t === 21 ? 'the bull' : pv.t}`,
    result: G => G.st.p.map((p, i) => `${G.names[i]}: ${p.thrown} darts`).join(' · '),
  },

  ckt: {
    name:'Checkout practice', group:'training', min:1, max:1,
    desc:'You get a random finish. Check it out with 3 darts, ending on a double.',
    opts:[{id:'range', label:'Finishes', ch:[['low','2–60'],['mid','61–100'],['high','101–170'],['all','2–170']], def:'mid'}],
    title: () => 'Checkout practice',
    init: o => ({range:o.range, t:rndFinish(o.range), att:0, ok:0}),
    preview: (G, d) => x01Eval(G.st.t, true, d),
    commit(G, d) {
      const s = G.st, e = x01Eval(s.t, true, d);
      s.att++;
      if (e.win) s.ok++;
      s.t = rndFinish(s.range);
      return {say:(e.win ? 'Checked out. ' : 'Missed. ') + 'Next, ' + s.t};
    },
    next: () => '',
    board: (G, pv) => card(G, 0, pv.left, `${G.st.ok} of ${G.st.att} checked out${G.st.att ? ` (${Math.round(G.st.ok / G.st.att * 100)}%)` : ''}`, 'Finish'),
    hint: (G, pv) => pv.done ? '' : coHint(pv.left, 3 - G.turn.length),
    result: G => `${G.st.ok} of ${G.st.att} checked out`,
  },

  c121: {
    name:'121 Checkout', group:'training', min:1, max:1,
    desc:'Start on 121 with 9 darts to check out. Make it and the target goes up by one; miss and it drops by one, never below 121.',
    opts:[],
    title: () => '121',
    init: () => ({t:121, left:121, used:0, top:121, att:0, ok:0}),
    preview: (G, d) => x01Eval(G.st.left, true, d),
    commit(G, d) {
      const s = G.st, e = x01Eval(s.left, true, d);
      s.used += e.win ? e.at + 1 : 3;
      if (e.win) { s.ok++; s.att++; s.t++; s.top = Math.max(s.top, s.t); s.left = s.t; s.used = 0; return {say:`Checked out. Next target ${s.t}`}; }
      if (!e.bust) s.left = e.left;
      if (s.used >= 9) { s.att++; s.t = Math.max(121, s.t - 1); s.left = s.t; s.used = 0; return {say:`Out of darts. Next target ${s.t}`}; }
      return {say:`${s.left} left`};
    },
    next: () => '',
    board: (G, pv) => card(G, 0, pv.left, `Target ${G.st.t} · dart ${Math.min(9, G.st.used + G.turn.length)} of 9 · best ${G.st.top}`, `${G.st.ok} of ${G.st.att}`),
    hint: (G, pv) => pv.done ? '' : coHint(pv.left, Math.min(3 - G.turn.length, 9 - G.st.used - G.turn.length)),
    result: G => `Reached ${G.st.top}`,
  },

  bobs: {
    name:'Bob’s 27', group:'training', min:1, max:MAXP,
    desc:'Three darts at each double, D1 to D20 and then the bull. You start on 27: every hit adds the double, three misses take it away. Drop to zero and you are out.',
    opts:[],
    title: () => 'Bob’s 27',
    init: (o, names) => ({p:names.map(() => ({pts:27, out:0, hits:0}))}),
    tgt: r => r > 20 ? 'Bull' : 'D' + r,
    preview(G, d) {
      const t = this.tgt(G.round), v = VAL(t), hits = d.filter(x => x.l === t).length;
      return {hits, add:hits * v, miss:v, done:d.length >= 3};
    },
    commit(G, d) {
      const p = G.st.p[G.cur], e = this.preview(G, d);
      p.pts += e.hits ? e.add : -e.miss; p.hits += e.hits;
      if (p.pts <= 0) { p.out = G.round; return {say:'Out'}; }
      return {say:`${p.pts} points`};
    },
    out: (G, i) => G.st.p[i].out > 0,
    roundEnd(G) {
      if (G.round <= 21 && G.st.p.some(p => !p.out)) return null;
      return best(G.st.p.map(p => p.out ? p.out - 1000 : p.pts));
    },
    board(G, pv) { return G.st.p.map((p, i) => card(G, i, p.out ? 'Out' : p.pts + (i === G.cur && G.over == null ? pv.add : 0),
      p.out ? `Out on ${this.tgt(p.out)}` : `${p.hits} double${p.hits === 1 ? '' : 's'} hit`)).join(''); },
    hint(G) { const t = this.tgt(G.round); return G.round > 21 ? '' : `Aim at ${t}. A hit is +${VAL(t)}, three misses −${VAL(t)}`; },
    result(G) { return G.st.p.map((p, i) => `${G.names[i]}: ${p.out ? 'out on ' + this.tgt(p.out) : p.pts + ' points'}`).join(' · '); },
  },

  hiscore: {
    name:'High score', group:'training', min:1, max:MAXP,
    desc:'Score as much as you can in a set number of turns. Good for grooving the treble 20.',
    opts:[{id:'rounds', label:'Turns', ch:[['5','5'],['8','8'],['10','10']], def:'8'}],
    title: () => 'High score',
    init: (o, names) => ({rounds:+o.rounds, p:names.map(() => ({pts:0, n:0}))}),
    preview: (G, d) => ({add:sumV(d), done:d.length >= 3}),
    commit(G, d) { const p = G.st.p[G.cur], t = sumV(d); p.pts += t; p.n++; return {say:`${t} scored`}; },
    roundEnd: G => G.round > G.st.rounds ? best(G.st.p.map(p => p.pts)) : null,
    board: (G, pv) => G.st.p.map((p, i) => card(G, i, p.pts + (i === G.cur && G.over == null ? pv.add : 0),
      `Turn ${Math.min(G.round, G.st.rounds)} of ${G.st.rounds}${p.n ? ` · ${(p.pts / p.n).toFixed(1)} a turn` : ''}`)).join(''),
    hint: () => '',
    result: G => G.st.p.map((p, i) => `${G.names[i]}: ${p.pts}`).join(' · '),
  },

  killer: {
    name:'Killer', group:'party', min:2, max:MAXP,
    desc:'Everyone gets a number. Hit your own to become a killer, then hit the others’ numbers to take their lives. Last one standing wins.',
    opts:[{id:'hit', label:'What counts', ch:[['double','Doubles only'],['any','Any part of the number']], def:'double'},
      {id:'lives', label:'Lives', ch:[['3','3'],['5','5']], def:'3'}],
    title: () => 'Killer',
    init(o, names) {
      const pool = Array.from({length:20}, (_, i) => i + 1);
      return {any:o.hit === 'any', p:names.map(() => ({n:pool.splice(Math.floor(Math.random() * pool.length), 1)[0], lives:+o.lives, k:false}))};
    },
    preview(G, d) {
      const ps = JSON.parse(JSON.stringify(G.st.p)), me = ps[G.cur], ev = [];
      let win = false, at = -1;
      d.forEach((x, i) => {
        if (win || !x.m || !(G.st.any || x.m === 2)) return;
        if (x.n === me.n) { if (!me.k) { me.k = true; ev.push(`${G.names[G.cur]} is a killer`); } return; }
        const j = ps.findIndex((q, j) => j !== G.cur && q.lives > 0 && q.n === x.n);
        if (!me.k || j < 0) return;
        ps[j].lives--;
        ev.push(ps[j].lives ? `${G.names[j]} loses a life` : `${G.names[j]} is out`);
        if (ps.every((q, j) => j === G.cur || q.lives <= 0)) { win = true; at = i; }
      });
      return {ps, ev, win, at, done:win || d.length >= 3};
    },
    commit(G, d) { const e = this.preview(G, d); G.st.p = e.ps; return e.win ? {winner:G.cur} : {say:e.ev.join('. ')}; },
    out: (G, i) => G.st.p[i].lives <= 0,
    board: (G, pv) => pv.ps.map((p, i) => card(G, i, p.lives > 0 ? p.lives : 'Out', `${G.st.any ? 'Number ' : 'Double '}${p.n}${p.lives > 0 ? ' · lives left' : ''}`, (pv.ps.length > 4 && i !== G.cur && p.lives > 0 ? (G.st.any ? '' : 'D') + p.n + (p.k ? ' · ' : '') : '') + (p.k && p.lives > 0 ? 'Killer' : ''))).join(''),
    hint(G, pv) {
      const me = pv.ps[G.cur], a = n => (G.st.any ? '' : 'D') + n;
      return me.k ? 'Go for ' + pv.ps.filter((q, j) => j !== G.cur && q.lives > 0).map(q => a(q.n)).join(', ') : `Hit ${a(me.n)} to become a killer`;
    },
    result: G => G.st.p.map((p, i) => `${G.names[i]}: ${p.lives > 0 ? p.lives + (p.lives > 1 ? ' lives' : ' life') + ' left' : 'out'}`).join(' · '),
  },

  shanghai: {
    name:'Shanghai', group:'party', min:1, max:MAXP,
    desc:'Round 1 only 1s score, round 2 only 2s, and so on. A single, double and treble of the number in one turn wins on the spot.',
    opts:[{id:'rounds', label:'Rounds', ch:[['7','7'],['10','10'],['20','20']], def:'7'}],
    title: () => 'Shanghai',
    init: (o, names) => ({rounds:+o.rounds, p:names.map(() => ({pts:0}))}),
    preview(G, d) {
      const t = G.round, on = d.filter(x => x.n === t), ms = new Set(on.map(x => x.m));
      const win = ms.has(1) && ms.has(2) && ms.has(3);
      return {add:sumV(on), win, at:d.length - 1, done:win || d.length >= 3};
    },
    commit(G, d) {
      const e = this.preview(G, d);
      G.st.p[G.cur].pts += e.add;
      return e.win ? {winner:G.cur} : {say:`${e.add} scored`};
    },
    roundEnd: G => G.round > G.st.rounds ? best(G.st.p.map(p => p.pts)) : null,
    board: (G, pv) => G.st.p.map((p, i) => card(G, i, p.pts + (i === G.cur && G.over == null ? pv.add : 0), `Round ${Math.min(G.round, G.st.rounds)} of ${G.st.rounds}`)).join(''),
    hint: G => `Round ${G.round}: only ${G.round}s score`,
    result: G => G.st.p.map((p, i) => `${G.names[i]}: ${p.pts}`).join(' · '),
  },

  halveit: {
    name:'Halve-It', group:'party', min:1, max:MAXP,
    desc:'9 rounds, each with its own target. Hit it to score; miss with all three darts and your score is halved.',
    opts:[],
    title: () => 'Halve-It',
    init: (o, names) => ({p:names.map(() => ({pts:0}))}),
    preview(G, d) {
      const t = HT[G.round - 1];
      const on = d.filter(x => hHit(t, x));
      return {add:sumV(on), hit:on.length > 0, done:d.length >= 3};
    },
    commit(G, d) {
      const p = G.st.p[G.cur], e = this.preview(G, d);
      if (e.hit) p.pts += e.add; else p.pts = Math.floor(p.pts / 2);
      return {say:e.hit ? `${e.add} scored` : 'Halved'};
    },
    roundEnd: G => G.round > HT.length ? best(G.st.p.map(p => p.pts)) : null,
    board: (G, pv) => G.st.p.map((p, i) => card(G, i, p.pts + (i === G.cur && G.over == null ? pv.add : 0), `Round ${Math.min(G.round, HT.length)} of ${HT.length}`)).join(''),
    hint: G => G.round <= HT.length ? `Round ${G.round}: hit ${hName(HT[G.round - 1])}` : '',
    result: G => G.st.p.map((p, i) => `${G.names[i]}: ${p.pts}`).join(' · '),
  },
};

const GROUPS = {
  x01: {name:'X01', modes:['x01']},
  cricket: {name:'Cricket', modes:['cricket']},
  training: {name:'Training', modes:['ckt', 'bobs', 'atw', 'c121', 'hiscore']},
  party: {name:'Party games', modes:['killer', 'shanghai', 'halveit']},
};
