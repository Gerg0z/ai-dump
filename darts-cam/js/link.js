/* Darts cam — a phone as the camera of another device.
   The laptop runs the whole app; the phone only sends its picture, straight over the Wi-Fi (WebRTC).
   To find each other they use a room like the online games: {ph:'cam', h: this opening of the laptop's side,
   o: the phone's offer {h, id, z, sdp}, a: the laptop's answer {id, sdp}}. No picture goes through the room. */
const Link = {
  role:'', code:'', state:'', stream:null, z:1, pc:null, ch:null, h:'', id:'', off:null, tries:0, t0:0, tick:0, onState:() => {},
  newId: () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(36)).join(''),
  set(s) { if (this.state !== s) { this.state = s; this.onState(s); } },
  // the laptop: opens its room (the one from last time, so that the phone's code stays the same)
  async host(code) {
    this.close(); this.role = 'host'; this.h = this.newId(); this.set('wait');
    const me = this.h, room = {ph:'cam', h:me};
    try {
      let ok = false;
      if (code) try { await Net.mutate(code, r => r.ph === 'cam' ? room : null).then(r => { ok = r.ph === 'cam'; }); } catch (e) { if (e.message !== 'noroom') throw e; }
      if (!ok) code = await Net.create(room);
      if (this.h !== me) return '';
      this.code = code; this.watch(d => { if (d.h === me && d.o && d.o.h === me && d.o.id !== this.id) this.answer(d.o); });
      this.onState(this.state);
      return code;
    } catch (e) { if (this.h === me) { this.role = ''; this.set('error'); } return ''; }
  },
  // the phone: sends this picture to the laptop with that code
  async join(code, stream, z) {
    this.close(); this.role = 'cam'; this.stream = stream; this.z = z; this.code = code; this.set('wait');
    try {
      await Net.load();
      const r = await Net.read(code);
      if (this.code !== code) return;
      if (!r || r.data.ph !== 'cam') { this.close(); this.set('nocode'); return; }
      this.watch(d => {
        if (d.ph !== 'cam') return;
        if (d.h !== this.h) { this.h = d.h; this.tries = 0; this.offer(); }
        else if (d.a && d.a.id === this.id && this.pc && this.pc.signalingState === 'have-local-offer') this.pc.setRemoteDescription({type:'answer', sdp:d.a.sdp}).catch(() => {});
      });
      this.tick = setInterval(() => { if (this.state !== 'live' && this.h && Date.now() - this.t0 > (this.tries < 6 ? 12000 : 45000)) this.offer(); }, 2000);
    } catch (e) { if (this.code === code) { this.close(); this.set('error'); } }
  },
  watch(f) {
    this.off = Net.doc(this.code).onSnapshot(s => {
      let d = null; try { d = s.exists && !s.metadata.hasPendingWrites ? JSON.parse(s.data().j) : null; } catch (e) {}
      if (d && typeof d === 'object') f(d);
    }, () => {});
  },
  peer() {
    this.drop();
    const pc = this.pc = new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    let t = 0;
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      clearTimeout(t);
      const s = pc.connectionState, lost = () => { if (this.pc === pc) { this.drop(); this.set('wait'); if (this.role === 'cam') { this.tries = 0; this.offer(); } } };
      if (s === 'connected') { this.tries = 0; if (this.role === 'cam') { this.tune(); this.set('live'); } }
      else if (s === 'failed') { if (this.state === 'live') lost(); }
      else if (s === 'disconnected') t = setTimeout(lost, 4000);      // a short hiccup mends itself
    };
    return pc;
  },
  // all ways to reach this device have to be in the text: wait for them, but not for ever
  ready: pc => new Promise(ok => { const go = () => { if (pc.iceGatheringState === 'complete') ok(); }; pc.onicegatheringstatechange = go; setTimeout(ok, 2000); go(); }),
  async offer() {
    const pc = this.peer(), id = this.id = this.newId(), h = this.h;
    this.tries++; this.t0 = Date.now();
    try {
      this.stream.getVideoTracks().forEach(t => { try { t.contentHint = 'detail'; } catch (e) {} pc.addTrack(t, this.stream); });
      this.ch = pc.createDataChannel('z'); this.ch.onopen = () => this.lens(this.z);
      await pc.setLocalDescription(await pc.createOffer()); await this.ready(pc);
      if (this.pc === pc) await Net.mutate(this.code, r => r.h === h ? {ph:'cam', h, o:{h, id, sdp:pc.localDescription.sdp}} : null);
    } catch (e) {}
  },
  async answer(o) {
    if (typeof o.sdp !== 'string' || typeof o.id !== 'string') return;
    // (back so quickly that the old connection still seemed to work: its picture is over)
    const pc = this.peer(), h = this.h, id = this.id = o.id; this.set('wait');
    pc.ondatachannel = e => { e.channel.onmessage = m => { const z = +m.data; if (z >= 0.3 && z <= 10) this.z = z; }; };
    pc.ontrack = e => {
      const st = e.streams[0] || new MediaStream([e.track]), live = () => { if (this.pc === pc && this.stream !== st) { this.stream = st; this.set('live'); this.tidy(); } };
      if (e.track.muted) e.track.addEventListener('unmute', live, {once:true}); else live();
    };
    try {
      await pc.setRemoteDescription({type:'offer', sdp:o.sdp});
      await pc.setLocalDescription(await pc.createAnswer()); await this.ready(pc);
      if (this.pc === pc) await Net.mutate(this.code, r => r.h === h && r.o && r.o.id === id ? {ph:'cam', h, o:{h, id}, a:{id, sdp:pc.localDescription.sdp}} : null);
    } catch (e) {}
  },
  // connected: the room no longer needs to hold how to reach these devices
  tidy() { const h = this.h, id = this.id; Net.mutate(this.code, r => r.h === h && r.a && r.a.id === id ? {ph:'cam', h, o:{h, id}} : null).catch(() => {}); },
  // sharp matters more than smooth: the scanner looks at about 11 pictures a second
  tune() {
    for (const s of this.pc.getSenders()) try {
      const p = s.getParameters(); p.degradationPreference = 'maintain-resolution';
      if (p.encodings && p.encodings[0]) Object.assign(p.encodings[0], {maxBitrate:8e6, maxFramerate:20, scaleResolutionDownBy:1});
      s.setParameters(p).catch(() => {});
    } catch (e) {}
  },
  lens(z) { this.z = z; try { if (this.ch && this.ch.readyState === 'open') this.ch.send(String(z)); } catch (e) {} },
  // the phone opened its camera again, or another lens: same connection, other picture
  swap(stream, z) {
    this.stream = stream; const t = stream.getVideoTracks()[0]; try { t.contentHint = 'detail'; } catch (e) {}
    const s = this.pc && this.pc.getSenders().find(x => x.track || x.transport); if (s) s.replaceTrack(t).catch(() => {});
    this.lens(z);
  },
  drop() { const p = this.pc; this.pc = this.ch = null; if (p) { p.onconnectionstatechange = p.ontrack = null; p.close(); } if (this.role === 'host') this.stream = null; },
  close() { this.drop(); if (this.off) this.off(); this.off = null; clearInterval(this.tick); this.role = this.code = this.h = this.id = this.state = ''; this.stream = null; this.z = 1; this.tries = 0; },
};
