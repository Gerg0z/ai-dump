// The nine hole layouts and the ball physics. No drawing here: course.js builds the 3D from this.
// Units: the ball is .52 wide. x runs left to right, z runs from the cup (negative) to the tee (positive).
export const R = .26, CUP = .42, KERB = .13, VMAX = 14;
const FRICTION = 4.5, SLOPE = 14;
const oval = (rx, rz, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [rx * Math.cos(a), rz * Math.sin(a)]; });
const lane = (w, z0, z1, c = .7) => [[-w + c, z1], [w - c, z1], [w, z1 - c], [w, z0 + c], [w - c, z0], [-w + c, z0], [-w, z0 + c], [-w, z1 - c]];

// out: the kerb · walls: closed shapes · blocks: [x0,z0,x1,z1] · posts: [x,z,radius,bounce] · hills: [x,z,radius,height]
// lake: polygon that costs a stroke, except on jetties · doors: [hinge x, z, length, side] swing open and shut
export const HOLES = [
  { say: 'The ring road round the old town. Left or right, both get you there.',
    out: oval(4.1, 6.6, 40), walls: [oval(2, 4.1, 32)], tee: [0, 5.4], cup: [0, -5.35] },
  { say: 'The fire tower that watches over the town. The only way is through the gate.',
    out: lane(2.7, -7, 7), blocks: [[-2.7, -1.5, -.72, .3], [.72, -1.5, 2.7, .3]], tee: [1.5, 6], cup: [-1.4, -5.6] },
  { say: 'The Gate of Loyalty, for the 1921 vote to stay in Hungary. Go straight and the corner does the rest.',
    out: [[-3.6, 6.6], [-.6, 6.6], [-.6, -2.4], [4, -2.4], [4, -6.4], [-1, -6.4], [-3.6, -3.8]], blocks: [[-3.6, .7, -2.75, 1.9], [-1.45, .7, -.6, 1.9]], tee: [-2.1, 5.7], cup: [2.7, -5.2] },
  { say: 'Forest, hills and the Károly lookout. Everything rolls away from the tower.',
    out: [[-1.6, 7.2], [1.6, 7.2], [2.6, 5.6], [3.9, 3], [4, -1], [3.4, -5], [2.2, -7], [-1.4, -7], [-3.2, -5.4], [-4, -1.4], [-3.8, 2.6], [-2.6, 5.6]],
    hills: [[0, .3, 2.9, .8]], posts: [[0, .3, .72], [-2.7, 3, .3], [2.9, 1.9, .3], [-2.5, -3.3, .3], [.2, -3.9, .3], [2.7, -2.5, .3], [-.9, -5.9, .3], [1.5, 4.6, .3]], tee: [0, 6.3], cup: [1.7, -5.6] },
  { say: 'A shallow lake, reeds and houses on stilts. Fall off the jetty and it costs you a stroke.',
    out: lane(3.9, -7, 7, 1.1), lake: [[-3.9, 3], [3.9, 3], [3.9, -3.2], [-3.9, -3.2]], jetties: [[-2.9, -3.3, -1.1, 3.1]], tee: [1.9, 6], cup: [2.1, -5.4] },
  { say: 'Sopron’s own red grape. Pick a row, then see what the barrels think.',
    out: lane(3.4, -7, 7), blocks: [[-1.55, -1.4, -1.15, 4.2], [1.15, -1.4, 1.55, 4.2]], posts: [[0, -2.7, .66, 1.05], [-2.1, -3.7, .5, 1.05], [2.1, -3.7, .5, 1.05]], tee: [0, 6.1], cup: [0, -5.7] },
  { say: 'The corner house on Fő tér. Round the turret, across the square, behind the Trinity column.',
    out: [[-4.2, 7], [3.1, 7], [4.2, 5.9], [4.2, -5.9], [3.1, -7], [-3.1, -7], [-4.2, -5.9]], blocks: [[-4.2, -1.3, .9, 3.4]], posts: [[.9, 3.4, .75], [-1.1, -3.7, .85]], tee: [-3, 5.3], cup: [-3.1, -4.4] },
  { say: '19 August 1989: at the Pan-European Picnic this gate opened and hundreds walked west. Wait for it.',
    out: lane(2.7, -7, 7), blocks: [[-2.7, -.12, -1.3, .12], [1.3, -.12, 2.7, .12]], doors: [[-1.3, 0, 1.28, 1], [1.3, 0, 1.28, -1]], posts: [[-.9, -3.7, .5]], tee: [0, 6], cup: [-1.5, -5.6] },
  { say: 'The Esterházy palace at Fertőd. Round the fountain, in at the front door, out through the garden.',
    out: lane(4.1, -7, 7), blocks: [[-4.1, -4.1, -.75, -2.4], [.75, -4.1, 4.1, -2.4], [-4.1, -2.4, -2.9, 1.2], [2.9, -2.4, 4.1, 1.2]], posts: [[0, .9, .95]], tee: [0, 6], cup: [0, -5.7] },
];

const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const loop = (p, w) => p.map((a, i) => [...a, ...p[(i + 1) % p.length], w]);
for (const h of HOLES) h.segs = [...loop(h.out, KERB), ...(h.walls || []).flatMap(w => loop(w, KERB)), ...(h.blocks || []).flatMap(([a, b, c, d]) => loop([[a, b], [c, b], [c, d], [a, d]], 0))];

// how far the border gate is open at time t (seconds): shut, swing, open, swing
export const swing = t => { const p = t % 5, s = x => x * x * (3 - 2 * x); return p < 1.6 ? 0 : p < 2.3 ? s((p - 1.6) / .7) : p < 4.3 ? 1 : 1 - s((p - 4.3) / .7); };
export const doorEnd = ([x, z, l, s], t) => { const a = swing(t) * 1.75; return [x + s * l * Math.cos(a), z - l * Math.sin(a)]; };
export const height = (h, x, z) => { let y = 0; for (const [a, b, r, k] of h.hills || []) { const d = Math.hypot(x - a, z - b); if (d < r) y += k * Math.cos(d / r * Math.PI / 2) ** 2; } return y; };
export const wet = (h, x, z) => !!h.lake && inside(h.lake, x, z) && !h.jetties.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);

// Moves ball b {x,z,vx,vz} by dt seconds. Returns 'roll', 'stop', 'cup' or 'wet'; b.hit is the speed of a knock this step.
export function step(h, b, t, dt = 1 / 240) {
  b.hit = 0;
  for (const [a, c, r, k] of h.hills || []) { const dx = b.x - a, dz = b.z - c, d = Math.hypot(dx, dz); if (d < r && d > .001) { const g = SLOPE * k * Math.PI / 2 / r * Math.sin(d / r * Math.PI) * dt / d; b.vx += dx * g; b.vz += dz * g; } }
  let v = Math.hypot(b.vx, b.vz); const f = Math.max(0, v - FRICTION * dt) / (v || 1); b.vx *= f; b.vz *= f; v *= f;
  b.x += b.vx * dt; b.z += b.vz * dt;
  const push = (px, pz, w, k) => { const dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz) || 1e-6, m = R + w; if (d >= m) return; const nx = dx / d, nz = dz / d, n = b.vx * nx + b.vz * nz; b.x = px + nx * m; b.z = pz + nz * m; if (n < 0) { b.vx -= (1 + k) * n * nx; b.vz -= (1 + k) * n * nz; b.hit = Math.max(b.hit, -n); } };
  const seg = (ax, az, bx, bz, w) => { const ex = bx - ax, ez = bz - az, u = Math.min(1, Math.max(0, ((b.x - ax) * ex + (b.z - az) * ez) / (ex * ex + ez * ez))); push(ax + ex * u, az + ez * u, w, .72); };
  for (const s of h.segs) seg(...s);
  for (const [x, z, r, k = .72] of h.posts || []) push(x, z, r, k);
  for (const d of h.doors || []) seg(d[0], d[1], ...doorEnd(d, t), .08);
  if (Math.hypot(b.x - h.cup[0], b.z - h.cup[1]) < CUP - .05 && v < 9) return 'cup';
  if (wet(h, b.x, b.z)) return 'wet';
  if (v < .1) { const y = height(h, b.x, b.z); if (Math.hypot(height(h, b.x + .01, b.z) - y, height(h, b.x, b.z + .01) - y) * 100 * SLOPE < FRICTION) { b.vx = b.vz = 0; return 'stop'; } }
  return 'roll';
}
