/* Darts cam — sign in with Google and keep games, statistics and settings in the account.
   dartsave/{uid}             {j: settings as JSON, t: when they were changed, s: server time}
   dartsave/{uid}/games/{id}  {j: one game as JSON ('' = thrown away), t: when it was last played, s: server time}
   Everything also stays on the phone, so the app works without a connection; what changed is
   remembered in `st.d` and sent later. When two devices have the same game, the newer one wins.
   Rules: see firestore.rules. */

const GCID = '61422756236-606di3j5gv5hdrf1japnhco3qe7hg2hj.apps.googleusercontent.com';   // public web client id
const goodId = id => typeof id === 'string' && /^[a-z0-9]{6,30}$/.test(id);

const Cloud = {
  user:null, state:'off', last:0, app:null, ready:null, timer:0, run:null, again:false,
  st:{},                                   // {uid, at: newest server time seen, d: {id: changed at}, cfg, clr, rst, wipe}
  keep() { try { localStorage.setItem('dcam-sync', JSON.stringify(this.st)); } catch (e) {} },
  say(state) { this.state = state; this.app.paint(); },

  start(app) {
    this.app = app;
    try { this.st = JSON.parse(localStorage.getItem('dcam-sync')) || {}; } catch (e) {}
    const h = new URLSearchParams(location.hash.slice(1)), tok = h.get('access_token');
    if (tok || h.get('error')) {           // back from Google (app on the home screen)
      const st = localStorage.getItem('dcam-gst');
      localStorage.removeItem('dcam-gst');
      history.replaceState(null, '', location.pathname);
      if (tok && st && h.get('state') === st) { this.say('wait'); this.load().then(() => this.withToken(null, tok)).catch(e => this.fail(e)); return; }
    }
    if (this.st.uid) { this.say('wait'); this.load().catch(() => this.say('offline')); }
    const wake = () => { if (this.st.uid && document.visibilityState === 'visible') this.load().then(() => this.sync()).catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); else if (this.user && this.dirty()) this.sync(); });
    addEventListener('online', wake);
  },
  load() {
    if (this.ready) return this.ready;
    this.ready = Net.load(true).then(() => new Promise(ok => {
      firebase.auth().onAuthStateChanged(u => {
        const was = this.user;
        this.user = u;
        if (u) { this.say('busy'); if (!was || was.uid !== u.uid) this.sync(); } else this.say('off');
        ok();
      });
    }));
    this.ready.catch(() => { this.ready = null; });
    return this.ready;
  },
  withToken: (id, access) => firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(id, access)),
  // the Google window may only open straight from a tap, so everything is loaded before the button works
  async signIn() {
    if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
      // an app on the home screen gets nothing back from a pop-up: go to Google and come back
      const st = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('dcam-gst', st);
      location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({client_id:GCID, redirect_uri:location.origin + location.pathname.replace(/index\.html$/, ''),
        response_type:'token', scope:'openid email profile', state:st, prompt:'select_account'});
      return;
    }
    const p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({prompt:'select_account'});
    try { await firebase.auth().signInWithPopup(p); } catch (e) { this.fail(e); }
  },
  fail(e) {
    const c = e && e.code || '';
    this.say(this.user ? 'offline' : 'off');
    if (/popup-closed|cancelled-popup|user-cancelled/.test(c)) return;
    this.app.error(/blocked/.test(c) ? 'Your browser blocked the Google window. Allow pop-ups for this page and try again.'
      : /network/.test(c) || !c ? 'No connection. Check your internet and try again.' : `Sign-in didn’t work (${c.replace('auth/', '')}). Please try again.`);
  },

  dirty() { return !!(this.st.cfg || this.st.wipe || Object.keys(this.st.d || {}).length); },
  touch(id, over) {                        // a game changed on this phone
    if (!goodId(id)) return;
    (this.st.d = this.st.d || {})[id] = Date.now(); this.keep(); this.soon(over ? 700 : 6000);
  },
  touchCfg() { this.st.cfg = 1; this.keep(); this.soon(4000); },
  cleared(k) { if (!this.st.uid) return; this.st[k] = Date.now(); this.st.cfg = 1; if (k === 'rst') this.st.wipe = 1; this.keep(); this.soon(300); },
  soon(ms) {
    if (!this.user) return;
    clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), ms);
  },
  sync() {
    if (!this.user) return Promise.resolve();
    if (this.run) { this.again = true; return this.run; }
    clearTimeout(this.timer);
    this.say('busy');
    this.run = this.pass(this.user.uid).then(() => { this.last = Date.now(); this.say('ok'); },
      e => this.say(e && e.code === 'permission-denied' ? 'rules' : 'offline'))
      .then(() => { this.run = null; if (this.again) { this.again = false; if (this.state === 'ok') return this.sync(); } });
    return this.run;
  },
  // Firestore waits for ever without a connection; give up after a while and try again later
  net: p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000))]),
  async pass(uid) {
    const me = firebase.firestore().collection('dartsave').doc(uid), col = me.collection('games'), now = () => firebase.firestore.FieldValue.serverTimestamp();
    const same = () => { if (!this.user || this.user.uid !== uid) throw new Error('switched'); };
    const linked = this.st.uid === uid, since = linked ? this.st.at || 0 : 0;
    const [ps, gs] = await this.net(Promise.all([me.get({source:'server'}),
      (since ? col.where('s', '>', firebase.firestore.Timestamp.fromMillis(since - 15000)) : col).orderBy('s', 'desc').limit(600).get({source:'server'})]));
    same();
    const parse = t => { try { return JSON.parse(t); } catch (e) { return null; } };
    const prof = ps.exists ? parse(ps.data().j) || {} : null;
    if (!linked) {
      // first time for this account on this phone: what was played here as a guest joins the account,
      // what belongs to another account does not
      const other = this.st.uid ? this.st.d || {} : null;
      this.st = {uid, at:0, d:{}, cfg:prof ? 0 : 1, clr:prof && prof.clr || 0, rst:prof && prof.rst || 0};
      this.app.link(other).filter(goodId).forEach(id => { this.st.d[id] = Date.now(); });
      if (prof && prof.cfg) this.app.setCfg(prof.cfg);
    } else if (prof) {
      const clr = Math.max(this.st.clr || 0, prof.clr || 0), rst = Math.max(this.st.rst || 0, prof.rst || 0);
      if (clr > (this.st.clr || 0) || rst > (this.st.rst || 0)) this.app.wipe(clr, rst);
      if (clr > (prof.clr || 0) || rst > (prof.rst || 0)) this.st.cfg = 1;
      this.st.clr = clr; this.st.rst = rst;
      if (prof.cfg && (prof.cfg.ct || 0) > (this.app.getCfg().ct || 0)) this.app.setCfg(prof.cfg);
    }
    let at = this.st.at || 0;
    const news = [];
    gs.forEach(s => { const d = s.data(); at = Math.max(at, d.s ? d.s.toMillis() : 0); if (goodId(s.id)) news.push({id:s.id, t:d.t, g:d.j ? parse(d.j) : null, gone:!d.j}); });
    // taken over from another device: no longer something to send
    this.app.merge(news, this.st.clr || 0, this.st.rst || 0).forEach(id => { delete this.st.d[id]; });
    this.st.at = at; this.keep();

    if (this.st.wipe) {                    // statistics were reset: remove the old games from the account too
      await this.clear(col, this.st.rst); same();
      this.app.ids().filter(goodId).forEach(id => { this.st.d[id] = this.st.d[id] || Date.now(); });
      this.st.wipe = 0; this.keep();
    }
    const todo = Object.entries(this.st.d || {}).map(([id, v]) => ({id, v, p:this.app.game(id)}));
    for (let i = 0; i < todo.length; i += 20) {
      const part = todo.slice(i, i + 20), b = firebase.firestore().batch();
      const send = part.filter(x => x.p && x.p.j.length < 900000);
      send.forEach(x => b.set(col.doc(x.id), {j:x.p.j, t:x.p.t, s:now()}));
      if (send.length) await this.net(b.commit());
      same();
      part.forEach(x => { if (this.st.d[x.id] === x.v) delete this.st.d[x.id]; });   // unless it changed meanwhile
      this.keep();
    }
    if (this.st.cfg) {
      const cfg = this.app.getCfg();
      this.st.cfg = 0;
      try { await this.net(me.set({j:JSON.stringify({cfg, clr:this.st.clr || 0, rst:this.st.rst || 0}), t:cfg.ct || 0, s:now()})); }
      catch (e) { this.st.cfg = 1; this.keep(); throw e; }
      this.keep();
    }
  },
  async clear(col, upTo) {
    for (;;) {
      const s = await this.net((upTo ? col.where('t', '<=', upTo) : col).limit(200).get({source:'server'}));
      if (s.empty) return;
      const b = firebase.firestore().batch(); s.forEach(d => b.delete(d.ref)); await this.net(b.commit());
    }
  },
  // signing out takes the account's games off this phone, once they are safely saved
  async signOut(anyway) {
    if (!anyway) { await this.sync(); if (this.state !== 'ok' || this.dirty()) return false; }
    clearTimeout(this.timer);
    Pals.stop();
    this.st = {}; this.keep(); this.app.empty();
    await firebase.auth().signOut();
    return true;
  },
  async erase() {
    const uid = this.user.uid, me = firebase.firestore().collection('dartsave').doc(uid);
    if (this.run) await this.run;
    clearTimeout(this.timer);
    await Pals.erase(uid);
    await this.clear(me.collection('games')); await this.net(me.delete());
    this.st = {}; this.keep();
    await firebase.auth().signOut();
  },
};
