// Nine playable holes around Sopron. Layouts and physics are in holes.js, this file draws them.
import { T, GREEN, CREAM, RED, TURF, clamp, mix, ease, calm, fonts, mat, gloss, mesh, paint, setup, makeBall } from './models.js';
import { HOLES, R, CUP, KERB, VMAX, step, height, swing, moverAt, nudged } from './holes.js';

const $ = id => document.getElementById(id), P = window.PLONK, canvas = $('cc'), H2 = Math.PI / 2;
const STONE = '#e2d5b8', ROOF = '#a8452c', COPPER = '#6fa68c', WOOD = '#8a5a38', DARK = '#17382a', WATER = '#4f95a3';
const load = () => { try { return JSON.parse(localStorage.getItem('plonk-course-2')) || []; } catch { return []; } };
const best = load(), scored = [];

// ---- small building kit
const M = {}, m = (c, r = .75, o) => M[c + r + (o ? 'x' : '')] ??= mat(c, r, o);
const box = (g, w, h, d, c, x = 0, y = 0, z = 0) => mesh(new T.BoxGeometry(w, h, d), c.isMaterial || Array.isArray(c) ? c : m(c), x, y + h / 2, z, g);
const tube = (g, r0, r1, h, c, x = 0, y = 0, z = 0, n = 32) => mesh(new T.CylinderGeometry(r1, r0, h, n), c.isMaterial ? c : m(c), x, y + h / 2, z, g);
const turned = (g, p, c, x = 0, y = 0, z = 0) => mesh(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 40), m(c, .55), x, y, z, g);
const flat = (pts, holes = []) => { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))); s.holes = holes.map(p => new T.Path(p.map(([x, z]) => new T.Vector2(x, -z)))); return s; };
const slab = (g, s, depth, c, top = 0) => { const o = mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 }), c.isMaterial ? c : m(c, .95), 0, top - depth, 0, g); o.rotation.x = -H2; return o; };
// a wall painted with rows of shuttered windows
const facade = (w, h, wall, cols, rows, o = {}) => { const u = 90, t = paint(Math.max(64, w * u), Math.max(64, h * u), (c, W, Hh) => {
  c.fillStyle = wall; c.fillRect(0, 0, W, Hh); c.fillStyle = 'rgba(255,255,255,.35)'; for (let r = 1; r < rows; r++) c.fillRect(0, Hh * r / rows - 3, W, 6);
  const cw = W / cols, ch = Hh / rows, ww = Math.min(cw * .42, ch * .4), wh = ch * .56;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const x = cw * (i + .5), y = ch * (r + .53), arch = o.arch && r === rows - 1; if (o.skip?.(i, r)) continue;
    c.fillStyle = CREAM; c.fillRect(x - ww / 2 - 5, y - wh / 2 - 5, ww + 10, wh + 10); c.fillStyle = DARK;
    if (arch) { c.beginPath(); c.arc(x, y - wh / 2 + ww / 2, ww / 2, Math.PI, 0); c.lineTo(x + ww / 2, y + ch * .47); c.lineTo(x - ww / 2, y + ch * .47); c.fill(); } else { c.fillRect(x - ww / 2, y - wh / 2, ww, wh); c.fillStyle = CREAM; c.fillRect(x - 2, y - wh / 2, 4, wh); c.fillRect(x - ww / 2, y - wh * .12, ww, 4); if (o.shut) { c.fillStyle = o.shut; c.fillRect(x - ww * .95, y - wh / 2, ww * .4, wh); c.fillRect(x + ww * .55, y - wh / 2, ww * .4, wh); } }
  }
}); return mat('#fff', .85, { map: t }); };
const block = (g, w, h, d, wall, cols, rows, x, y, z, o) => { const f = facade(w, h, wall, cols, rows, o), s = facade(d, h, wall, Math.max(1, Math.round(cols * d / w)), rows, o); return box(g, w, h, d, [s, s, m(wall), m(wall), f, f], x, y, z); };
const gable = (g, w, h, d, c, x, y, z, turn) => { const o = .1, s = new T.Shape([[-w / 2 - o, 0], [w / 2 + o, 0], [0, h]].map(p => new T.Vector2(...p))), geo = new T.ExtrudeGeometry(s, { depth: d + .16, bevelEnabled: false }); geo.translate(0, 0, -d / 2 - .08); const r = mesh(geo, m(c, .8), x, y, z, g); if (turn) r.rotation.y = H2; return r; };
const hip = (g, w, h, d, c, x, y, z) => { const i = Math.min(w, d) / 2, a = w / 2 + .1, b = d / 2 + .1, l = a > b ? a - i : 0, k = b > a ? b - i : 0, v = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-l, h, k], [l, h, k], [l, h, -k], [-l, h, -k]], q = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(q.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flatMap(n => v[n]), 3)); geo.computeVertexNormals(); return mesh(geo, m(c, .8, { side: 2 }), x, y, z, g); };
const tree = (g, x, y, z, s = 1, pine = true) => { tube(g, .1 * s, .08 * s, .6 * s, WOOD, x, y, z, 10); if (pine) for (let i = 0; i < 3; i++) mesh(new T.ConeGeometry((.62 - i * .14) * s, .85 * s, 14), m(i % 2 ? '#2f7048' : '#28623e', .9), x, y + (.85 + i * .5) * s, z, g); else for (const [a, b, c, r] of [[0, 1.2, 0, .55], [.3, .95, .1, .38], [-.3, 1, -.1, .4]]) mesh(new T.SphereGeometry(r * s, 18, 14), m('#4e8f55', .9), x + a * s, y + b * s, z + c * s, g); };
const arch = (g, w, h, d, gap, c, x, y, z) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, 0); s.lineTo(gap, 0); s.lineTo(gap, h * .4); s.absarc(0, h * .4, gap, 0, Math.PI, false); s.lineTo(-gap, 0); const geo = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 }); geo.translate(0, 0, -d / 2); return mesh(geo, c.isMaterial ? c : m(c), x, y, z, g); };
const clock = (g, r, x, y, z, turn = 0) => { const t = paint(128, 128, c => { c.fillStyle = CREAM; c.fillRect(0, 0, 128, 128); c.translate(64, 64); c.strokeStyle = GREEN; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 56, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -40); c.moveTo(0, 0); c.lineTo(26, 12); c.stroke(); }); const o = mesh(new T.CircleGeometry(r, 32), mat('#fff', .6, { map: t }), x, y, z, g); o.rotation.y = turn; return o; };
function fireTower(g, s = 1) {
  tube(g, .8, .76, 1.7, STONE); tube(g, .86, .86, .08, CREAM, 0, .75); tube(g, .98, .98, .12, CREAM, 0, 1.7); tube(g, .56, .56, .75, STONE, 0, 1.8);
  for (let i = 0; i < 14; i++) tube(g, .045, .045, .62, CREAM, .86 * Math.cos(i / 14 * 6.2832), 1.82, .86 * Math.sin(i / 14 * 6.2832), 10);
  tube(g, .96, .96, .1, CREAM, 0, 2.44); tube(g, .66, .64, .55, STONE, 0, 2.54); for (let i = 0; i < 4; i++) { const a = i * H2; clock(g, .19, .66 * Math.sin(a), 2.83, .66 * Math.cos(a), a); }
  turned(g, [[.8, 0], [.82, .08], [.72, .35], [.45, .58], [.26, .7], [.25, .88], [.32, .96], [.2, 1.2], [.05, 1.45], [.02, 1.9], [0, 1.9]], COPPER, 0, 3.09); g.scale.setScalar(s);
}
const sub = (g, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };

const BUILD = [
  // Várkerület: the walled old town in the middle of the ring
  g => {
    slab(g, flat(HOLES[0].walls[0]), .5, STONE, .5);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; box(g, .3, .22, .16, STONE, 1.93 * Math.cos(a), .48, 4 * Math.sin(a)).rotation.y = -a + H2; }
    const C = ['#f0dfb4', '#e3b98f', CREAM, '#d9c7a0', '#e8cdb0'];
    [[-.75, 2.6, 1], [.55, 2.75, .9], [-1, 1.2, 1.1], [1, 1.35, 1], [-1.05, -1.4, 1], [.95, -1.2, 1.2], [-.6, -2.7, .9], [.6, -2.6, 1]].forEach(([x, z, h], i) => { block(g, .95, h, .95, C[i % 5], 2, 2, x, .5, z); gable(g, .95, .55, .95, ROOF, x, .5 + h, z, i % 2); });
    fireTower(sub(g, 0, .5, 0), .82);
  },
  // Tűztorony
  g => { const s = facade(1.98, 1.5, STONE, 2, 1, { shut: '#4c7a5c' }); arch(g, 1.6, 1.7, 1.8, .48, STONE, 0, 0, -.6); for (const k of [-1, 1]) { box(g, 1.92, 1.5, 1.8, [m(STONE), m(STONE), m(STONE), m(STONE), s, s], k * 1.75, 0, -.6); hip(g, 1.92, .75, 1.8, ROOF, k * 1.75, 1.5, -.6); } box(g, 1.75, .12, 1.95, CREAM, 0, 1.7, -.6); fireTower(sub(g, 0, 1.8, -.6)); },
  // Hűségkapu: carved stone gate with a coat of arms
  g => {
    const k = sub(g, -2.1, 0, 1.3); arch(k, 3, 2.1, 1.2, .48, STONE); for (const x of [-1.25, -.72, .72, 1.25]) { tube(k, .1, .09, 1.7, CREAM, x, .12, .68, 16); box(k, .28, .14, .26, CREAM, x, 0, .68); box(k, .28, .12, .26, CREAM, x, 1.8, .68); }
    box(k, 3.2, .16, 1.4, CREAM, 0, 2.1); const s = new T.Shape(); s.moveTo(-.95, 0); s.lineTo(-.95, .5); s.quadraticCurveTo(-.5, .6, -.4, 1); s.quadraticCurveTo(0, 1.5, .4, 1); s.quadraticCurveTo(.5, .6, .95, .5); s.lineTo(.95, 0); const geo = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }); geo.translate(0, 0, -.25); mesh(geo, m(STONE), 0, 2.26, 0, k);
    const arms = new T.Shape(); arms.moveTo(-.27, .3); arms.lineTo(.27, .3); arms.lineTo(.27, -.05); arms.quadraticCurveTo(.24, -.28, 0, -.4); arms.quadraticCurveTo(-.24, -.28, -.27, -.05); mesh(new T.ExtrudeGeometry(arms, { depth: .06, bevelEnabled: false }), m(RED, .5), 0, 2.85, .25, k); for (const y of [2.7, 2.92]) box(k, .4, .07, .03, CREAM, 0, y, .32);
    for (const x of [-1.25, 1.25]) { box(k, .3, .3, .3, CREAM, x, 2.26, .2); mesh(new T.SphereGeometry(.2, 20, 16), m(CREAM), x, 2.74, .2, k); }
    block(g, 2.5, 2.1, 1.5, '#e9c79c', 4, 2, 2.1, 0, .4, { shut: '#4c7a5c' }); gable(g, 1.5, .95, 2.5, ROOF, 2.1, 2.1, .4, true); block(g, 1.7, 2.6, 1.5, '#f0dfb4', 3, 3, 3.1, 0, 2.7); gable(g, 1.5, .9, 1.7, ROOF, 3.1, 2.6, 2.7, true); fireTower(sub(g, .9, 0, 3.2), .72);
  },
  // Lővérek and the Károly lookout
  g => {
    const k = sub(g, 0, .78, 1.1); box(k, 1.02, 2.5, 1.02, facade(1.02, 2.5, '#d8c8a4', 1, 3)); box(k, 1.3, .12, 1.3, CREAM, 0, 2.5); for (let i = 0; i < 4; i++) { const a = i * H2; const p = sub(k, 0, 2.62, 0); p.rotation.y = a; for (let j = -2; j <= 2; j++) box(p, .16, .24, .1, '#d8c8a4', j * .28, 0, .6); } box(k, .6, .55, .6, '#d8c8a4', 0, 2.62); mesh(new T.ConeGeometry(.56, .6, 4), m(ROOF), 0, 3.46, 0, k).rotation.y = H2 / 2; tube(k, .72, .72, .3, STONE);
    HOLES[3].posts.slice(1).forEach(([x, z], i) => { const y = height(HOLES[3], x, z); tube(g, .3, .28, .3, WOOD, x, y - .18, z, 20); tree(g, x, y, z, 1.15 + i % 3 * .16, i % 3 !== 2); });
    [[-4.7, 4.6], [-5.2, 1.6], [-5, -2.6], [-4.4, -5.6], [4.8, 4.5], [5.2, .8], [5, -3.4], [3.9, -6.8], [-2.9, -7.4]].forEach(([x, z], i) => tree(g, x, -.4, z, 1.4 + i % 3 * .25, i % 4 !== 1));
  },
  // Fertő tó
  g => {
    for (const [a, b, c, d] of HOLES[4].jetties) { for (let z = b + .1; z < d; z += .25) box(g, c - a, .12, .21, m(WOOD, .8), (a + c) / 2, -.1, z); for (const x of [a + .12, c - .12]) for (let z = b + .3; z < d; z += 1.4) tube(g, .07, .07, .75, '#6d452a', x, -.72, z, 10); }
    for (const [x, z, s] of [[2.3, 1.1, 1], [2.1, -1.7, .82]]) { const k = sub(g, x, .15, z); k.scale.setScalar(s); for (const p of [-.6, .6]) for (const q of [-.5, .5]) tube(k, .06, .06, 1, '#6d452a', p, -.75, q, 10); box(k, 1.9, .1, 1.6, WOOD, 0, .2); block(k, 1.4, .8, 1.1, s < 1 ? '#c9694b' : CREAM, 2, 1, 0, .3, -.1); const r = gable(k, 1.45, 1, 1.35, '#b59a62', 0, 1.1, -.1); r.material = m('#b59a62', 1); }
    const reed = m('#a59a54', .9), tip = m('#6d452a', .9); let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
    for (const [x, z, n] of [[-3.5, 1.9, 12], [-3.5, -1.6, 14], [3.5, -2.3, 12], [-.6, 2.3, 9], [3.4, 2.6, 8], [-1.7, -2.6, 9]]) for (let i = 0; i < n; i++) { const X = x + (rnd() - .5) * .6, Z = z + (rnd() - .5) * 1.1, h = .7 + rnd() * .6; tube(g, .02, .015, h, reed, X, -.2, Z, 5); tube(g, .045, .045, .2, tip, X, h - .25, Z, 8); }
    const boat = sub(g, .2, -.1, 1.5); const hull = mesh(new T.SphereGeometry(.5, 24, 12, 0, 6.2832, H2, H2), m(RED, .5, { side: 2 }), 0, .16, 0, boat); hull.scale.set(.42, .45, 1); tube(boat, .025, .025, 1.5, CREAM, 0, 0, 0, 8); const s = new T.Shape([[0, 0], [.62, 0], [0, 1.2]].map(p => new T.Vector2(...p))); const sail = mesh(new T.ShapeGeometry(s), m(CREAM, .8, { side: 2 }), .02, .25, 0, boat); sail.rotation.y = .6;
  },
  // Kékfrankos: vine rows and barrels
  g => {
    const leaf = m('#4e8f55', .9), grape = m('#3c2a5e', .35); let q = 5; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
    const row = (x, z0, z1, y = 0, to = g) => { for (let z = z0; z <= z1; z += (z1 - z0) / 4) tube(to, .06, .06, 1.25, WOOD, x, y, z, 8); for (let z = z0; z <= z1; z += .3) { const o = mesh(new T.IcosahedronGeometry(.3, 1), leaf, x + (rnd() - .5) * .08, y + .72 + rnd() * .22, z, to); o.scale.set(.8, 1.05, 1); if (rnd() < .6) for (let i = 0; i < 6; i++) mesh(new T.SphereGeometry(.065, 10, 8), grape, x + (rnd() < .5 ? -.24 : .24) + (rnd() - .5) * .07, y + .62 - i * .045, z + (rnd() - .5) * .12, to); } };
    for (const [a, b, c, d] of HOLES[5].blocks) { box(g, c - a, .14, d - b, '#7a5236', (a + c) / 2, 0, (b + d) / 2); const o = sub(g, 0, 0, (b + d) / 2); o.rotation.y = H2; row(0, a + .15, c - .15, 0, o); }
    for (const x of [-4.6, -5.8, 4.6, 5.8]) row(x, -4.4, 4.6, -.4);
    HOLES[5].posts.forEach(([x, z, r]) => { const h = r * 2.5; turned(g, [[0, 0], [r * .82, 0], [r * .96, h * .25], [r, h * .5], [r * .96, h * .75], [r * .82, h], [r * .78, h - .06], [0, h - .06]], '#a06a40', x, 0, z); for (const [k, w] of [[.12, .9], [.32, .99], [.68, .99], [.88, .9]]) mesh(new T.TorusGeometry(r * w, .035, 8, 40), m(DARK, .4), x, h * k, z, g).rotation.x = H2; });
  },
  // Storno-ház with the corner turret, Trinity column on the square
  g => {
    block(g, 5.1, 2.4, 4.7, '#e6c58a', 6, 3, -1.65, 0, 1.05, { arch: true }); hip(g, 5.1, 1.1, 4.7, ROOF, -1.65, 2.4, 1.05); box(g, 5.25, .1, 4.85, CREAM, -1.65, .88, 1.05);
    const t = sub(g, .9, 0, 3.4); tube(t, .62, .75, .9, STONE); const f = facade(4.6, 2.1, '#e6c58a', 6, 2); tube(t, .74, .74, 2.1, f, 0, .9); tube(t, .84, .84, .12, CREAM, 0, .85); tube(t, .84, .84, .12, CREAM, 0, 1.95); tube(t, .86, .86, .14, CREAM, 0, 3); turned(t, [[.86, 0], [.8, .25], [.5, .6], [.24, .85], [.26, 1], [.1, 1.3], [.02, 1.8], [0, 1.8]], COPPER, 0, 3.14);
    const [x, z] = HOLES[6].posts[1], k = sub(g, x, 0, z); tube(k, .85, .85, .25, STONE); tube(k, .6, .5, .7, CREAM, 0, .25, 0, 6); for (let i = 0; i < 3; i++) { const a = i * 2.094; tube(k, .1, .06, .5, CREAM, .52 * Math.cos(a), .3, .52 * Math.sin(a), 12); mesh(new T.SphereGeometry(.09, 14, 10), m(CREAM), .52 * Math.cos(a), .88, .52 * Math.sin(a), k); }
    for (let i = 0; i < 9; i++) { const o = mesh(new T.TorusGeometry(.17, .09, 10, 24), m(CREAM), 0, 1.1 + i * .2, 0, k); o.rotation.set(H2 + .25, 0, i * .8); } tube(k, .16, .16, 1.9, CREAM, 0, .95); mesh(new T.SphereGeometry(.24, 20, 16), m('#d8a93c', .3, { metalness: .6 }), 0, 3.05, 0, k); for (let i = 0; i < 10; i++) { const o = mesh(new T.ConeGeometry(.05, .5, 6), m('#d8a93c', .3, { metalness: .6 }), .36 * Math.cos(i * .628), 3.05 + .36 * Math.sin(i * .628), 0, k); o.rotation.z = i * .628 - H2; }
    [[-5.4, 4.6, 1.6, '#e8cdb0'], [-5.4, 2.4, 1.9, CREAM], [-5.4, -3.8, 2.2, '#e3b98f']].forEach(([a, b, h, c]) => { block(g, 1.7, h, 2, c, 2, 2, a, -.4, b); gable(g, 2, .8, 1.7, ROOF, a, h - .4, b, true); });
  },
  // Határ: the border gate
  g => {
    const wood = m('#9b7350', .85), grey = m('#8f9688', .6);
    for (const s of [-1, 1]) { tube(g, .14, .14, 1.9, wood, s * 1.42, 0, 0, 14); for (let x = 1.9; x < 5.2; x += .8) tube(g, .07, .07, 1.7, grey, s * x, -.2, 0, 8); for (let y = .35; y < 1.5; y += .27) { const w = tube(g, .015, .015, 3.8, grey, s * 3.3, y - 1.9, 0, 5); w.rotation.z = H2; for (let x = 1.7; x < 5; x += .35) { const b = mesh(new T.TetrahedronGeometry(.05), grey, s * x, y, 0, g); b.castShadow = false; } } box(g, 1.4, .3, .24, wood, s * 2, 0, 0); }
    const doors = HOLES[7].doors.map(([x, z, l, s]) => { const d = sub(g, x, 0, z), f = sub(d, s * l / 2, 0, 0); for (const y of [.2, .75, 1.3]) box(f, l, .15, .09, wood, 0, y); for (const k of [-1, 1]) box(f, .13, 1.3, .1, wood, k * (l / 2 - .07), .18); const b = box(f, Math.hypot(l, 1), .1, .07, wood, 0, .75); b.rotation.z = s * .72; return [d, s]; });
    const [x, z] = HOLES[7].posts[0], k = sub(g, x, 0, z); k.scale.setScalar(.62); for (const p of [-1, 1]) for (const q of [-1, 1]) { const o = tube(k, .06, .06, 2.3, wood, p * .36, 0, q * .36, 8); o.rotation.set(-q * .06, 0, p * .06); } tube(k, .5, .5, .1, STONE); box(k, 1.1, .1, 1.1, wood, 0, 2.2); block(k, .85, .7, .85, '#7f9a7a', 1, 1, 0, 2.3, 0); hip(k, 1, .4, 1, DARK, 0, 3, 0);
    const t = paint(512, 128, c => { c.fillStyle = CREAM; c.fillRect(0, 0, 512, 128); c.strokeStyle = GREEN; c.lineWidth = 10; c.strokeRect(9, 9, 494, 110); c.fillStyle = GREEN; c.font = '62px Bagel, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1989.08.19.', 256, 68); }); box(g, 1.7, .42, .06, [m(CREAM), m(CREAM), m(CREAM), m(CREAM), mat('#fff', .7, { map: t }), m(CREAM)], -3.6, 1.45, .12);
    [[-4.4, -4, 1.3], [4.3, -3, 1.5], [4.4, 3.6, 1.2], [-4.6, 3.8, 1.4]].forEach(([a, b, s]) => tree(g, a, -.4, b, s, false));
    return now => doors.forEach(([d, s]) => d.rotation.y = s * swing(now) * 1.75);
  },
  // Esterházy palace, Fertőd
  g => {
    const Y = '#efd18a', wing = facade(3.35, 1.9, Y, 5, 2, { arch: true }); for (const s of [-1, 1]) { box(g, 3.35, 1.9, 1.7, [m(Y), m(Y), m(Y), m(Y), wing, wing], s * 2.42, 0, -3.25); hip(g, 3.35, .6, 1.7, '#8a7f73', s * 2.42, 1.9, -3.25); block(g, 1.2, 1.35, 3.6, Y, 2, 1, s * 3.5, 0, -.6, { arch: true }); hip(g, 1.2, .5, 3.6, '#8a7f73', s * 3.5, 1.35, -.6); box(g, 3.4, .09, 1.8, CREAM, s * 2.42, .95, -3.25); }
    arch(g, 1.9, 1.95, 1.9, .73, Y, 0, 0, -3.25); block(g, 1.9, 1, 1.9, Y, 3, 1, 0, 1.95, -3.25); box(g, 2.05, .12, 2.05, CREAM, 0, 1.9, -3.25); hip(g, 1.9, .55, 1.9, '#8a7f73', 0, 2.95, -3.25); block(g, 1, .6, .9, Y, 2, 1, 0, 3.3, -3.25); hip(g, 1, .4, .9, '#8a7f73', 0, 3.9, -3.25); for (const s of [-1, 1]) for (const k of [.82, .62]) tube(g, .07, .06, 1.6, CREAM, s * k, 1.98 - 1.98, -2.22, 12);
    const [x, z, r] = HOLES[8].posts[0], k = sub(g, x, 0, z); turned(k, [[0, 0], [r, 0], [r, .34], [r - .13, .34], [r - .15, .1], [0, .1]], STONE); const w = m(WATER, .1); tube(k, r - .14, r - .14, .02, w, 0, .24); turned(k, [[.14, 0], [.1, .7], [.45, .85], [.5, .95], [.42, .95], [.1, .84], [.08, 1.2], [.24, 1.3], [.26, 1.36], [0, 1.34]], CREAM, 0, .1);
    const jets = []; for (let i = 0; i < 40; i++) { const d = mesh(new T.SphereGeometry(.04, 8, 6), m('#dcecec', .1), 0, 0, 0, k); d.castShadow = false; jets.push([d, i * 2.4, i / 40]); }
    for (const s of [-1, 1]) for (const b of [3.2, 4.6, 5.9]) { tube(g, .32, .32, .1, STONE, s * 4.9, -.4, b); mesh(new T.ConeGeometry(.42, 1.7, 20), m('#2f7048', .9), s * 4.9, .5, b, g); } 
    return now => jets.forEach(([d, a, o]) => { const t = (now * .9 + o) % 1; d.position.set(.55 * t * Math.cos(a), 1.5 + 1.5 * t - 2.7 * t * t, .55 * t * Math.sin(a)); });
  },
];

// ---- things that move. Each fits its collision circle and faces +z.
const wheels = (g, r, x, zs, c = DARK) => { for (const z of zs) for (const s of [-1, 1]) { const w = tube(g, r, r, .08, c, s * x, r - .04, z, 24); w.rotation.z = H2; const hub = tube(g, r * .35, r * .35, .1, CREAM, s * x, r - .05, z, 12); hub.rotation.z = H2; } };
const MOVER = {
  bus(g, r) { const f = facade(r * 2.5, .5, CREAM, 4, 1); box(g, r * 1.45, .4, r * 2.5, RED, 0, .14); box(g, r * 1.4, .4, r * 2.45, [f, f, m(CREAM), m(CREAM), m(DARK, .3), m(DARK, .3)], 0, .54); box(g, r * 1.5, .1, r * 2.55, CREAM, 0, .92); wheels(g, .15, r * .7, [-.36, .36]); for (const s of [-1, 1]) mesh(new T.SphereGeometry(.06, 12, 8), m('#ffe7a8', .3), s * .22, .32, r * 1.25, g); },
  guard(g, r) { turned(g, [[0, 0], [r, 0], [r, .08], [r * .5, .14], [r * .72, .5], [r * .55, .92], [r * .3, 1], [0, 1]], '#2d4f7c'); tube(g, r * .74, r * .74, .07, CREAM, 0, .5); mesh(new T.SphereGeometry(r * .56, 24, 18), m('#eec9a2', .6), 0, 1.15, 0, g); tube(g, r * .6, r * .66, .17, '#2d4f7c', 0, 1.28); tube(g, r * .8, r * .8, .03, DARK, 0, 1.28, .05); for (const s of [-1, 1]) mesh(new T.SphereGeometry(.03, 10, 8), m(DARK), s * .07, 1.18, r * .53, g); tube(g, .025, .025, 1.5, WOOD, r * .85, .05, .1, 8); mesh(new T.ConeGeometry(.06, .2, 8), m(CREAM, .3), r * .85, 1.64, .1, g); },
  deer(g, r) { const f = '#a8703f'; const b = mesh(new T.SphereGeometry(.27, 24, 16), m(f), 0, .62, 0, g); b.scale.set(.72, .8, 1.35); for (const x of [-.1, .1]) for (const z of [-.24, .24]) tube(g, .03, .045, .5, f, x, 0, z, 10); const n = tube(g, .09, .07, .4, f, 0, .7, .3, 14); n.rotation.x = .35; const h = mesh(new T.SphereGeometry(.13, 20, 14), m(f), 0, 1.13, .42, g); h.scale.set(.8, .85, 1.3); mesh(new T.SphereGeometry(.035, 10, 8), m(DARK), 0, 1.13, .6, g); mesh(new T.SphereGeometry(.08, 12, 8), m(CREAM), 0, .72, -.36, g); for (const s of [-1, 1]) { mesh(new T.SphereGeometry(.022, 8, 6), m(DARK), s * .09, 1.18, .5, g); for (const [y, a, l] of [[1.2, .45, .4], [1.34, 1, .2]]) { const t = tube(g, .018, .012, l, '#e2d5b8', s * (.05 + (y - 1.2) * .5), y, .36, 6); t.rotation.z = -s * a; } } },
  barrel(g, r) { const o = sub(g, 0, r, 0), l = r * 1.9; o.rotation.x = H2; const b = turned(o, [[0, -l / 2], [r * .82, -l / 2], [r * .97, -l / 4], [r, 0], [r * .97, l / 4], [r * .82, l / 2], [0, l / 2]], '#a06a40'); for (const [k, w] of [[-.4, .9], [-.18, 1], [.18, 1], [.4, .9]]) mesh(new T.TorusGeometry(r * w, .035, 8, 40), m(DARK, .4), 0, l * k, 0, o).rotation.x = H2; box(o, r * .9, .03, .1, DARK, 0, l / 2, 0); },
  carriage(g, r) { box(g, r * 1.25, .4, r * 1.7, RED, 0, .28); box(g, r * 1.1, .34, r * .9, DARK, 0, .66, -r * .35); box(g, r * 1.3, .07, r * 1.1, RED, 0, 1, -r * .35); box(g, r * 1.1, .1, .16, CREAM, 0, .68, r * .6); wheels(g, .24, r * .72, [-r * .6, r * .6], WOOD); for (const s of [-1, 1]) mesh(new T.SphereGeometry(.07, 12, 8), m('#d8a93c', .3), s * r * .6, .85, r * .5, g); },
};
// ---- the smaller fixed obstacles
const round = (g, x, z, r, h, c) => { tube(g, r, r * .92, h, c, x, 0, z); tube(g, r * 1.02, r * 1.02, .1, CREAM, x, h, z); };
const planter = (g, [x, z, r]) => { tube(g, r * .85, r, .4, '#b8653f', x, 0, z); mesh(new T.SphereGeometry(r * .95, 24, 16), m('#3f8250', .9), x, .72, z, g); };
const EXTRA = {
  0: (g, p) => p.forEach(([x, z, r]) => { round(g, x, z, r, .95, STONE); for (let i = 0; i < 7; i++) box(g, .15, .16, .12, STONE, x + r * .84 * Math.cos(i * .8976), 1.05, z + r * .84 * Math.sin(i * .8976)).rotation.y = -i * .8976 + H2; }),
  1: (g, p) => p.forEach(q => planter(g, q)), 2: (g, p) => p.forEach(q => planter(g, q)),
  6: (g, p) => p.slice(2).forEach(q => planter(g, q)),
  7: (g, [[x, z, r]]) => { round(g, x, z, r, .2, STONE); const [a, b, c, d] = HOLES[7].blocks[2]; for (let q = a + .1; q < c; q += .5) tube(g, .08, .08, .95, WOOD, q, 0, (b + d) / 2, 8); for (const y of [.12, .42, .72]) box(g, c - a, .13, .1, '#9b7350', (a + c) / 2, y, (b + d) / 2); },
  8: (g, p) => p.slice(1).forEach(([x, z, r]) => { tube(g, r, r, .22, STONE, x, 0, z); mesh(new T.ConeGeometry(r, 1.3, 20), m('#2f7048', .9), x, .87, z, g); }),
};

// ---- one hole: turf, kerbs, cup, flag, landmark
function buildHole(i) {
  const h = HOLES[i], g = new T.Group();
  const turf = mat('#fff', .95, { map: Object.assign(paint(256, 256, c => { c.fillStyle = TURF; c.fillRect(0, 0, 256, 256); for (let n = 0; n < 9000; n++) { c.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,30,10,.09)'; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 4); } }), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, repeat: new T.Vector2(.4, .4) }) });
  slab(g, flat(h.out, h.lake ? [h.lake.map(([x, z]) => [x * .966, z])] : []), .4, turf).castShadow = false;
  if (h.lake) { const w = mat(WATER, .12, { metalness: .1 }); slab(g, flat(h.lake), .1, w, -.2).castShadow = false; }
  for (const [x, z, r, k] of h.hills || []) { const geo = new T.CircleGeometry(r, 64, 0, 6.2832), ringed = new T.RingGeometry(.001, r, 72, 20); geo.dispose(); ringed.rotateX(-H2); const p = ringed.attributes.position; for (let n = 0; n < p.count; n++) { const d = Math.hypot(p.getX(n), p.getZ(n)); p.setY(n, k * Math.cos(Math.min(1, d / r) * H2) ** 2 + .004); } const uv = ringed.attributes.uv; for (let n = 0; n < p.count; n++) uv.setXY(n, p.getX(n), p.getZ(n)); ringed.computeVertexNormals(); mesh(ringed, turf, x, 0, z, g).castShadow = false; for (const f of [.45, .7, .98]) { const o = mesh(new T.TorusGeometry(r * f, .022, 6, 80), m('#8fc79c', .9), x, k * Math.cos(f * H2) ** 2 + .015, z, g); o.rotation.x = H2; o.castShadow = false; } }
  const kerb = gloss(i % 2 ? CREAM : RED, { roughness: .5 }), top = new T.CylinderGeometry(KERB, KERB, .42, 16);
  h.out.forEach(([x, z], n) => { const [a, b] = h.out[(n + 1) % h.out.length], l = Math.hypot(a - x, b - z), w = mesh(new T.BoxGeometry(l, .42, KERB * 2), kerb, (x + a) / 2, .01, (z + b) / 2, g); w.rotation.y = -Math.atan2(b - z, a - x); mesh(top, kerb, x, .01, z, g); });
  const [cx, cz] = h.cup, black = new T.MeshBasicMaterial({ color: '#08150e' }), disc = (r, mm, y) => { const d = mesh(new T.CircleGeometry(r, 48), mm, cx, y, cz, g); d.rotation.x = -H2; d.castShadow = false; }; const cy = height(h, cx, cz); if (cy) tube(g, CUP + .16, CUP + .07, .14, TURF, cx, cy - .135, cz); disc(CUP + .07, m(CREAM), cy + .006); disc(CUP, black, cy + .012);
  const pole = sub(sub(g, 0, cy, 0), cx, 0, cz); tube(pole, .03, .03, 2.1, CREAM, 0, 0, 0, 10); const s = new T.Shape([[0, 0], [.85, -.27], [0, -.54]].map(p => new T.Vector2(...p))); const f = mesh(new T.ShapeGeometry(s), mat(RED, .6, { side: 2 }), .03, 2.08, 0, pole); f.rotation.y = -.4;
  const tee = mesh(new T.CircleGeometry(.5, 40), m('#2c6b43', .95), h.tee[0], .006, h.tee[1], g); tee.rotation.x = -H2; tee.castShadow = false;
  for (const [x, z, a, b] of h.sand || []) { const o = mesh(new T.SphereGeometry(1, 40, 8, 0, 6.2832, 0, H2), m('#e3cf9c', 1), x, 0, z, g); o.scale.set(a, .035, b); o.castShadow = false; }
  EXTRA[i]?.(g, h.posts); const movers = (h.movers || []).map(k => { const o = sub(g, 0, 0, 0); MOVER[k.kind](o, k.r); return [k, o]; });
  const own = BUILD[i](g), live = now => { own?.(now); for (const [k, o] of movers) { const [x, z, vx, vz] = moverAt(k, now); o.position.set(x, 0, z); if (k.kind === 'barrel') o.rotation.z = -x / k.r; else if (Math.hypot(vx, vz) > .15) { const to = Math.atan2(vx, vz), d = Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)); o.rotation.y += d * .15; } } }; return { g, h, pole, live };
}

const TOP = [[0, 4.6, 0], [0, 7, -.6], [-2, 3.6, 1.3], [0, 4.7, 1.1], [1.5, 2, 0], [0, 1.6, -2.7], [.9, 5, 3.4], [-2.2, 2.4, -5], [0, 4.4, -3.2]];  // highest point of each landmark
let made = false;
const near = new IntersectionObserver(async e => { if (made || !e.some(x => x.isIntersecting)) return; made = true; near.disconnect(); await fonts; try { play(); } catch (err) { console.warn('Course is off:', err.message); $('green').innerHTML = '<p class="say" style="padding:40px">This browser can’t show the course. Come and play it for real.</p>'; } }, { rootMargin: '500px' });
near.observe($('green'));

function play() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 90), { gl, sun } = setup(canvas, scene, 11);
  sun.shadow.radius = 3; const floor = mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({ color: '#06170d', opacity: .42 }), 0, -.4, 0, scene); floor.rotation.x = -H2; floor.castShadow = false;
  const ball = makeBall(), roll = new T.Group(); scene.add(roll); roll.add(ball.g); ball.g.scale.setScalar(R);
  const dots = Array.from({ length: 10 }, (_, i) => { const d = new T.Mesh(new T.SphereGeometry(.085 - i * .005, 12, 8), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 1 - i * .08 })); d.visible = false; scene.add(d); return d; });
  let W, H, cur, idx = 0, b, state = 'idle', strokes = 0, last, aim = null, held = false, clockT = 0, sinkT = 0, mood = 0, prev = performance.now(), seen = true, keyA = -H2, keyP = .5, yaw = 0;
  const par = () => P.holes[idx][1], ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), v3 = new T.Vector3();
  const say = s => $('cmsg').textContent = s;

  function frame() {                                     // fit the whole hole in view
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !cur) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false); cam.aspect = W / H;
    const wide = clamp((cam.aspect - .8) / .9), az = mix(.16, 1.02, wide), el = mix(1.02, .82, wide), dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const pts = [...cur.h.out.map(([x, z]) => [x, 0, z]), [...TOP[idx]]], c = new T.Vector3(0, .6, 0), right = new T.Vector3(dir.z, 0, -dir.x).normalize(), up2 = new T.Vector3().crossVectors(dir, right); let d = 40;
    for (let n = 0; n < 12; n++) {                       // centre it, then move closer or further until it fills the frame
      cam.position.copy(dir).multiplyScalar(d).add(c); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const q = pts.map(p => v3.set(...p).project(cam).toArray()), X = q.map(p => p[0]), Y = q.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), t = Math.tan(cam.fov * Math.PI / 360) * d;
      c.addScaledVector(right, (x0 + x1) / 2 * t * cam.aspect).addScaledVector(up2, ((y0 + y1) / 2 + .05) * t); d *= Math.max((x1 - x0) / 1.8, (y1 - y0) / 1.62);
    }
    yaw = az; sun.position.set(-6, 14, 7);
  }
  const cards = () => { [...$('tour').children].forEach((li, i) => { const e = li.firstElementChild; e.setAttribute('aria-pressed', i === idx); e.lastElementChild.textContent = scored[i] || best[i] || '–'; }); };
  const status = () => { $('cstat').textContent = `Par ${par()}  ·  Stroke ${strokes + (state === 'idle' ? 1 : 0)}${best[idx] ? `  ·  Best ${best[idx]}` : ''}`; };
  function open(i) {
    if (cur) { scene.remove(cur.g); cur.g.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const k of [].concat(o.material || [])) if (!Object.values(M).includes(k)) { k.map?.dispose(); k.dispose(); } }); }
    idx = i; cur = buildHole(i); scene.add(cur.g); const [x, z] = cur.h.tee; b = { x, z, vx: 0, vz: 0, hit: 0 }; last = [x, z]; strokes = 0; state = 'idle'; aim = null; held = false; mood = 1; keyA = -H2; keyP = .5; roll.rotation.set(0, 0, 0); $('cnext').hidden = true; $('cagain').hidden = true;
    $('cname').textContent = P.holes[i][0]; $('csay').textContent = cur.h.say; $('cno').textContent = `Hole ${String(i + 1).padStart(2, '0')}`; say('Pull the ball back, let go'); cards(); status(); frame();
  }
  function putt(a, p) {
    if (state !== 'idle' || p < .04) return; last = [b.x, b.z]; b.vx = Math.cos(a) * p * VMAX; b.vz = Math.sin(a) * p * VMAX; state = 'roll'; strokes++; aim = null; mood = 0; say(''); status(); $('cagain').hidden = false;
  }
  function done() {
    state = 'in'; const d = strokes - par(); mood = 1; scored[idx] = strokes; if (!best[idx] || strokes < best[idx]) { best[idx] = strokes; try { localStorage.setItem('plonk-course-2', JSON.stringify(best)); } catch {} }
    const all = HOLES.every((_, i) => scored[i]), sum = scored.reduce((a, c) => a + (c || 0), 0), pars = P.holes.reduce((a, h) => a + h[1], 0);
    say(all ? `Plonk! All nine in ${sum}, par ${pars}.` : strokes === 1 ? 'Hole in one!' : d < 0 ? 'Plonk! Under par.' : d === 0 ? 'Plonk! Par.' : `Plonk! ${d} over.`); $('cnext').hidden = false; $('cnext').textContent = idx === 8 ? 'Back to hole 01' : 'Next hole'; cards(); status();
  }
  $('tour').innerHTML = P.holes.map(([n, p], i) => `<li><button type="button" aria-pressed="false"><i>${String(i + 1).padStart(2, '0')}</i><span></span><b>–</b></button></li>`).join('');
  [...$('tour').children].forEach((li, i) => { li.querySelector('span').textContent = P.holes[i][0]; li.firstElementChild.onclick = () => open(i); });
  const back = i => { open(i); canvas.focus({ preventScroll: true }); if ($('green').getBoundingClientRect().top < 60) $('green').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); };
  $('cnext').onclick = () => back((idx + 1) % 9); $('cagain').onclick = () => back(idx);

  // ---- aiming: pull back from the ball. A touch that starts elsewhere scrolls the page as usual.
  const ground = e => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), cam); return ray.ray.intersectPlane(plane, v3) && [v3.x, v3.z]; };
  const close = e => { const r = canvas.getBoundingClientRect(); v3.set(b.x, .2, b.z).project(cam); return Math.hypot((v3.x + 1) / 2 * W + r.left - e.clientX, (1 - v3.y) / 2 * H + r.top - e.clientY) < 75; };
  canvas.addEventListener('touchstart', e => { if (state === 'idle' && close(e.touches[0])) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', e => { if (state !== 'idle' || !close(e)) return; held = true; aim = null; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { canvas.style.cursor = held ? 'grabbing' : state === 'idle' && close(e) ? 'grab' : ''; if (!held) return; const g = ground(e); if (!g) return; const dx = b.x - g[0], dz = b.z - g[1], d = Math.hypot(dx, dz); aim = d < R * 1.4 ? null : [Math.atan2(dz, dx), clamp((d - R) / 5)]; });
  canvas.addEventListener('pointerup', () => { if (held && aim) putt(...aim); held = false; aim = null; });
  canvas.addEventListener('pointercancel', () => { held = false; aim = null; });
  canvas.addEventListener('keydown', e => {
    const k = e.key; if (!/^Arrow|^ $/.test(k)) return; e.preventDefault(); if (state !== 'idle') return;
    if (k === ' ') { if (aim && !e.repeat) putt(...aim); return; }
    if (k === 'ArrowLeft') keyA -= .035; if (k === 'ArrowRight') keyA += .035; if (k === 'ArrowUp') keyP = clamp(keyP + .03); if (k === 'ArrowDown') keyP = clamp(keyP - .03, .05); aim = [keyA, keyP];
  });
  canvas.addEventListener('focus', () => { if (canvas.matches(':focus-visible') && state === 'idle') say('Arrows aim, space putts.'); });

  const axis = new T.Vector3(), q = new T.Quaternion(), face = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  function tick(now) {
    if (!seen) return; requestAnimationFrame(tick); const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (state === 'roll') {
      let r = 'roll'; const n = Math.max(1, Math.round(dt * 240)), x = b.x, z = b.z; let knock = 0;
      for (let i = 0; i < n && r === 'roll'; i++) { r = step(cur.h, b, clockT); clockT += 1 / 240; knock = Math.max(knock, b.hit); }
      const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d > 1e-4) { axis.set(dz / d, 0, -dx / d); q.setFromAxisAngle(axis, d / R); ball.g.quaternion.premultiply(q); }
      if (knock > 5) mood = 2; else if (mood === 2 && !knock && Math.random() < .05) mood = 0;
      if (r === 'cup') { state = 'sink'; sinkT = now; } else if (r === 'wet') { state = 'splash'; sinkT = now; strokes++; mood = 2; say('Splash! One extra stroke.'); } else if (r === 'stop') { state = 'idle'; mood = Math.hypot(b.x - cur.h.cup[0], b.z - cur.h.cup[1]) < 2.5 ? 1 : 0; say(strokes >= 8 ? 'Nobody’s counting. Well, we are.' : ''); status(); }
    } else { clockT += dt; if (state === 'idle' && nudged(cur.h, b, clockT)) { state = 'roll'; held = false; aim = null; say('Oi! Bumped. No extra stroke.'); } }
    let y = height(cur.h, b.x, b.z) + R, s = 1; const [cx, cz] = cur.h.cup, base = height(cur.h, cx, cz);
    if (state === 'sink') { const t = (now - sinkT) / 420; b.x = mix(b.x, cx, .25); b.z = mix(b.z, cz, .25); y = base + R - t * t * 1.1; s = clamp(1.25 - t * .6, .2, 1); if (t >= 1) done(); }
    if (state === 'splash') { const t = (now - sinkT) / 700; y = R + .5 * Math.sin(Math.min(1, t * 1.4) * Math.PI) - t * 1.1; if (t >= 1) { [b.x, b.z] = last; b.vx = b.vz = 0; state = 'idle'; ball.g.quaternion.identity(); status(); } }
    if (state === 'in') { const t = calm ? 0 : Math.abs(Math.sin(now / 260)); y = base + R + .5 + t * .5; b.x = cx; b.z = cz; }
    const still = state === 'idle' || state === 'in'; if (still) { face.setFromEuler(new T.Euler(-.45, yaw, 0)); ball.g.quaternion.slerp(face, 1 - Math.exp(-dt * 7)); }
    roll.position.set(b.x, y, b.z); roll.scale.setScalar(s); cur.pole.position.y = mix(cur.pole.position.y, state === 'sink' || state === 'in' || Math.hypot(b.x - cx, b.z - cz) < 1.1 ? 1.1 : 0, .12);
    ball.pose({ look: aim ? [Math.cos(aim[0] + yaw), -Math.sin(aim[0] + yaw)] : [0, .1], tuck: still ? .35 : 1, mood: aim && aim[1] > .85 ? -1 : mood, now });
    // the first stretch of the path, bounces included
    if (aim) { const g = { ...b, vx: Math.cos(aim[0]) * aim[1] * VMAX, vz: Math.sin(aim[0]) * aim[1] * VMAX }; let t = clockT, on = true; dots.forEach(d => { for (let i = 0; i < 9 && on; i++) { on = step(cur.h, g, t) === 'roll'; t += 1 / 240; } d.visible = on; d.position.set(g.x, height(cur.h, g.x, g.z) + .16, g.z); d.material.color.set(aim[1] > .85 ? '#ffb9a6' : '#ffffff'); }); $('cpow').parentNode.style.opacity = 1; $('cpow').style.width = aim[1] * 100 + '%'; } else { dots.forEach(d => d.visible = false); $('cpow').parentNode.style.opacity = 0; }
    cur.live?.(clockT); gl.render(scene, cam);
  }
  new IntersectionObserver(e => { const v = e.at(-1).isIntersecting; if (v && !seen) { seen = true; prev = performance.now(); requestAnimationFrame(tick); } seen = v; }).observe(canvas);
  window.plonkCourse = { open, putt, at: () => ({ ...b, state, strokes, idx }), screen: (x, z) => { v3.set(x, .2, z).project(cam); const r = canvas.getBoundingClientRect(); return [(v3.x + 1) / 2 * W + r.left, (1 - v3.y) / 2 * H + r.top]; } };
  open(0); new ResizeObserver(frame).observe(canvas); requestAnimationFrame(tick);
}
