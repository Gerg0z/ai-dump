/* Darts cam — screens, camera, calibration and game flow. */
{
const $ = id => document.getElementById(id);
const TEST = new URLSearchParams(location.search).has('test');
const LS = k => { try { return JSON.parse(localStorage.getItem('dcam-' + k)); } catch (e) { return null; } };
const SV = (k, v) => {
  for (let n = 0; n < 15; n++) {
    try { localStorage.setItem('dcam-' + k, JSON.stringify(k === 'stats' ? arch : v)); return; } catch (e) { if (!makeRoom()) return; }
  }
};
// the browser gives the app only a few megabytes: when they are full, the oldest games make room and
// only their totals stay, otherwise new games would quietly not be saved any more
function makeRoom() {
  try {
    if (arch.length < 10) return false;
    foldOld(Math.floor(arch.length * 0.85));
    localStorage.setItem('dcam-stats', JSON.stringify(arch)); localStorage.setItem('dcam-old', JSON.stringify(old));
    return true;
  } catch (e) { return arch.length >= 10; }
}

const CFG = Object.assign({sens:5, tip:'auto', dbg:false, voice:true, cam:'', zoom:1, players:2,
  names:[], last:{}}, LS('cfg') || {});
// the caller is on by default from this version on, in the phone's language when it is Hungarian
if (!CFG.v2) { CFG.v2 = 1; CFG.voice = true; }
if (!CFG.lang) CFG.lang = /^hu/i.test(navigator.language || '') ? 'hu' : 'en';
// names nobody typed are shown as a hint only
CFG.names = (CFG.names || []).map(n => /^Player \d+$/.test(n) ? '' : n || '');
// the settings that belong to a person and not to this phone; they go along with the account
const MINE = ['names', 'last', 'players', 'voice', 'lang', 'lines', 'onName', 'stWho', 'stPer', 'me', 'mine', 'pic'];
const mineCfg = () => JSON.stringify(MINE.map(k => CFG[k]));
let cfgSeen = mineCfg();
const saveCfg = () => {
  const now = mineCfg();
  if (now !== cfgSeen) { cfgSeen = now; CFG.ct = Date.now(); Cloud.touchCfg(); }
  SV('cfg', CFG);
};

/* ---------- calibration state ---------- */
const DEFAULT_CAL = CAL_B.map(([x, y]) => [0.5 + x / 170 * 0.22, 0.5 + y / 170 * 0.38]);
const savedCal = LS('cal');
let cal = savedCal && savedCal.zoom === CFG.zoom && savedCal.v === 2 ? savedCal.pts : null;
let calOk = !!cal, Hb2i, Hi2b;
// how far the rings are from where the grid says (the lens bends the picture)
let rings = cal && savedCal.rings || null;
// the whole grid measured, wires too; when that worked, the rings alone aren't needed
let grid = cal && savedCal.grid || null, seenGrids = [];
const onBoardAt = (x, y) => grid ? gridAt(grid, x, y) : unbend(...ap(Hi2b, x, y), rings);
function setH() { const c = cal || DEFAULT_CAL; Hb2i = homog(CAL_B, c); Hi2b = homog(c, CAL_B); }
setH();
const saveCal = () => { if (calOk) SV('cal', {pts:cal, zoom:CFG.zoom, v:2, rings, grid}); };

/* ---------- games ---------- */
let games = LS('games') || [];
let G = null, U = [], pending = null, calReturn = 'home';
const M = () => G.bull ? BULLOFF : MODES[G.mode];
const pv = () => M().preview(G, G.turn);
function saveG() {
  if (!G) return;
  G.updated = Date.now();
  const i = games.findIndex(g => g.id === G.id);
  if (i >= 0) games[i] = G; else games.unshift(G);
  games = games.slice(0, 40);
  SV('games', games);
  keepStats();
  Cloud.touch(G.id, G.over != null);
  if (G.online && Net.code === G.online.code && !applying) Net.push(gameRoom());
}
// finished games are kept apart in a small form for the statistics, so clearing the list
// of games does not lose them
let arch = LS('stats') || [];
// in a team game G.names are the teams, G.tm their players and G.th whose go it is in each team.
// For the statistics everyone counts apart: team[i] is player i's team, and "over" stays the team
const slim = g => {
  const s = slim1(g); if (!Array.isArray(g.tm)) return s;
  const at = g.tm.map((_, t) => g.tm.slice(0, t).flat().length);
  return Object.assign(s, {names:g.tm.flat(), team:g.tm.flatMap((l, t) => l.map(() => t)), bot:g.bot < 0 ? -1 : at[g.bot], log:s.log.map(v => Object.assign({}, v, {p:at[v.p] + (v.m || 0)}))});
};
const slim1 = g => ({id:g.id, t:g.updated || g.created, mode:g.mode, dout:!!g.st.dout, names:g.names, bot:g.bot, lvl:g.lvl, over:g.over, log:g.log || []});
function keepStats() {
  const i = arch.findIndex(a => a.id === G.id);
  if (G.over == null) { if (i < 0) return; arch.splice(i, 1); }   // the last dart was undone
  else if (!(G.log || []).length) return;
  else if (i < 0) arch.push(slim(G)); else arch[i] = slim(G);
  trimArch();
  SV('stats', arch);
}
// only the last 400 games are kept in full; of older ones each player's totals stay, for the profile
let old = LS('old') || {};
function trimArch() {
  if (arch.length <= 400) return;
  foldOld(400); SV('old', old);
}
function foldOld(keep) {
  arch.sort((a, b) => a.t - b.t);
  arch.slice(0, -keep).forEach(g => { old[g.id] = tiny(g); });
  arch = arch.slice(-keep);
}
const keepOld = f => { old = Object.fromEntries(Object.entries(old).filter(([id, g]) => f(id, g))); SV('old', old); };
const push = () => { U.push(JSON.stringify(G)); if (U.length > 200) U.shift(); };

function newGame(p) {
  if (!p.online) Net.close();
  G = {id:Date.now().toString(36) + Math.random().toString(36).slice(2, 6), mode:p.mode, opts:p.opts, names:p.names, cam:p.cam, bot:p.bot == null ? -1 : p.bot, lvl:p.lvl || '', online:p.online || null, log:[],
    st:MODES[p.mode].init(p.opts, p.names), cur:0, starter:0, round:1, turn:[], over:null, leg:null, msg:'', created:Date.now(), first:p.first || ''};
  if (p.tm) { G.tm = p.tm; G.th = p.tm.map(() => 0); }
  if (G.first === 'bull' && G.names.length > 1 && !G.online) G.bull = {q:G.names.map((_, i) => i), i:0, mm:{}};
  U = [];
  D.reset();
  saveG();
}

function addDart(n, m, extra) {
  if (!G || G.over != null || G.leg != null) return;
  if (pv().done) { status('Turn finished: pull your darts', 'warn'); return; }
  if (n === 25 && m === 3) m = 1;
  push();
  G.turn.push(Object.assign({n, m, v:n * m, l:lab(n, m)}, extra || {}));
  if (G.bull) {
    G.msg = ''; speak(SAY.dart(lab(n, m)));
    if (n === 25) toast(m === 2 ? 'Bull!' : '25', 'acc');
    if (isBot() || !G.cam) endTurn(); else { saveG(); render(); }
    return;
  }
  const e = pv();
  G.msg = e.bust ? 'Bust!' : '';
  // X01 is called like on TV: the total after the third dart, not every dart
  if (G.mode === 'x01') {
    if (e.bust) { speak(own('bust', {name:thrower(), score:sumV(G.turn)}) || SAY.bust()); G.called = true; }
    else if (e.done && !e.win) { const tt = sumV(G.turn); speak((tt === 180 && own('t180', {name:thrower(), score:180})) || SAY.total(tt)); G.called = true; }
  } else speak(SAY.dart(lab(n, m)) + (e.bust ? '. ' + (own('bust', {name:thrower(), score:sumV(G.turn)}) || SAY.bust()) : ''));
  if (extra && extra.ix != null) try { navigator.vibrate?.(35); } catch (er) {}
  const tot = sumV(G.turn);
  if (e.bust) toast('Bust', 'bad');
  else if (G.turn.length === 3 && tot === 180) { toast('180!', 'acc'); confetti(160); }
  else if (G.turn.length === 3 && tot >= 100 && G.mode === 'x01') { toast(String(tot), 'acc'); confetti(70); }
  // without the camera nobody pulls darts in view, so a finished turn moves on by itself
  if (e.win || (e.done && !G.cam)) endTurn(); else { saveG(); render(); }
}

function logTurn() {
  const e = pv(), ds = e.win ? G.turn.slice(0, e.at + 1) : G.turn;
  const v = {p:G.cur, d:ds.map(d => d.x == null ? [d.n, d.m] : [d.n, d.m, d.x, d.y])};
  if (G.mode === 'x01') {
    v.s = G.st.p[G.cur].score; v.r = e.bust ? 0 : v.s - e.left; v.c = e.win ? e.at + 1 : Math.max(3, ds.length);
    if (e.win) v.w = 1; if (e.bust) v.b = 1;
  }
  if (G.tm) v.m = G.th[G.cur]++ % G.tm[G.cur].length;
  (G.log = G.log || []).push(v);
}
// whose darts are they? with an online game, only one player throws at this phone
const remote = () => !!G && !!G.online && G.over == null && G.leg == null && G.online.seats[G.cur] !== CFG.did;
const away = () => isBot() || remote();
const isBot = () => !!G && G.bot === G.cur && G.over == null && G.leg == null;

// who stands at the line: in a team they take turns
const thrower = (i = G.cur) => G.tm ? G.tm[i][G.th[i] % G.tm[i].length] : G.names[i];
const winS = i => G.tm && G.tm[i].length === 2 ? 'win' : 'wins';
const nameOf = i => i === G.bot ? botName() : G.names[i];
// one dart for the bull is done: the next player, another go for those who are level, or the game starts
function endBull() {
  const b = G.bull;
  b.mm[G.cur] = bullMm(G.turn[0]); G.turn = []; G.msg = '';
  if (++b.i >= b.q.length) {
    const top = bullBest(b.q, b.mm);
    if (top.length === 1) { startWith(top[0]); return; }
    G.msg = `Level! ${top.map(nameOf).join(' and ')} throw again.`; toast('Level: again!', 'acc');
    b.q = top; b.i = 0; for (const p of top) delete b.mm[p];
  }
  G.cur = b.q[b.i];
  speak(SAY.throws(thrower()));
  saveG(); render();
}
function startWith(i) {
  G.bull = null; G.turn = []; G.cur = G.starter = i; G.round = 1;
  if (G.mode === 'x01') G.st.ss = i;
  G.msg = `${nameOf(i)} won the bull and throws first`;
  toast(`${nameOf(i)} starts!`, 'acc'); speak(SAY.first(nameOf(i)));
  saveG(); render();
}
function endTurn() {
  if (G.bull) { endBull(); return; }
  const who = thrower(), side = G.names[G.cur];
  logTurn();
  const md = M(), fs = sumV(G.turn), r = md.commit(G, G.turn) || {};
  G.turn = [];
  const called = G.called; G.called = false;
  const fin = own('checkout', {name:who, score:fs});
  if ((r.winner != null || r.leg != null) && (r.winner ?? r.leg) !== G.bot && !(r.winner < 0)) confetti(140);
  if (r.winner != null) { G.over = r.winner; G.msg = ''; speak(r.winner < 0 ? SAY.draw() : (r.winner === G.cur && fin) || SAY.win(G.names[r.winner])); }
  else if (r.leg != null) { G.leg = r.leg; G.msg = ''; speak(fin || (r.set ? SAY.set(side) : SAY.leg(side))); }
  else {
    // on to the next player who is still in the game
    let left = G.names.length;
    do { G.cur = (G.cur + 1) % G.names.length; if (G.cur === G.starter) G.round++; } while (--left && md.out && md.out(G, G.cur));
    const w = md.roundEnd ? md.roundEnd(G) : null;
    if (w != null) { G.over = w; speak(w < 0 ? SAY.draw() : SAY.over(G.names[w])); }
    else {
      G.msg = r.say ? `${who}: ${r.say}` : '';
      const nx = G.mode === 'x01' ? SAY.require(G.names.length > 1 ? thrower() : '', G.st.p[G.cur].score, G.st.dout)
        : md.next ? SAY.tr(md.next(G)) : (G.names.length > 1 ? SAY.throws(thrower()) : '');
      speak([called ? '' : SAY.tr(r.say || ''), nx].filter(Boolean).join('. '));
    }
  }
  saveG(); render();
}

function nextLeg() {
  push();
  G.starter = (G.starter + 1) % G.names.length;
  G.cur = G.starter; G.round = 1; G.leg = null; G.turn = [];
  const set = !!G.st.end;
  M().newLeg(G);
  G.msg = `New ${set ? 'set' : 'leg'}: ${G.cur === G.bot ? botName() : thrower()} throws first`;
  D.reset();
  saveG(); render();
}

function undo() {
  if (!U.length) return;
  G = JSON.parse(U.pop());
  // the computer's darts are taken back together with your last one
  while (isBot() && U.length) G = JSON.parse(U.pop());
  saveG(); render();
}

/* ---------- speech & status ---------- */
/* the caller: English or Hungarian */
const HU = () => CFG.lang === 'hu';
const dartWord = l => HU()
  ? (l === 'Bull' ? 'bull' : l === 'Miss' ? 'mellé' : l === '25' ? 'huszonöt' : l[0] === 'T' ? 'tripla ' + l.slice(1) : l[0] === 'D' ? 'dupla ' + l.slice(1) : l)
  : words(l);
const SAY = {
  dart: dartWord,
  total: t => HU() ? (t === 0 ? 'Nulla' : String(t)) : t === 180 ? 'One hundred and eighty!' : t === 0 ? 'No score' : String(t),
  bust: () => HU() ? 'Besokallt, nincs pont' : 'Bust. No score',
  win: who => HU() ? `Game shot! ${who} nyert` : `Game shot! ${who} wins`,
  leg: who => HU() ? `Game shot! ${who} nyerte a leget` : `Game shot! ${who} wins the leg`,
  set: who => HU() ? `Game shot! ${who} nyerte a szettet` : `Game shot! ${who} wins the set`,
  draw: () => HU() ? 'Vége, döntetlen' : 'Game over. It is a draw',
  over: who => HU() ? `Vége, ${who} nyert` : `Game over. ${who} wins`,
  first: who => HU() ? `${who} kezd` : `${who} throws first`,
  throws: who => HU() ? `${who} dob` : `${who} to throw`,
  // "Anna, you require 141"; the route itself is only shown on the screen
  // only when the score can be finished this turn; otherwise just who throws next
  require(who, left, dout) {
    const co = left <= topOut(dout !== false) ? checkout(left, 3, dout !== false) : null;
    if (!co) return who ? SAY.throws(who) : '';
    return HU() ? `${who ? who + ', ' : ''}${left} kell` : `${who ? who + ', you' : 'You'} require ${left}`;
  },
  // the few lines the training and party modes return, in Hungarian
  tr(t) {
    if (!HU() || !t) return t;
    return t.replace(/^Bust$/, 'Besokallt').replace(/^(\d+) points$/, '$1 pont').replace(/^Next (bull|\d+)$/, 'Következő: $1')
      .replace('Checked out. ', 'Kiszállt! ').replace('Missed. ', 'Nem sikerült. ').replace(/Next,? (target )?/, 'Következő cél: ')
      .replace('Out of darts. ', 'Elfogyott a 9 nyíl. ').replace(/^(\d+) left$/, 'Még $1').replace(/^(\d+) scored$/, '$1 pont').replace(/^Halved$/, 'Felezve')
      .replace(/^Out$/, 'Kiesett').replace(/ is a killer/g, ' gyilkos lett').replace(/ loses a life/g, ' veszít egy életet').replace(/ is out/g, ' kiesett');
  },
};
// the player's own lines for a few moments; empty means the usual call
function own(k, vars) {
  const t = ((CFG.lines || {})[k] || '').split('|').map(x => x.trim()).filter(Boolean);
  if (!t.length) return '';
  return t[Math.floor(Math.random() * t.length)].replace(/\{(name|score)\}/g, (m, v) => vars[v] != null ? vars[v] : '');
}
let voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch (e) {} paintVoices(); };
// phones list natural voices next to joke voices and old synthetic ones, in no useful order
const ROBOT = /eloquence|espeak|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
function voiceRank(v) {
  const s = v.name + ' ' + v.voiceURI, l = v.lang.replace('_', '-').toLowerCase();
  return (/premium/i.test(s) ? 50 : /natural|neural|siri/i.test(s) ? 45 : /enhanced/i.test(s) ? 40 : /google|online/i.test(s) ? 20 : 0)
    - (/super-compact/i.test(s) ? 5 : 0) - (ROBOT.test(s) ? 100 : 0) + (l === 'en-gb' ? 6 : l === 'en-ie' || l === 'en-au' ? 3 : 0) + (/daniel|arthur/i.test(v.name) ? 2 : 0);
}
const voicesFor = lang => voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang)).map(v => [voiceRank(v), v]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
function paintVoices() {
  const lang = HU() ? 'hu' : 'en', list = voicesFor(lang), sel = $('vpick');
  sel.innerHTML = (HU() ? '<option value="">Best on this phone</option>' : '<option value="">Announcer (recorded)</option><option value="phone">Best on this phone</option>') + list.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  sel.value = (CFG.voices || {})[lang] || '';
  if (sel.selectedIndex < 0) sel.value = '';
  $('vpickw').hidden = HU() && !list.length;
}
if (window.speechSynthesis) { loadVoices(); speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }
/* the recorded announcer (English): short clips, joined into whole calls. A line it has no
   recording for, such as your own lines, is said by the phone's voice instead. */
const Clips = {
  idx:null, bytes:null, ctx:null, buf:{}, dead:false, born:0, primed:false, q:Promise.resolve(), end:0, asked:false,
  on: () => !HU() && !(CFG.voices || {}).en,
  load() {
    if (Clips.asked || !/^http/.test(location.protocol)) return;
    Clips.asked = true;
    Promise.all([fetch('voice/en.json').then(r => r.ok ? r.json() : Promise.reject()), fetch('voice/en.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject())])
      .then(([i, b]) => { Clips.idx = i; Clips.bytes = b; }).catch(() => { Clips.asked = false; });
  },
  // a fresh sound output: after a call, the lock screen or another app, a phone can leave the old one dead for good
  make() {
    try { if (Clips.ctx) Clips.ctx.close().catch(() => {}); } catch (e) {}
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // also with the ringer off
    Clips.ctx = new (window.AudioContext || window.webkitAudioContext)();
    Clips.end = 0; Clips.dead = false; Clips.born = Date.now(); Clips.buf = {};
  },
  // phones only let a page make sound after a tap
  unlock(e) {
    if (!CFG.voice) return;
    // the phone's voice needs that tap too, or it stays silent when it has to step in
    if (e && e.type === 'click' && !Clips.primed && window.speechSynthesis) try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); Clips.primed = true; } catch (e) {}
    if (!Clips.on()) return;
    Clips.load();
    try {
      if (!Clips.ctx || Clips.dead || (Clips.ctx.state !== 'running' && Date.now() - Clips.born > 1000)) Clips.make();
      if (Clips.ctx.state !== 'running') Clips.ctx.resume().catch(() => {});
    } catch (e) {}
  },
  // the clips that make up a line, or null when part of it has no recording
  RULES: [
    [/^[\s.,!]+/, () => []],
    [/^one hundred and eighty\b/i, () => ['t180']],
    [/^game shot! .+? wins the leg\b/i, () => ['leg']], [/^game shot! .+? wins the set\b/i, () => ['set']],
    [/^game shot! .+? wins\b(?=\W*$)/i, () => ['match']],
    [/^game over\. it is a draw/i, () => ['draw']],
    [/^game over\. .+ wins\b(?=\W*$)/i, () => ['match']],
    [/^([^.]+, )?you require\b/i, () => ['req']],
    [/^computer to throw\b/i, () => ['comp']],
    [/^[^.]+ to throw\b/i, () => ['nextp']],
    [/^good boy\b/i, () => ['good']], [/^you busted,? you dumb fuck\b/i, () => ['dumb']],
    [/^bust(\. no score)?\b/i, () => ['bust']], [/^(no score|0 scored|0 points)\b/i, () => ['noscore']],
    [/^(next target|next)\b/i, () => ['next']], [/^checked out\b/i, () => ['out']], [/^out of darts\b/i, () => ['nodarts']],
    [/^halved\b/i, () => ['halved']], [/^miss(ed)?\b/i, () => ['miss']], [/^(bullseye|bull)\b/i, () => ['bull']],
    [/^(treble |t)(?=\d)/i, () => ['treble']], [/^(double |d)(?=\d)/i, () => ['double']],
    [/^(points|scored|left)\b/i, m => [m[1].toLowerCase()]],
    [/^point the camera at the board\b/i, () => ['point']], [/^perfect\. the board is locked, tap play\b/i, () => ['perfect']],
    [/^\d+\b/, m => [String(+m[0])]],
  ],
  plan(t) {
    const out = [];
    while (t) {
      let hit = null;
      for (const [re, f] of Clips.RULES) { const m = re.exec(t); if (m) { hit = f(m); t = t.slice(m[0].length); break; } }
      if (!hit) return null;
      out.push(...hit);
    }
    return out.length && (!Clips.idx || out.every(k => Clips.idx[k])) ? out : null;
  },
  get(k) {
    const [o, n] = Clips.idx[k];
    return Clips.buf[k] || (Clips.buf[k] = new Promise((ok, no) => Clips.ctx.decodeAudioData(Clips.bytes.slice(o, o + n), ok, no)));
  },
  async play(keys) {
    const c = Clips.ctx, by = (p, ms) => Promise.race([p, new Promise((ok, no) => setTimeout(no, ms))]);
    if (c.state !== 'running') await by(c.resume(), 800);
    const bufs = await by(Promise.all(keys.map(Clips.get)), 4000), t0 = c.currentTime;
    let at = Math.max(t0 + 0.02, Clips.end);
    bufs.forEach((b, i) => {
      const n = c.createBufferSource(); n.buffer = b; n.connect(c.destination); n.start(at);
      at += b.duration + (keys[i] === 'req' || keys[i] === 'treble' || keys[i] === 'double' ? 0 : 0.08);
    });
    Clips.end = at + 0.12;
    // it can say it is running while its clock stands still, and then nothing is heard
    for (let i = 0; c.currentTime <= t0; i++) { if (i > 7) throw 0; await new Promise(ok => setTimeout(ok, 100)); }
  },
  say(keys, line) {
    Clips.q = Clips.q.then(() => Clips.dead ? Promise.reject() : Clips.play(keys).catch(() => { Clips.make(); return Clips.play(keys); }))
      .catch(() => { Clips.dead = true; phoneSay(line); });
  },
};
for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, Clips.unlock, {capture:true, passive:true});
function speak(t) {
  if (!CFG.voice || !t) return;
  t = t.replace(/!\. /g, '! ');
  const c = Clips.ctx;
  if (Clips.on() && Clips.bytes && c) {
    const keys = Clips.plan(t);
    if (keys) { Clips.say(keys, t); return; }
    // let a recorded call finish before the phone's voice starts
    const wait = Clips.end - c.currentTime;
    if (c.state === 'running' && wait > 0) { setTimeout(phoneSay, wait * 1000, t); return; }
  }
  phoneSay(t);
}
function phoneSay(t) {
  if (!window.speechSynthesis) return;
  try {
    speechSynthesis.resume?.();
    const u = new SpeechSynthesisUtterance(t), lang = HU() ? 'hu' : 'en';
    u.lang = HU() ? 'hu-HU' : 'en-GB';
    const list = voicesFor(lang), v = list.find(v => v.voiceURI === (CFG.voices || {})[lang]) || list[0];
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = 1;
    speechSynthesis.speak(u);
  } catch (e) {}
}
let toastT = 0;
function toast(t, kind) {
  const el = $('toast');
  el.textContent = t; el.className = kind || '';
  void el.offsetWidth; el.classList.add('go');
  clearTimeout(toastT); toastT = setTimeout(() => { el.className = ''; el.textContent = ''; }, 1500);
}
// a <select> shown as a row of buttons; the select stays the source of truth
function segify(sel) {
  const old = sel.previousElementSibling;
  if (old && old.classList.contains('seg')) old.remove();
  const box = document.createElement('div');
  box.className = sel.options.length > 8 ? 'seg many' : 'seg'; box.setAttribute('role', 'radiogroup');
  const paint = () => box.querySelectorAll('button').forEach(b => { const on = b.dataset.v === sel.value; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  [...sel.options].forEach(o => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.v = o.value; b.textContent = o.textContent; b.setAttribute('role', 'radio');
    b.addEventListener('click', () => { if (sel.value === o.value) return; sel.value = o.value; paint(); sel.dispatchEvent(new Event('change')); });
    box.appendChild(b);
  });
  sel.classList.add('segd');
  sel.before(box); paint();
}
let lastStatus = '';
function status(t, kind) {
  if (t === lastStatus) return;
  lastStatus = t;
  document.querySelectorAll('.status').forEach(s => { s.textContent = t; s.className = 'status pill' + (kind ? ' ' + kind : ''); });
}

/* ---------- camera ----------
   The view is a square cut from the middle of the camera picture, like a viewfinder.
   A 4:3 picture is asked for, because that is the whole sensor: 16:9 cuts off a quarter of the
   short side. Zoom uses the camera's own zoom when the browser offers it, otherwise a digital
   crop. Below 1x is the wide lens: the camera's own zoom reaches it, or it is a camera of its own. */
const vid = $('vid'), view = $('view'), vctx = view.getContext('2d');
const Cam = {
  src:null, w:0, h:0, track:null, hw:null, facing:'environment',
  ultra:'', wide:false,
  min() { return CFG.phone ? 1 : this.wide ? 0.5 : this.hw && this.hw.min < 0.95 ? Math.max(0.5, Math.ceil(this.hw.min * 10) / 10) : this.ultra && !CFG.cam && this.facing === 'environment' ? 0.5 : 1; },
  // the separate wide lens is needed for this zoom
  needWide() { return !CFG.phone && CFG.zoom < 0.95 && !!this.ultra && !CFG.cam && this.facing === 'environment' && (this.wide || !(this.hw && this.hw.min < 0.95)); },
  n:0, n0:0, going:null, lock:null,
  // two screens may ask at the same time: open the camera once. Stopped while it was opening
  // (another camera was picked): open again after that
  start() {
    const n = this.n0;
    if (this.going) return this.going.then(v => this.n === n ? v : this.start());
    this.n0 = this.n;
    return this.going = this.open().finally(() => { this.going = null; });
  },
  // back from another app or a call: the phone may have paused the picture or taken the camera away
  back() {
    if (Cam.src !== vid || document.visibilityState !== 'visible') return;
    if (Cam.track && Cam.track.readyState === 'live') { vid.play().catch(() => {}); Cam.awake(); return; }
    Cam.stop(); paintCam();
    if (screen === 'cal' || screen === 'lens' || (screen === 'game' && G && G.cam)) Cam.start().then(calBanner);
  },
  async awake() { try { if (!this.lock || this.lock.released) this.lock = await navigator.wakeLock?.request('screen'); } catch (e) {} },
  async open() {
    if (this.src) return true;
    const n = this.n;
    document.querySelectorAll('.camerr').forEach(e => { e.textContent = ''; });
    if (CFG.phone) return this.remote(n);
    try {
      const size = {width:{ideal:1920}, height:{ideal:1440}, aspectRatio:{ideal:4 / 3}, resizeMode:{ideal:'none'}};
      this.wide = this.needWide();
      const video = this.wide ? {deviceId:{exact:this.ultra}, ...size} : CFG.cam ? {deviceId:{exact:CFG.cam}, ...size} : {facingMode:{ideal:this.facing}, ...size};
      const st = await navigator.mediaDevices.getUserMedia({video, audio:false});
      if (n !== this.n) { st.getTracks().forEach(t => t.stop()); return false; }
      vid.srcObject = st;
      await vid.play();
      this.track = st.getVideoTracks()[0];
      this.track.onended = this.track.onunmute = this.back;
      let caps = {};
      try { caps = this.track.getCapabilities ? this.track.getCapabilities() : {}; } catch (e) {}
      this.hw = !this.wide && caps.zoom && caps.zoom.max > caps.zoom.min ? {min:caps.zoom.min, max:caps.zoom.max} : null;
      use(vid, vid.videoWidth, vid.videoHeight);
      applyZoom();
      await this.awake();
      await listCams();
      if (this.needWide() !== this.wide) { this.stop(); return this.open(); }
      paintZoom();
      if (Link.role === 'cam') { Link.swap(st, this.seen()); $('lensv').srcObject = st; $('lensv').play().catch(() => {}); paintLens(); }
      return true;
    } catch (e) {
      if (n !== this.n) return false;
      // the wide lens can't be opened: carry on with the normal one
      if (this.wide) { this.stop(); this.ultra = ''; this.noWide = true; this.wide = false; CFG.zoom = 1; saveCfg(); return this.open(); }
      document.querySelectorAll('.camerr').forEach(el => { el.textContent = 'Could not open the camera (' + (e.message || e.name) + '). Allow camera access for this site, and open it over https.'; });
      return false;
    }
  },
  // the picture comes from a phone
  async remote(n) {
    if (Link.role !== 'host') Link.host(CFG.phone === 'new' ? '' : CFG.phone);
    if (!Link.stream) { paintPhone(); return false; }
    try {
      vid.srcObject = Link.stream; await vid.play();
      if (n !== this.n || !Link.stream || !vid.videoWidth) return false;
      this.track = Link.stream.getVideoTracks()[0]; this.track.onended = this.track.onunmute = this.back;
      this.hw = null; this.wide = false;
      use(vid, vid.videoWidth, vid.videoHeight); paintZoom(); this.awake();
      return true;
    } catch (e) { return false; }
  },
  // the zoom a picture has before it is cropped here
  seen() { return this.wide ? 0.5 : this.hw ? Math.max(this.hw.min, CFG.zoom) : 1; },
  stop() { this.n++; if (vid.srcObject && !CFG.phone) vid.srcObject.getTracks().forEach(t => t.stop()); vid.srcObject = null; this.src = null; this.track = null; },
  crop() {
    const z = this.hw ? 1 : this.wide ? Math.max(1, CFG.zoom * 2) : Math.max(1, CFG.zoom), side = Math.min(this.w, this.h) / z;
    return [(this.w - side) / 2, (this.h - side) / 2, side, side];
  },
};
document.addEventListener('visibilitychange', Cam.back);
/* Turning the phone swaps the picture's width and height. Follow it: new crop,
   new empty-board reference, and find the board again once the picture settles. */
let turnT = 0;
vid.addEventListener('resize', () => {
  if (Cam.src !== vid || !vid.videoWidth || (vid.videoWidth === Cam.w && vid.videoHeight === Cam.h)) return;
  use(vid, vid.videoWidth, vid.videoHeight);
  lastSeen = 0; look = null; shown = null;
  if (screen === 'game') { D.reset(); status('Screen turned: finding the board again…', 'warn'); }
  clearTimeout(turnT);
  turnT = setTimeout(refind, 700);
});
function refind(n = 0) {
  if (screen === 'cal') return;              // the calibration screen keeps searching by itself
  if (manual) { status('Screen turned: check the calibration', 'warn'); return; }
  if (findOnce(true)) { rebuild(true); status('Board found again', 'ok'); }
  else if (n < 12) turnT = setTimeout(() => refind(n + 1), 500);
  else status('Board not found: tap Calibrate', 'warn');
}
function paintZoom() {
  const m = Cam.min();
  if (Cam.src && CFG.zoom < m - 0.01) { CFG.zoom = m; saveCfg(); applyZoom(); }
  $('zoom').min = m; $('zoom').value = CFG.zoom; $('zoomv').textContent = CFG.zoom.toFixed(1) + '×';
  $('zwide').hidden = m > 0.95;
  $('zwide').textContent = CFG.zoom < 0.95 ? '1×' : m.toFixed(1) + '×';
  $('zwide').setAttribute('aria-label', CFG.zoom < 0.95 ? 'Normal lens' : 'Wide lens');
}
let lensT = 0;
function setZoom(z) {
  CFG.zoom = Math.round(z * 10) / 10; saveCfg(); paintZoom(); applyZoom();
  // the other lens is another camera: change over once the slider rests
  clearTimeout(lensT);
  lensT = setTimeout(() => { if (Cam.src === vid && Cam.needWide() !== Cam.wide) { Cam.stop(); Cam.start().then(calBanner); } }, 250);
}
function applyZoom() {
  if (!Cam.hw || !Cam.track) return;
  const z = Math.min(Cam.hw.max, Math.max(Cam.hw.min, CFG.zoom));
  Cam.track.applyConstraints({advanced:[{zoom:z}]}).catch(() => {});
}
function use(s, w, h) {
  Cam.src = s; Cam.w = w; Cam.h = h;
  view.width = view.height = Math.min(1080, Math.min(w, h));
  D.size(1, 1);
  paintCam();
}
async function listCams() {
  try {
    const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    $('cam').innerHTML = '<option value="">Back camera</option>' + ds.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Camera ' + (i + 1))}</option>`).join('');
    $('cam').value = CFG.cam;
    const u = ds.find(d => /ultra/i.test(d.label) && !/front|user/i.test(d.label));
    Cam.ultra = u && !Cam.noWide ? u.deviceId : '';
  } catch (e) {}
}
function paintCam() {
  document.querySelectorAll('.camoff').forEach(e => { e.hidden = !!Cam.src; });
  view.hidden = !Cam.src;
  document.querySelectorAll('.flip').forEach(e => { e.hidden = !Cam.src || !!CFG.phone; });
  paintPhone();
}

/* ---------- dart detector ---------- */
let pose = null;
const D = makeDetector({
  thr: () => 46 - CFG.sens * 3.5,
  tip: () => CFG.tip,
  H: () => calOk ? Hi2b : null,
  Hinv: () => calOk ? Hb2i : null,
  net: () => typeof tipNet === 'function' ? tipNet : null,
  // the camera moved a little: the calibration and the marks move along
  onMove(f) {
    if (!calOk) return;
    cal = cal.map(p => f(p[0], p[1])); setH();
    if (grid) grid = {H:Hi2b, q:grid.q};
    seenGrids = seenGrids.map(l => l.map(o => [...f(o[0], o[1]), ...o.slice(2)]));
    maskAt = centre(); saveCal();
    if (G) for (const d of G.turn) if (d.ix != null) [d.ix, d.iy] = f(d.ix, d.iy);
  },
  onGone() {
    if (!G || away() || !G.turn.length || G.turn[G.turn.length - 1].ix == null || G.over != null || G.leg != null) return;
    undo(); status('No dart there: taken back', 'warn');
  },
  // where a place in front of the board shows up in the picture (mm; z towards the camera)
  space: () => { if (!calOk) return null; const q = cameraPose(Hb2i); return (x, y, z) => q.proj(x, y, q.front * z); },
  // picture direction in which a dart's flight appears from its point
  tail: () => {
    if (!calOk) return null;
    if (!pose || pose.H !== Hb2i) pose = Object.assign(cameraPose(Hb2i), {H:Hb2i});
    return (x, y) => {
      const [bx, by] = ap(Hi2b, x, y), q = pose.proj(bx, by, pose.front * 110), d = [q[0] - x, q[1] - y], n = Math.hypot(d[0], d[1]);
      return n > 1e-4 ? [d[0] / n, d[1] / n, n / 110] : null;   // direction, and picture length of 1 mm of dart
    };
  },
  // the darts in front are out, and a hidden one can be seen now
  onFix(was, now, sure) {
    if (!G || away() || G.over != null || G.leg != null) return;
    let i = -1, bd = 0.02;
    G.turn.forEach((d, k) => { if (d.ix == null || d.man || !(d.hid || sure)) return; const q = Math.hypot(d.ix - was[0], d.iy - was[1]); if (q < bd) { bd = q; i = k; } });
    if (i < 0) return;
    const d = G.turn[i], old = d.l, b0 = pv(), [bx, by] = onBoardAt(now[0], now[1]), [n, m] = scoreAt(bx, by), l = lab(n, m);
    if (sure && l === old) return;
    if (l !== old) push();
    Object.assign(d, {n, m, v:n * m, l, ix:now[0], iy:now[1], x:Math.round(bx), y:Math.round(by), mm:Math.round(Math.hypot(bx, by) * 10) / 10, hid:false, chk:true});
    if (l === old) { status(`Dart ${i + 1} checked: ${l}`, 'ok'); saveG(); render(); return; }
    const e = pv(); G.msg = e.bust ? 'Bust!' : '';
    status(`Dart ${i + 1} corrected: ${l}`, 'ok'); toast(`${old} → ${l}`, 'fix');
    if (e.win) { G.turn = G.turn.slice(0, e.at + 1); endTurn(); return; }
    if (e.bust && !b0.bust) speak(SAY.bust()); else if (e.done && G.mode === 'x01' && !e.bust) speak(SAY.total(sumV(G.turn)));
    saveG(); render();
  },
  onDart(x, y, hid) {
    if (away()) return;
    const [bx, by] = seenAt(x, y), [n, m] = scoreAt(bx, by);
    status('Dart: ' + lab(n, m), 'ok');
    addDart(n, m, {ix:x, iy:y, x:Math.round(bx), y:Math.round(by), mm:Math.round(Math.hypot(bx, by) * 10) / 10, hid:!!hid});
  },
  onTakeout() { if (G && !away() && G.turn.length && G.over == null && G.leg == null) endTurn(); },
  more: () => G && !away() && G.over == null && G.leg == null && !G.bull && !pv().done,
  full: () => !!G && !away() && pv().done,
  boardEmpty: () => !G || !G.turn.length || away(),
  // where this turn's darts are, in the picture
  tips: () => calOk ? G.turn.filter(d => d.ix != null && d.x != null).map(d => ap(Hb2i, d.x, d.y)) : [],
  status,
});
// where a point is on the board, with the wires found in the very picture the dart is in
function seenAt(x, y) {
  const c = grid && D.hi(); if (!c) return onBoardAt(x, y);
  // (that picture is as wide and as high as the detection's: the grid wants a square)
  const w = c.width; if (w !== c.height) return onBoardAt(x, y);
  return gridAt(gridNow(c.getContext('2d').getImageData(0, 0, w, w).data, w, grid, Hb2i), x, y);
}
const detecting = () => Cam.src && screen === 'game' && G && G.cam && calOk && $('pick').hidden;
function loop() { if (detecting()) D.step(Cam.src, Cam.crop()); setTimeout(loop, D.waiting() ? 30 : 90); }

/* ---------- automatic board finder ----------
   Runs all the time on the calibration screen, and every few seconds during a game
   while the board is empty, so a phone that gets bumped is followed. */
const fc = document.createElement('canvas'), fctx = fc.getContext('2d', {willReadFrequently:true});
const fc2 = document.createElement('canvas'), fctx2 = fc2.getContext('2d', {willReadFrequently:true});
let manual = false, look = null, lastSeen = 0, maskAt = null, pend = null;
function findOnce(force) {
  if (!Cam.src || manual || drag >= 0) return null;
  const w = 480, cr = Cam.crop();
  fc.width = fc.height = w;
  fctx.drawImage(Cam.src, cr[0], cr[1], cr[2], cr[3], 0, 0, w, w);
  const f = findBoard(fctx.getImageData(0, 0, w, w).data, w, w);
  if (f) {
    // the perspective fit is exact when the camera looks from the side; the plain ellipse fit is the fallback
    let pts = f.persp ? f.persp.pts : boardCal(f, w, w);
    // polish the fit on a sharper picture
    if (f.persp && f.gain) {
      const W2 = 720;
      fc2.width = fc2.height = W2;
      fctx2.drawImage(Cam.src, cr[0], cr[1], cr[2], cr[3], 0, 0, W2, W2);
      pts = refineAt(fctx2.getImageData(0, 0, W2, W2).data, W2, f.gain, pts);
    }
    // and lock it onto the segments' colours
    {
      const lk = lockGrid(fctx.getImageData(0, 0, w, w).data, w, pts);
      if (lk.fit > 1.3 && lk.fit > lk.first) pts = lk.pts;
      if (window.__lk) window.__lk.push([lk.first, lk.fit]);
    }
    const jump = cal ? Math.max(...pts.map((p, i) => Math.hypot(p[0] - cal[i][0], p[1] - cal[i][1]))) : 1;
    // a big jump (a different rotation, or the board moved) must show up in a few frames
    // in a row before we believe it; one noisy frame shouldn't throw the calibration away
    if (cal && calOk && jump > 0.04 && !(force && f.score > 0.8)) {
      const same = pend && Math.max(...pts.map((p, i) => Math.hypot(p[0] - pend.pts[i][0], p[1] - pend.pts[i][1]))) < 0.03;
      pend = same ? {pts, n:pend.n + 1} : {pts, n:1};
      if (pend.n < 3) return f;
    }
    pend = null;
    cal = jump > 0.04 ? pts : cal.map((p, i) => [p[0] * 0.6 + pts[i][0] * 0.4, p[1] * 0.6 + pts[i][1] * 0.4]);
    calOk = true; setH(); findRings();
    lastSeen = Date.now();
    const pp = f.persp;
    look = {cut:f.cut, r:Math.max(f.a, f.b) / w, ratio:Math.min(f.a, f.b) / Math.max(f.a, f.b),
      squash:pp ? pp.squash : null, side:pp ? pp.side : null};
  } else if (Date.now() - lastSeen > 1500) {
    look = null;
    if (screen === 'cal') calOk = false;
  }
  return f;
}
// only while the board is empty: a dart on the ring would be measured too
function findRings() {
  const cr = Cam.crop(), w = Math.round(Math.min(960, cr[2]));
  if (!Cam.src || !(w > 100)) return;
  fc2.width = fc2.height = w;
  fctx2.drawImage(Cam.src, cr[0], cr[1], cr[2], cr[3], 0, 0, w, w);
  const px = fctx2.getImageData(0, 0, w, w).data;
  grid = measureGrid(px, w, Hi2b, Hb2i, seenGrids);
  rings = grid ? null : measureRings(px, w, Hb2i);
}
const centre = () => ap(Hb2i, 0, 0);
function finder() {
  if (screen === 'cal') { findOnce(); calBanner(); }
  else if (Date.now() - lastGameFind > 3000) gameFind();
  setTimeout(finder, 250);
}
let lastGameFind = 0;
// during a game, with the board empty and nothing moving: follow a camera that moved
function gameFind() {
  if (screen !== 'game' || !G || !G.cam || !calOk || G.turn.length || G.over != null || !D.still()) return;
  lastGameFind = Date.now();
  if (findOnce(true) && maskAt) {
    const [x, y] = centre();
    if (Math.hypot(x - maskAt[0], y - maskAt[1]) > 0.01) { rebuild(true); status('Camera moved: re-aligned', 'ok'); }
  }
}
function rebuild(quick) { D.buildMask(); if (quick) D.reset(true); maskAt = centre(); saveCal(); }

// what to tell the player, from where and how big the board is in the square;
// the fourth item is a short line to say out loud (English, Hungarian)
const HOW_BIG = 0.39;   // the double ring's radius, as part of the square, that we aim for
// rough phone distance from the board, from how big the board looks: a typical main camera
// sees about 55° across the short side, and the square is that side divided by the zoom
// (a 16:9 picture shows only three quarters of that)
const camDist = (r, z) => 16.3 * z * (CFG.phone ? Link.z : 1) * (Math.max(Cam.w, Cam.h) > 1.6 * Math.min(Cam.w, Cam.h) ? 1.33 : 1) / Math.max(r, 0.05);   // cm, to the board's face
const cm = v => Math.max(5, Math.round(v / 5) * 5);
function guidance() {
  if (!Cam.src) return [CFG.phone ? 'Scan the QR code with your phone to use it as the camera.' : 'Start the camera so it can find your board.', ''];
  if (manual) return ['Adjusting by hand: drag the four dots onto the outer edge of the double ring.', 'ok'];
  if (!look) return ['Board not found. Point the camera at the board and fill the square.', 'warn', '',
    ['Point the camera at the board', 'Fordítsd a kamerát a tábla felé']];
  const [cx, cy] = centre(), dx = cx - 0.5, dy = cy - 0.5, T = 0.07;
  if (Math.abs(dx) > T || Math.abs(dy) > T) {
    const h = Math.abs(dx) > T ? (dx < 0 ? 'left' : 'right') : '', v = Math.abs(dy) > T ? (dy < 0 ? 'up' : 'down') : '';
    const HU_W = {left:'balra', right:'jobbra', up:'feljebb', down:'lejjebb'};
    const way = [h, v].filter(Boolean).join(' and '), wayHu = [h, v].filter(Boolean).map(w => HU_W[w]).join(' és ');
    return [`Turn the camera ${way} until the bullseye sits in the middle circle.`, 'warn', 'move',
      [`Centre the board. Turn the camera a little ${way}`, `Tedd középre a táblát. Fordítsd a kamerát kicsit ${wayHu}`]];
  }
  const z = CFG.zoom || 1, dist = camDist(look.r, z), want = camDist(HOW_BIG, z);
  if (look.cut > 0.02) {
    const lo = Cam.min(), out = z > lo + 0.05, zz = Math.max(lo, z * Math.min(1, HOW_BIG / Math.max(look.r, 0.3)) - 0.2);
    const zoomTip = out ? ` or zoom out to ${zz.toFixed(1)}×` : '';
    return [`Part of the board is outside the square. Move the phone about ${cm(Math.max(10, want - dist))} cm back${zoomTip} so the whole double ring is in view.`, 'warn', '',
      [`Part of the board is cut off. Move back about ${cm(Math.max(10, want - dist))} centimetres${out ? ', or zoom out' : ''}`,
       `A tábla egy része kilóg. Menj hátrébb kb. ${cm(Math.max(10, want - dist))} centit${out ? ', vagy zoomolj ki' : ''}`]];
  }
  // best spot: to the left of the board, 30–55° to the side, so the thrower (right-handed) never blocks it
  if (look.squash != null) {
    if (look.ratio < 0.4 || look.squash < 0.45) return ['Too far to the side. Move the phone a little more in front of the board.', 'warn', 'right',
      ['Too far to the side. Move the phone a bit to the right, more in front of the board', 'Túl oldalt vagy. Vidd a telefont kicsit jobbra, jobban a tábla elé']];
    if (look.side < 0.95) return ['The camera is on the right. Mount it on the left side of the board instead.', 'warn', 'left',
      ['The camera is on the right. Put it on the left side of the board', 'A kamera jobb oldalt van. Tedd a tábla bal oldalára']];
    if (look.side < 1.05 || look.squash > 0.95) return ['You are filming from the front. Move the phone to the left of the board, about 40° to the side, so you won\'t block it when you throw.', 'warn', 'left',
      ['You are in front of the board. Move the phone to the left, about 40 degrees to the side', 'Szemből veszed a táblát. Vidd a telefont balra, kb. 40 fokkal oldalra']];
  } else if (look.ratio < 0.5) return ['The angle is too steep. Move the camera more in front of the board.', 'warn', '',
    ['The angle is too steep. Move the camera more in front of the board', 'Túl meredek a szög. Vidd a kamerát jobban a tábla elé']];
  if (look.r < 0.3) {
    const move = cm(dist - want), zz = Math.min(3, z * HOW_BIG / look.r);
    const zoomTip = zz > z + 0.15 && z < 2.95 ? `, or zoom in to ${zz.toFixed(1)}×` : '';
    return [`The board is too small. Move the phone about ${move} cm closer${zoomTip}.`, 'warn', '',
      [`Too far. Move about ${move} centimetres closer${zoomTip ? ', or zoom in' : ''}`, `Túl messze van. Menj közelebb kb. ${move} centit${zoomTip ? ', vagy zoomolj be' : ''}`]];
  }
  if (look.r > 0.48) {
    const move = cm(want - dist), zz = Math.max(Cam.min(), z * HOW_BIG / look.r);
    const zoomTip = z > Cam.min() + 0.05 ? `, or zoom out to ${zz.toFixed(1)}×` : '';
    return [`Too close. Move the phone about ${move} cm back${zoomTip} so the whole board fits.`, 'warn', '',
      [`Too close. Move back about ${move} centimetres${zoomTip ? ', or zoom out' : ''}`, `Túl közel van. Menj hátrébb kb. ${move} centit${zoomTip ? ', vagy zoomolj ki' : ''}`]];
  }
  return [look.squash != null ? 'Camera is on the left and the board is locked. Tap Play.' : 'Board found. Tap Play.', 'ok', '',
    ['Perfect. The board is locked, tap Play', 'Tökéletes. A tábla rögzítve, mehet a játék']];
}
// say the calibration tip out loud once it has held for a moment, and not too often
let tipSaid = '', tipSeen = '', tipSince = 0, tipAt = -1e9;
function sayTip(g) {
  const line = g[3] ? g[3][HU() ? 1 : 0] : '', now = performance.now();
  if (!line) { tipSeen = ''; return; }
  const key = line.replace(/\d+/g, '#');     // the same tip with a new number is the same tip
  if (key !== tipSeen) { tipSeen = key; tipSince = now; return; }
  if (now - tipSince < 1500) return;
  const again = key === tipSaid.replace(/\d+/g, '#');
  if (now - tipAt < (again ? 9000 : 3500)) return;
  if (again && g[1] === 'ok') return;          // "perfect" once is enough
  tipSaid = line; tipAt = now; speak(line);
}
const ICON = {
  warn:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffc53d" stroke-width="2"><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/></svg>',
  ok:'<svg viewBox="0 0 24 24" fill="none" stroke="#2fd47a" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m7 12 3.5 3.5L17 9"/></svg>',
  left:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffc53d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="12" r="6"/><circle cx="15" cy="12" r="1.5"/><path d="M8 12H2m3-3-3 3 3 3"/></svg>',
  right:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffc53d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="6"/><circle cx="9" cy="12" r="1.5"/><path d="M16 12h6m-3-3 3 3-3 3"/></svg>',
  move:'<svg viewBox="0 0 24 24" fill="none" stroke="#ffc53d" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>',
};
function calBanner() {
  const gd = guidance(), [t, k, ic] = gd;
  if (screen === 'cal') sayTip(gd);
  $('calmsg').textContent = t;
  $('calbanner').className = 'banner ' + k;
  $('calicon').innerHTML = ICON[ic || k] || ICON.warn;
  $('calmode').textContent = manual ? 'Find the board automatically' : 'Adjust by hand';
}

/* ---------- drawing ---------- */
let drag = -1, maskCanvas = null, shown = null;
function draw() {
  requestAnimationFrame(draw);
  if (!Cam.src || (screen !== 'cal' && screen !== 'game')) return;
  const W = view.width, H = view.height, cr = Cam.crop(), inCal = screen === 'cal';
  vctx.drawImage(Cam.src, cr[0], cr[1], cr[2], cr[3], 0, 0, W, H);
  const pt = (bx, by) => { const [u, v] = ap(Hb2i, bx, by); return [u * W, v * H]; };
  const u = W / 400;

  if (inCal && manual) { drawManual(W, H, cr, pt); return; }

  // the bullseye marker glides to where the board's centre is
  const target = calOk ? pt(0, 0) : null;
  if (target) shown = shown ? [shown[0] + (target[0] - shown[0]) * 0.3, shown[1] + (target[1] - shown[1]) * 0.3] : target;
  else shown = null;

  if (inCal) {
    // viewfinder corners
    const c = W * 0.06, m = W * 0.04;
    vctx.strokeStyle = guidance()[1] === 'ok' ? '#2fd47a' : '#ffc53d'; vctx.lineWidth = 4 * u; vctx.lineCap = 'round';
    vctx.beginPath();
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [W - m, H - m, -1, -1], [m, H - m, 1, -1]]) {
      vctx.moveTo(x, y + sy * c); vctx.lineTo(x, y); vctx.lineTo(x + sx * c, y);
    }
    vctx.stroke();
    // where the bullseye should be
    const ok = shown && Math.hypot(shown[0] - W / 2, shown[1] - H / 2) < W * 0.07;
    vctx.setLineDash([6 * u, 6 * u]);
    vctx.strokeStyle = ok ? '#2fd47a' : 'rgba(255,255,255,.85)'; vctx.lineWidth = 2.5 * u;
    vctx.beginPath(); vctx.arc(W / 2, H / 2, W * 0.07, 0, 7); vctx.stroke();
    vctx.setLineDash([]);
    if (shown && !ok) {
      vctx.strokeStyle = 'rgba(255,197,61,.9)'; vctx.lineWidth = 3 * u;
      vctx.beginPath(); vctx.moveTo(shown[0], shown[1]); vctx.lineTo(W / 2, H / 2); vctx.stroke();
      const a = Math.atan2(H / 2 - shown[1], W / 2 - shown[0]), ex = W / 2 - Math.cos(a) * W * 0.07, ey = H / 2 - Math.sin(a) * W * 0.07, s = 12 * u;
      vctx.fillStyle = 'rgba(255,197,61,.95)';
      vctx.beginPath(); vctx.moveTo(ex, ey); vctx.lineTo(ex - Math.cos(a - .5) * s, ey - Math.sin(a - .5) * s); vctx.lineTo(ex - Math.cos(a + .5) * s, ey - Math.sin(a + .5) * s); vctx.fill();
    }
    if (shown) bullMark(shown, ok ? '#2fd47a' : '#ffc53d', u);
    return;
  }

  // game view: the double ring's outline (if it no longer sits on the board, the camera
  // has moved), the centre point and the darts of this turn
  if (calOk) {
    vctx.strokeStyle = 'rgba(80,255,150,.9)'; vctx.lineWidth = 2.5 * u;
    vctx.beginPath();
    for (let a = 0; a <= 360; a += 4) { const [x, y] = pt(...P(RAD.dout + 4, a)); a ? vctx.lineTo(x, y) : vctx.moveTo(x, y); }
    vctx.stroke();
  }
  if (shown) bullMark(shown, 'rgba(47,212,122,.9)', u * 0.7);
  if (CFG.dbg) drawDebug(W, H);
  if (G && !remote()) G.turn.forEach((d, i) => {
    if (d.ix == null) return;
    const x = d.ix * W, y = d.iy * H, r = 9 * u;
    vctx.fillStyle = '#ffc53d'; vctx.strokeStyle = '#111'; vctx.lineWidth = 2 * u;
    vctx.beginPath(); vctx.arc(x, y, r, 0, 7); vctx.fill(); vctx.stroke();
    vctx.fillStyle = '#111'; vctx.font = `700 ${Math.round(r * 1.3)}px Inter, sans-serif`; vctx.textAlign = 'center'; vctx.textBaseline = 'middle';
    vctx.fillText(i + 1, x, y + 1);
    vctx.fillStyle = '#ffc53d'; vctx.font = `700 ${Math.round(W / 22)}px "Barlow Condensed", sans-serif`;
    vctx.fillText(d.l, x, y - r * 2.4);
  });
}
function bullMark([x, y], col, u) {
  vctx.strokeStyle = col; vctx.lineWidth = 3 * u;
  vctx.beginPath(); vctx.arc(x, y, 14 * u, 0, 7); vctx.stroke();
  vctx.beginPath(); vctx.moveTo(x - 22 * u, y); vctx.lineTo(x - 8 * u, y); vctx.moveTo(x + 8 * u, y); vctx.lineTo(x + 22 * u, y);
  vctx.moveTo(x, y - 22 * u); vctx.lineTo(x, y - 8 * u); vctx.moveTo(x, y + 8 * u); vctx.lineTo(x, y + 22 * u); vctx.stroke();
  vctx.fillStyle = col; vctx.beginPath(); vctx.arc(x, y, 3.5 * u, 0, 7); vctx.fill();
}
function drawManual(W, H, cr, pt) {
  vctx.lineWidth = Math.max(1.5, W / 500);
  vctx.strokeStyle = 'rgba(255,197,61,.95)';
  vctx.beginPath();
  for (const r of [RAD.bull, RAD.obull, RAD.tin, RAD.tout, RAD.din, RAD.dout]) {
    for (let a = 0; a <= 360; a += 5) { const [x, y] = pt(...P(r, a)); a ? vctx.lineTo(x, y) : vctx.moveTo(x, y); }
  }
  for (let i = 0; i < 20; i++) { const [x1, y1] = pt(...P(RAD.obull, i*18 + 9)), [x2, y2] = pt(...P(RAD.dout, i*18 + 9)); vctx.moveTo(x1, y1); vctx.lineTo(x2, y2); }
  vctx.stroke();
  vctx.font = `700 ${Math.round(W / 28)}px "Barlow Condensed", sans-serif`;
  vctx.textAlign = 'center'; vctx.textBaseline = 'middle';
  (cal || DEFAULT_CAL).forEach(([u, v], i) => {
    const x = u * W, y = v * H, r = W / 45;
    vctx.fillStyle = i === drag ? '#ffc53d' : 'rgba(216,50,47,.92)';
    vctx.beginPath(); vctx.arc(x, y, r, 0, 7); vctx.fill();
    vctx.strokeStyle = '#fff'; vctx.lineWidth = 2; vctx.stroke();
    vctx.fillStyle = '#fff'; vctx.fillText(CAL_LBL[i], x, y - r * 2);
  });
  if (drag >= 0) {
    const [u, v] = cal[drag], R = W / 6, z = 3, cx = u < .5 ? W - R - 10 : R + 10, cy = R + 10;
    const sx = cr[0] + u * cr[2], sy = cr[1] + v * cr[3], sr = R / z * cr[2] / W;
    vctx.save(); vctx.beginPath(); vctx.arc(cx, cy, R, 0, 7); vctx.clip();
    vctx.drawImage(Cam.src, sx - sr, sy - sr, 2 * sr, 2 * sr, cx - R, cy - R, 2 * R, 2 * R);
    vctx.restore();
    vctx.strokeStyle = '#ffc53d'; vctx.lineWidth = 2;
    vctx.beginPath(); vctx.arc(cx, cy, R, 0, 7); vctx.moveTo(cx - R, cy); vctx.lineTo(cx + R, cy); vctx.moveTo(cx, cy - R); vctx.lineTo(cx, cy + R); vctx.stroke();
  }
}
function drawDebug(W, H) {
  const d = D.debug();
  if (d.bin) {
    if (!maskCanvas || maskCanvas.width !== d.PW || maskCanvas.height !== d.PH) { maskCanvas = document.createElement('canvas'); maskCanvas.width = d.PW; maskCanvas.height = d.PH; }
    const mc = maskCanvas.getContext('2d'), im = mc.createImageData(d.PW, d.PH);
    for (let i = 0; i < d.bin.length; i++) if (d.bin[i]) { im.data[4*i] = 255; im.data[4*i+3] = 170; }
    mc.putImageData(im, 0, 0);
    vctx.drawImage(maskCanvas, 0, 0, W, H);
  }
  if (d.blob) {
    const s = W / d.PW;
    vctx.strokeStyle = '#00e0ff'; vctx.lineWidth = 2;
    vctx.beginPath(); vctx.moveTo(d.blob.A[0]*s, d.blob.A[1]*s); vctx.lineTo(d.blob.B[0]*s, d.blob.B[1]*s); vctx.stroke();
  }
}

// dragging calibration dots (only when adjusting by hand)
const pointerPos = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
view.addEventListener('pointerdown', e => {
  if (screen !== 'cal' || !manual) return;
  if (!cal) cal = DEFAULT_CAL.map(p => p.slice());
  const [u, v, r] = pointerPos(e);
  let bi = -1, bd = 1e9;
  cal.forEach(([x, y], i) => { const d = Math.hypot((x - u) * r.width, (y - v) * r.height); if (d < bd) { bd = d; bi = i; } });
  if (bd < 60) { drag = bi; view.setPointerCapture(e.pointerId); e.preventDefault(); }
});
view.addEventListener('pointermove', e => {
  if (drag < 0) return;
  const [u, v] = pointerPos(e);
  cal[drag] = [Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))];
  calOk = true;
  setH(); grid = rings = null;   // what was measured belongs to where the points were
});
const endDrag = () => { if (drag >= 0) { drag = -1; if (calOk) findRings(); calBanner(); } };
view.addEventListener('pointerup', endDrag);
view.addEventListener('pointercancel', endDrag);

/* ---------- a phone as the camera ---------- */
const PHONE_WHY = {error:'Could not connect. Check your internet and try again.', nocode:'No laptop is waiting with that code. Check the code on its screen.'};
// here: the picture comes from a phone (CFG.phone is the code, kept so that it connects by itself next time)
function usePhone(on) {
  Cam.stop(); Link.close(); CFG.phone = on ? 'new' : ''; CFG.zoom = 1; saveCfg();
  cal = grid = rings = null; calOk = false; look = null; lastSeen = 0; setH(); paintCam(); paintZoom();
  Cam.start().then(calBanner); calBanner(); window.scrollTo(0, 0);
}
const camUrl = code => location.origin + location.pathname.replace(/index\.html$/, '') + '?cam=' + code;
function paintPhone() {
  const on = !!CFG.phone, box = $('phonebox');
  $('calphone').textContent = on ? 'Use this device’s own camera' : 'Use my phone as the camera';
  box.hidden = !on || !!Cam.src;
  document.querySelectorAll('.camoff [data-act=startcam]').forEach(b => { b.hidden = on && Link.state !== 'error'; });
  if (!on) return;
  $('phonecode').textContent = Link.code || '······';
  $('phoneqr').firstChild.setAttribute('d', Link.code ? qrPath(camUrl(Link.code)) : '');
  $('phonesay').textContent = Link.state === 'error' ? PHONE_WHY.error : 'Waiting for your phone. Keep both on the same Wi-Fi.';
  if (!Cam.src) document.querySelectorAll('.camerr').forEach(e => { e.textContent = Link.state === 'error' ? PHONE_WHY.error : `Waiting for your phone. Code: ${Link.code || '…'}`; });
}
// from the home screen: a laptop shows the QR code, a phone scans it
const LAPTOP = matchMedia('(hover:hover) and (pointer:fine)').matches;
if (LAPTOP) { $('lensb').textContent = 'Use my phone as the camera'; $('lenst').textContent = 'Scan a QR code with your phone'; }
function askPhone() { calReturn = 'home'; if (!CFG.phone) usePhone(true); show('cal'); }
// there: this phone is the camera
let scanning = false;
async function scanQR() {
  scanning = true; $('lensmsg').hidden = true;
  const ok = await Cam.start();
  if (screen !== 'lens') { Cam.stop(); return; }
  if (!scanning) return;
  if (!ok) { scanning = false; paintLens(); lensSay('Could not open the camera. Allow camera access for this site, or scan the QR code with your phone’s own camera app.'); return; }
  paintLens(); $('lensv').srcObject = vid.srcObject; $('lensv').play().catch(() => {});
  if (!window.jsQR) await new Promise(done => { const s = document.createElement('script'); s.src = 'js/jsqr.js'; s.onload = s.onerror = done; document.head.append(s); });
  if (!window.jsQR) { if (scanning) lensSay('The scanner did not load. Type the code instead.'); return; }
  const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently:true});
  while (scanning && screen === 'lens') {
    if (Cam.src && vid.videoWidth) {
      if ($('lensv').srcObject !== vid.srcObject) { $('lensv').srcObject = vid.srcObject; $('lensv').play().catch(() => {}); }
      const k = Math.min(1, 800 / Math.max(vid.videoWidth, vid.videoHeight)); c.width = vid.videoWidth * k; c.height = vid.videoHeight * k;
      x.drawImage(vid, 0, 0, c.width, c.height);
      const q = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, {inversionAttempts:'dontInvert'}), m = q && /[?&]cam=([a-z0-9]{6})\b/i.exec(q.data);
      if (m) { $('lensin').value = m[1]; $('lensform').requestSubmit(); return; }
    }
    await new Promise(done => setTimeout(done, 200));
  }
}
const lensSay = t => { $('lensmsg').textContent = t; $('lensmsg').hidden = false; };
function openLens() {
  Link.close();
  if (CFG.phone) { Cam.stop(); CFG.phone = ''; saveCfg(); }
  $('lensin').value = CFG.lens || ''; paintLens(); scanQR();
}
function closeLens() { scanning = false; Link.close(); Cam.stop(); $('lensv').srcObject = null; paintCam(); }
function paintLens() {
  const on = Link.role === 'cam', live = Link.state === 'live';
  $('lensform').hidden = on; $('lenson').hidden = !on && !scanning; $('lensscan').hidden = on || scanning;
  $('lensmsg').textContent = PHONE_WHY[Link.state] || ''; $('lensmsg').hidden = !PHONE_WHY[Link.state];
  $('lenssay').textContent = !on ? 'Point this phone at the QR code on your laptop.' : live ? 'Your laptop sees this picture. Keep this page open.' : 'Connecting to your laptop… Keep both on the same Wi-Fi.';
  $('lenssay').classList.toggle('ok', live);
  $('lenswide').hidden = !on || Cam.min() > 0.95; $('lenswide').textContent = CFG.zoom < 0.95 ? 'Normal lens' : 'Wide lens';
}
Link.onState = s => {
  if (Link.role !== 'host' && !CFG.phone) { if (screen === 'lens') { if (!Link.role && Cam.src) Cam.stop(); paintLens(); } return; }
  if (Link.code && CFG.phone && CFG.phone !== Link.code) { CFG.phone = Link.code; saveCfg(); }
  if (s === 'live') {
    Cam.stop();
    if (screen === 'cal' || (screen === 'game' && G && G.cam)) Cam.start().then(v => { if (v && screen === 'game') { lastSeen = 0; D.reset(); refind(); } calBanner(); });
  } else if (Cam.src) { Cam.stop(); if (screen === 'game') status('Phone disconnected', 'warn'); }
  paintCam(); if (screen === 'cal') calBanner();
};
$('calphone').addEventListener('click', () => usePhone(!CFG.phone));
$('lensform').addEventListener('submit', async e => {
  e.preventDefault();
  const code = roomCode($('lensin').value);
  if (code.length < 6) { lensSay('The code has 6 letters or numbers.'); return; }
  scanning = false;
  if (CFG.zoom > 1) CFG.zoom = 1;
  CFG.lens = code; saveCfg(); $('lensgo').disabled = true;
  const ok = await Cam.start(); $('lensgo').disabled = false;
  if (!ok) { paintLens(); lensSay('Could not open the camera. Allow camera access for this site.'); return; }
  if (screen !== 'lens') { Cam.stop(); return; }
  $('lensv').srcObject = vid.srcObject; $('lensv').play().catch(() => {});
  Link.join(code, vid.srcObject, Cam.seen()); paintLens();
});
$('lenswide').addEventListener('click', () => { setZoom(CFG.zoom < 0.95 ? 1 : Cam.min()); Link.lens(Cam.seen()); paintLens(); });
$('lensscan').addEventListener('click', scanQR);
$('lensx').addEventListener('click', () => show('home'));
$('lensback').addEventListener('click', () => show('home'));

/* ---------- screens ---------- */
let screen = 'home';
const SCREENS = ['home', 'cal', 'game', 'hist', 'stats', 'set', 'guide', 'lens'];
function show(s) {
  if (screen === 'lens') closeLens();
  screen = s;
  $('overov').hidden = true;             // the end-of-game card belongs to the game screen only
  $('toast').className = '';
  SCREENS.forEach(x => { $('s-' + x).hidden = x !== s; });
  const tabbed = ['home', 'hist', 'stats', 'set', 'guide'].includes(s);
  $('tabs').hidden = !tabbed;
  $('top').hidden = !tabbed;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === s));
  if (s === 'cal') { $('calplay').textContent = calReturn === 'home' || calReturn === 'set' ? 'Done' : 'Play ›'; $('calview').appendChild(view); paintZoom(); Cam.start().then(calBanner); calBanner(); }
  if (s === 'lens') openLens();
  if (s === 'game') { $('gameview').appendChild(view); rebuild(); if (G && G.cam) Cam.start(); }
  paintInv();
  if (s === 'home') renderHome();
  if (s === 'hist') renderHist();
  if (s === 'stats') renderStats();
  if (s === 'set') renderSet();
  if (s === 'game') render();
  window.scrollTo(0, 0);
}

const ago = t => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 2160 ? '1 day ago' : `${Math.round(m / 1440)} days ago`;
};
const gameTitle = g => MODES[g.mode].name + (g.mode === 'x01' ? ' · ' + (g.st ? g.st.start : (g.log.find(v => v.s != null) || {s:''}).s) : '');

function renderHome() {
  const g = games.filter(x => x.over == null).sort((a, b) => b.updated - a.updated)[0];   // the one played last
  $('resume').hidden = !g;
  if (g) {
    $('resume').dataset.id = g.id;
    $('rtitle').textContent = gameTitle(g) + (g.online ? ' · online' : '');
    $('rwho').textContent = g.names.join(' vs ');
    $('rwhen').textContent = ago(g.updated);
  }
}

function renderHist() {
  $('histlist').innerHTML = games.length ? games.map(g => {
    const res = g.over == null ? 'In progress' : g.over < 0 ? 'Draw' : `${g.names[g.over]} won`;
    return `<button type="button" class="hrow" data-id="${esc(g.id)}"><span><b>${esc(gameTitle(g))}</b><br><span class="who">${esc(g.names.join(' vs '))}</span></span><span class="hres${g.over == null ? ' live' : ''}">${esc(res)}<br><small>${esc(ago(g.updated))}</small></span></button>`;
  }).join('') : '<div class="emptyart"><img src="art/empty_hist.svg" alt=""><p>No games yet. Your games show up here, and unfinished ones can be continued.</p></div>';
  $('histclear').hidden = !games.length;
}

// statistics: finished games from the archive, and the ones still being played
let trendNow = [];
const allGames = () => arch.filter(a => !games.some(g => g.id === a.id)).concat(games.filter(g => (g.log || []).length).map(slim)).sort((a, b) => a.t - b.t);
function renderStats() {
  const all = allGames();
  const count = {}, shownAs = {};
  all.forEach(g => g.names.forEach((n, i) => { if (i === g.bot) return; const k = n.trim().toLowerCase(), c = g.log.filter(v => v.p === i).length; if (c) { count[k] = (count[k] || 0) + c; shownAs[k] = n; } }));
  const ps = Object.keys(count).sort((a, b) => count[b] - count[a]);
  $('stbar').hidden = $('streset').hidden = !ps.length;
  if (!ps.length) { $('stbody').innerHTML = '<div class="emptyart"><img src="art/empty_stats.svg" alt=""><p>Play a game and your average, checkout rate and a map of your darts show up here.</p></div>'; return; }
  const cur = ps.includes(CFG.stWho) ? CFG.stWho : ps[0];
  $('stwho').innerHTML = ps.map(k => `<option value="${esc(k)}">${esc(shownAs[k])}</option>`).join('');
  $('stwho').value = cur;
  $('stper').value = CFG.stPer || 'all'; segify($('stper'));
  const mine = all.filter(g => g.names.some((n, i) => i !== g.bot && sameName(n, cur))), per = $('stper').value;
  const list = per === 'all' ? mine : per === '10' ? mine.slice(-10) : mine.filter(g => Date.now() - g.t < 30 * 864e5), S = playerStats(cur, list);
  const rows = matchRows(cur, list.filter(g => g.log.length), gameTitle);
  trendNow = S.trend.slice(-20);
  $('stbody').innerHTML = statsHTML(S, insights(S, cur, list), `<div class="panel"><h3>Matches</h3><p class="read">Tap a match to see its numbers or delete it.</p><div id="stgames">${rows.slice(0, 10).join('')}</div>${rows.length > 10 ? `<button type="button" id="stmore">Show all ${rows.length}</button>` : ''}</div>`);
  const sg = $('stgames'), open = d => { const g = d.open && !d.querySelector('.mbody') && allGames().find(g => g.id === d.dataset.id); if (g) d.insertAdjacentHTML('beforeend', `<div class="mbody">${matchHTML(g)}</div>`); };
  if (sg) {
    sg.addEventListener('toggle', e => open(e.target), true);
    sg.addEventListener('click', e => {
      const b = e.target.closest('.mdel'); if (!b) return;
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again: deletes it for every player'; return; }
      dropGame(b.closest('.match').dataset.id); renderStats(); toast('Match deleted', 'ok');
    });
  }
  if ($('stmore')) $('stmore').addEventListener('click', () => { sg.insertAdjacentHTML('beforeend', rows.slice(10).join('')); $('stmore').remove(); });
  const heat = $('heat');
  if (heat) heat.addEventListener('click', e => {
    const c = e.target.closest('[data-k]'); if (!c) return;
    const k = c.dataset.k, n = S.seg[k] || 0;
    heat.querySelectorAll('.pick').forEach(x => x.classList.remove('pick')); c.classList.add('pick');
    $('heatread').textContent = `${words(k).replace(/^./, x => x.toUpperCase())}: ${n} of ${S.thrown} darts (${pct(n, S.thrown)})`;
  });
  const tr = $('trend');
  if (tr) ['pointermove', 'click'].forEach(ev => tr.addEventListener(ev, e => {
    const q = trendNow[e.target.dataset && e.target.dataset.i]; if (!q) return;
    $('trendread').textContent = `${new Date(q.t).toLocaleDateString()}: average ${q.avg.toFixed(1)}`;
  }));
}
// one match leaves the list of games, the statistics, the profile's totals and the account
function dropGame(id) {
  games = games.filter(g => g.id !== id); arch = arch.filter(a => a.id !== id); keepOld(k => k !== id);
  if (G && G.id === id) { if (G.online) Net.close(); G = null; U = []; }
  SV('games', games); SV('stats', arch); Cloud.touch(id, true);
}
$('stwho').addEventListener('change', () => { CFG.stWho = $('stwho').value; saveCfg(); renderStats(); });
$('stper').addEventListener('change', () => { CFG.stPer = $('stper').value; saveCfg(); renderStats(); });
$('streset').addEventListener('click', () => {
  const b = $('streset');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again: deletes everyone’s statistics'; return; }
  delete b.dataset.sure; b.textContent = 'Reset statistics';
  arch = []; SV('stats', arch); keepOld(() => false); games.forEach(g => { g.log = []; }); SV('games', games); Cloud.cleared('rst'); renderStats();
});

function renderSet() {
  $('voice').checked = CFG.voice;
  $('lang').value = CFG.lang; segify($('lang')); paintVoices();
  document.querySelectorAll('input.line').forEach(i => { i.value = (CFG.lines || {})[i.dataset.k] || ''; });
  $('sens').value = CFG.sens; $('sensv').textContent = CFG.sens;
  $('tip').value = CFG.tip;
  $('dbg').checked = CFG.dbg;
  $('cam').value = CFG.cam;
}

/* game screen */
function render() {
  if (!G || screen !== 'game') return;
  const md = M(), e = pv(), bull = !!G.bull;
  $('s-game').classList.toggle('bulling', bull); $('s-game').classList.toggle('byhand', bull && !G.cam);
  const won = i => i === G.bot ? botName() : G.names[i];
  $('gtitle').textContent = gameTitle(G); paintSound();
  // a big team is only called "Team 1", or it has a name of its own: say who is in it, whoever throws next first
  const line = t => G.tm[t].map((_, k, l) => esc(l[(G.th[t] + k) % l.length])).join(', ');
  $('sb').innerHTML = md.board(G, e);
  $('tml').innerHTML = G.tm && G.over == null && G.tm.some((l, t) => t !== G.bot && G.names[t] !== l.join(' & ')) ? `${G.tm.map((_, t) => t === G.bot ? '' : `<p><b style="--pc:${PCOL[t]}">${esc(G.names[t])}</b> ${line(t)}</p>`).join('')}<small>In throwing order, the next one first.</small>` : '';
  // a big crowd: whoever throws gets the big card, the others wait in throwing order
  $('sb').classList.toggle('many', G.names.length > 4);
  { const t = $('sb').querySelector('.ctab'), on = t && t.querySelector('th.on'); if (on) t.scrollLeft = on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2; }
  $('who').textContent = G.over != null ? 'Game over' : (G.names.length > 1 ? (G.cur === G.bot ? botName() : thrower()) + ' to throw' : G.names[0]);
  $('round').textContent = (G.mode === 'x01' && (matchOf(G.st).n > 1 || matchOf(G.st).by === 'sets') ? matchText(matchOf(G.st)) + ' · ' : '') + `Round ${G.round}`;
  if (bull) { $('round').textContent = 'Throw for the bull'; if (!G.cam) $('who').textContent = 'Who starts?'; }
  const plan = md.plan && G.over == null && G.leg == null ? md.plan(G, e) : [];
  $('chips').innerHTML = (bull ? [0] : [0, 1, 2]).map(i => {
    const d = G.turn[i];
    if (!d) {
      if (bull) return `<button type="button" class="chip empty aim" data-i="0" disabled aria-label="Aim at the bull">Bull<small>closest starts</small></button>`;
      // an empty slot shows what to aim at, and what that leaves
      const a = plan[i - G.turn.length];
      if (a) return `<button type="button" class="chip empty aim" data-i="${i}" disabled aria-label="Dart ${i + 1}: aim at ${esc(a.l)}">${esc(a.l)}<small>${a.rest === 0 ? 'out' : 'leaves ' + a.rest}</small></button>`;
      return `<button type="button" class="chip empty" data-i="${i}" disabled aria-label="Dart ${i + 1}: not thrown">·</button>`;
    }
    const bust = e.bust && i >= e.at;
    return `<button type="button" class="chip${bust ? ' bust' : d.hid ? ' hid' : ' v' + (d.n === 25 ? 'b' : d.m === 1 ? 1 : d.m || 0)}" data-i="${i}" aria-label="Dart ${i + 1}: ${esc(d.l)}. Tap to change">${esc(d.l)}<small>${isBot() ? 'computer' : remote() ? 'online' : d.hid ? 'hidden' : d.chk ? 'checked' : d.ix == null ? 'entered' : 'tap to fix'}</small></button>`;
  }).join('');
  $('tt').textContent = sumV(G.turn);
  const live = G.over == null && G.leg == null, bot = away(), hid = e.done && !e.win ? G.turn.findIndex(d => d.hid) : -1;
  const hint = bull ? (!G.cam ? 'Throw one dart each at the bull, then tap whoever was closest.' : bot ? `${botName()} is throwing. Leave the board empty.` : e.done ? 'Pull your dart.' : 'One dart at the bull. The closest starts the game.') : remote() ? `Waiting for ${G.names[G.cur]} to throw.` : bot ? `${botName()} is throwing. Leave the board empty.` : live ? (hid >= 0 ? `Dart ${hid + 1} is hidden behind another. Pull the one in front first and I’ll check it.` : e.done && !e.win ? (G.mode === 'x01' && !e.bust ? `Scored ${sumV(G.turn)}. Pull your darts, or tap Next.` : 'Turn over. Pull your darts, or tap Next.') : md.hint(G, e)) : '';
  $('bullp').innerHTML = bull ? (G.cam ? '<p>Or tap whoever was closest</p>' : '') + G.names.map((n, i) => G.bull.q.includes(i) ? `<button type="button" data-p="${i}" style="--pc:${PCOL[i % PCOL.length]}">${esc(nameOf(i))}</button>` : '').join('') : '';
  const co = hint && hint.startsWith('Checkout: ') ? hint.slice(10).split(' · ') : null;
  $('hint').innerHTML = co ? '<span class="lb">Checkout</span>' + co.map(c => `<span class="co">${esc(c)}</span>`).join('') : esc(hint);
  const say = hootSays(e, hid, live);
  if (say.q) $('hint').innerHTML = `<q>${esc(say.q)}</q>` + (co || hint ? '<span>' + $('hint').innerHTML + '</span>' : '');
  $('hoot').hidden = !hint && !say.q;
  if (!$('hootface').src.endsWith(`/${say.face}.webp`)) $('hootface').src = `art/${say.face}.webp`;
  $('msg').textContent = e.bust ? '' : G.msg || '';
  $('undo').disabled = !U.length; $('wu').disabled = !U.length;
  $('add').disabled = e.done || !live || bot;
  $('next').disabled = !live || bot;
  $('gamecam').hidden = !G.cam;
  $('calwarn').hidden = !G.cam || calOk;
  paintCam();
  $('legov').hidden = G.leg == null;
  if (G.leg != null) {
    const set = G.st.end, sets = matchOf(G.st).by === 'sets', list = k => G.names.map((n, i) => `${won(i)} ${G.st.p[i][k]}`).join(', ');
    $('lt').textContent = `${won(G.leg)} ${winS(G.leg)} the ${set ? 'set' : 'leg'}!`;
    $('nl').textContent = set ? 'Next set' : 'Next leg'; $('lnext').textContent = `Pull your darts, then start the next ${set ? 'set' : 'leg'}.`;
    $('lface').src = `art/${G.leg === G.bot ? 'l' + (botLevel(G.lvl) || 4) : 'hero'}.webp`;
    $('ls').textContent = `${matchText(matchOf(G.st))}. ` + (sets ? `Sets: ${list('sets')}` + (set ? '' : `. Legs: ${list('legs')}`) : `Legs: ${list('legs')}`);
  }
  $('overov').hidden = G.over == null;
  if (G.over != null) {
    $('ot').textContent = G.over < 0 ? 'It’s a draw!' : G.names.length > 1 ? `${won(G.over)} ${winS(G.over)}!` : G.mode === 'bobs' && G.st.p[0].out ? 'Out!' : 'Well done!';
    $('os').textContent = md.result(G);
    $('oface').src = `art/${G.over >= 0 && G.over === G.bot ? 'l' + (botLevel(G.lvl) || 4) : G.over < 0 || G.mode === 'bobs' && G.names.length === 1 && G.st.p[0].out ? 'sad' : 'win'}.webp`;
    $('osum').innerHTML = G.mode === 'x01' ? gameSummary(slim(G)) : G.mode === 'cricket' ? hitTable(slim(G)) : '';
  }
  botTick();
}
/* Hoot's face and one-liner for what just happened */
function hootSays(e, hid, live) {
  if (G.bull) { const mm = e.done ? bullMm(G.turn[0]) : null; return mm == null ? {face:away() ? 'ref' : 'hero'} : mm <= RAD.bull ? {face:'win', q:'Right in my eye!'} : mm <= RAD.obull ? {face:'win', q:'So close!'} : mm >= 200 ? {face:'sad', q:'Mind the wall!'} : {face:'hero'}; }
  if (hid >= 0) return {face:'ref', q:'Hang on, I can’t see one!'};
  const tt = sumV(G.turn), n = G.turn.length, d = G.turn[n - 1];
  if (!live) return {face:'win'};
  if (e.bust) return {face:'sad', q:'Oof. Too many!'};
  if (e.done && !away()) {
    if (G.mode !== 'x01') return {face:'hero'};
    if (tt === 180) return {face:'win', q:'ONE HUNDRED AND EIGHTY!'};
    if (tt >= 100) return {face:'win', q:'A ton! Hoo-hoo!'};
    if (tt === 0) return {face:'sad', q:'The wall says ouch.'};
    if (tt === 26) return {face:'sad', q:'Bed and breakfast. Classic.'};
    return {face:tt >= 60 ? 'win' : 'hero', q:tt >= 80 ? 'Now we’re cooking!' : tt >= 60 ? 'Nice darts!' : ''};
  }
  if (d && !away()) {
    if (d.m === 0) return {face:'sad', q:'Mind the wall!'};
    if (d.n === 25 && d.m === 2) return {face:'win', q:'Right in my eye!'};
    if (d.n === 20 && d.m === 3) return {face:'win', q:'Treble 20! Again!'};
  }
  return {face:away() ? 'ref' : 'hero'};
}
/* confetti for the big moments */
let cfT = 0;
function confetti(n) {
  const c = $('conf'); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'), col = ['#dc2f40', '#0d8052', '#ffcb2e', '#4db1ff', '#fff3d6', '#c44fe0'];
  const P = Array.from({length:n}, (_, i) => ({x:W * (i % 2 ? 1.02 : -.02), y:H * .55, vx:(i % 2 ? -1 : 1) * (.2 + Math.random()) * W * .9, vy:-(.5 + Math.random()) * H * .95, r:Math.random() * 6, w:(Math.random() - .5) * 14, s:7 + Math.random() * 8, c:col[i % 6]}));
  const id = ++cfT, t0 = performance.now(); let last = t0; c.hidden = false;
  const go = t => {
    if (id !== cfT) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t; x.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += H * 1.5 * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4 * Math.cos(p.r * 2), p.s, p.s / 2 * Math.cos(p.r * 2)); x.restore(); }
    if (t - t0 < 2600) requestAnimationFrame(go); else c.hidden = true;
  };
  requestAnimationFrame(go);
}
// the computer throws by itself, one dart at a time
let botT = 0;
const botName = () => BOT_NAME[botLevel(G.lvl) || 4];
function botTick() {
  clearTimeout(botT);
  if (!isBot()) return;
  botT = setTimeout(() => {
    if (!isBot() || screen !== 'game') return;
    if (pv().done) { endTurn(); return; }
    if (G.bull) {
      if (!G.cam) return;
      const g = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()) * BOTS[botLevel(G.lvl) || 4], x = g(), y = g();
      addDart(...scoreAt(x, y), {x:Math.round(x), y:Math.round(y), mm:Math.round(Math.hypot(x, y) * 10) / 10});
      return;
    }
    const [n, m] = botDart(pv().left, 3 - G.turn.length, G.st.dout, G.lvl, Math.random,
      {scored:G.st.start - G.st.p[G.cur].score, darts:(G.round - 1) * 3, turn:sumV(G.turn)});
    addDart(n, m);
  }, G.turn.length ? 1000 : 1700);
}

/* ---------- dart picker ---------- */
let pickIdx = -1, K = 1;
$('nums').innerHTML = Array.from({length:20}, (_, i) => `<button type="button" data-n="${i + 1}">${i + 1}</button>`).join('');
const paintK = () => document.querySelectorAll('#mult button').forEach(b => b.classList.toggle('on', +b.dataset.k === K));
function openPick(i) {
  pickIdx = i; K = 1; paintK();
  $('picktitle').textContent = i < G.turn.length ? `Fix dart ${i + 1}` : 'Enter a dart';
  $('pickdel').hidden = i >= G.turn.length;
  $('pick').hidden = false;
}
$('pick').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (e.target.id === 'pick') $('pick').hidden = true; return; }
  if (b.dataset.k) { K = +b.dataset.k; paintK(); return; }
  if (b.id === 'pickx') { $('pick').hidden = true; return; }
  if (away()) { $('pick').hidden = true; return; }    // the turn moved on meanwhile
  if (b.id === 'pickdel') { push(); G.turn.splice(pickIdx, 1); G.msg = ''; saveG(); render(); $('pick').hidden = true; return; }
  if (b.dataset.n === undefined) return;
  let n = +b.dataset.n, m = K;
  if (n === 50) { n = 25; m = 2; } else if (n === 0) m = 0; else if (n === 25 && m === 3) m = 1;
  $('pick').hidden = true;
  if (pickIdx < G.turn.length) {
    push();
    const old = G.turn[pickIdx];
    if (old.n !== n || old.m !== m) old.x = old.y = null;    // the place was wrong too
    Object.assign(old, {n, m, v:n * m, l:lab(n, m), hid:false, chk:false, man:true});   // by hand: the camera leaves it alone
    const e2 = pv();
    G.msg = e2.bust ? 'Bust!' : '';
    if (e2.win) { G.turn = G.turn.slice(0, e2.at + 1); endTurn(); } else { saveG(); render(); }
  } else addDart(n, m);
});

/* ---------- new-game sheet ---------- */
let suGroup = 'x01';
function openSetup(group) {
  suGroup = group;
  const gr = GROUPS[group];
  $('sutitle').textContent = gr.name;
  $('sumode').innerHTML = gr.modes.map(id => `<option value="${id}">${esc(MODES[id].name)}</option>`).join('');
  $('sumode').value = CFG.last[group] || gr.modes[0];
  $('sumodew').hidden = gr.modes.length < 2;
  segify($('sumode'));
  $('sucam').checked = CFG.last.cam !== false;
  $('sufirst').value = CFG.last.first === 'bull' ? 'bull' : 'list'; segify($('sufirst'));
  $('suteams').value = CFG.last.teams || ''; segify($('suteams'));
  paintSetup();
  $('setup').hidden = false;
}
// the choices of a game, used for games here and online
function paintOpts(box, id, pre) {
  const md = MODES[id], sel = o => `<select id="${pre}${o.id}" aria-label="${esc(o.label)}">${o.ch.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`;
  const m = md.opts.filter(o => o.match);
  box.innerHTML = md.opts.filter(o => !o.match).map(o => `<label for="${pre}${o.id}">${esc(o.label)}${sel(o)}</label>`).join('') +
    (m.length ? `<div class="match" role="group" aria-label="Match length"><span>Match</span><div class="mrow"><div>${sel(m[0])}</div>` +
      `<div class="step"><button type="button" data-s="1" aria-label="One more">+</button><input id="${pre}n" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="How many"><button type="button" data-s="-1" aria-label="One less">−</button></div>` +
      `<div>${sel(m[2])}</div></div><p id="${pre}say"></p></div>` : '');
  md.opts.forEach(o => { $(pre + o.id).value = CFG.last[id + '.' + o.id] || (o.id === 'n' && CFG.last[id + '.legs']) || o.def; if (!o.num) segify($(pre + o.id)); });
  if (!m.length) return;
  const n = $(pre + 'n'), say = () => {
    const by = $(pre + 'by').value, best = $(pre + 'first').value === 'best', k = matchN(n.value);
    $(pre + 'say').textContent = matchText({n:k, by, first:$(pre + 'first').value}) + '.' + (by === 'sets' ? ` Win ${SETLEGS} legs to win a set.` : '') + (best && k % 2 === 0 ? ' An even number can end in a draw.' : '');
  };
  const add = d => { n.value = matchN(matchN(n.value) + d); say(); };
  box.querySelectorAll('.step button').forEach(b => {
    // hold the button to run through the numbers
    let t = 0, held = false; const stop = () => clearTimeout(t);
    b.addEventListener('pointerdown', () => { held = false; const go = w => { t = setTimeout(() => { held = true; add(+b.dataset.s); go(Math.max(45, w * .8)); }, w); }; stop(); go(420); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
    b.addEventListener('click', () => { stop(); if (!held) add(+b.dataset.s); held = false; });
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  n.addEventListener('focus', () => n.select());
  n.addEventListener('input', () => { n.value = n.value.replace(/\D/g, ''); say(); });
  n.addEventListener('change', () => add(0));
  $(pre + 'first').addEventListener('change', say); $(pre + 'by').addEventListener('change', say);
  say();
}
const readOpts = (id, pre) => { const out = {}; MODES[id].opts.forEach(o => { out[o.id] = CFG.last[id + '.' + o.id] = o.num ? String(matchN($(pre + o.id).value)) : $(pre + o.id).value; }); return out; };
function paintSetup() {
  const id = $('sumode').value, md = MODES[id];
  $('sudesc').textContent = md.desc;
  $('suart').src = `art/${id}.svg`;
  paintOpts($('suopts'), id, 'o-');
  $('subotw').hidden = !md.bot;
  $('subot').value = botLevel(CFG.last.bot); segify($('subot'));
  paintPlayers();
}
function paintPlayers() {
  const lv = BOT_AVG[$('subot').value];
  const L = $('subot').value;
  $('botcard').hidden = $('subotw').hidden || !lv;
  if (lv) {
    if ($('botimg').dataset.l !== L) { const n = $('botimg').cloneNode(); n.dataset.l = L; n.src = `art/l${L}.webp`; $('botimg').replaceWith(n); }
    $('botname').textContent = BOT_NAME[L];
    $('subotn').textContent = `Level ${L}: averages about ${lv} a turn`;
    $('lvfill').style.width = L * 10 + '%';
  }
  const md = MODES[$('sumode').value], max = md.bot && $('subot').value ? md.max - 1 : md.max;
  suP = Math.min(max, Math.max(md.min, CFG.players));
  $('npw').hidden = false;
  showNames();
}
// the players: names stay remembered when somebody is taken out
let suP = 2;
const suMax = () => { const md = MODES[$('sumode').value]; return md.max - (md.bot && $('subot').value ? 1 : 0); };
function showNames(focus) {
  const md = MODES[$('sumode').value], max = suMax(), bot = md.bot && $('subot').value ? 1 : 0;
  const T = teamsN();
  $('sutmw').hidden = md.group !== 'main'; $('tmsay').hidden = !T;
  $('tmsay').textContent = T ? 'Tap a number to change that player’s team. Team mates share one score and take turns.' : '';
  $('npn').textContent = md.max > 1 ? `${suP + bot} / ${md.max}` : '';
  $('names').innerHTML = Array.from({length:suP}, (_, i) => `<div class="pl" style="--pc:${PCOL[T ? teamOf(i) : i]}">${T ? `<button type="button" class="tmb" data-tm="${i}" aria-label="Team ${teamOf(i) + 1}. Tap to change">${teamOf(i) + 1}</button>` : `<i>${esc((CFG.names[i] || '').trim().charAt(0).toUpperCase() || String(i + 1))}</i>`}<input id="p${i + 1}" type="text" maxlength="20" autocomplete="off" enterkeyhint="next" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" value="${esc(CFG.names[i] || '')}">${suP > md.min ? `<button type="button" data-x="${i}" aria-label="Remove player ${i + 1}">×</button>` : ''}</div>`).join('') +
    (bot ? `<div class="pl bot"><i><img src="art/l${$('subot').value}.webp" alt=""></i><b>${BOT_NAME[$('subot').value]}</b></div>` : '');
  // names for the teams, if they want them
  $('tmn').innerHTML = (T ? '<div class="plh" style="grid-column:1/-1"><span>Team names, if you like</span></div>' : '') + Array.from({length:T}, (_, t) => `<div class="pl" style="--pc:${PCOL[t]}"><i>${t + 1}</i><input type="text" data-tn="${t}" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="Team name" aria-label="Name of team ${t + 1}, if you like" value="${esc(teamName(t))}"></div>`).join('');
  $('padd').hidden = suP >= max;
  $('sufirstw').hidden = suP + bot < 2;
  if (focus) $('p' + suP).focus();
}
// teams (X01 and cricket): how many, and who is in which; unless changed by hand they go 1, 2, 1, 2…
const teamsN = () => MODES[$('sumode').value].group === 'main' ? +$('suteams').value : 0;
const teamName = t => String((CFG.last.tn || [])[t] || '').slice(0, 20);
$('tmn').addEventListener('input', e => { CFG.last.tn = Array.from({length:4}, (_, t) => teamName(t)); CFG.last.tn[+e.target.dataset.tn] = e.target.value; });
$('tmn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
const teamOf = i => { const t = (CFG.last.tm || [])[i], T = teamsN(); return t != null && t < T ? t : i % T; };
const setTeam = (i, t) => { CFG.last.tm = Array.from({length:Math.max(suP, i + 1)}, (_, j) => teamOf(j)); CFG.last.tm[i] = t; };
$('suteams').addEventListener('change', () => { CFG.last.tm = null; if (suP < teamsN() * 2 && suP < suMax()) setP(Math.min(suMax(), teamsN() * 2)); showNames(); });
const setP = n => { suP = n; if (MODES[$('sumode').value].max > 1) CFG.players = n; };
$('names').addEventListener('input', e => {
  const i = +e.target.id.slice(1) - 1; CFG.names[i] = e.target.value;
  if (!teamsN()) e.target.previousElementSibling.textContent = e.target.value.trim().charAt(0).toUpperCase() || String(i + 1);
});
$('names').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); const nx = $('p' + (+e.target.id.slice(1) + 1)); if (nx) nx.focus(); else e.target.blur(); });
$('names').addEventListener('click', e => {
  const t = e.target.closest('[data-tm]');
  if (t) { const i = +t.dataset.tm; setTeam(i, (teamOf(i) + 1) % teamsN()); showNames(); $('names').querySelector(`[data-tm="${i}"]`).focus(); return; }
  const b = e.target.closest('[data-x]'); if (!b) return;
  while (CFG.names.length < suP) CFG.names.push('');
  if (CFG.last.tm) { CFG.last.tm = Array.from({length:suP}, (_, i) => teamOf(i)); CFG.last.tm.splice(+b.dataset.x, 1); }
  const [n] = CFG.names.splice(+b.dataset.x, 1);
  if (n) CFG.names.splice(suP - 1, 0, n);      // back in this place if a player is added again
  setP(suP - 1); showNames();
});
$('padd').addEventListener('click', () => { if (suP < suMax()) {
  // a new player joins the smallest team
  const T = teamsN(), c = Array(T).fill(0); if (T) { for (let i = 0; i < suP; i++) c[teamOf(i)]++; setTeam(suP, c.indexOf(Math.min(...c))); }
  setP(suP + 1); showNames(true); } });
$('sumode').addEventListener('change', paintSetup);
$('subot').addEventListener('change', () => { if ($('subot').value && !teamsN()) CFG.players = 1; paintPlayers(); });
$('sux').addEventListener('click', () => { $('setup').hidden = true; });
$('suform').addEventListener('submit', e => {
  e.preventDefault();
  const mode = $('sumode').value, md = MODES[mode], n = suP, opts = readOpts(mode, 'o-');
  let names = Array.from({length:n}, (_, i) => (CFG.names[i] = (CFG.names[i] || '').trim()) || 'Player ' + (i + 1));
  CFG.names = Array.from(CFG.names, x => x || '').slice(0, 24);
  CFG.last[suGroup] = mode; CFG.last.cam = $('sucam').checked; CFG.last.first = $('sufirst').value; CFG.players = Math.max(CFG.players, 1);
  if (md.max > 1) CFG.players = n;
  const lvl = md.bot ? $('subot').value : '';
  if (md.bot) CFG.last.bot = lvl;
  CFG.last.teams = $('suteams').value;
  let tm = null;
  if (teamsN()) {
    tm = Array.from({length:teamsN()}, (_, t) => names.filter((_, i) => teamOf(i) === t));
    const tn = tm.map((_, t) => teamName(t).trim()).filter((_, t) => tm[t].length); tm = tm.filter(l => l.length);
    if (tm.length + (lvl ? 1 : 0) < 2) { $('tmsay').textContent = 'Everyone is in the same team. Add a player, or tap a number to change a team.'; $('tmsay').scrollIntoView({block:'center'}); return; }
    names = tm.map((l, t) => tn[t] || (l.length < 3 ? l.join(' & ') : 'Team ' + (t + 1)));
    if (lvl) tm.push(['Computer']);
  }
  if (lvl) names.push('Computer');
  saveCfg();
  $('setup').hidden = true;
  pending = {mode, opts, names, tm, cam:$('sucam').checked, bot:lvl ? names.length - 1 : -1, lvl, first:$('sufirst').value};
  if (pending.cam) { calReturn = 'new'; show('cal'); }
  else { newGame(pending); pending = null; show('game'); }
});

/* ---------- account ---------- */
const inPlay = id => G && G.id === id && (screen === 'game' || screen === 'cal');
// only the totals of an old game, see tiny() in stats.js
const isTiny = g => !!g && g.tiny === 1 && typeof g.t === 'number' && Array.isArray(g.n) && g.n.every(n => typeof n === 'string') && Array.isArray(g.r) && g.r.length === g.n.length && g.r.every(r => !r || Array.isArray(r) && (r.length === TINY.length || r.length === TINY.length - 2) && r.every(Number.isFinite));
const isGame = g => g && typeof g === 'object' && Object.prototype.hasOwnProperty.call(MODES, g.mode) && Array.isArray(g.names) && g.names.length > 0 && g.names.every(n => typeof n === 'string') && Array.isArray(g.log);
const saveAll = () => { arch.sort((a, b) => a.t - b.t); trimArch(); games = games.sort((a, b) => b.updated - a.updated).slice(0, 40); SV('stats', arch); SV('games', games); };
const CloudApp = {
  getCfg() { const o = {ct:CFG.ct || 0}; MINE.forEach(k => { if (CFG[k] !== undefined) o[k] = CFG[k]; }); return o; },
  setCfg(o) {
    MINE.forEach(k => { if (o[k] !== undefined && (CFG[k] === undefined || typeof o[k] === typeof CFG[k])) CFG[k] = o[k]; });
    CFG.names = (Array.isArray(CFG.names) ? CFG.names : []).map(n => String(n || '').slice(0, 20));
    CFG.ct = o.ct || 0; cfgSeen = mineCfg(); SV('cfg', CFG);
  },
  ids: () => [...new Set(games.map(g => g.id).concat(arch.map(a => a.id)))],
  // this phone joins an account; `other` holds the unsaved games when it belonged to a different one
  link(other) {
    if (other) { games = games.filter(g => other[g.id] || inPlay(g.id)); arch = arch.filter(a => other[a.id]); keepOld(id => other[id]); saveAll(); }
    const first = ((Cloud.user.displayName || '').trim().split(/\s+/)[0] || '').slice(0, 20);
    if (first && !CFG.names[0]) { CFG.names[0] = first; CFG.ct = Date.now(); cfgSeen = mineCfg(); SV('cfg', CFG); }
    return [...new Set(this.ids().concat(Object.keys(old)))];
  },
  // one game the way it is sent: '' when it was thrown away, null when there is nothing to send
  game(id) {
    const g = games.find(g => g.id === id), a = arch.find(a => a.id === id);
    if (g) return g.over == null && (g.online || !g.log.length && !g.turn.length) ? null : {j:JSON.stringify(g), t:g.updated || g.created};
    // (an old game this phone only keeps the totals of: those are sent)
    return a ? {j:JSON.stringify(a), t:a.t} : old[id] ? {j:JSON.stringify(Object.assign({id, tiny:1}, old[id])), t:old[id].t} : {j:'', t:Date.now()};
  },
  // games from the account; returns the ones that replaced what this phone had
  merge(news, clr, rst) {
    const took = [];
    news.forEach(({id, t, g, gone}) => {
      const mine = games.find(x => x.id === id), kept = arch.find(x => x.id === id), have = Math.max(mine ? mine.updated || 0 : 0, kept ? kept.t || 0 : 0);
      if (inPlay(id) || have >= t || (!have && !old[id] && (Cloud.st.d || {})[id] >= t)) return;   // (the last: thrown away here, not sent yet)
      if (gone) { games = games.filter(x => x.id !== id); arch = arch.filter(x => x.id !== id); keepOld(k => k !== id); took.push(id); return; }
      if (isTiny(g)) { if (!have && t > rst) { old[id] = {t:g.t, n:g.n, r:g.r}; SV('old', old); took.push(id); } return; }
      if (!isGame(g) || g.id !== id) return;
      took.push(id);
      if (t <= rst) g.log = [];
      games = games.filter(x => x.id !== id); arch = arch.filter(x => x.id !== id);
      if (G && G.id === id) { G = null; U = []; }
      const full = g.st && typeof g.st === 'object' && Array.isArray(g.turn);
      if (full) g.updated = t;
      if (full && (g.over == null || t > clr)) games.push(g);
      if (g.over != null && g.log.length) arch.push(full ? slim(g) : g);
    });
    if (took.length) saveAll();
    return took;
  },
  wipe(clr, rst) {
    games = games.filter(g => g.over == null || g.updated > clr);
    games.forEach(g => { if (g.updated <= rst && !inPlay(g.id)) g.log = []; });
    arch = arch.filter(a => a.t > rst); keepOld((id, g) => g.t > rst);
    saveAll();
  },
  empty() {
    games = []; arch = []; keepOld(() => false); G = null; U = []; saveAll();
    Object.assign(CFG, {names:[], last:{}, players:2, lines:{}, onName:'', stWho:'', ct:0});
    delete CFG.me; delete CFG.mine; delete CFG.pic;
    cfgSeen = mineCfg(); SV('cfg', CFG);
    if (screen === 'game' || screen === 'cal') show('home');
  },
  error(t) { $('acmsg').textContent = t; $('acmsg').hidden = false; $('acct').hidden = false; paintAcct(); },
  paint() {
    if (!Cloud.user) { if (Pals.uid) Pals.stop(); }
    else if (Cloud.state === 'ok') {
      if (!CFG.me) {                       // the first time: who is this player?
        CFG.me = CFG.names[0] || ((Cloud.user.displayName || '').trim().split(/\s+/)[0] || 'Player').slice(0, 20);
        CFG.mine = [...new Set([CFG.me, CFG.onName].filter(Boolean))]; saveCfg();
      }
      if (Pals.uid !== Cloud.user.uid || Pals.state === 'offline') Pals.start(Cloud.user.uid);
      else if (Pals.state === 'ok') Pals.publish().catch(() => {});
    }
    paintAcct();
  },
};
/* ---------- profile and friends ---------- */
let acTab = 'me', acOpen = '', palMsg = '', playWith = null, sentTo = {}, seenInv = 0;
const myNames = () => Array.isArray(CFG.mine) && CFG.mine.length ? CFG.mine.map(String) : [CFG.me || ''];
const mySums = done => {
  const l = allGames().filter(g => !done || g.over != null), have = new Set(l.map(g => g.id));
  return profileSums(myNames(), l.map(tiny).concat(Object.entries(old).filter(([id]) => !have.has(id)).map(([, g]) => g)));
};
const tellPals = () => { if (Pals.state === 'ok') Pals.publish().catch(() => {}); };   // a new name or picture: right away
const palDo = async (fn, b) => {
  if (b) b.disabled = true;
  try { palMsg = await fn() || ''; }
  catch (e) { palMsg = e && e.code === 'permission-denied' ? 'That isn’t allowed any more. Maybe they removed the request.' : e && !e.code && e.message !== 'timeout' ? e.message : 'No connection. Check your internet and try again.'; }
  if (b) b.disabled = false;
  paintPals();
};
Pals.app = {
  // what friends get to see: name, picture and the numbers of finished games
  profile: () => ({n:cleanRoom(CFG.me || '').slice(0, 20), p:goodPic(CFG.pic), j:JSON.stringify(mySums(true))}),
  pals() { paintPals(); paintInv(); if (lobby) paintLobbyPals(); },
};
faceOf = n => {
  if (!n || !Cloud.user) return '';
  if (CFG.pic && myNames().some(m => m && sameName(m, n))) return goodPic(CFG.pic);
  const f = Pals.friends().find(f => f.pic && sameName(f.name, n));
  return f ? f.pic : '';
};
const avatar = (name, pic) => pic ? `<i><img src="${pic}" alt=""></i>` : `<i>${esc((name || '?').charAt(0).toUpperCase())}</i>`;
function paintProfile() {
  $('acav').innerHTML = goodPic(CFG.pic) ? `<img src="${goodPic(CFG.pic)}" alt="">` : esc((CFG.me || '?').charAt(0).toUpperCase());
  $('acpicx').hidden = !CFG.pic;
  if (document.activeElement !== $('acname')) $('acname').value = CFG.me || '';
  $('acnums').innerHTML = profileHTML(mySums());
  // which names in the saved games are this player
  const all = {}; allGames().concat(Object.values(old).map(g => ({names:g.n, bot:-1}))).forEach(g => g.names.forEach((n, i) => { if (n && i !== g.bot) all[n.trim().toLowerCase()] = n.trim(); }));
  const names = Object.values(all), mine = myNames();
  $('acasw').hidden = names.length < 2;
  $('acas').innerHTML = names.map(n => `<button type="button" data-n="${esc(n)}" aria-pressed="${mine.some(m => sameName(m, n))}">${esc(n)}</button>`).join('');
}
function paintPals() {
  const ask = Pals.list.filter(f => !f.ok && !f.mine).length;
  $('acn').textContent = ask || ''; $('acn').hidden = !ask; $('frn').textContent = ask || ''; $('frn').hidden = !ask;
  if ($('acct').hidden || !Cloud.user) return;
  $('acme').hidden = acTab !== 'me'; $('acfr').hidden = acTab !== 'friends';
  document.querySelectorAll('#actabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === acTab); b.setAttribute('aria-selected', b.dataset.t === acTab); });
  const why = Pals.state === 'rules' || Cloud.state === 'rules' ? 'Friends aren’t switched on in the database yet.' : Pals.state === 'ok' ? '' : Pals.state === 'offline' || Cloud.state === 'offline' ? 'Not connected. Check your internet.' : 'Connecting…';
  if (palMsg.startsWith('Request sent') && !Pals.list.some(f => !f.ok && f.mine)) palMsg = '';
  $('frmsg').textContent = why || palMsg; $('frmsg').hidden = !(why || palMsg);
  $('frbox').hidden = !!why;
  $('frcode').textContent = Pals.code.replace(/^(....)/, '$1 ');
  const who = f => Object.assign({name:'…', pic:'', st:null}, f, Pals.pro[f.uid]);
  const inn = Pals.list.filter(f => !f.ok && !f.mine).map(who), out = Pals.list.filter(f => !f.ok && f.mine).map(who), fr = Pals.friends();
  $('frlist').innerHTML =
    (inn.length ? '<p class="onh">Wants to be your friend</p>' + inn.map(f => `<div class="fr">${avatar(f.name, f.pic)}<b>${esc(f.name)}</b><button type="button" class="pri" data-yes="${esc(f.uid)}">Accept</button><button type="button" data-no="${esc(f.uid)}">Decline</button></div>`).join('') : '') +
    '<p class="onh">Your friends</p>' + (fr.length ? fr.map(f => `<div class="fr"><button type="button" class="frb" data-open="${esc(f.uid)}" aria-expanded="${acOpen === f.uid}">${avatar(f.name, f.pic)}<span><b>${esc(f.name)}</b><small>${f.st ? (f.st.darts ? `Average ${avg3(f.st.pts, f.st.darts)}` : 'No X01 games yet') : ''}</small></span></button><button type="button" class="pri" data-play="${esc(f.uid)}">Play</button></div>` +
      (acOpen === f.uid && f.st ? `<div class="frd">${profileHTML(f.st)}<button type="button" class="ghost" data-no="${esc(f.uid)}">Remove friend</button></div>` : '')).join('') : '<p>Nobody yet. Send your code to a mate, or type in theirs.</p>') +
    (out.length ? '<p class="onh">Waiting for an answer</p>' + out.map(f => `<div class="fr">${avatar(f.name, f.pic)}<b>${esc(f.name)}</b><button type="button" data-no="${esc(f.uid)}">Cancel</button></div>`).join('') : '');
}
// an invitation shows up on every screen except in the middle of a game
function paintInv() {
  const v = Pals.inv.find(v => Date.now() - v.t < INVITE_MS && v.c !== Net.code && Pals.list.some(f => f.uid === v.from && f.ok));
  const on = !!v && screen !== 'game' && screen !== 'cal' && !lobby;
  $('invb').hidden = !on;
  if (!on) return;
  const f = Pals.pro[v.from] || {name:'A friend', pic:''};
  $('invt').innerHTML = `${avatar(f.name, f.pic)}<span><b>${esc(f.name)} wants to play</b><small>${esc(v.g)}</small></span>`;
  $('invgo').dataset.from = $('invx').dataset.from = v.from; $('invgo').dataset.c = v.c;
  if (v.t !== seenInv) { seenInv = v.t; try { navigator.vibrate?.([60, 60, 60]); } catch (e) {} }
}
$('invx').addEventListener('click', e => Pals.drop(e.currentTarget.dataset.from));
$('invgo').addEventListener('click', e => {
  const {from, c} = e.currentTarget.dataset;
  Pals.drop(from); $('acct').hidden = true; $('setup').hidden = true;
  openOnline(c); joinRoom();
});
const roomText = l => { const md = MODES[l.mode]; return md.name + (md.opts.some(o => o.match) ? ' · ' + matchText(l.opts).toLowerCase() : ''); };
function sendInvite(id) {
  const c = Net.code; if (!lobby || !c) return;
  sentTo[id] = 'busy'; paintLobbyPals();
  Pals.invite(id, c, roomText(lobby)).then(() => { sentTo[id] = c; if (Net.code !== c) Pals.withdraw(id); }, () => { sentTo[id] = 'no'; }).then(() => { if (lobby) paintLobbyPals(); });
}
const endInvites = () => { Object.keys(sentTo).forEach(id => { if (sentTo[id] !== 'no' && Pals.uid) Pals.withdraw(id); }); sentTo = {}; playWith = null; };
function paintLobbyPals() {
  const fr = Pals.state === 'ok' ? Pals.friends().filter(f => !lobby.seats.some(s => sameName(s.n, f.name))) : [];
  $('onfrw').hidden = !fr.length;
  $('onfr').innerHTML = fr.map(f => { const s = sentTo[f.uid]; return `<div class="fr">${avatar(f.name, f.pic)}<b>${esc(f.name)}</b><button type="button" data-inv="${esc(f.uid)}"${s && s !== 'no' ? ' disabled' : ''}>${!s ? 'Invite' : s === 'no' ? 'Try again' : s === 'busy' ? 'Sending…' : 'Invited'}</button></div>`; }).join('');
}
$('onfr').addEventListener('click', e => { const b = e.target.closest('[data-inv]'); if (b) sendInvite(b.dataset.inv); });
$('actabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; acTab = b.dataset.t; palMsg = ''; $('acmsg').hidden = true; if (acTab === 'friends') { if (Pals.state === 'ok') Pals.refresh(); else if (Pals.state === 'rules') Pals.start(Cloud.user.uid); } paintPals(); });
$('acname').addEventListener('change', () => {
  const n = $('acname').value.trim().slice(0, 20);
  if (!n) { $('acname').value = CFG.me || ''; return; }
  CFG.mine = [n, ...myNames().filter(m => m && !sameName(m, n))]; CFG.me = n; saveCfg(); tellPals(); paintAcct();
});
$('acname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('acas').addEventListener('click', e => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  const n = b.dataset.n, on = b.getAttribute('aria-pressed') === 'true';
  CFG.mine = on ? myNames().filter(m => !sameName(m, n)) : myNames().concat(n);
  if (!CFG.mine.length) CFG.mine = [CFG.me];
  saveCfg(); paintProfile();
});
// the picture is cut to a small square on the phone; the original is never sent
$('acfile').addEventListener('change', async () => {
  const f = $('acfile').files[0]; $('acfile').value = '';
  if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  try {
    await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; });
    const c = document.createElement('canvas'), x = c.getContext('2d'), q = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = 192;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192); x.imageSmoothingQuality = 'high';
    x.drawImage(im, (im.naturalWidth - q) / 2, (im.naturalHeight - q) / 2, q, q, 0, 0, 192, 192);
    const p = goodPic(c.toDataURL('image/jpeg', .82)); if (!p) throw 0;
    CFG.pic = p; saveCfg(); tellPals(); $('acmsg').hidden = true; paintAcct();
  } catch (e) { CloudApp.error('That picture can’t be opened. Try a photo or a screenshot.'); }
  URL.revokeObjectURL(url);
});
$('acpicx').addEventListener('click', () => { CFG.pic = ''; saveCfg(); tellPals(); paintAcct(); });
$('fradd').addEventListener('submit', e => { e.preventDefault(); palDo(async () => { const t = await Pals.add($('frin').value); $('frin').value = ''; try { sessionStorage.removeItem('dcam-fr'); } catch (e) {} return t; }, $('frgo')); });
$('frshare').addEventListener('click', async () => {
  const url = location.origin + location.pathname.replace(/index\.html$/, '') + '?friend=' + Pals.code;
  try { if (navigator.share) { await navigator.share({title:'Darts cam', text:`Add me on Darts cam. My friend code: ${Pals.code}`, url}); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); palMsg = 'Link copied. Send it to a friend.'; } catch (e) { palMsg = url; }
  paintPals();
});
$('frlist').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.yes) palDo(() => Pals.accept(d.yes).then(() => 'You’re friends now.'), b);
  else if (d.open) { acOpen = acOpen === d.open ? '' : d.open; paintPals(); }
  else if (d.no) {
    if (Pals.list.some(f => f.uid === d.no && f.ok) && !d.sure) { d.sure = '1'; b.textContent = 'Tap again to remove'; return; }
    palDo(() => Pals.remove(d.no).then(() => ''), b);
  }
  else if (d.play) { const f = Pals.friends().find(f => f.uid === d.play); if (!f) return; $('acct').hidden = true; openOnline(); playWith = f.uid; $('onmsg').textContent = `Pick a game. ${f.name} gets an invite as soon as you make it.`; $('onmsg').hidden = false; }
});
const CLOUDSAY = {busy:'Saving…', wait:'Connecting…', offline:'Not connected. Your games are kept on this phone and saved later.', rules:'Saving isn’t switched on in the database yet. Your games are kept on this phone.', off:''};
let shownSync = 0;
function paintAcct() {
  const u = Cloud.user, name = u ? u.displayName || u.email || 'Player' : '';
  $('acin').hidden = !!u; $('acout').hidden = !u;
  $('acctb').classList.toggle('in', !!u);
  $('acctb').setAttribute('aria-label', u ? 'Your account' : 'Sign in');
  $('acctl').innerHTML = !u ? '' : goodPic(CFG.pic) ? `<img src="${goodPic(CFG.pic)}" alt="">` : esc((CFG.me || name).charAt(0).toUpperCase()); $('acctb').querySelector('svg').style.display = u ? 'none' : '';
  $('acctb').classList.toggle('warn', !!u && ['offline', 'rules'].includes(Cloud.state));
  $('acli').querySelector('b').textContent = u ? CFG.me || name : 'Sign in';
  $('acli').querySelector('small').textContent = u ? (Cloud.state === 'ok' ? 'Your progress is saved' : CLOUDSAY[Cloud.state] || '') : 'Keep your games and statistics safe';
  if (u) {
    $('acmail').textContent = u.email || name;
    if (!$('acct').hidden) { paintProfile(); paintPals(); }
    $('acstate').textContent = Cloud.state === 'ok' ? 'Everything is saved' : CLOUDSAY[Cloud.state] || '';
    $('acstate').className = 'acstate ' + Cloud.state;
  }
  // show what came in from another device
  if (Cloud.state === 'ok' && Cloud.last !== shownSync) {
    shownSync = Cloud.last;
    if (screen === 'home') renderHome(); else if (screen === 'hist') renderHist(); else if (screen === 'stats') renderStats();
    else if (screen === 'set' && !/^(INPUT|SELECT)$/.test(document.activeElement.tagName)) renderSet();
  }
}
function openAcct(tab) {
  acTab = tab === 'friends' ? 'friends' : 'me'; acOpen = ''; palMsg = '';
  try { $('frin').value = sessionStorage.getItem('dcam-fr') || ''; } catch (e) {}
  $('acinfr').hidden = acTab !== 'friends';
  $('acmsg').hidden = true; $('acct').hidden = false;
  ['acdel', 'acbye'].forEach(id => { delete $(id).dataset.sure; }); $('acdel').textContent = 'Delete my saved data'; $('acbye').textContent = 'Sign out';
  paintAcct();
  if (Cloud.user) { Cloud.sync(); if (Pals.state === 'ok') { if (acTab === 'friends') Pals.refresh(); } else if (Pals.state === 'rules') Pals.start(Cloud.user.uid); return; }
  const go = $('acgo'); go.disabled = true; go.lastChild.data = 'Sign in with Google';
  Cloud.load().then(() => { go.disabled = false; }, () => { go.disabled = false; go.lastChild.data = 'Try again'; CloudApp.error('No connection. Check your internet and try again.'); });
}
document.querySelectorAll('[data-acct]').forEach(b => b.addEventListener('click', () => openAcct(b.dataset.acct)));
document.querySelectorAll('[data-acx]').forEach(b => b.addEventListener('click', () => { $('acct').hidden = true; }));
$('acgo').addEventListener('click', () => { if (!Cloud.ready) { openAcct(acTab); return; } $('acmsg').hidden = true; Cloud.signIn(); });   // not loaded: that comes first
$('acbye').addEventListener('click', async () => {
  const b = $('acbye'), sure = !!b.dataset.sure;
  b.disabled = true;
  try {
    if (await Cloud.signOut(sure)) { $('acct').hidden = true; toast('Signed out', 'ok'); if (screen !== 'game') show(screen); }
    else { b.dataset.sure = '1'; b.textContent = 'Sign out anyway'; CloudApp.error('Your last games aren’t saved in your account yet. If you sign out now, they are lost.'); }
  } finally { b.disabled = false; }
});
$('acdel').addEventListener('click', async () => {
  const b = $('acdel');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to delete it for good'; return; }
  b.disabled = true;
  try { await Cloud.erase(); $('acct').hidden = true; toast('Saved data deleted', 'ok'); }
  catch (e) { CloudApp.error('Couldn’t delete it. Check your internet and try again.'); }
  b.disabled = false;
});

/* ---------- online ----------
   A room is first a lobby {ph:'lobby', host, mode, opts, seats:[{d: phone id, n: name}]}
   and then a game {ph:'game', seats, G}. Every phone scores its own player's darts and
   sends the whole game; the others show it. */
if (!CFG.did) { CFG.did = Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36)).join('').slice(0, 14); saveCfg(); }
let applying = false, lobby = null, linkT = 0, joining = false;
const ONLINE = ['x01', 'cricket', 'killer', 'shanghai', 'halveit', 'bobs', 'hiscore', 'atw'];
// a room has a size limit, so in a very long match the older turns are sent with less detail:
// first without the places of the darts, then with only what the turn scored
const thinLog = log => log.length < 600 ? log : log.map((v, i) => !v.d || i > log.length - 100 ? v
  : Object.assign({}, v, {d:log.length > 1800 && i < log.length - 400 ? [] : v.d.map(d => d.slice(0, 2))}));
const gameRoom = () => ({ph:'game', seats:G.names.map((n, i) => ({d:G.online.seats[i], n})), G:Object.assign({}, G, {cam:null, online:null, log:thinLog(G.log)})});
const inviteUrl = code => location.origin + location.pathname.replace(/index\.html$/, '') + '?join=' + code;
const goodSeats = s => Array.isArray(s) && s.length > 0 && s.length <= MAXP && s.every(x => x && typeof x.d === 'string' && typeof x.n === 'string');
const goodMode = m => typeof m === 'string' && ONLINE.includes(m);

function onPaint(view, msg) {
  $('onstart').hidden = view !== 'start'; $('onroom').hidden = view !== 'room';
  $('onmsg').textContent = msg || ''; $('onmsg').hidden = !msg;
}
function onOpts() {
  const id = $('onmode').value, md = MODES[id];
  $('ondesc').textContent = md.desc;
  paintOpts($('onopts'), id, 'on-');
}
function openOnline(code) {
  playWith = null; if (Pals.state === 'ok') Pals.refresh();
  if (!$('onmode').options.length) $('onmode').innerHTML = ONLINE.map(id => `<option value="${id}">${esc(MODES[id].name)}</option>`).join('');
  $('onmode').value = CFG.last.online || 'x01';
  $('onname').value = CFG.onName || CFG.me || CFG.names[0] || '';
  $('oncode').value = code || '';
  $('oncam').checked = CFG.last.cam !== false;
  onOpts(); onPaint('start');
  $('online').hidden = false;
}
const netWhy = e => e && e.message === 'noroom' ? 'No game with that code. Check it with your mate.'
  : e && e.message === 'full' ? 'That game is full: twelve players is the most.'
  : e && e.message === 'started' ? 'That game has already started. If you were in it, join with the same name as before.'
  : e && e.message === 'closed' ? 'That game was closed by the player who made it.'
  : e && e.message === 'taken' ? 'Somebody in that game already has this name. Pick another one.'
  : e && e.code === 'permission-denied' ? 'Online play isn’t switched on in the database yet.'
  : 'Couldn’t connect. Check your internet and try again.';
function onName() {
  const n = $('onname').value.trim();
  if (!n) { onPaint('start', 'Type your name first.'); $('onname').focus(); return ''; }
  if (CFG.me && !myNames().some(m => sameName(m, n))) CFG.mine = myNames().concat(n);      // counts for the profile too
  CFG.onName = n; CFG.last.cam = $('oncam').checked; saveCfg();
  return cleanRoom(n);
}
let netBusy = false;
async function netDo(fn) {
  if (netBusy) return;
  netBusy = true; onPaint('start', 'Connecting…');
  try { await fn(); } catch (e) { onPaint('start', netWhy(e)); }
  netBusy = false;
}
const createRoom = () => { const n = onName(); if (n) netDo(async () => {
  const mode = $('onmode').value, opts = readOpts(mode, 'on-');
  CFG.last.online = mode; saveCfg();
  await joinLive(await Net.create({ph:'lobby', host:CFG.did, mode, opts, seats:[{d:CFG.did, n}]}));
}); };
const joinRoom = () => { const n = onName(); if (n) netDo(async () => {
  const code = roomCode($('oncode').value);
  if (code.length < 6) throw new Error('noroom');
  await Net.mutate(code, d => {
    if (!goodSeats(d.seats)) throw new Error('noroom');
    if (d.ph === 'closed') throw new Error('closed');
    if (d.seats.some(s => s.d === CFG.did)) return null;             // back again
    const same = d.seats.find(s => sameName(s.n, n));
    if (d.ph === 'game') { if (!same) throw new Error('started'); same.d = CFG.did; return d; }   // new phone or cleared browser
    if (same) throw new Error('taken');
    if (d.seats.length >= MAXP) throw new Error('full');
    d.seats.push({d:CFG.did, n}); return d;
  });
  await joinLive(code);
}); };
const joinLive = code => (joining = true, Net).open(code, onRoom, up => {
  // a short drop is normal, so say something only when it lasts
  clearTimeout(linkT);
  if (up) { if (lastStatus.startsWith('Connection lost')) status('Connected again', 'ok'); }
  else linkT = setTimeout(() => status('Connection lost: reconnecting…', 'warn'), 4000);
}).catch(() => status('Connection lost: open the game again', 'warn'));

function onRoom(d, mine) {
  if (!d || !goodSeats(d.seats)) return;
  if (d.ph === 'closed') { if (lobby) { lobby = null; Net.close(); onPaint('start', netWhy(new Error('closed'))); } return; }
  if (d.ph === 'lobby') {
    if (!goodMode(d.mode)) return;
    lobby = d; paintLobby(); return;
  }
  const g = d.G;
  if (!g || !goodMode(g.mode) || !g.st || !Array.isArray(g.turn) || !Array.isArray(g.names) || g.names.length !== d.seats.length || !(g.cur >= 0 && g.cur < g.names.length)) return;
  const first = !G || !G.online || G.online.code !== Net.code;
  if (first && !lobby && !joining) return;
  joining = false;
  if (mine && !first) { Net.push(gameRoom()); return; }                 // thrown while there was no connection
  const was = first ? null : G;
  g.cam = first ? CFG.last.cam !== false : G.cam;
  g.online = {code:Net.code, seats:d.seats.map(s => s.d)};
  g.log = Array.isArray(g.log) ? g.log : [];
  const keep = G, keepU = U;
  G = g; U = [];
  applying = true;
  try { pv(); if (screen === 'game') { if (was && was.id !== g.id) D.reset(); } saveG(); render(); }
  catch (e) { G = keep; U = keepU; applying = false; return; }        // not a game this version understands
  applying = false;
  $('pick').hidden = true;
  if (!first) callRemote(was);
  if (first || lobby) {
    lobby = null; endInvites(); $('online').hidden = true;
    if (screen !== 'game') { if (G.cam) { calReturn = 'game'; show('cal'); } else show('game'); }
  }
}
// call what happened on the other phone
function callRemote(was) {
  if (was.id !== G.id) { speak(SAY.throws(G.names[G.cur])); return; }
  if (G.log.length <= was.log.length) return;
  const v = G.log[G.log.length - 1], who = G.names[v.p];
  if (G.over != null || G.leg != null) { speak(G.over < 0 ? SAY.draw() : (v.w && own('checkout', {name:who, score:v.r})) || (G.over != null ? SAY.win(G.names[G.over]) : G.st.end ? SAY.set(who) : SAY.leg(who))); return; }
  if (G.mode === 'x01') {
    if (v.r === 180) toast('180!', 'acc');
    speak([v.b ? own('bust', {name:who, score:v.d.reduce((t, d) => t + d[0] * d[1], 0)}) || SAY.bust() : SAY.total(v.r), SAY.require(G.names[G.cur], G.st.p[G.cur].score, G.st.dout)].join('. '));
  } else speak([SAY.tr(G.msg.replace(/^[^:]*: /, '')), SAY.throws(G.names[G.cur])].filter(Boolean).join('. '));
}
function paintLobby() {
  const mine = lobby.host === CFG.did, n = lobby.seats.length, md = MODES[lobby.mode];
  onPaint('room');
  $('oncodeb').textContent = Net.code;
  $('onwhat').textContent = md.name + (md.opts.some(o => o.match) ? ' · ' + matchText(lobby.opts).toLowerCase() : '') + md.opts.filter(o => !o.match).map(o => { const c = o.ch.find(c => c[0] === lobby.opts[o.id]); return c ? ` · ${o.label.toLowerCase()}: ${c[1].toLowerCase()}` : ''; }).join('');
  $('onseats').innerHTML = lobby.seats.map((s, i) => `<li style="--pc:${PCOL[i]}"><i>${letter(s.n)}</i>${esc(s.n)}${s.d === CFG.did ? '<small>you</small>' : ''}</li>`).join('');
  paintLobbyPals(); if (playWith) { const id = playWith; playWith = null; sendInvite(id); }
  $('ongo').hidden = !mine; $('ongo').disabled = n < 2;
  $('onwait').textContent = n < 2 ? 'Send the code or the link to your mates.' : mine ? `${n} players are in. Start when everyone has joined.` : `Waiting for ${(lobby.seats.find(s => s.d === lobby.host) || lobby.seats[0]).n} to start the game.`;
}
function leaveRoom() {
  endInvites();
  if (lobby) {
    const code = Net.code, me = CFG.did;
    lobby = null; Net.close();
    Net.mutate(code, d => d.ph !== 'lobby' ? null : d.host === me ? Object.assign(d, {ph:'closed'}) : Object.assign(d, {seats:d.seats.filter(s => s.d !== me)})).catch(() => {});
  }
  $('online').hidden = true;
}
$('ongo').addEventListener('click', () => {
  if (!lobby || lobby.seats.length < 2) return;
  const l = lobby; lobby = null; endInvites();
  newGame({mode:l.mode, opts:l.opts, names:l.seats.map(s => s.n), cam:CFG.last.cam !== false, online:{code:Net.code, seats:l.seats.map(s => s.d)}});
  $('online').hidden = true;
  if (G.cam) { calReturn = 'game'; show('cal'); } else show('game');
});
$('oncreate').addEventListener('click', createRoom);
$('onform').addEventListener('submit', e => { e.preventDefault(); joinRoom(); });
$('onx').addEventListener('click', leaveRoom);
$('onleave').addEventListener('click', leaveRoom);
$('onmode').addEventListener('change', onOpts);
$('oncode').addEventListener('input', () => { $('oncode').value = roomCode($('oncode').value.replace(/^.*join=/i, '')); });
$('oninvite').addEventListener('click', async () => {
  const url = inviteUrl(Net.code);
  try { if (navigator.share) { await navigator.share({title:'Darts cam', text:`Play darts with me. Game code: ${Net.code}`, url}); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); $('oninvite').textContent = 'Link copied'; setTimeout(() => { $('oninvite').textContent = 'Invite'; }, 2000); }
  catch (e) { onPaint('room', url); }
});

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-group],[data-act]');
  if (!b) return;
  if (b.dataset.go === 'lens' && LAPTOP) askPhone(); else if (b.dataset.go) show(b.dataset.go);
  if (b.dataset.act === 'online') openOnline();
  if (b.dataset.group) openSetup(b.dataset.group);
  if (b.dataset.act === 'startcam') Cam.start().then(() => { calBanner(); render(); });
});
function resumeGame(g) {
  G = g; U = []; D.reset(); show('game');
  if (G.online) joinLive(G.online.code); else Net.close();
}
$('rgo').addEventListener('click', () => resumeGame(games.find(g => g.id === $('resume').dataset.id)));
$('rdrop').addEventListener('click', () => { dropGame($('resume').dataset.id); renderHome(); });
$('histlist').addEventListener('click', e => {
  const b = e.target.closest('.hrow');
  if (!b) return;
  const g = games.find(x => x.id === b.dataset.id);
  if (g && g.over == null) resumeGame(g);
});
$('histclear').addEventListener('click', () => {
  const b = $('histclear');
  if (b.dataset.sure) { games = games.filter(g => g.over == null); SV('games', games); Cloud.cleared('clr'); delete b.dataset.sure; b.textContent = 'Clear finished games'; renderHist(); }
  else { b.dataset.sure = '1'; b.textContent = 'Tap again to clear'; }
});

// calibration screen
$('zoom').addEventListener('input', () => {
  setZoom(+$('zoom').value);
  if (!manual) { lastSeen = 0; look = null; }
});
$('zwide').addEventListener('click', () => { setZoom(CFG.zoom < 0.95 ? 1 : Cam.min()); if (!manual) { lastSeen = 0; look = null; } });
$('calmode').addEventListener('click', () => { manual = !manual; if (!manual) { lastSeen = 0; findOnce(); } else if (!cal) { cal = DEFAULT_CAL.map(p => p.slice()); calOk = true; setH(); } calBanner(); });
document.querySelectorAll('.flip').forEach(b => b.addEventListener('click', () => { Cam.facing = Cam.facing === 'environment' ? 'user' : 'environment'; CFG.cam = ''; saveCfg(); Cam.stop(); cal = grid = rings = null; calOk = false; setH(); Cam.start().then(() => { calBanner(); render(); }); }));
$('calplay').addEventListener('click', () => {
  rebuild();
  if (manual && calOk) findRings();
  if (calReturn === 'new') { newGame(pending); pending = null; show('game'); }
  else show(calReturn);
});
$('calx').addEventListener('click', () => { if (calReturn === 'new') { pending = null; show('home'); } else show(calReturn); });
$('calback').addEventListener('click', () => $('calx').click());
$('calhelp').addEventListener('click', () => show('guide'));

// game screen
$('gback').addEventListener('click', () => show('home'));
$('grecal').addEventListener('click', () => { calReturn = 'game'; show('cal'); });
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled && !away()) openPick(+b.dataset.i); });
$('add').addEventListener('click', () => openPick(G.turn.length));
$('undo').addEventListener('click', undo);
$('wu').addEventListener('click', undo);
$('next').addEventListener('click', () => { if (G.over != null || G.leg != null || away()) return; push(); endTurn(); });
$('nl').addEventListener('click', nextLeg);
$('bullp').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b && G && G.bull) { push(); startWith(+b.dataset.p); } });
$('rematch').addEventListener('click', () => { newGame({mode:G.mode, opts:G.opts, names:G.names, tm:G.tm, cam:G.cam, bot:G.bot, lvl:G.lvl, first:G.first, online:G.online}); render(); });
$('ostats').addEventListener('click', () => show('stats'));
$('ohome').addEventListener('click', () => show('home'));
// shown in the game, so that it can be seen when the calls are off; turning them on says something at once
function paintSound() { $('snd').classList.toggle('off', !CFG.voice); $('snd').setAttribute('aria-pressed', !!CFG.voice); }
$('snd').addEventListener('click', () => { CFG.voice = !CFG.voice; saveCfg(); paintSound(); toast(CFG.voice ? 'Sound on' : 'Sound off', CFG.voice ? 'ok' : ''); if (CFG.voice) { Clips.unlock(); speak(SAY.total(100)); } });
$('emptyb').addEventListener('click', () => { D.reset(true, true); status('Empty board captured', 'ok'); });

// settings
document.querySelectorAll('input.line').forEach(i => i.addEventListener('input', () => { CFG.lines = Object.assign({}, CFG.lines, {[i.dataset.k]:i.value}); saveCfg(); }));
$('linetest').addEventListener('click', () => {
  const v = {name:'Greg', score:180};
  speak([own('checkout', v) || SAY.win('Greg'), own('bust', v) || SAY.bust(), own('t180', v) || SAY.total(180)].join('. '));
});
$('voice').addEventListener('change', () => { CFG.voice = $('voice').checked; saveCfg(); if (CFG.voice) speak(SAY.total(100)); });
$('lang').addEventListener('change', () => { CFG.lang = $('lang').value; saveCfg(); paintVoices(); speak(SAY.require('', 121, true)); });
$('vpick').addEventListener('change', () => { CFG.voices = Object.assign({}, CFG.voices, {[HU() ? 'hu' : 'en']:$('vpick').value}); saveCfg(); Clips.unlock(); speak(SAY.require('', 121, true)); });
$('sens').addEventListener('input', () => { CFG.sens = +$('sens').value; $('sensv').textContent = CFG.sens; saveCfg(); });
$('tip').addEventListener('change', () => { CFG.tip = $('tip').value; saveCfg(); });
$('dbg').addEventListener('change', () => { CFG.dbg = $('dbg').checked; saveCfg(); });
$('cam').addEventListener('change', () => { if (CFG.phone) usePhone(false); CFG.cam = $('cam').value; saveCfg(); Cam.stop(); paintCam(); });
$('setcal').addEventListener('click', () => { calReturn = 'set'; show('cal'); });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('acct').hidden = true; if (!$('online').hidden) leaveRoom(); $('setup').hidden = true; $('pick').hidden = true; }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && screen === 'game') { e.preventDefault(); undo(); }
});

show('home');
Cloud.start(CloudApp);
paintAcct();
draw();
{ const j = roomCode(new URLSearchParams(location.search).get('join')); if (j) { history.replaceState(null, '', location.pathname); openOnline(j); } }
// the QR code on the laptop was scanned: this phone is its camera
{ const j = roomCode(new URLSearchParams(location.search).get('cam')); if (j.length === 6) { if (!TEST) history.replaceState(null, '', location.pathname); show('lens'); $('lensin').value = j; $('lensform').requestSubmit(); } }
{ const j = friendCode(new URLSearchParams(location.search).get('friend')); if (j.length === 8) { try { sessionStorage.setItem('dcam-fr', j); } catch (e) {} if (!TEST) history.replaceState(null, '', location.pathname); openAcct('friends'); } }
if (!TEST) { loop(); finder(); }

if (TEST) window.__dc = {SAY, grid:(x, y) => ap(Hb2i, x, y), 
  use, show, findOnce, Cam, setZoom, newGame: p => { newGame(p); show('game'); },
  setCal(pts) { cal = pts; calOk = true; manual = true; setH(); findRings(); rebuild(); }, gridOf:() => grid, Link, rings:v => { if (v !== undefined) rings = v; return rings; }, findRings,
  addDart, slim, Cloud, Pals, mySums, arch:v => { arch = v; trimArch(); saveAll(); }, all:() => ({games, arch}), Net, Clips, guidance, calBanner, look: () => look, SAY, speak, CFG, gameFind, shown: () => shown,
  step() { if (detecting()) D.step(Cam.src, Cam.crop()); },
  save: saveG, state: () => G, cal: () => cal, calOk: () => calOk,
};
}
