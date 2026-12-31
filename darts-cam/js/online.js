/* Darts cam — online games.
   One Firestore document per room, darts/{CODE}: {r: revision, j: the whole room as JSON, t: time}.
   Every write must raise the revision by exactly one (the security rules check it), so when two
   phones write at once the second is refused and takes over the newer room instead.
   Rules: see firestore.rules. The config below is the public web config, not a secret. */

const FBC = {apiKey:'AIzaSyCvnn_Lb-L7qiyh1X9a2diM78kIhlGOJ3Y', authDomain:'learnyourwords.firebaseapp.com', projectId:'learnyourwords', appId:'1:61422756236:web:a83aa5102bf609bc4976a9'};
const ROOM_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCode = s => String(s || '').toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6);

// a room comes from someone else's phone: keep only plain data, and no text that could act as markup
function cleanRoom(v, depth = 0) {
  if (typeof v === 'string') return v.slice(0, 200).replace(/[<>&"]/g, '').replace(/'/g, '’');
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean' || v == null) return v == null ? null : v;
  if (depth > 9) return null;
  if (Array.isArray(v)) return v.slice(0, 4000).map(x => cleanRoom(x, depth + 1));
  const o = {};
  for (const k of Object.keys(v)) if (/^\w{1,30}$/.test(k) && k !== '__proto__') o[k] = cleanRoom(v[k], depth + 1);
  return o;
}

const Net = {
  code:'', rev:0, stop:null, onRoom:null, onLink:null,
  got:{},
  script(m) {
    return this.got[m] || (this.got[m] = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = `https://www.gstatic.com/firebasejs/10.12.2/firebase-${m}-compat.js`;
      s.onload = ok; s.onerror = () => { s.remove(); delete this.got[m]; no(new Error('offline')); };
      document.head.appendChild(s);
    }));
  },
  async load(auth) {
    await this.script('app');
    await Promise.all([this.script('firestore'), auth && this.script('auth')]);
    const q = new URLSearchParams(location.search), emu = q.has('test') && q.get('emu');
    if (!firebase.apps.length) {
      firebase.initializeApp(FBC);
      if (emu) firebase.firestore().useEmulator('127.0.0.1', +emu);
    }
    if (auth && emu && !this.emuAuth) { this.emuAuth = true; firebase.auth().useEmulator('http://127.0.0.1:' + q.get('emua'), {disableWarnings:true}); }
  },
  doc: code => firebase.firestore().collection('darts').doc(code),
  pack: (r, data) => ({r, j:JSON.stringify(data), t:firebase.firestore.FieldValue.serverTimestamp()}),
  async read(code) {
    const s = await this.doc(code).get({source:'server'});
    return s.exists ? {r:s.data().r, data:cleanRoom(JSON.parse(s.data().j))} : null;
  },
  async create(data) {
    await this.load();
    for (let n = 0; ; n++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(b => ROOM_ABC[b % 32]).join('');
      try { await this.doc(code).set(this.pack(1, data)); return code; }
      catch (e) { if (n > 1) throw e; }        // that code was taken: try another
    }
  },
  // read the room, change it, write it back; again if someone else was faster
  async mutate(code, fn) {
    await this.load();
    for (let n = 0; ; n++) {
      const cur = await this.read(code);
      if (!cur) throw new Error('noroom');
      const next = fn(cur.data);
      if (!next) return cur.data;
      try { await this.doc(code).set(this.pack(cur.r + 1, next)); return next; }
      catch (e) { if (n > 4) throw e; }
      await new Promise(ok => setTimeout(ok, 80 + Math.random() * 250));
    }
  },
  async open(code, onRoom, onLink) {
    this.close();
    this.code = code; this.rev = 0; this.onRoom = onRoom; this.onLink = onLink;
    await this.load();
    if (this.code !== code) return;
    this.stop = this.doc(code).onSnapshot({includeMetadataChanges:true}, s => {
      if (this.code !== code) return;
      onLink(!s.metadata.fromCache);
      if (s.exists && !s.metadata.hasPendingWrites && !s.metadata.fromCache) this.take(s.data());
    }, () => onLink(false));
  },
  // the revision this phone last shared with the room, and whether it has played on since (un):
  // darts thrown without a connection must survive the page being closed
  // shortcut: one room at a time, keep one per code when people play several online games at once
  note(r, un) { try { localStorage.setItem('dcam-net', JSON.stringify({c:this.code, r, un})); } catch (e) {} },
  last() { try { const k = JSON.parse(localStorage.getItem('dcam-net')); if (k && k.c === this.code) return k; } catch (e) {} return {r:0}; },
  take(d, force) {
    if (!force && d.r <= this.rev) return;
    this.rev = d.r;
    const k = this.last(), mine = !force && !!k.un && k.r === d.r;     // nobody else has played since
    if (!mine) this.note(d.r, false);
    let data = null;
    try { data = cleanRoom(JSON.parse(d.j)); } catch (e) { return; }
    this.onRoom(data, mine);
  },
  push(data) {
    if (!this.code) return;
    this.note(this.last().r, true);
    if (!window.firebase || !this.rev) return;
    const code = this.code, r = ++this.rev;
    this.doc(code).set(this.pack(r, data)).then(() => { if (this.code === code) this.note(r, r < this.rev); }, () => {
      // refused: another phone was faster. Take over what the room holds now
      clearTimeout(this.again);
      this.again = setTimeout(() => this.doc(code).get({source:'server'}).then(s => { if (this.code === code && s.exists) this.take(s.data(), true); }).catch(() => {}), 60);
    });
  },
  close() { if (this.stop) this.stop(); this.stop = null; this.code = ''; this.rev = 0; },
};
