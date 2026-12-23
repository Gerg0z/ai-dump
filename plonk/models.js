// 3D pieces shared by the scroll ride and the darts game.
import * as T from './vendor/three.min.js';
export { T };
export const GREEN = '#1D4A31', CREAM = '#F3ECDD', RED = '#B83A22', DEEP = '#10281b', TURF = '#3a8455';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t), span = (p, a, b) => clamp((p - a) / (b - a));
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// numbers are painted with the brand font, so wait for it (but not forever)
export const fonts = Promise.race([document.fonts.load('40px Bagel'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

export const mat = (color, roughness = .6, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });
export const gloss = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .42, clearcoat: .7, clearcoatRoughness: .18, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
export const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

export function setup(canvas, scene, spread = 9) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NoToneMapping;
  const e = new T.Scene(), box = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color('#8f8a7c');
  box('#fff', 8, 7, 3, 0, 8, 2); box('#fff', 5, 3, 6, -8, 3, 4); box('#ffe2b8', 3, 3, 6, 8, 2, -3);
  const g = new T.PMREMGenerator(gl); scene.environment = g.fromScene(e, .03).texture; scene.environmentIntensity = .5; g.dispose();
  const sun = new T.DirectionalLight('#fff4e2', 1.75);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -spread, right: spread, top: spread, bottom: -spread, near: 1, far: 45 });
  scene.add(sun, sun.target, new T.HemisphereLight('#fff', '#c9b99a', .95));
  return { gl, sun };
}

// ---- dartboard, 1 unit = 100 mm, facing +z
export const NUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const scoreAt = (x, y) => {
  const r = Math.hypot(x, y), n = NUM[Math.round(Math.atan2(x, y) * 10 / Math.PI + 20) % 20];
  return r < .075 ? [50, 'Bullseye'] : r < .16 ? [25, 'Outer bull'] : r > 1.7 ? [0, 'Off the board'] : r > 1.6 ? [2 * n, 'Double ' + n] : r > .98 && r < 1.08 ? [3 * n, 'Treble ' + n] : [n, '' + n];
};
export function makeBoard(surround = GREEN) {
  const board = new T.Group(), S = 1536, u = S / 4.6;
  const face = paint(S, S, c => {
    c.fillStyle = DEEP; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2);
    const ring = (r0, r1, col) => NUM.forEach((n, i) => { const a = (i - .5) * Math.PI / 10 - Math.PI / 2; c.beginPath(); c.arc(0, 0, r1 * u, a, a + Math.PI / 10); c.arc(0, 0, r0 * u, a + Math.PI / 10, a, true); c.fillStyle = col[i % 2]; c.fill(); });
    const A = [GREEN, CREAM], B = [RED, '#2f7a4c'];
    ring(.16, .98, A); ring(.98, 1.08, B); ring(1.08, 1.6, A); ring(1.6, 1.7, B);
    for (let i = 0; i < 24000; i++) { const r = Math.sqrt(Math.random()) * 1.7 * u, a = Math.random() * 6.283; c.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)'; c.fillRect(r * Math.cos(a), r * Math.sin(a), 2.5, 2.5); }
    for (const [r, f] of [[.16, B[1]], [.075, RED]]) { c.beginPath(); c.arc(0, 0, r * u, 0, 7); c.fillStyle = f; c.fill(); }
    c.fillStyle = CREAM; c.font = `${.36 * u}px Bagel, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    NUM.forEach((n, i) => { const a = i * Math.PI / 10; c.fillText(n, 1.97 * u * Math.sin(a), -1.97 * u * Math.cos(a) + .02 * u); });
  });
  mesh(new T.CylinderGeometry(3, 3.08, .5, 96), mat(surround, .7), 0, 0, -.32, board).rotation.x = Math.PI / 2;
  mesh(new T.CylinderGeometry(2.3, 2.3, .3, 96), mat(DEEP, .8), 0, 0, -.05, board).rotation.x = Math.PI / 2;
  mesh(new T.CircleGeometry(2.28, 96), mat('#fff', .92, { map: face }), 0, 0, .102, board).castShadow = false;
  const wire = mat('#e4ded0', .25, { metalness: .85 });
  for (const r of [.075, .16, .98, 1.08, 1.6, 1.7, 2.28]) mesh(new T.TorusGeometry(r, r > 2 ? .03 : .008, 6, 96), wire, 0, 0, .11, board);
  for (let i = 0; i < 20; i++) { const a = (i + .5) * Math.PI / 10; mesh(new T.CylinderGeometry(.007, .007, 1.54, 5), wire, Math.sin(a) * .93, Math.cos(a) * .93, .11, board).rotation.z = -a; }
  return board;
}

// ---- dart: tip at the origin, flying toward -z
export function dartKit(flight) {
  const parts = [], lathe = (p, m) => { const g = new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 24); g.rotateX(Math.PI / 2); parts.push([g, m]); };
  lathe([[0, 0], [.022, .16], [.026, .36], [.055, .4]], mat('#e6e2da', .22, { metalness: .9 }));
  const b = [[.055, .4]]; for (let i = 0; i <= 26; i++) b.push([.074 + (i % 2 ? .009 : 0) + .014 * Math.sin(i / 26 * Math.PI), .44 + i * .021]); b.push([.045, 1.02]);
  lathe(b, mat('#d9cfb6', .3, { metalness: .75 }));
  lathe([[.045, 1.02], [.034, 1.08], [.034, 1.5], [0, 1.52]], mat(DEEP, .4));
  const f = new T.Shape(); f.moveTo(0, 1.24); f.quadraticCurveTo(.3, 1.34, .31, 1.6); f.quadraticCurveTo(.31, 1.96, .14, 1.98); f.lineTo(0, 1.9);
  const m = mat(flight, .5, { side: 2, emissive: flight, emissiveIntensity: .45 }), g0 = new T.ShapeGeometry(f, 10);
  for (let i = 0; i < 4; i++) { const g = g0.clone(); g.rotateX(Math.PI / 2); g.rotateZ(i * Math.PI / 2 + .785); parts.push([g, m]); }
  return parent => { const g = new T.Group(); parts.forEach(([a, k]) => mesh(a, k, 0, 0, 0, g)); parent.add(g); return g; };
}

// ---- the Ball, radius 1, facing +z. Proportions come from the brand sheet.
export function makeBall() {
  const g = new T.Group(), ink = gloss(GREEN, { roughness: .5 }), limb = gloss(CREAM), skin = gloss(CREAM), white = gloss('#ffffff', { roughness: .15 });
  mesh(new T.SphereGeometry(1, 64, 48), skin, 0, 0, 0, g);
  const dot = new T.TorusGeometry(.056, .017, 10, 24), v = new T.Vector3();
  const spots = [[-.69, -.1], [-.57, -.46], [-.08, -.41], [.25, -.38], [.63, -.43], [.7, -.07], [-.29, -.68], [.38, -.68], [.04, -.79]].map(([x, y]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]);
  for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + .5) / 46, r = Math.sqrt(1 - y * y), a = i * 2.39996; if (r * Math.cos(a) < .12) spots.push([r * Math.sin(a), y, r * Math.cos(a)]); }
  for (const s of spots) { const d = mesh(dot, ink, ...s, g); d.castShadow = false; d.lookAt(v.set(...s).multiplyScalar(2)); }
  const ball = new T.SphereGeometry(1, 32, 24), eyes = [-1, 1].map(s => {
    const e = new T.Group(); e.position.set(s * .275, .74, .6); e.rotation.set(-.12, s * .1, 0); g.add(e);
    mesh(ball, ink, 0, 0, -.05, e).scale.set(.315, .375, .24);
    const w = mesh(ball, white, 0, 0, .02, e); w.scale.set(.245, .305, .235); e.userData.w = w;
    const p = mesh(ball, ink, 0, 0, .2, e); p.scale.set(.105, .105, .05); p.castShadow = false; e.userData.p = p; return e;
  });
  const brows = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .3, 1.21, .6); const t = mesh(new T.TorusGeometry(.3, .034, 10, 24, 1.35), limb, 0, -.3, 0, b); t.rotation.z = Math.PI / 2 - .675; b.rotation.z = -s * .1; g.add(b); return b; });
  const mouth = new T.Group(); mouth.position.set(0, .13, 1); mouth.rotation.x = -.1; g.add(mouth);
  const lip = mesh(new T.TorusGeometry(.2, .032, 10, 24, 1.9), ink, 0, .2, 0, mouth); lip.rotation.z = -Math.PI / 2 - .95; lip.castShadow = false;
  const oh = mesh(ball, ink, 0, .04, 0, mouth); oh.scale.set(.1, .13, .04); oh.visible = false;
  const arms = [];
  for (const s of [-1, 1]) for (const [y, l] of [[.16, .26], [-.12, .34]]) { const a = mesh(new T.CapsuleGeometry(.032, l, 6, 12), limb, s * (.96 + l / 2), y, 0, g); a.rotation.z = Math.PI / 2; arms.push(a); }
  let nextBlink = 2000;
  return {
    g, limb,
    // look: x,y in -1..1 · tuck: 1 pulls in arms and brows for rolling · mood: 1 happy, 0 calm, -1 worried, 2 shocked
    pose({ look = [0, 0], tuck = 0, mood = 0, now = 0 }) {
      const n = Math.max(1, Math.hypot(...look)), lx = look[0] / n, ly = look[1] / n;
      if (now > nextBlink + 130) nextBlink = now + 1800 + Math.random() * 3200;
      const lid = now > nextBlink ? .12 : 1;
      eyes.forEach(e => { e.userData.w.visible = e.userData.p.visible = lid === 1; e.scale.y = lid * (mood === 2 ? 1.12 : 1); const x = lx * .12, y = ly * .16; e.userData.p.position.set(x, y, .02 + .235 * Math.sqrt(1 - (x / .245) ** 2 - (y / .305) ** 2)); });
      brows.forEach((b, i) => { b.scale.setScalar(Math.max(.001, 1 - tuck)); b.position.y = mix(1.21, .9, tuck) + (mood === 2 ? .1 : 0); b.rotation.z = (i ? -1 : 1) * (mood < 0 ? -.32 : .1); });
      arms.forEach(a => { a.scale.setScalar(Math.max(.001, 1 - tuck)); });
      lip.visible = mood !== 2; oh.visible = mood === 2;
      mouth.scale.set(mood === 1 ? 1.35 : 1, mood < 0 ? -1 : mood === 1 ? 1.35 : 1, 1); mouth.position.y = mood < 0 ? .16 : .13;
    },
  };
}
