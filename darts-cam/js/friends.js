/* Darts cam — profiles, friends and invitations, for players who are signed in.
   dartspro/{uid}            {n: name, p: picture (small data URL or ''), c: friend code, j: numbers as JSON, s: time}
                             only the player and those with a request or friendship between them can read it
   dartscode/{CODE}          {u: uid}: finds the player behind a friend code
   dartsfr/{uidA_uidB}       {m: [uidA, uidB] sorted, f: who asked, ok: accepted, s: time}
   dartsinv/{to}/in/{from}   {c: room code, g: what is played, s: time}: friends only, one per sender
   Rules: see firestore.rules. */

const friendCode = s => String(s || '').toUpperCase().replace(/^.*FRIEND=/, '').replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 8);
const goodPic = p => typeof p === 'string' && p.length < 60000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : '';
const INVITE_MS = 30 * 60000;

const Pals = {
  app:null, uid:'', state:'off', code:'', sent:'', list:[], inv:[], pro:{}, stops:[], busy:null,
  col: n => firebase.firestore().collection(n),
  now: () => firebase.firestore.FieldValue.serverTimestamp(),
  pair: (a, b) => a < b ? [a, b] : [b, a],
  fr(b) { return this.col('dartsfr').doc(this.pair(this.uid, b).join('_')); },
  say(s) { this.state = s; this.app.pals(); },

  async start(uid) {
    if (this.uid === uid && ['ok', 'busy'].includes(this.state)) return;
    this.stop(); this.uid = uid; this.say('busy');
    const here = () => { if (this.uid !== uid) throw new Error('switched'); };
    try {
      const me = await Cloud.net(this.col('dartspro').doc(uid).get({source:'server'})); here();
      const d = me.exists ? me.data() : null;
      this.code = d ? d.c : await this.newCode(uid); here();
      this.sent = d ? JSON.stringify([d.n, d.p, d.j]) : '';
      await this.publish(); here();
      const bad = e => { if (this.uid === uid) { this.halt(); this.say(e && e.code === 'permission-denied' ? 'rules' : 'offline'); } };
      this.stops.push(this.col('dartsfr').where('m', 'array-contains', uid).limit(200).onSnapshot({includeMetadataChanges:true}, q => {
        const l = [];
        q.forEach(s => { const v = s.data(), o = v.m.find(x => x !== uid); if (o) l.push({uid:o, ok:!!v.ok, mine:v.f === uid, wait:s.metadata.hasPendingWrites}); });
        this.list = l;
        l.forEach(f => { if (!this.pro[f.uid] && !f.wait) this.look(f.uid); });
        this.app.pals();
      }, bad));
      this.stops.push(this.col('dartsinv').doc(uid).collection('in').limit(50).onSnapshot(q => {
        this.inv = [];
        q.forEach(s => { const v = s.data(), c = roomCode(v.c); if (c.length === 6 && v.s) this.inv.push({from:s.id, c, g:cleanRoom(String(v.g || '')), t:v.s.toMillis()}); });
        this.inv.sort((a, b) => b.t - a.t);
        this.app.pals();
      }, bad));
      this.say('ok');
    } catch (e) { if (this.uid === uid) { this.halt(); this.say(e && e.code === 'permission-denied' ? 'rules' : 'offline'); } }
  },
  halt() { this.stops.forEach(f => f()); this.stops = []; },
  stop() { this.halt(); Object.assign(this, {uid:'', state:'off', code:'', sent:'', list:[], inv:[], pro:{}}); },
  async newCode(uid) {
    for (let n = 0; ; n++) {
      const c = [...crypto.getRandomValues(new Uint8Array(8))].map(b => ROOM_ABC[b % 32]).join('');
      try { await Cloud.net(this.col('dartscode').doc(c).set({u:uid})); return c; } catch (e) { if (n > 1) throw e; }
    }
  },
  // sends the own profile when something in it changed
  async publish() {
    const uid = this.uid, p = this.app.profile(), sig = JSON.stringify([p.n, p.p, p.j]);
    if (!uid || !this.code || !p.n || sig === this.sent) return;
    await Cloud.net(this.col('dartspro').doc(uid).set({n:p.n, p:p.p, j:p.j, c:this.code, s:this.now()}));
    if (this.uid === uid) this.sent = sig;
  },
  async look(id) {
    const uid = this.uid;
    try {
      const s = await this.col('dartspro').doc(id).get({source:'server'});
      if (this.uid !== uid) return;
      const d = s.exists ? s.data() : {n:'', j:'{}'}, st = {};
      let j = {}; try { j = JSON.parse(d.j) || {}; } catch (e) {}
      for (const k of SUMS) st[k] = Number.isFinite(j[k]) ? j[k] : 0;
      this.pro[id] = {name:cleanRoom(String(d.n || '')).slice(0, 20) || 'Player', pic:goodPic(d.p), st};
      this.app.pals();
    } catch (e) {}
  },
  refresh() { this.list.forEach(f => this.look(f.uid)); },
  friends() { return this.list.filter(f => f.ok).map(f => Object.assign({}, f, this.pro[f.uid] || {name:'…', pic:'', st:null})).sort((a, b) => a.name.localeCompare(b.name)); },

  // returns a line that says what happened
  async add(text) {
    const c = friendCode(text);
    if (c.length < 8) throw new Error('That isn’t a full friend code: it has 8 letters and digits.');
    if (c === this.code) throw new Error('That’s your own code. Send it to a friend.');
    const s = await Cloud.net(this.col('dartscode').doc(c).get({source:'server'}));
    if (!s.exists) throw new Error('Nobody has that code. Check it with your friend.');
    const id = s.data().u, f = this.list.find(f => f.uid === id);
    if (id === this.uid) throw new Error('That’s your own code. Send it to a friend.');
    if (f && f.ok) return 'You’re already friends.';
    if (f && !f.mine) { await this.accept(id); return 'You’re friends now.'; }
    if (!f) await Cloud.net(this.fr(id).set({m:this.pair(this.uid, id), f:this.uid, ok:false, s:this.now()}));
    return 'Request sent. They have to accept it.';
  },
  accept(id) { return Cloud.net(this.fr(id).update({ok:true, s:this.now()})); },
  async remove(id) {
    await Cloud.net(this.fr(id).delete());
    delete this.pro[id];
    this.drop(id); this.withdraw(id);
  },
  invite(id, c, g) { return Cloud.net(this.col('dartsinv').doc(id).collection('in').doc(this.uid).set({c, g:g.slice(0, 80), s:this.now()})); },
  withdraw(id) { this.col('dartsinv').doc(id).collection('in').doc(this.uid).delete().catch(() => {}); },
  drop(from) { this.col('dartsinv').doc(this.uid).collection('in').doc(from).delete().catch(() => {}); },
  async erase(uid) {
    const all = [this.col('dartspro').doc(uid)];
    try {
      const me = await Cloud.net(all[0].get({source:'server'}));
      if (me.exists) all.push(this.col('dartscode').doc(me.data().c));
      (await Cloud.net(this.col('dartsfr').where('m', 'array-contains', uid).get({source:'server'}))).forEach(s => all.push(s.ref));
      (await Cloud.net(this.col('dartsinv').doc(uid).collection('in').get({source:'server'}))).forEach(s => all.push(s.ref));
    } catch (e) { if (e && e.code === 'permission-denied') { this.stop(); return; } throw e; }    // friends were never switched on
    this.stop();
    for (let i = 0; i < all.length; i += 400) { const b = firebase.firestore().batch(); all.slice(i, i + 400).forEach(r => b.delete(r)); await Cloud.net(b.commit()); }
  },
};
