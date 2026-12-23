// The scroll-driven 3D ride: dartboard, pool table, mini golf.
import * as T from './vendor/three.min.js';

const $ = id => document.getElementById(id), ride = $('ride'), canvas = $('gl');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t), span = (p, a, b) => clamp((p - a) / (b - a));
const RED = '#c9241f', YEL = '#f7b718', PINK = '#f7a8bd', TEAL = '#0b7d80', INK = '#2a0a10', MILK = '#fff6ea';

let gl;
// the numbers on the board and balls are painted with the page's fonts, so load those first
await Promise.race([Promise.all(['40px Bowlby', '700 40px Instrument'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
try { gl = new T.WebGLRenderer({ canvas, antialias: true }); start(); }
catch (e) { console.warn('3D is off:', e.message); document.documentElement.classList.add('flat'); }

function start() {
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
gl.toneMapping = T.NoToneMapping;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 120);
scene.background = new T.Color(RED);

// soft-box reflections for the balls and metal
{
  const e = new T.Scene(), box = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color('#8d7a74');
  box('#fff', 9, 7, 3, 0, 8, 2); box('#fff', 5, 3, 6, -8, 3, 3); box('#ffd9a8', 3, 3, 6, 8, 2, -3);
  const g = new T.PMREMGenerator(gl); scene.environment = g.fromScene(e, .03).texture; scene.environmentIntensity = .55;
}
const sun = new T.DirectionalLight('#fff3e0', 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
scene.add(sun, sun.target, new T.HemisphereLight('#fff', '#d9a08c', 1.1));

const mat = (color, roughness = .6, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const floor = (g, y) => { const f = mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ color: INK, opacity: .28 }), 0, y, 0, g); f.rotation.x = -Math.PI / 2; f.castShadow = false; };
const world = y => { const g = new T.Group(); g.position.y = y; scene.add(g); return g; };
const Y = [0, 0, -26, -52];                       // height of hero, darts, pool, golf

// ================= darts =================
const dartsW = world(Y[1]);
const NUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const board = new T.Group(); dartsW.add(board);
{
  const S = 1536, u = S / 4.6;                     // 1 unit = 100 mm, texture is 4.6 units wide
  const face = paint(S, S, c => {
    c.fillStyle = '#1b1214'; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2);
    const ring = (r0, r1, col) => NUM.forEach((n, i) => { const a = (i - .5) * Math.PI / 10 - Math.PI / 2; c.beginPath(); c.arc(0, 0, r1 * u, a, a + Math.PI / 10); c.arc(0, 0, r0 * u, a + Math.PI / 10, a, true); c.fillStyle = col[i % 2]; c.fill(); });
    const A = ['#1b1214', '#f0dcb4'], B = ['#d62b25', '#1c8a4b'];
    ring(.16, .98, A); ring(.98, 1.08, B); ring(1.08, 1.6, A); ring(1.6, 1.7, B);
    // sisal fibre
    for (let i = 0; i < 26000; i++) { const r = Math.sqrt(Math.random()) * 1.7 * u, a = Math.random() * 6.283; c.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; c.fillRect(r * Math.cos(a), r * Math.sin(a), 2.5, 2.5); }
    for (const [r, f] of [[.16, B[1]], [.075, B[0]]]) { c.beginPath(); c.arc(0, 0, r * u, 0, 7); c.fillStyle = f; c.fill(); }
    c.fillStyle = MILK; c.font = `${.3 * u}px Bowlby, Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    NUM.forEach((n, i) => { const a = i * Math.PI / 10; c.fillText(n, 1.96 * u * Math.sin(a), -1.96 * u * Math.cos(a) + .02 * u); });
  });
  const surround = mesh(new T.CylinderGeometry(3.05, 3.15, .5, 96), mat('#a31713', .75), 0, 0, -.32, board); surround.rotation.x = Math.PI / 2;
  const disc = mesh(new T.CylinderGeometry(2.3, 2.3, .3, 96), mat('#1b1214', .8), 0, 0, -.05, board); disc.rotation.x = Math.PI / 2;
  mesh(new T.CircleGeometry(2.28, 96), mat('#fff', .92, { map: face }), 0, 0, .102, board).castShadow = false;
  const wire = mat('#d8d4cc', .25, { metalness: .9 });
  for (const r of [.075, .16, .98, 1.08, 1.6, 1.7, 2.28]) mesh(new T.TorusGeometry(r, r > 2 ? .025 : .008, 6, 96), wire, 0, 0, .11, board);
  for (let i = 0; i < 20; i++) { const a = (i + .5) * Math.PI / 10, w = mesh(new T.CylinderGeometry(.007, .007, 1.54, 5), wire, Math.sin(a) * .93, Math.cos(a) * .93, .11, board); w.rotation.z = -a; }
}
const dartGeo = [];
{ // tip at the origin, pointing down -z
  const lathe = (p, m) => { const g = new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 24); g.rotateX(Math.PI / 2); dartGeo.push([g, m]); };
  const steel = mat('#e6e2da', .22, { metalness: .95 });
  lathe([[0, 0], [.02, .16], [.022, .36], [.05, .4]], steel);
  const barrel = [[.05, .4]]; for (let i = 0; i <= 26; i++) barrel.push([.066 + (i % 2 ? .008 : 0) + .012 * Math.sin(i / 26 * Math.PI), .44 + i * .021]); barrel.push([.04, 1.02]);
  lathe(barrel, mat('#c9a35a', .28, { metalness: .9 }));
  lathe([[.04, 1.02], [.03, 1.08], [.03, 1.5], [0, 1.52]], mat(INK, .4));
  const f = new T.Shape([[0, 1.3], [.2, 1.42], [.27, 1.55], [.27, 1.84], [.2, 1.92], [0, 1.88]].map(q => new T.Vector2(...q)));
  const m = mat(YEL, .5, { side: 2 }), g0 = new T.ShapeGeometry(f);
  for (let i = 0; i < 4; i++) { const g = g0.clone(); g.rotateX(Math.PI / 2); g.rotateZ(i * Math.PI / 2 + .785); dartGeo.push([g, m]); }
}
const makeDart = p => { const g = new T.Group(); dartGeo.forEach(([a, m]) => mesh(a, m, 0, 0, 0, g)); p.add(g); return g; };
const HIT = [[-.03, 1.03], [.075, 1.02], [-.12, 1.035]], darts = HIT.map(() => makeDart(dartsW));

// golf ball geometry with real dimples
const golfGeo = new T.IcosahedronGeometry(1, 36);
{
  const P = [], n = 260; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; P.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  const q = golfGeo.attributes.position, nr = golfGeo.attributes.normal, v = new T.Vector3(), w = .105;
  for (let i = 0; i < q.count; i++) {
    v.fromBufferAttribute(q, i).normalize(); let d = 9, k;
    for (const p of P) { const e = (p[0] - v.x) ** 2 + (p[1] - v.y) ** 2 + (p[2] - v.z) ** 2; if (e < d) { d = e; k = p; } }
    d = Math.sqrt(d); if (d < w) { // tilt the normal toward the dimple's centre
      const t = d / w * .55; nr.setXYZ(i, v.x + (k[0] - v.x) / (d + 1e-6) * t, v.y + (k[1] - v.y) / (d + 1e-6) * t, v.z + (k[2] - v.z) / (d + 1e-6) * t);
      v.multiplyScalar(1 - .02 * (1 - (d / w) ** 2));
    } else nr.setXYZ(i, v.x, v.y, v.z);
    q.setXYZ(i, v.x, v.y, v.z);
  }
}
const golfMat = mat('#ffffff', .32);

// pool balls
const BC = ['#fbf4e4', '#f2b418', '#1f4fb8', '#d92a20', '#5b2a86', '#ee6a1c', '#12804a', '#7c1626', '#17110f'];
const ballMat = n => new T.MeshStandardMaterial({ roughness: .1, map: paint(512, 256, (c, w, h) => {
  const col = BC[n > 8 ? n - 8 : n]; c.fillStyle = n > 8 ? BC[0] : col; c.fillRect(0, 0, w, h);
  if (n > 8) { c.fillStyle = col; c.fillRect(0, h * .27, w, h * .46); }
  if (!n) return;
  for (const x of [.25, .75]) { c.fillStyle = BC[0]; c.beginPath(); c.arc(w * x, h / 2, 34, 0, 7); c.fill(); c.fillStyle = '#17110f'; c.font = '700 42px Instrument, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w * x, h / 2 + 3); }
}) });
const ballMats = Array.from({ length: 16 }, (_, i) => ballMat(i)), sph = new T.SphereGeometry(1, 48, 32);

// hero props floating round the board
const prop = (o, x, y, z, s) => { o.scale.setScalar(s); o.userData = { x, y, z }; dartsW.add(o); return o; };
const props = [
  prop(mesh(sph, ballMats[8]), -1.75, -1.55, 1.9, .82),
  prop(mesh(golfGeo, golfMat), 1.7, -1.75, 2, .58),
  prop(mesh(sph, ballMats[11]), 2.35, 1.65, 1.2, .46),
];
props[0].rotation.set(.1, .22, -.15); props[2].rotation.set(.15, -.3, .3);

// ================= pool =================
const poolW = world(Y[2]), BR = .15, HX = 5, HZ = 2.5;
const POCK = [[-5.08, -2.58], [0, -2.72], [5.08, -2.58], [-5.08, 2.58], [0, 2.72], [5.08, 2.58]];
floor(poolW, -3.2);
{
  const wood = mat('#6b2a1a', .38), cloth = mat(TEAL, .95), dark = new T.MeshBasicMaterial({ color: '#140507' });
  const bed = mesh(new T.PlaneGeometry(10.9, 5.9), cloth, 0, 0, 0, poolW); bed.rotation.x = -Math.PI / 2; bed.castShadow = false;
  // frame: rounded slab whose opening bulges round the pockets
  const X = 6.05, Z = 3.55, r = .55, out = new T.Shape();
  out.moveTo(-X + r, -Z); out.lineTo(X - r, -Z); out.quadraticCurveTo(X, -Z, X, -Z + r); out.lineTo(X, Z - r); out.quadraticCurveTo(X, Z, X - r, Z); out.lineTo(-X + r, Z); out.quadraticCurveTo(-X, Z, -X, Z - r); out.lineTo(-X, -Z + r); out.quadraticCurveTo(-X, -Z, -X + r, -Z);
  const hole = [];
  for (let i = 0; i < 900; i++) {
    const a = -i / 900 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let d = Math.min((HX + .22) / Math.abs(c), (HZ + .22) / Math.abs(s));
    for (const [px, pz] of POCK) { const b = px * c + pz * s, q = b * b - (px * px + pz * pz - .36 * .36); if (q > 0 && b > 0) d = Math.max(d, b + Math.sqrt(q)); }
    hole.push(new T.Vector2(c * d, s * d));
  }
  out.holes.push(new T.Path(hole));
  const fr = mesh(new T.ExtrudeGeometry(out, { depth: .85, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 10 }), wood, 0, .2, 0, poolW); fr.rotation.x = Math.PI / 2;
  const slab = mesh(new T.BoxGeometry(11.6, .5, 6.6), wood, 0, -.5, 0, poolW); slab.receiveShadow = false;
  for (const x of [-4.9, 4.9]) for (const z of [-2.5, 2.5]) mesh(new T.CylinderGeometry(.42, .26, 2.6, 24), wood, x, -1.95, z, poolW);
  // cushions
  const cushion = (len, x, z, ry) => { const g = new T.Shape([[-len / 2, .24], [len / 2, .24], [len / 2 - .2, 0], [-len / 2 + .2, 0]].map(q => new T.Vector2(...q))); const m = mesh(new T.ExtrudeGeometry(g, { depth: .2, bevelEnabled: false }), mat('#096468', .95), x, .21, z, poolW); m.rotation.set(Math.PI / 2, 0, ry); };
  for (const x of [-2.52, 2.52]) { cushion(4.36, x, HZ, 0); cushion(4.36, x, -HZ, Math.PI); }
  cushion(4.4, HX, 0, -Math.PI / 2); cushion(4.4, -HX, 0, Math.PI / 2);
  for (const [x, z] of POCK) { const p = mesh(new T.CircleGeometry(.35, 32), dark, x, .006, z, poolW); p.rotation.x = -Math.PI / 2; p.castShadow = false; }
  for (const s of [-1, 1]) for (const x of [-3.75, -2.5, -1.25, 1.25, 2.5, 3.75]) { const d = mesh(new T.CircleGeometry(.06, 4), mat(MILK, .4), x, .265, s * 3.2, poolW); d.rotation.x = -Math.PI / 2; d.castShadow = false; }
}
const balls = ballMats.map(m => { const b = mesh(sph, m, 0, BR, 0, poolW); b.scale.setScalar(BR); return b; });
const cue = mesh(new T.CylinderGeometry(.045, .1, 6.4, 20), mat('#e0b06a', .35), 0, 0, 0, poolW);
cue.geometry.translate(0, -3.2, 0); cue.rotation.z = -Math.PI / 2 + .06;
{ const tip = mesh(new T.CylinderGeometry(.046, .046, .12, 16), mat('#3a86c8', .8), 0, -.05, 0, cue); tip.scale.set(1.02, 1, 1.02); mesh(new T.CylinderGeometry(.081, .103, 2, 20), mat(INK, .4), 0, -5.42, 0, cue); }
// play the break once up front, then scrub through it
const FR = 600, POS = new Float32Array(FR * 16 * 3), ROT = new Float32Array(FR * 16 * 4), DOWN = [];
{
  const b = [[-2.6, 0, 29.5, -.35, 1]]; for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) b.push([2.3 + r * BR * 1.76, (k * 2 - r) * BR * 1.02, 0, 0, 1]);
  const Q = b.map((_, i) => new T.Quaternion().setFromEuler(new T.Euler(-.9 + i * .7 % 1, -1.57 + i, i * .4))), ax = new T.Vector3(), dq = new T.Quaternion(), fell = b.map(() => null);
  for (let f = 0; f < FR; f++) {
    b.forEach((a, i) => {
      const o = (f * 16 + i), k = fell[i] ? (f - fell[i][0]) / 14 : 0, px = fell[i] ? mix(a[0], fell[i][1], clamp(k)) : a[0], pz = fell[i] ? mix(a[1], fell[i][2], clamp(k)) : a[1];
      POS.set([px, k ? BR - k * k * 1.2 : BR, pz], o * 3); Q[i].toArray(ROT, o * 4);
    });
    const old = b.map(a => [a[0], a[1]]);
    for (let s = 0; s < 4; s++) {
      const h = 1 / 240;
      b.forEach((a, i) => {
        if (!a[4]) return; a[0] += a[2] * h; a[1] += a[3] * h; const v = Math.sqrt(a[2] * a[2] + a[3] * a[3]), k = v > 0 ? Math.max(0, v - 1.5 * h) / v : 0; a[2] *= k; a[3] *= k;
        const p = POCK.find(p => (a[0] - p[0]) * (a[0] - p[0]) + (a[1] - p[1]) * (a[1] - p[1]) < .36 * .36);
        if (p) { a[4] = 0; fell[i] = [f, ...p]; DOWN.push(f); return; }
        if (Math.abs(a[0]) > 4.72 && Math.abs(a[1]) > 2.22) return;
        if (Math.abs(a[0]) > HX - BR) { a[0] = Math.sign(a[0]) * (HX - BR); a[2] *= -.8; }
        if (Math.abs(a[0]) >= .3 && Math.abs(a[1]) > HZ - BR) { a[1] = Math.sign(a[1]) * (HZ - BR); a[3] *= -.8; }
      });
      for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
        const a = b[i], c = b[j]; if (!a[4] || !c[4]) continue; const dx = c[0] - a[0], dz = c[1] - a[1], d2 = dx * dx + dz * dz; if (d2 >= 4 * BR * BR || !d2) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, o = (2 * BR - d) / 2; a[0] -= nx * o; a[1] -= nz * o; c[0] += nx * o; c[1] += nz * o;
        const u = (a[2] - c[2]) * nx + (a[3] - c[3]) * nz; if (u > 0) { const q = u * .97; a[2] -= q * nx; a[3] -= q * nz; c[2] += q * nx; c[3] += q * nz; }
      }
    }
    b.forEach((a, i) => { const dx = a[0] - old[i][0], dz = a[1] - old[i][1], d = Math.hypot(dx, dz); if (d > 1e-5) Q[i].premultiply(dq.setFromAxisAngle(ax.set(dz / d, 0, -dx / d), d / BR)); });
  }
}

// ================= mini golf =================
const golfW = world(Y[3]), blades = new T.Group(), GB = .17;
floor(golfW, -.42);
{
  const flat = (pts, holes) => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))); if (holes) s.holes.push(new T.Path(holes.map(p => new T.Vector2(p[0], -p[1])))); return s; };
  const lane = [[-6, -1], [3, -1], [3, -5.4], [5, -5.4], [5, -.76], [3.24, 1], [-6, 1]];
  const rim = [[-6.28, -1.28], [2.72, -1.28], [2.72, -5.68], [5.28, -5.68], [5.28, -.64], [3.36, 1.28], [-6.28, 1.28]];
  const up = (shape, depth, m, y, bevel) => { const o = mesh(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bevel, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), m, 0, y, 0, golfW); o.rotation.x = -Math.PI / 2; return o; };
  const turf = paint(512, 512, (c, w, h) => { c.fillStyle = '#2f9e4f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { c.fillStyle = ['#2a9148', '#37ab59', '#258442'][i % 3]; c.fillRect(Math.random() * w, Math.random() * h, 2, 5); } });
  turf.wrapS = turf.wrapT = T.RepeatWrapping; turf.repeat.set(.5, .5);
  up(flat(lane), .4, mat('#fff', 1, { map: turf }), -.4); up(flat(rim, lane), .72, mat(MILK, .5), -.4, true);
  const disc = (r, c, x, y, z) => { const d = mesh(new T.CircleGeometry(r, 40), c, x, y, z, golfW); d.rotation.x = -Math.PI / 2; d.castShadow = false; };
  disc(.36, mat(MILK, .6), 4, .004, -4.4); disc(.29, new T.MeshBasicMaterial({ color: '#140507' }), 4, .008, -4.4);
  disc(.09, mat(MILK, .6), -5.3, .004, 0);
  // flag
  mesh(new T.CylinderGeometry(.03, .03, 2.6, 12), mat(MILK, .4), 4, 1.3, -4.62, golfW);
  const fl = mesh(new T.ShapeGeometry(new T.Shape([[0, 0], [1.05, -.36], [0, -.72]].map(q => new T.Vector2(...q)))), mat(RED, .6, { side: 2 }), 4.03, 2.56, -4.62, golfW); fl.rotation.y = -.35;
  // windmill
  const WX = -1, red = mat(RED, .55), milk = mat(MILK, .55), dark = new T.MeshBasicMaterial({ color: '#1a070a' });
  const tower = mesh(new T.CylinderGeometry(.95, 1.5, 3.3, 8), red, WX, 1.3, 0, golfW); tower.rotation.y = Math.PI / 8;
  mesh(new T.CylinderGeometry(1.06, 1.06, .16, 8), milk, WX, 3, 0, golfW).rotation.y = Math.PI / 8;
  mesh(new T.ConeGeometry(1.15, 1.05, 8), mat(TEAL, .5), WX, 3.6, 0, golfW).rotation.y = Math.PI / 8;
  const arch = (w, h, d, m) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); mesh(g, m, WX, .002, 0, golfW); };
  arch(.6, .5, 2.96, milk); arch(.44, .48, 3, dark);
  for (const z of [-1, 1]) { const w = mesh(new T.CircleGeometry(.24, 24), milk, WX, 1.75, z * 1.16, golfW); w.rotation.x = z < 0 ? Math.PI : 0; w.rotation.x -= .17; }
  blades.position.set(WX - 1.28, 2.55, 0); golfW.add(blades);
  const hub = mesh(new T.CylinderGeometry(.17, .17, .75, 20), mat(YEL, .4), .2, 0, 0, blades); hub.rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = new T.Group(); a.rotation.x = i * Math.PI / 2 + .5; blades.add(a);
    mesh(new T.BoxGeometry(.07, 1.95, .09), mat('#6b2a1a', .5), 0, .97, 0, a);
    mesh(new T.BoxGeometry(.04, 1.4, .5), milk, 0, 1.2, .27, a);
    for (let k = 0; k < 4; k++) mesh(new T.BoxGeometry(.05, .05, .5), red, 0, .65 + k * .37, .27, a);
  }
  // a giant golf ball on a tee for company
  for (const [x, z, s] of [[7.4, -5.2, .6]]) { const b = mesh(golfGeo, golfMat, x, s + .5 * s - .42, z, golfW); b.scale.setScalar(s); mesh(new T.CylinderGeometry(s * .62, s * .25, s * .7, 24), mat(YEL, .5), x, s * .3 - .42, z, golfW); }
}
const putt = mesh(golfGeo, golfMat, 0, GB, 0, golfW); putt.scale.setScalar(GB);
const putter = new T.Group(); golfW.add(putter);
mesh(new T.BoxGeometry(.16, .3, .75), mat('#d8d4cc', .25, { metalness: .9 }), 0, .2, 0, putter);
{ const s = mesh(new T.CylinderGeometry(.035, .035, 4.4, 12), mat('#d8d4cc', .25, { metalness: .9 }), 0, 2.45, .55, putter); s.rotation.x = .25; const g = mesh(new T.CylinderGeometry(.075, .06, 1.2, 14), mat(INK, .7), 0, 1.7, 0, s); g.castShadow = true; }

// ================= camera and timing =================
// per chapter: [progress, camera xyz, look-at xyz]
const SHOT = [
  [[0, -1.5, .3, 11.4, 0, -.1, 0], [1, -1.5, .3, 11.4, 0, -.1, 0]],
  [[0, 3.4, -.4, 8.6, 0, .25, 0], [.55, 2.4, .9, 7, 0, .45, 0], [1, -2.3, 1.5, 6.2, .1, .55, 0]],
  [[0, -16.5, 5.4, 2.4, -.8, -.6, 0], [.3, -13.5, 8.5, 3, -.4, -.5, 0], [1, -8.5, 14.5, 2, .1, -.4, 0]],
  [[0, -11.5, 4.2, 6.2, -2.2, .9, 0], [.45, -7, 7.6, 12.5, -.3, .5, -1], [.7, 5, 9.6, 14, .4, .5, -1.4], [1, 13.5, 7.6, 2.4, 1.2, .5, -1.9]],
];
const FIT = [.72, .8, .68, .92];                // phone: how far back the camera stands in each chapter
const BG = [RED, RED, YEL, PINK].map(c => new T.Color(c));
const shot = (c, p) => { const s = SHOT[c]; let i = 0; while (i < s.length - 2 && p > s[i + 1][0]) i++; const t = ease(span(p, s[i][0], s[i + 1][0])); return s[i].map((v, k) => mix(v, s[i + 1][k], t) + (k === 2 || k === 5 ? Y[c] : 0)); };

const secs = [...document.querySelectorAll('.ch')], head = document.querySelector('header');
let W = 0, H = 0;
const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio, W < 760 ? 1.75 : 2)); gl.setSize(W, H, false); cam.aspect = W / H; const side = matchMedia('(min-width:761px) and (min-aspect-ratio:1/1)').matches; cam.setViewOffset(W, H, side ? -W * .22 : 0, side ? 0 : H * .17, W, H); };
// position in the ride: whole number = chapter, fraction = move to the next one; plus progress inside each chapter
const read = () => {
  const vh = innerHeight; let at = 0; const p = secs.map((s, i) => { const r = s.getBoundingClientRect(); if (i) at += clamp(1 - r.top / vh); return calm ? (i ? 1 : 0) : clamp(-r.top / Math.max(1, r.height - vh)); });
  return [calm ? Math.round(at) : at, ...p];
};
const put = (id, v) => { const e = $(id); if (e.textContent !== String(v)) e.textContent = v; };
let S = null, spin = 0, last = 0, fg = '';

function draw(now) {
  requestAnimationFrame(draw);
  const box = ride.getBoundingClientRect(), over = box.bottom < 70;
  head.classList.toggle('solid', over);
  if (box.bottom < 0 && S) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const goal = read(); S = S && !calm ? S.map((v, i) => mix(v, goal[i], 1 - Math.exp(-dt * 9))) : goal;
  const [at, , pd, pp, pg] = S, c = Math.min(2, Math.floor(at + 1e-4)), t = clamp(at - c), k = ease(t);

  // camera
  const a = shot(c, S[c + 1]), b = shot(c + 1, S[c + 2]), m = a.map((v, i) => mix(v, b[i], k));
  const portrait = Math.max(2, 1.18 / cam.aspect), wide = W > 760 && cam.aspect > 1 ? Math.max(1, 1.75 / cam.aspect) : portrait * mix(FIT[c], FIT[c + 1], k);
  cam.position.set(m[4] + (m[1] - m[4]) * wide, m[5] + (m[2] - m[5]) * wide, m[6] + (m[3] - m[6]) * wide); cam.lookAt(m[4], m[5], m[6]);
  scene.background.copy(BG[c]).lerp(BG[c + 1], ease(span(t, .25, .75)));
  const y = mix(Y[c], Y[c + 1], k); sun.position.set(-4, y + 11, 8); sun.target.position.set(0, y, 0);
  const f = at > 1.5 ? INK : MILK; if (f !== fg) head.style.setProperty('--fg', fg = f);
  dartsW.visible = at < 2; poolW.visible = at > 1 && at < 3; golfW.visible = at > 2;

  // hero props drift, then clear off
  const go = ease(clamp(at));
  props.forEach((o, i) => { const u = o.userData, w = calm ? 0 : Math.sin(now / 1100 + i * 2) * .07; o.visible = go < .99; o.position.set(u.x * (1 + go * 3), u.y * (1 + go * 3) + w, u.z + go * 3); });
  board.rotation.y = calm ? 0 : Math.sin(now / 2400) * .05 * (1 - go);

  // darts
  let score = 0;
  darts.forEach((d, i) => {
    const q = span(pd, .04 + i * .27, .3 + i * .27), [x, z] = HIT[i], e = q * q * .35 + q * .65;
    const from = [[-.6, -.9, 3.4], [.9, -.2, 4.2], [-1.9, 1.5, 3]][i], wait = 1 - go;
    const hero = [[-.5, 1.75, 2.6], [.35, .55, 3.2], [-2.6, .55, 2.2]][i];
    const s = from.map((v, n) => mix(v, hero[n], wait));
    d.position.set(mix(s[0], x, e), mix(s[1], z, e) + Math.sin(e * Math.PI) * .35, mix(s[2], .06, e));
    d.rotation.set(mix(.16, -.1, e) + wait * .2, mix(.3, [.05, -.12, .16][i], e) + wait * .35, q * 5);
    if (q >= 1) score += 60;
  });
  put('n0', score);

  // pool: slow at the hit, quicker as the balls roll out
  if (poolW.visible) {
    const u = span(pp, .16, .96), fr = Math.pow(u, 1.7) * (FR - 2), i0 = Math.floor(fr), q = fr - i0;
    balls.forEach((o, i) => { const n = (i0 * 16 + i) * 3, n2 = n + 48; o.position.set(mix(POS[n], POS[n2], q), mix(POS[n + 1], POS[n2 + 1], q), mix(POS[n + 2], POS[n2 + 2], q)); o.quaternion.fromArray(ROT, (i0 * 16 + i) * 4); o.visible = o.position.y > -.4; });
    const pull = pp < .1 ? ease(pp / .1) : 1 - span(pp, .1, .16) ** 2, off = span(pp, .2, .34);
    cue.position.set(-2.78 - pull * .9 - off * 5, .17 + off * 1.6, 0);
    cue.visible = off < 1;
    put('n1', DOWN.filter(d => fr > d + 6).length);
  }

  // golf: along the lane, off the corner, into the cup
  if (golfW.visible) {
    if (!calm) spin += dt; blades.rotation.x = spin * .9;
    const u = span(pg, .12, .9), e = 1 - (1 - u) ** 1.7, L1 = 9.3, L2 = 4.4, s = e * (L1 + L2), one = s < L1;
    const drop = span(e, .985, 1);
    putt.position.set(one ? -5.3 + s : 4, GB - drop * .5, one ? 0 : -(s - L1)); putt.rotation.set(one ? 0 : -(s - L1) / GB, 0, one ? -s / GB : 0);
    const back = pg < .07 ? ease(pg / .07) : 1 - span(pg, .07, .12) ** 2, gone = span(pg, .18, .3);
    putter.position.set(-5.56 - back * .55 - gone * 3, gone * 4, 0); putter.rotation.z = -back * .18 - gone * .6; putter.visible = gone < 1;
    put('n2', pg > .12 ? 1 : 0); put('n2t', u >= 1 ? 'stroke, in the hole' : pg > .12 ? 'stroke, still rolling' : 'strokes so far');
  }
  gl.render(scene, cam);
}
addEventListener('resize', size);
size(); requestAnimationFrame(draw);
}
