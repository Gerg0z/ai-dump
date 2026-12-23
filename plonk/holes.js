// The nine hole layouts and the ball physics. No drawing here: course.js builds the 3D from this.
// Units: the ball is .52 wide. x runs left to right, z runs from the cup (negative) to the tee (positive).
export const R = .26, CUP = .42, KERB = .13, VMAX = 14;
const FRICTION = 4.5, SAND = 17, SLOPE = 14;
const oval = (rx, rz, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [rx * Math.cos(a), rz * Math.sin(a)]; });
const lane = (w, z0, z1, c = .7) => [[-w + c, z1], [w - c, z1], [w, z1 - c], [w, z0 + c], [w - c, z0], [-w + c, z0], [-w, z0 + c], [-w, z1 - c]];

// out: the kerb · walls: closed shapes · blocks: [x0,z0,x1,z1] · posts: [x,z,radius,bounce] · hills: [x,z,radius,height]
// lake: polygon that costs a stroke, except on jetties · doors: [hinge x, z, length, side] swing open and shut
// sand: [x,z,radius x,radius z] slows the ball · movers: go back and forth between two points, or along an arc of the ring
export const HOLES = [
  { say: 'The ring road round the old town. Dodge the bus on the left, or squeeze past the bastions on the right.',
    out: oval(4.1, 6.6, 40), walls: [oval(2, 4.1, 32)], posts: [[2.35, 1.9, .5], [3.75, -.4, .5], [1.95, -3, .5]], sand: [[.95, -5.6, .5, .4]],
    movers: [{ kind: 'bus', arc: [3.05, 5.35, 2.2, 4.1], r: .46, every: 9 }], tee: [0, 5.4], cup: [0, -5.35] },
  { say: 'The fire tower that watches over the town. The only way is through the gate, and two watchmen are on duty.',
    out: lane(2.7, -7, 7), blocks: [[-2.7, -1.5, -.48, .3], [.48, -1.5, 2.7, .3]], posts: [[.55, -5.3, .36]], sand: [[-2, -4.4, .5, .5]],
    movers: [{ kind: 'guard', from: [-1.5, 1.75], to: [1.5, 1.75], r: .34, every: 5 }, { kind: 'guard', from: [1.6, -3.3], to: [-1.6, -3.3], r: .34, every: 4 }], tee: [1.5, 6], cup: [-1.4, -5.6] },
  { say: 'The Gate of Loyalty, for the 1921 vote to stay in Hungary. A narrow gate, a sharp corner, and a guard on the far side.',
    out: [[-3.6, 6.6], [-.6, 6.6], [-.6, -2.4], [4, -2.4], [4, -6.4], [-1, -6.4], [-3.6, -3.8]], blocks: [[-3.6, .7, -2.58, 1.9], [-1.62, .7, -.6, 1.9]], posts: [[2.1, -4.5, .34]], movers: [{ kind: 'guard', from: [.5, -3.1], to: [.5, -5.7], r: .36, every: 4 }], sand: [[1.6, -5.9, .6, .35], [3.4, -3.4, .4, .7]], tee: [-2.1, 5.7], cup: [2.7, -5.2] },
  { say: 'Forest, hills and the Károly lookout. The cup is on a hilltop: too soft and you roll back, too hard and you’re in the woods. Mind the deer.',
    out: [[-1.6, 7.2], [1.6, 7.2], [2.6, 5.6], [3.9, 3], [4, -1], [3.4, -5], [2.2, -7], [-1.4, -7], [-3.2, -5.4], [-4, -1.4], [-3.8, 2.6], [-2.6, 5.6]],
    hills: [[0, 1.1, 2.7, .85], [1, -4.4, 1.8, .8]], posts: [[0, 1.1, .72], [-2.7, 3, .3], [2.9, 2.1, .3], [-2.6, -2.7, .3], [-.9, -3, .3], [3, -2, .3], [-1.2, -5.4, .3], [.9, 4.7, .3], [-1.1, 4.5, .3]], movers: [{ kind: 'deer', from: [-2, -1.5], to: [2.2, -1.1], r: .4, every: 6 }], tee: [0, 6.3], cup: [1, -4.4] },
  { say: 'A shallow lake, reeds and houses on stilts. Two narrow jetties, one little island. Fall in and it costs you a stroke.',
    out: lane(3.9, -7, 7, 1.1), lake: [[-3.9, 3], [3.9, 3], [3.9, -3.2], [-3.9, -3.2]], jetties: [[-2.9, 0, -1.4, 3.1], [-2.9, -1.5, .5, .1], [-1, -3.3, .5, -1.4]], tee: [.2, 6], cup: [2.3, -5.6] },
  { say: 'Sopron’s own red grape. Weave through the vine rows and mind the barrel that never stops rolling.',
    out: lane(3.4, -7, 7), blocks: [[-3.4, 3.1, .9, 3.5], [-.9, .5, 3.4, .9]], posts: [[-1.9, -4.3, .5, 1.05], [1.9, -4.3, .5, 1.05]], movers: [{ kind: 'barrel', from: [-2.4, -2.3], to: [2.4, -2.3], r: .5, every: 6 }], tee: [-1.8, 6], cup: [0, -5.8] },
  { say: 'The corner house on Fő tér. Round the turret, past the carriage, and in behind the Trinity column.',
    out: [[-4.2, 7], [3.1, 7], [4.2, 5.9], [4.2, -5.9], [3.1, -7], [-3.1, -7], [-4.2, -5.9]], blocks: [[-4.2, -1.3, .9, 3.4]], posts: [[.9, 3.4, .75], [-1.6, -3.6, .85], [3.5, 1.2, .42], [1.7, -.9, .42], [-2.4, -5.9, .36]], sand: [[-.9, -5.8, .8, .5]],
    movers: [{ kind: 'carriage', from: [.6, -2.6], to: [3.2, -4.9], r: .5, every: 7 }], tee: [-3, 5.3], cup: [-3.3, -4.4] },
  { say: '19 August 1989: at the Pan-European Picnic this gate opened and hundreds walked west. Time it right, then get past the patrol.',
    out: lane(2.7, -7, 7), blocks: [[-2.7, -.12, -1.3, .12], [1.3, -.12, 2.7, .12], [.1, -4.2, 2.7, -3.9]], doors: [[-1.3, 0, 1.28, 1], [1.3, 0, 1.28, -1]], posts: [[-2.2, -5, .3]], movers: [{ kind: 'guard', from: [-1.9, -2.6], to: [1.9, -2.6], r: .34, every: 4.5 }], sand: [[.3, -6.1, .6, .4]], tee: [0, 6], cup: [1.5, -5.6] },
  { say: 'The Esterházy palace at Fertőd. Round the fountain, past the carriage, in at the front door and out through the garden.',
    out: lane(4.1, -7, 7), blocks: [[-4.1, -4.1, -.62, -2.4], [.62, -4.1, 4.1, -2.4], [-4.1, -2.4, -2.9, 1.2], [2.9, -2.4, 4.1, 1.2]], posts: [[0, 1.5, 1.05], [-.75, -5.3, .3], [2.3, -5.1, .3]], movers: [{ kind: 'carriage', from: [-1.9, -1.1], to: [1.9, -1.1], r: .45, every: 7 }], sand: [[0, -6.35, .6, .3]], tee: [0, 6], cup: [1.4, -6] },
];

const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const loop = (p, w) => p.map((a, i) => [...a, ...p[(i + 1) % p.length], w]);
for (const h of HOLES) h.segs = [...loop(h.out, KERB), ...(h.walls || []).flatMap(w => loop(w, KERB)), ...(h.blocks || []).flatMap(([a, b, c, d]) => loop([[a, b], [c, b], [c, d], [a, d]], 0))];

// how far the border gate is open at time t (seconds): shut, swing, open, swing
export const swing = t => { const p = t % 5, s = x => x * x * (3 - 2 * x); return p < 2.2 ? 0 : p < 2.8 ? s((p - 2.2) / .6) : p < 4.4 ? 1 : 1 - s((p - 4.4) / .6); };
export const doorEnd = ([x, z, l, s], t) => { const a = swing(t) * 1.75; return [x + s * l * Math.cos(a), z - l * Math.sin(a)]; };
// where a moving obstacle is at time t: x, z and its speed in x and z
export const moverAt = (m, t) => { const w = Math.PI * 2 / m.every, u = .5 - .5 * Math.cos(t * w), du = .5 * w * Math.sin(t * w); if (m.arc) { const [a, b, f, g] = m.arc, k = f + (g - f) * u, dk = (g - f) * du; return [a * Math.cos(k), b * Math.sin(k), -a * Math.sin(k) * dk, b * Math.cos(k) * dk]; } const [a, b] = m.from, [c, d] = m.to; return [a + (c - a) * u, b + (d - b) * u, (c - a) * du, (d - b) * du]; };
// is something moving touching the resting ball?
export const nudged = (h, b, t) => (h.movers || []).some(m => { const [x, z] = moverAt(m, t); return Math.hypot(b.x - x, b.z - z) < m.r + R; }) || (h.doors || []).some(d => { const [x, z] = doorEnd(d, t), ex = x - d[0], ez = z - d[1], u = Math.min(1, Math.max(0, ((b.x - d[0]) * ex + (b.z - d[1]) * ez) / (ex * ex + ez * ez))); return Math.hypot(b.x - d[0] - ex * u, b.z - d[1] - ez * u) < R + .08; });
const sandy = (h, x, z) => (h.sand || []).some(([a, b, c, d]) => ((x - a) / c) ** 2 + ((z - b) / d) ** 2 < 1);
export const height = (h, x, z) => { let y = 0; for (const [a, b, r, k] of h.hills || []) { const d = Math.hypot(x - a, z - b); if (d < r) y += k * Math.cos(d / r * Math.PI / 2) ** 2; } return y; };
export const wet = (h, x, z) => !!h.lake && inside(h.lake, x, z) && !h.jetties.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);

// Moves ball b {x,z,vx,vz} by dt seconds. Returns 'roll', 'stop', 'cup' or 'wet'; b.hit is the speed of a knock this step.
export function step(h, b, t, dt = 1 / 240) {
  b.hit = 0;
  for (const [a, c, r, k] of h.hills || []) { const dx = b.x - a, dz = b.z - c, d = Math.hypot(dx, dz); if (d < r && d > .001) { const g = SLOPE * k * Math.PI / 2 / r * Math.sin(d / r * Math.PI) * dt / d; b.vx += dx * g; b.vz += dz * g; } }
  let v = Math.hypot(b.vx, b.vz); const f = Math.max(0, v - (sandy(h, b.x, b.z) ? SAND : FRICTION) * dt) / (v || 1); b.vx *= f; b.vz *= f; v *= f;
  b.x += b.vx * dt; b.z += b.vz * dt;
  const push = (px, pz, w, k, wx = 0, wz = 0) => { const dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1e-6, m = R + w; if (d >= m) return; const nx = dx / d, nz = dz / d, n = (b.vx - wx) * nx + (b.vz - wz) * nz; b.x = px + nx * m; b.z = pz + nz * m; if (n < 0) { b.vx -= (1 + k) * n * nx; b.vz -= (1 + k) * n * nz; b.hit = Math.max(b.hit, -n); } };
  const seg = (ax, az, bx, bz, w) => { const ex = bx - ax, ez = bz - az, u = Math.min(1, Math.max(0, ((b.x - ax) * ex + (b.z - az) * ez) / (ex * ex + ez * ez))); push(ax + ex * u, az + ez * u, w, .72); };
  for (const m of h.movers || []) { const [x, z, wx, wz] = moverAt(m, t); push(x, z, m.r, .6, wx, wz); }
  for (const s of h.segs) seg(...s);
  for (const [x, z, r, k = .72] of h.posts || []) push(x, z, r, k);
  for (const d of h.doors || []) seg(d[0], d[1], ...doorEnd(d, t), .08);
  if (Math.hypot(b.x - h.cup[0], b.z - h.cup[1]) < CUP - .05 && v < 7) return 'cup';
  if (wet(h, b.x, b.z)) return 'wet';
  if (v < .1) { const y = height(h, b.x, b.z); if (Math.hypot(height(h, b.x + .01, b.z) - y, height(h, b.x, b.z + .01) - y) * 100 * SLOPE < FRICTION) { b.vx = b.vz = 0; return 'stop'; } }
  return 'roll';
}
