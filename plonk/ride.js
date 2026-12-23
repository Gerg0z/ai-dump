// The scroll ride. One ball falls through five rooms: wordmark, golf, darts, pool, bar.
import { T, GREEN, CREAM, RED, DEEP, TURF, clamp, mix, ease, span, calm, fonts, mat, gloss, mesh, paint, setup, makeBoard, dartKit, makeBall } from './models.js';

const $ = id => document.getElementById(id), root = document.documentElement, canvas = $('gl');
await fonts;
try { start(); } catch (e) { console.warn('3D is off:', e.message); root.classList.add('flat'); root.classList.remove('athero'); }

function start() {
const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 140), { gl, sun } = setup(canvas, scene);
const Y = [0, -46, -92, -138, -184];
const world = y => { const g = new T.Group(); g.position.y = y; scene.add(g); return g; };
const floor = (g, y, o = .3) => { const f = mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ color: DEEP, opacity: o }), 0, y, 0, g); f.rotation.x = -Math.PI / 2; f.castShadow = false; return f; };
const flat = m => { m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
const V = q => q.map(p => new T.Vector2(...p));

// ================= hero: the wordmark =================
const heroW = world(Y[0]), letters = {}, heroFloor = floor(heroW, 0, .45);
for (const [c, cmds] of Object.entries(window.PLONK_LOGO)) {
  const p = new T.ShapePath(), X = x => (x - 332) / 100, U = y => (147 - y) / 100;
  for (const [k, a, b, d, e, f, h] of cmds) k === 'M' ? p.moveTo(X(a), U(b)) : k === 'L' ? p.lineTo(X(a), U(b)) : k === 'Q' ? p.quadraticCurveTo(X(a), U(b), X(d), U(e)) : k === 'C' ? p.bezierCurveTo(X(a), U(b), X(d), U(e), X(f), U(h)) : 0;
  const B = .07, g = new T.ExtrudeGeometry(p.toShapes(true), { depth: .5, bevelEnabled: true, bevelSize: B, bevelOffset: -B, bevelThickness: B, bevelSegments: 6, curveSegments: 14 });
  letters[c] = mesh(g, gloss(CREAM), 0, 0, -.25, heroW);
}
// tall screens follow the poster: the O is the logo's own, and the Ball stands underneath
const logoO = new T.Group(); heroW.add(logoO);
{
  const c = gloss(CREAM), d = gloss(GREEN); mesh(new T.SphereGeometry(.695, 48, 32), c, -.12, .73, 0, logoO); mesh(new T.SphereGeometry(.285, 32, 24), c, .32, 1.26, .12, logoO);
  mesh(new T.SphereGeometry(.205, 32, 24), d, .32, 1.26, .24, logoO); for (const x of [.247, .39]) mesh(new T.SphereGeometry(.048, 16, 12), c, x, 1.29, .43, logoO);
}

// ================= golf: hole 02, the fire tower =================
const golfW = world(Y[1]), vane = new T.Group(), GR = .42;
floor(golfW, -.42);
{
  const shp = (pts, hole) => { const f = q => V(q.map(p => [p[0], -p[1]])), s = new T.Shape(f(pts)); if (hole) s.holes.push(new T.Path(f(hole))); return s; };
  const lane = [[-6.4, -1.05], [2.95, -1.05], [2.95, -5.7], [5.05, -5.7], [5.05, -.44], [3.56, 1.05], [-6.4, 1.05]];
  const rim = [[-6.72, -1.37], [2.63, -1.37], [2.63, -6.02], [5.37, -6.02], [5.37, -.31], [3.69, 1.37], [-6.72, 1.37]];
  const up = (s, depth, m, y, b) => { mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: !!b, bevelSize: .05, bevelThickness: .05, bevelSegments: 4 }), m, 0, y, 0, golfW).rotation.x = -Math.PI / 2; };
  const turf = paint(512, 512, (c, w, h) => { c.fillStyle = TURF; c.fillRect(0, 0, w, h); c.fillStyle = '#347a4d'; c.fillRect(0, 0, w / 2, h); for (let i = 0; i < 12000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,30,10,.08)'; c.fillRect(Math.random() * w, Math.random() * h, 2, 5); } });
  turf.wrapS = turf.wrapT = T.RepeatWrapping; turf.repeat.set(.6, .6);
  up(shp(lane), .4, mat('#fff', 1, { map: turf }), -.4); up(shp(rim, lane), .78, gloss(GREEN), -.4, true);
  flat(mesh(new T.CircleGeometry(.66, 48), mat(CREAM, .6), 4, .004, -4.5, golfW)); flat(mesh(new T.CircleGeometry(.56, 48), new T.MeshBasicMaterial({ color: '#0a1a11' }), 4, .009, -4.5, golfW));
  mesh(new T.CylinderGeometry(.04, .04, 3, 12), mat(CREAM, .4), 4, 1.5, -5.02, golfW);
  const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.7, .1, 1.35, -.42); s.quadraticCurveTo(.7, -.6, 0, -.84);
  const fl = mesh(new T.ShapeGeometry(s, 16), mat(RED, .6, { side: 2 }), 4.04, 2.96, -5.02, golfW); fl.rotation.y = -.3;

  // Tűztorony, simplified: gate, round shaft, arcaded gallery, clock drum, copper dome
  const t = new T.Group(); t.position.set(-1.1, 0, 0); golfW.add(t);
  const wall = mat(RED, .7), trim = mat(CREAM, .55), copper = gloss('#4f9470', { roughness: .5 }), dark = new T.MeshBasicMaterial({ color: '#0a1a11' });
  const cyl = (r1, r2, h, y, m, n = 48) => mesh(new T.CylinderGeometry(r1, r2, h, n), m, 0, y + h / 2, 0, t);
  mesh(new T.BoxGeometry(2.1, 1.75, 2.9), wall, 0, .87, 0, t); mesh(new T.BoxGeometry(2.3, .14, 3.1), trim, 0, 1.8, 0, t); mesh(new T.BoxGeometry(2.3, .3, .24), trim, 0, .13, 1.45, t);
  const arch = (w, h, d, m) => { const a = new T.Shape(); a.moveTo(-w, 0); a.lineTo(-w, h); a.absarc(0, h, w, Math.PI, 0, true); a.lineTo(w, 0); const g = new T.ExtrudeGeometry(a, { depth: d, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); mesh(g, m, 0, .003, 0, t); };
  arch(.76, .62, 2.26, trim); arch(.58, .62, 2.32, dark);
  cyl(.98, 1.08, 1.35, 1.87, wall); cyl(1.02, 1.02, .08, 2.45, trim);
  for (const a of [.6, 2.2, 3.8, 5.3]) { const w = mesh(new T.CapsuleGeometry(.1, .26, 6, 12), dark, Math.sin(a) * 1.01, 2.85, Math.cos(a) * 1.01, t); w.scale.z = .4; w.rotation.y = a; }
  cyl(1.3, 1.1, .16, 3.2, trim); cyl(.72, .72, .7, 3.36, wall); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; mesh(new T.CylinderGeometry(.055, .055, .62, 12), trim, Math.sin(a) * 1.12, 3.66, Math.cos(a) * 1.12, t); }
  cyl(1.28, 1.28, .12, 3.96, trim); cyl(.8, .84, .55, 4.08, wall);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5, c = new T.Group(); c.position.set(Math.sin(a) * .82, 4.36, Math.cos(a) * .82); c.rotation.y = a; t.add(c); mesh(new T.CylinderGeometry(.22, .22, .05, 28), trim, 0, 0, 0, c).rotation.x = Math.PI / 2; mesh(new T.BoxGeometry(.03, .16, .02), mat(GREEN), 0, .06, .04, c); mesh(new T.BoxGeometry(.12, .03, .02), mat(GREEN), .05, 0, .04, c); }
  mesh(new T.LatheGeometry(new T.SplineCurve(V([[.98, 0], [1, .12], [.86, .42], [.5, .66], [.3, .82], [.3, 1], [.36, 1.1], [.24, 1.36], [.05, 1.62], [.03, 2.1], [0, 2.12]])).getPoints(60), 48), copper, 0, 4.63, 0, t);
  vane.position.set(0, 6.72, 0); t.add(vane); mesh(new T.SphereGeometry(.1, 16, 12), gloss(RED), 0, 0, 0, vane); mesh(new T.BoxGeometry(.5, .14, .03), gloss(RED), .3, .16, 0, vane);
}
const putter = new T.Group(); golfW.add(putter);
{ const st = mat('#dcd6c8', .25, { metalness: .85 }); mesh(new T.CapsuleGeometry(.14, .7, 8, 16), st, 0, .28, 0, putter).rotation.x = Math.PI / 2; const s = mesh(new T.CylinderGeometry(.04, .04, 5, 12), st, 0, 2.7, .62, putter); s.rotation.x = .25; mesh(new T.CylinderGeometry(.085, .07, 1.4, 14), mat(RED, .7), 0, 1.9, 0, s); }

// ================= darts =================
const dartsW = world(Y[2]), board = makeBoard(GREEN); dartsW.add(board);
mesh(new T.BoxGeometry(60, .5, 5), gloss(GREEN), 0, -3.35, .6, dartsW);
const HIT = [[-.03, 1.03], [.075, 1.02], [-.12, 1.035]], newDart = dartKit(CREAM), darts = HIT.map(() => newDart(dartsW));

// ================= pool =================
const poolW = world(Y[3]), BR = .19, HX = 5, HZ = 2.5, MOUTH = .43;
const POCK = [[-5.1, -2.6], [0, -2.76], [5.1, -2.6], [-5.1, 2.6], [0, 2.76], [5.1, 2.6]];
floor(poolW, -3.2, .5);
{
  const wood = gloss('#ddd4c0'), cloth = mat('#a93520', .95), side = mat('#8c2915', .95), dark = new T.MeshBasicMaterial({ color: '#0a1a11' });
  flat(mesh(new T.PlaneGeometry(10.9, 5.9), cloth, 0, 0, 0, poolW));
  const X = 6.05, Z = 3.55, r = .7, out = new T.Shape(); out.moveTo(-X + r, -Z); out.lineTo(X - r, -Z); out.quadraticCurveTo(X, -Z, X, -Z + r); out.lineTo(X, Z - r); out.quadraticCurveTo(X, Z, X - r, Z); out.lineTo(-X + r, Z); out.quadraticCurveTo(-X, Z, -X, Z - r); out.lineTo(-X, -Z + r); out.quadraticCurveTo(-X, -Z, -X + r, -Z);
  const hole = []; for (let i = 0; i < 900; i++) { const a = -i / 900 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let d = Math.min((HX + .22) / Math.abs(c), (HZ + .22) / Math.abs(s)); for (const [px, pz] of POCK) { const b = px * c + pz * s, q = b * b - (px * px + pz * pz - MOUTH * MOUTH); if (q > 0 && b > 0) d = Math.max(d, b + Math.sqrt(q)); } hole.push(new T.Vector2(c * d, s * d)); }
  out.holes.push(new T.Path(hole));
  mesh(new T.ExtrudeGeometry(out, { depth: .85, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 5, curveSegments: 12 }), wood, 0, .24, 0, poolW).rotation.x = Math.PI / 2;
  mesh(new T.BoxGeometry(11.4, .5, 6.4), wood, 0, -.5, 0, poolW);
  for (const x of [-4.8, 4.8]) for (const z of [-2.4, 2.4]) mesh(new T.CapsuleGeometry(.4, 2, 8, 24), wood, x, -1.8, z, poolW);
  const cushion = (len, x, z, ry) => { const g = new T.Shape(V([[-len / 2, .24], [len / 2, .24], [len / 2 - .2, 0], [-len / 2 + .2, 0]])); mesh(new T.ExtrudeGeometry(g, { depth: .24, bevelEnabled: false }), side, x, .25, z, poolW).rotation.set(Math.PI / 2, 0, ry); };
  for (const x of [-2.52, 2.52]) { cushion(4.22, x, HZ, 0); cushion(4.22, x, -HZ, Math.PI); } cushion(4.26, HX, 0, -Math.PI / 2); cushion(4.26, -HX, 0, Math.PI / 2);
  for (const [x, z] of POCK) flat(mesh(new T.CircleGeometry(MOUTH - .01, 40), dark, x, .006, z, poolW));
  for (const s of [-1, 1]) for (const x of [-3.75, -2.5, -1.25, 1.25, 2.5, 3.75]) flat(mesh(new T.CircleGeometry(.07, 24), mat(GREEN, .5), x, .315, s * 3.2, poolW));
}
const COL = [0, '#2f7a4c', '#f0b9a8', '#143524', '#8fc0a1', '#6d1f10', '#d9c79c', '#4f9470', '#0b130e'];
const balls = Array.from({ length: 16 }, (_, n) => n ? (() => { const b = mesh(new T.SphereGeometry(1, 40, 28), new T.MeshStandardMaterial({ roughness: .1, map: paint(512, 256, (c, w, h) => {
  const col = COL[n > 8 ? n - 8 : n]; c.fillStyle = n > 8 ? CREAM : col; c.fillRect(0, 0, w, h); if (n > 8) { c.fillStyle = col; c.fillRect(0, h * .26, w, h * .48); }
  for (const x of [.25, .75]) { c.fillStyle = CREAM; c.beginPath(); c.arc(w * x, h / 2, 36, 0, 7); c.fill(); c.fillStyle = DEEP; c.font = '44px Bagel, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w * x, h / 2 + 3); }
}) }), 0, 0, 0, poolW); b.scale.setScalar(BR); return b; })() : null);
const cue = mesh(new T.CylinderGeometry(.05, .11, 6.4, 20), gloss('#e3c48f'), 0, 0, 0, poolW); cue.geometry.translate(0, -3.2, 0); cue.rotation.z = -Math.PI / 2 + .07;
mesh(new T.CylinderGeometry(.052, .052, .12, 16), mat(GREEN, .8), 0, -.05, 0, cue); mesh(new T.CylinderGeometry(.09, .113, 2, 20), gloss(GREEN), 0, -5.42, 0, cue);
// the break is simulated once here and then scrubbed; it ends with the Ball being potted
const FR = 254, POS = new Float32Array(FR * 48), ROT = new Float32Array(FR * 64), DOWN = [];
{
  const b = [[-2.6, 0, 32, 2.9, 1]]; for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) b.push([1.9 + r * BR * 1.76, (k * 2 - r) * BR * 1.02, 0, 0, 1]);
  const Q = b.map((_, i) => i ? new T.Quaternion().setFromEuler(new T.Euler(-.9 + i * .7 % 1, -1.57 + i, i * .4)) : new T.Quaternion()), ax = new T.Vector3(), dq = new T.Quaternion(), fell = b.map(() => null);
  for (let f = 0; f < FR; f++) {
    b.forEach((a, i) => { const o = f * 16 + i, k = fell[i] ? (f - fell[i][0]) / 14 : 0; POS.set([fell[i] ? mix(a[0], fell[i][1], clamp(k)) : a[0], k ? BR - k * k * 1.2 : BR, fell[i] ? mix(a[1], fell[i][2], clamp(k)) : a[1]], o * 3); Q[i].toArray(ROT, o * 4); });
    const old = b.map(a => [a[0], a[1]]);
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < 16; i++) {
        const a = b[i], h = 1 / 240; if (!a[4]) continue; a[0] += a[2] * h; a[1] += a[3] * h; const v = Math.sqrt(a[2] * a[2] + a[3] * a[3]), k = v > 0 ? Math.max(0, v - 1.5 * h) / v : 0; a[2] *= k; a[3] *= k;
        const p = POCK.find(p => (a[0] - p[0]) * (a[0] - p[0]) + (a[1] - p[1]) * (a[1] - p[1]) < MOUTH * MOUTH);
        if (p) { a[4] = 0; fell[i] = [f, ...p]; if (i) DOWN.push(f); continue; }
        if (Math.abs(a[0]) > 4.66 && Math.abs(a[1]) > 2.16) continue;
        if (Math.abs(a[0]) > HX - BR) { a[0] = Math.sign(a[0]) * (HX - BR); a[2] *= -.8; }
        if (Math.abs(a[0]) >= .36 && Math.abs(a[1]) > HZ - BR) { a[1] = Math.sign(a[1]) * (HZ - BR); a[3] *= -.8; }
      }
      for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
        const a = b[i], c = b[j]; if (!a[4] || !c[4]) continue; const dx = c[0] - a[0], dz = c[1] - a[1], d2 = dx * dx + dz * dz; if (d2 >= 4 * BR * BR || !d2) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, o = (2 * BR - d) / 2; a[0] -= nx * o; a[1] -= nz * o; c[0] += nx * o; c[1] += nz * o;
        const u = (a[2] - c[2]) * nx + (a[3] - c[3]) * nz; if (u > 0) { const q = u * .97; a[2] -= q * nx; a[3] -= q * nz; c[2] += q * nx; c[3] += q * nz; }
      }
    }
    b.forEach((a, i) => { const dx = a[0] - old[i][0], dz = a[1] - old[i][1], d = Math.hypot(dx, dz); if (d > 1e-5) Q[i].premultiply(dq.setFromAxisAngle(ax.set(dz / d, 0, -dx / d), d / BR)); });
  }
}
const GONE = POS.slice((FR - 1) * 48, (FR - 1) * 48 + 3);

// ================= bar =================
const barW = world(Y[4]), LEVEL = 1.72, drink = new T.Group(), drops = [];
floor(barW, 0, .3); barW.add(drink);
{
  mesh(new T.CylinderGeometry(2.15, 2.15, .1, 64), gloss(GREEN), 0, .05, 0, barW); mesh(new T.TorusGeometry(1.95, .025, 8, 80), mat(CREAM), 0, .105, 0, barW).rotation.x = Math.PI / 2;
  const glass = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: .04, clearcoat: 1, side: 2, depthWrite: false, envMapIntensity: 2.2 });
  const g = mesh(new T.LatheGeometry(V([[0, .1], [1.2, .1], [1.3, .16], [1.52, 2.62], [1.49, 2.66], [1.45, 2.62], [1.24, .34], [0, .34]]), 72), glass, 0, 0, 0, barW); g.castShadow = false; g.renderOrder = 3;
  mesh(new T.CylinderGeometry(1.37, 1.235, LEVEL - .36, 64), gloss('#c5402a', { emissive: '#7a1d0c', emissiveIntensity: .45 }), 0, (LEVEL + .36) / 2, 0, drink);
  for (const [x, z, r] of [[-.75, -.6, .5], [.8, -.55, 1.2]]) { const i = mesh(new T.BoxGeometry(.62, .62, .62), new T.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .55, roughness: .15 }), x, LEVEL + .02, z, drink); i.rotation.set(.4, r, .3); }
  const slice = new T.Group(); slice.position.set(1.42, 2.72, .25); slice.rotation.set(0, .5, .25); barW.add(slice);
  mesh(new T.CylinderGeometry(.62, .62, .1, 48), gloss('#d9593a'), 0, 0, 0, slice).rotation.x = Math.PI / 2; for (const z of [-.055, .055]) { mesh(new T.CircleGeometry(.55, 48), mat(CREAM, .6, { side: 2 }), 0, 0, z, slice); for (let i = 0; i < 8; i++) mesh(new T.CircleGeometry(.47, 12, i * Math.PI / 4 + .06, Math.PI / 4 - .12), gloss('#d9593a', { side: 2 }), 0, 0, z * 1.15, slice); }
  const straw = mesh(new T.CylinderGeometry(.075, .075, 4.1, 20), mat('#fff', .5, { map: paint(16, 256, (c, w, h) => { c.fillStyle = CREAM; c.fillRect(0, 0, w, h); c.fillStyle = GREEN; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 16); }) }), -.98, 2.35, -.5, barW); straw.rotation.z = .2;
  const dg = new T.SphereGeometry(1, 16, 12), dm = gloss('#c5402a'); for (let i = 0; i < 34; i++) { const d = mesh(dg, dm, 0, 0, 0, barW), a = i * 2.4; d.userData = { a, v: 1.1 + (i * .37 % 1) * 1.6, u: 5 + (i * .61 % 1) * 5, s: .05 + (i * .23 % 1) * .09 }; drops.push(d); }
}

// ================= the Ball and where he is =================
const hero = makeBall(); scene.add(hero.g);
const UP = new T.Vector3(0, 1, 0), RX = new T.Vector3(1, 0, 0), RZ = new T.Vector3(0, 0, 1), q1 = new T.Quaternion(), q2 = new T.Quaternion();
let tall = false, t0 = 0;
// every room returns: position, radius, roll (quaternion), tuck, mood, look, squash
const ROOM = [
  (p, now) => {
    const s = calm ? 9 : (now - t0) / 1000, r = tall ? 1.55 : .72, gy = tall ? -4.55 + r : r + .01;
    let y = 0, sq = 1; const T1 = .75, hop = [[T1, .5, 1.1], [T1 + .5, .3, .35]];
    if (s < T1) y = 9 * (1 - (s / T1) ** 2); for (const [a, d, h] of hop) if (s >= a && s < a + d) { const u = (s - a) / d; y = h * 4 * u * (1 - u); }
    for (const a of [T1, T1 + .5, T1 + .8]) if (s > a - .02 && s < a + .16) sq = 1 - .24 * Math.sin((s - a + .02) / .18 * Math.PI);
    if (!calm && s > 5) { const u = (s % 4.5) / .6; if (u < 1) { y = .4 * r * 4 * u * (1 - u); } }
    return { x: tall ? 0 : -.12, y: gy + y, z: tall ? .4 : .15, r, sq, mood: s < T1 ? 2 : 1, look: 'mouse' };
  },
  p => {
    const u = span(p, .13, .88), e = 1 - (1 - u) ** 1.7, L1 = 9.1, L2 = 4.5, s = e * (L1 + L2), one = s < L1, drop = span(e, .972, 1), b = span(p, 0, .07);
    q1.setFromAxisAngle(RZ, -Math.min(1, s / L1) * Math.PI * 6); q2.setFromAxisAngle(RX, -clamp((s - L1) / L2) * Math.PI * 4);
    return { x: one ? -5.1 + s : 4, y: GR + .7 * Math.sin(b * Math.PI) * (1 - b) - drop * drop * 1.5, z: one ? 0 : -(s - L1), r: GR, roll: q2.clone().multiply(q1), tuck: span(p, .1, .14), mood: u > 0 && u < 1 ? 2 : p < .1 ? -1 : 1, look: p < .13 ? [-.6, .2] : [0, 0] };
  },
  (p, now) => {
    const b = span(p, 0, .08); let hop = 0; HIT.forEach((_, i) => { const k = span(p, .3 + i * .27, .36 + i * .27); hop = Math.max(hop, Math.sin(k * Math.PI)); });
    const fly = HIT.findIndex((_, i) => p > .06 + i * .27 && p < .3 + i * .27);
    return { x: 1.75, y: -3.1 + .78 + .9 * Math.sin(b * Math.PI) * (1 - b) + hop * .45, z: 2, r: .78, sq: 1 + hop * .1, mood: hop > .1 ? 2 : p > .9 ? 1 : -1, look: fly >= 0 ? [mix(.9, -.9, span(p, .06 + fly * .27, .3 + fly * .27)), .75] : [-.8, .8] };
  },
  p => {
    const f = frame(p), i = Math.floor(f), q = f - i, n = i * 48, m = Math.min(FR - 1, i + 1) * 48, b = span(p, 0, .05);
    return { x: mix(POS[n], POS[m], q), y: mix(POS[n + 1], POS[m + 1], q) + .4 * Math.sin(b * Math.PI) * (1 - b), z: mix(POS[n + 2], POS[m + 2], q), r: BR, roll: new T.Quaternion().fromArray(ROT, i * 64), tuck: span(p, .15, .18), mood: p < .17 ? (p < .08 ? 0 : -1) : 2, look: p < .17 ? [span(p, .04, .08) * -.95, .1] : [0, 0] };
  },
  (p, now) => {
    const f = span(p, .02, .2), s = p - .2, dip = s > 0 ? Math.exp(-s * 14) * Math.cos(s * 42) : 0, idle = calm ? 0 : Math.sin(now / 900) * .04;
    return { x: 0, y: f < 1 ? mix(7.2, LEVEL + .1, f * f) : LEVEL + .45 - dip * .55 + idle, z: .1, r: 1.02, mood: f < 1 ? 2 : 1, look: f < 1 ? [0, -1] : 'mouse', tilt: calm ? 0 : Math.sin(now / 1300) * .06 };
  },
];
const frame = p => Math.pow(span(p, .16, .97), 1.35) * (FR - 1.01);

// ================= camera =================
// per room: [progress, camera xyz, look-at xyz]
const SHOT = [
  [[0, -.9, 1.5, 8.6, 0, .55, 0], [1, -.9, 1.5, 8.6, 0, .55, 0]],
  [[0, -14, 5, 9.4, -2.6, 2.5, 0], [.42, -5.5, 8.4, 15.4, -.4, 1.6, -1], [.72, 5.5, 10, 15.8, .4, 1.5, -1.4], [1, 16.2, 8.6, 2.6, 1.1, 1.7, -2.5]],
  [[0, 3.2, -1, 10.4, .5, -.7, 0], [.55, 2.2, .4, 9.4, .6, -.6, 0], [1, -2.2, .9, 9.4, .5, -.3, 0]],
  [[0, -2.7, 3.4, -1.7, -2.5, .1, 0], [.15, -2.8, 3, -1.5, -2.5, .12, 0], [.36, -13, 9.5, 3, -.4, -.4, 0], [1, -8.5, 14.5, 2, .1, -.4, 0]],
  [[0, -1.6, 4, 10.6, 0, 2, 0], [.25, -.8, 3.4, 9.2, 0, 1.75, 0], [1, 2.6, 3, 7.4, 0, 1.75, 0]],
];
const FIT = [1.24, .92, .82, .68, .78];            // phone: how far back the camera stands in each room
const BG = [GREEN, CREAM, RED, GREEN, CREAM], LIMB = [CREAM, GREEN, CREAM, GREEN, GREEN].map(c => new T.Color(c)), FG = [CREAM, GREEN, CREAM, CREAM, GREEN];
const shot = (c, p) => { const s = SHOT[c]; let i = 0; while (i < s.length - 2 && p > s[i + 1][0]) i++; const t = ease(span(p, s[i][0], s[i + 1][0])); return s[i].map((v, k) => mix(v, s[i + 1][k], t) + (k === 2 || k === 5 ? Y[c] : 0)); };

const secs = [...document.querySelectorAll('.ch')], head = document.querySelector('header'), ride = $('ride');
let W = 0, H = 0, side = false;
const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio, W < 760 ? 1.75 : 2)); gl.setSize(W, H, false); cam.aspect = W / H; side = matchMedia('(min-width:761px) and (min-aspect-ratio:1/1)').matches; tall = !side; logoO.visible = tall; heroFloor.position.y = tall ? -4.55 : 0; };
const read = () => { const vh = innerHeight; let at = 0; const p = secs.map((s, i) => { const r = s.getBoundingClientRect(); if (i) at += clamp(1 - r.top / vh); return calm ? (i ? 1 : 0) : clamp(-r.top / Math.max(1, r.height - vh)); }); return [calm ? Math.round(at) : at, ...p]; };
const put = (id, v) => { const e = $(id); if (e.textContent !== String(v)) e.textContent = v; };
let mouse = null; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; });
let S = null, last = 0, fg = '', gaze = [0, 0];
const v3 = new T.Vector3();

function draw(now) {
  requestAnimationFrame(draw);
  const box = ride.getBoundingClientRect();
  head.classList.toggle('solid', box.bottom < 70); if (box.bottom < 70) head.classList.remove('onred');
  if (box.bottom < 0 && S) { root.classList.remove('athero'); return; }
  const dt = Math.min(.05, (now - last) / 1000); last = now; t0 ||= now;
  const goal = read(); S = S && !calm ? S.map((v, i) => mix(v, goal[i], 1 - Math.exp(-dt * 9))) : goal;
  const at = S[0], c = Math.min(3, Math.floor(at + 1e-4)), t = clamp(at - c), k = ease(t), pr = S.slice(1);
  root.classList.toggle('athero', at < .5);

  // camera, eased between rooms
  const a = shot(c, pr[c]), b = shot(c + 1, pr[c + 1]), m = a.map((v, i) => mix(v, b[i], k));
  const far = side ? Math.max(1, 1.75 / cam.aspect) : Math.max(2, 1.18 / cam.aspect) * mix(FIT[c], FIT[c + 1], k);
  const ly = m[5] - (tall ? 1.3 * (1 - clamp(at)) : 0);
  cam.position.set(m[4] + (m[1] - m[4]) * far, ly + (m[2] - m[5]) * far, m[6] + (m[3] - m[6]) * far); cam.lookAt(m[4], ly, m[6]);
  const go = ease(clamp(at)); cam.setViewOffset(W, H, side ? -W * .21 * go : 0, side ? H * .13 * (1 - go) : H * mix(.13, .17, go), W, H);
  // flat colour behind the canvas: the edge between two rooms moves up with the next section's text
  const edge = secs[c + 1].getBoundingClientRect().top - box.top - Math.max(0, -box.top); $('stage').style.background = `linear-gradient(${BG[c]} ${edge}px, ${BG[c + 1]} ${edge}px)`;
  const y = mix(Y[c], Y[c + 1], k); sun.position.set(-5, y + 12, 9); sun.target.position.set(0, y, 0);
  const near = edge < 36 ? c + 1 : c; if (box.bottom >= 70) { if (FG[near] !== fg) head.style.setProperty('--fg', fg = FG[near]); head.classList.toggle('onred', near === 2); }
  [heroW, golfW, dartsW, poolW, barW].forEach((w, i) => { w.visible = Math.abs(at - i) < 1; });

  // the Ball
  const A = ROOM[c](pr[c], now), B = t > 0 ? ROOM[c + 1](pr[c + 1], now) : A, kb = ease(clamp(t * 1.05));
  const st = kb < .5 ? A : B, falling = t > .02 && t < .98;
  const bx = mix(A.x, B.x, kb), by = mix(A.y + Y[c], t > 0 ? B.y + Y[c + 1] : A.y + Y[c], kb), bz = mix(A.z, B.z, kb), r = mix(A.r, B.r, kb) * (1 + Math.sin(kb * Math.PI) * .35);
  const sq = falling ? 1.06 : st.sq || 1;
  hero.g.position.set(bx, by - (sq < 1 ? r * (1 - sq) : 0), bz); hero.g.scale.set(r / Math.sqrt(sq), r * sq, r / Math.sqrt(sq));
  const yaw = Math.atan2(cam.position.x - bx, cam.position.z - bz), turn = q1.setFromAxisAngle(UP, yaw).clone();
  if (falling) turn.multiply(q2.setFromAxisAngle(RX, kb * Math.PI * 2)); else { if (st.tilt) turn.multiply(q2.setFromAxisAngle(RZ, st.tilt)); if (st.roll) turn.premultiply(st.roll); else turn.multiply(q2.setFromAxisAngle(RX, -.08)); if (!st.tuck) turn.multiply(q2.setFromAxisAngle(RX, -.6 * Math.atan2(cam.position.y - by, Math.hypot(cam.position.x - bx, cam.position.z - bz)))); }
  hero.g.quaternion.copy(turn);
  let look = st.look || [0, 0];
  if (look === 'mouse') { if (mouse) { v3.copy(hero.g.position).project(cam); look = [(mouse[0] - (v3.x + 1) / 2 * W) / 260, -(mouse[1] - (1 - v3.y) / 2 * H) / 260]; } else look = calm ? [.4, -.3] : [Math.sin(now / 1500), Math.sin(now / 2300) * .6]; }
  gaze = gaze.map((g, i) => mix(g, clamp(look[i], -1, 1), 1 - Math.exp(-dt * 12)));
  hero.pose({ look: gaze, tuck: falling ? mix(A.tuck || 0, B.tuck || 0, kb) : st.tuck || 0, mood: falling ? 2 : st.mood, now: calm ? 0 : now });
  v3.copy(hero.g.position).project(cam); hero.limb.color.lerp(LIMB[(1 - v3.y) / 2 * H > edge ? c + 1 : c], 1 - Math.exp(-dt * 20));

  if (heroW.visible) Object.values(letters).forEach((l, i) => { const s = calm ? 9 : (now - t0) / 1000 - .75 - Math.abs(i - 1.5) * .05; l.position.y = s > 0 && s < .4 && !tall ? .3 * Math.sin(s / .4 * Math.PI) : 0; });

  if (golfW.visible) {
    const p = pr[1], u = span(p, .13, .88), back = p < .08 ? ease(p / .08) : 1 - span(p, .08, .13) ** 2, gone = span(p, .19, .3);
    putter.position.set(-5.68 - back * .8 - gone * 3, gone * 5, 0); putter.rotation.z = -back * .2 - gone * .6; putter.visible = gone < 1;
    if (!calm) vane.rotation.y = Math.sin(now / 1700) * 1.2;
    put('n1', p > .13 ? 1 : 0); put('t1', u >= 1 ? 'stroke. Plonk!' : p > .13 ? 'stroke, still rolling' : 'strokes so far');
  }
  if (dartsW.visible) {
    const p = pr[2]; let score = 0;
    darts.forEach((d, i) => {
      const q = span(p, .06 + i * .27, .3 + i * .27), [x, z] = HIT[i], e = q * q * .35 + q * .65, s = [[-.6, -1.4, 7], [3, .2, 8], [-3.6, 1.6, 6.5]][i];
      d.visible = q > 0; d.position.set(mix(s[0], x, e), mix(s[1], z, e) + Math.sin(e * Math.PI) * .5, mix(s[2], .06, e));
      d.rotation.set(mix(.16, -.1, e), mix(.1, [.05, -.12, .16][i], e), q * 5); if (q >= 1) score += 60;
    });
    put('n2', score);
  }
  if (poolW.visible) {
    const p = pr[3], f = frame(p), i0 = Math.floor(f), q = f - i0, i1 = Math.min(FR - 1, i0 + 1);
    for (let i = 1; i < 16; i++) { const o = balls[i], n = (i0 * 16 + i) * 3, n2 = (i1 * 16 + i) * 3; o.position.set(mix(POS[n], POS[n2], q), mix(POS[n + 1], POS[n2 + 1], q), mix(POS[n + 2], POS[n2 + 2], q)); o.quaternion.fromArray(ROT, (i0 * 16 + i) * 4); o.visible = o.position.y > -.4; }
    const pull = p < .11 ? ease(p / .11) : 1 - span(p, .11, .16) ** 2, off = span(p, .2, .34);
    cue.position.set(-2.82 - pull * .9 - off * 5, .21 + off * 1.8, 0); cue.visible = off < 1;
    put('n3', DOWN.filter(d => f > d + 6).length); put('t3', f > FR - 8 ? 'balls down, and the white' : 'balls down off the break');
  }
  if (barW.visible) {
    const s = (pr[4] - .2) * 5;
    drops.forEach(d => { const { a, v, u, s: z } = d.userData, h = LEVEL + u * s - 9 * s * s, w = Math.cos(a) * v * s, l = Math.sin(a) * v * s; d.visible = s > 0 && h > (Math.hypot(w, l) < 1.4 ? LEVEL : .1); d.position.set(w * 1.6, h, l * 1.6); d.scale.setScalar(z); });
  }
  gl.render(scene, cam);
}
size(); addEventListener('resize', size); requestAnimationFrame(draw);
}
