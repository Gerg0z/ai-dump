/* Darts cam — board geometry, board finder and dart detector. */

const ORD = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const RAD = {bull:6.35, obull:15.9, tin:99, tout:107, din:162, dout:170};
const P = (r, a) => { a = a * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; };
const CAL_ANG = [9, 99, 189, 279];
const CAL_LBL = ['20|1', '6|10', '3|19', '11|14'];
const CAL_B = CAL_ANG.map(a => P(RAD.dout, a));

function scoreAt(x, y) {
  const r = Math.hypot(x, y);
  if (r > RAD.dout) return [0, 0];
  if (r <= RAD.bull) return [25, 2];
  if (r <= RAD.obull) return [25, 1];
  let a = Math.atan2(x, -y) * 180 / Math.PI;
  a = ((a + 9) % 360 + 360) % 360;
  const n = ORD[Math.floor(a / 18) % 20];
  const m = r >= RAD.din ? 2 : (r >= RAD.tin && r <= RAD.tout) ? 3 : 1;
  return [n, m];
}
const lab = (n, m) => n === 0 ? 'Miss' : n === 25 ? (m === 2 ? 'Bull' : '25') : (m === 3 ? 'T' : m === 2 ? 'D' : '') + n;
const words = l => l === 'Bull' ? 'bull' : l === 'Miss' ? 'miss' : l[0] === 'T' ? 'treble ' + l.slice(1) : l[0] === 'D' ? 'double ' + l.slice(1) : l;

/* ---------- homography ---------- */
function solve(A, b) {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    if (Math.abs(A[c][c]) < 1e-12) return null;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  return b.map((v, i) => v / A[i][i]);
}
function homog(s, d) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = s[i], [u, v] = d[i];
    A.push([x, y, 1, 0, 0, 0, -u*x, -u*y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v*x, -v*y]); b.push(v);
  }
  return [...solve(A, b), 1];
}
const ap = (H, x, y) => { const w = H[6]*x + H[7]*y + H[8]; return [(H[0]*x + H[1]*y + H[2]) / w, (H[3]*x + H[4]*y + H[5]) / w]; };

/* ---------- automatic board finder ----------
   Looks for the red and green rings, traces their outer edge (the double ring)
   and fits an ellipse to it. Assumes the 20 is roughly at the top. */
function fitEllipse(pts) {
  let mx = 0, my = 0;
  for (const [x, y] of pts) { mx += x; my += y; }
  mx /= pts.length; my /= pts.length;
  let s = 0;
  for (const [x, y] of pts) s += Math.hypot(x - mx, y - my);
  s = s / pts.length || 1;
  const M = Array.from({length:5}, () => [0, 0, 0, 0, 0]), v = [0, 0, 0, 0, 0];
  for (const [x0, y0] of pts) {
    const x = (x0 - mx) / s, y = (y0 - my) / s, row = [x*x, x*y, y*y, x, y];
    for (let i = 0; i < 5; i++) { v[i] += row[i]; for (let j = 0; j < 5; j++) M[i][j] += row[i] * row[j]; }
  }
  const q = solve(M, v);
  if (!q) return null;
  const [A, B, C, D, E] = q;
  if (4*A*C - B*B <= 0) return null;
  const det = 4*A*C - B*B, x0 = (-2*C*D + B*E) / det, y0 = (B*D - 2*A*E) / det;
  const k = A*x0*x0 + B*x0*y0 + C*y0*y0 + D*x0 + E*y0 - 1;
  const th = 0.5 * Math.atan2(B, A - C);
  const la = A*Math.cos(th)**2 + B*Math.sin(th)*Math.cos(th) + C*Math.sin(th)**2, lb = A + C - la;
  if (-k / la <= 0 || -k / lb <= 0) return null;
  return {cx:mx + x0*s, cy:my + y0*s, a:Math.sqrt(-k / la) * s, b:Math.sqrt(-k / lb) * s, th};
}

/* ---- lock the grid onto the board's own colours ----
   A good start is nudged until black and cream, red and green fall exactly where the grid says
   they are. Returns the four calibration points and how well they fit (2 = perfect). */
const LOCK = (() => {
  const S = [];
  for (let k = 0; k < 20; k++) for (let f = -3; f <= 3; f++) {
    const a = k * 18 + f * 2.52;
    for (const r of [22, 33, 43, 54, 64, 75, 85, 95, 111, 120, 130, 139, 149, 158]) S.push([...P(r, a), k % 2 ? 1 : -1, 0]);
    for (const r of [101, 103, 105, 164, 166, 168]) S.push([...P(r, a), 0, k % 2 ? 1 : -1]);
  }
  return S;
})();
function lockGrid(px, W, pts) {
  const n = W * W, L = new Float32Array(n), M = new Float32Array(n);
  for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    let l = 0, m = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const j = ((y + v) * W + x + u) * 4; l += px[j] + px[j+1] + px[j+2]; m += px[j+1] - px[j]; }
    L[y*W + x] = l / 27; M[y*W + x] = m / 9;
  }
  const nl = LOCK.filter(q => q[2]).length, nm = LOCK.length - nl, lv = new Float32Array(LOCK.length);
  const fit = p => {
    const H = homog(CAL_B, [[p[0], p[1]], [p[2], p[3]], [p[4], p[5]], [p[6], p[7]]]);
    let s = 0, s2 = 0, am = 0, mm = 0;
    for (let i = 0; i < LOCK.length; i++) {
      const q = LOCK[i], [u, v] = ap(H, q[0], q[1]), x = Math.max(0, Math.min(W - 2, u * W - .5)), y = Math.max(0, Math.min(W - 2, v * W - .5));
      if (!(x >= 0 && y >= 0)) return -9;
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, j = y0 * W + x0, A = q[2] ? L : M;
      const z = (A[j] * (1 - fx) + A[j+1] * fx) * (1 - fy) + (A[j+W] * (1 - fx) + A[j+W+1] * fx) * fy;
      lv[i] = z; if (q[2]) { s += z; s2 += z * z; } else { am += Math.abs(z); mm += z; }
    }
    const mean = s / nl, sd = Math.sqrt(Math.max(1, s2 / nl - mean * mean)), k = 1 / Math.max(6, am / nm * 0.8), m0 = mm / nm;
    let a = 0, b = 0;
    for (let i = 0; i < LOCK.length; i++) {
      const q = LOCK[i];
      if (q[2]) a += Math.max(-1, Math.min(1, (lv[i] - mean) / sd)) * q[2]; else b += Math.max(-1, Math.min(1, (lv[i] - m0) * k)) * q[3];
    }
    return a / nl + b / nm;
  };
  let best = pts.flat(), fb = fit(best);
  const first = fb;
  // a poor start: keep the outer ring where it is, and try other places for the bull and
  // other rotations (these are all the views in which that ring looks the same)
  if (fb < 1.4) {
    const H = homog(CAL_B, pts), up = [];
    for (let bx = -4; bx <= 4; bx++) for (let by = -4; by <= 4; by++) {
      const b = Math.hypot(bx, by) * 0.08; if (b > 0.36) continue;
      const g = 1 / Math.sqrt(1 - b * b), c = b ? bx * 0.08 / b : 1, d = b ? by * 0.08 / b : 0;
      for (let t = -18; t < 18; t += 4.5) {
        const q = CAL_ANG.map(a => {
          const [x, y] = P(1, a + t), l = x * c + y * d, m = -x * d + y * c, z = g * (1 + b * l), l2 = g * (l + b) / z, m2 = m / z;
          return ap(H, (l2 * c - m2 * d) * RAD.dout, (l2 * d + m2 * c) * RAD.dout);
        }).flat();
        up.push({p:q, f:fit(q)});
      }
    }
    up.sort((a, b) => b.f - a.f);
    if (up[0].f > fb + 0.1) { best = up[0].p; fb = up[0].f; }
  }
  for (const st of [0.02, 0.006, 0.002]) {
    // simplex search over the eight numbers
    let X = [best, ...best.map((_, i) => best.map((v, j) => i === j ? v + st : v))].map(p => ({p, f:fit(p)}));
    for (let it = 0; it < 260; it++) {
      X.sort((a, b) => b.f - a.f);
      if (X[0].f - X[8].f < 1e-5) break;
      const c = best.map((_, j) => { let t = 0; for (let i = 0; i < 8; i++) t += X[i].p[j]; return t / 8; }), w = X[8].p;
      const at = k => { const p = c.map((v, j) => v + (v - w[j]) * k); return {p, f:fit(p)}; };
      const r = at(1);
      if (r.f > X[0].f) { const e = at(2); X[8] = e.f > r.f ? e : r; }
      else if (r.f > X[7].f) X[8] = r;
      else { const k = at(r.f > X[8].f ? 0.5 : -0.5); if (k.f > Math.max(r.f, X[8].f)) X[8] = k; else X = X.map((q, i) => { if (!i) return q; const p = q.p.map((v, j) => (v + X[0].p[j]) / 2); return {p, f:fit(p)}; }); }
    }
    X.sort((a, b) => b.f - a.f);
    if (X[0].f > fb) { fb = X[0].f; best = X[0].p; }
  }
  return {pts:[0, 2, 4, 6].map(i => [best[i], best[i+1]]), fit:fb, first};
}

/* Where the rings really are. A lens bends the picture a little, and the grid (made of straight
   lines) can't follow that: at the double ring it may be a couple of millimetres off, on a ring
   that is only eight wide. So the middle of the red and green band is measured all the way round,
   and a dart's distance from the bull is corrected by what was found at its place.
   Returns {d, t}: for the double and the treble ring five numbers, the shift in mm as
   a + b cos + c sin + d cos 2 + e sin 2 of the angle. Null when the rings can't be seen well. */
const ringWave = a => { a *= Math.PI / 180; return [1, Math.cos(a), Math.sin(a), Math.cos(2 * a), Math.sin(2 * a)]; };
function measureRings(px, W, H) {
  const at = (r, a, k) => {
    const [u, v] = ap(H, ...P(r, a)), x = u * W - .5, y = v * W - .5;
    if (!(x >= 0 && y >= 0 && x < W - 1 && y < W - 1)) return NaN;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, j = (y0 * W + x0) * 4, e = W * 4;
    const m = j => k ? px[j+1] - (px[j] + px[j+2]) / 2 : px[j] - (px[j+1] + px[j+2]) / 2;   // how green, how red
    return (m(j) * (1 - fx) + m(j + 4) * fx) * (1 - fy) + (m(j + e) * (1 - fx) + m(j + e + 4) * fx) * fy;
  };
  const ring = mid => {
    const pts = [];
    for (let k = 0; k < 20; k++) {
      const got = [];
      for (const da of [-6, -4, -2, 0, 2, 4, 6]) {
        const v = []; for (let i = 0; i <= 52; i++) v.push(at(mid - 13 + i / 2, k * 18 + da, k % 2));
        if (v.some(Number.isNaN)) continue;
        // the band is the strongest stretch of colour, 6 mm long, close to where it should be
        let c = -1, top = -1e9;
        for (let i = 10; i <= 42; i++) { let t = 0; for (let j = -4; j <= 4; j++) t += v[i + j]; if (t > top) { top = t; c = i; } }
        top /= 9;
        const side = d => {              // where the colour has dropped halfway to what is next to it
          let lo = 1e9; for (let i = c + d * 6; i !== c + d * 16 && i >= 0 && i <= 52; i += d) lo = Math.min(lo, v[i]);
          if (!(top - lo > 14)) return NaN;
          const h = (top + lo) / 2; let i = c; while (i > 0 && i < 52 && v[i] > h) i += d;
          return v[i] > h ? NaN : i - d * (h - v[i]) / ((v[i - d] - v[i]) || 1);
        };
        const a = side(-1), b = side(1), w = (b - a) / 2;
        if (w > 4.5 && w < 13.5) got.push((a + b) / 4 - 13);
      }
      if (got.length > 3) { got.sort((a, b) => a - b); pts.push([k * 18, got[got.length >> 1]]); }
    }
    // enough of the ring, and no big part of it missing
    if (pts.length < 11 || [0, 90, 180, 270].some(q => pts.filter(p => (p[0] - q + 360) % 360 < 90).length < 2)) return null;
    let f = null, sd = 0;
    for (let it = 0; it < 6; it++) {
      const A = Array.from({length:5}, () => new Array(5).fill(0)), b = new Array(5).fill(0);
      for (const [a, s] of pts) {
        const w = ringWave(a), e = f ? s - w.reduce((t, x, i) => t + x * f[i], 0) : 0, g = 1 / (1 + (e / 0.7) ** 2);
        for (let i = 0; i < 5; i++) { b[i] += g * w[i] * s; for (let j = 0; j < 5; j++) A[i][j] += g * w[i] * w[j]; }
      }
      for (let i = 1; i < 5; i++) A[i][i] += 0.4;
      f = solve(A, b); if (!f) return null;
    }
    const e = pts.map(([a, s]) => Math.abs(s - ringWave(a).reduce((t, x, i) => t + x * f[i], 0))).sort((a, b) => a - b);
    sd = e[e.length >> 1];
    return sd < 1 && f.every(Number.isFinite) && Math.abs(f[0]) + Math.hypot(f[1], f[2]) + Math.hypot(f[3], f[4]) < 7 ? f : null;
  };
  const d = ring(166), t = ring(103);
  return d && t ? {d, t} : null;
}
/* The whole grid, wires too. The four points of the calibration leave the wires up to 2 mm off, and
   in a double that is the difference between 32 and 16. So in a picture of the empty board the
   middle of both rings and all twenty wires are found, a few hundred places, and one camera with
   one lens is put through all of them. Several pictures together are more exact than one.
   A model: {H: picture to board, q: twelve small numbers}: the lens (k1, k2, p1, p2) and what is
   left to correct in H (a..h). */
function gridAt(M, x, y) {
  const q = M.q, u = x - .5, v = y - .5, r = u * u + v * v, f = 1 + q[0] * r + q[1] * r * r;
  const [X, Y] = ap(M.H, .5 + u * f + 2 * q[2] * u * v + q[3] * (r + 2 * u * u), .5 + v * f + q[2] * (r + 2 * v * v) + 2 * q[3] * u * v);
  const a = X / 170, b = Y / 170, w = 1 + q[10] * a + q[11] * b;
  return [170 * (a + q[4] * a + q[5] * b + q[6]) / w, 170 * (b + q[7] * a + q[8] * b + q[9]) / w];
}
// the other way round: where a place on the board is in the picture
function gridTo(M, Hb, x, y) {
  let bx = x, by = y, p = ap(Hb, x, y);
  for (let i = 0; i < 4; i++) { const g = gridAt(M, p[0], p[1]); bx += x - g[0]; by += y - g[1]; p = ap(Hb, bx, by); }
  return p;
}
// what can be seen of the grid in one picture: [x, y, radius] for a ring, [x, y, 0, cos, sin] for a wire
function gridSee(px, W, M, Hb) {
  const out = [], pic = (r, a, c) => {
    const [u, v] = gridTo(M, Hb, ...P(r, a)), x = u * W - .5, y = v * W - .5;
    if (!(x >= 0 && y >= 0 && x < W - 1 && y < W - 1)) return NaN;
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, j = (y0 * W + x0) * 4, e = W * 4;
    const m = c === 1 ? j => px[j+1] - (px[j] + px[j+2]) / 2 : c === 0 ? j => px[j] - (px[j+1] + px[j+2]) / 2 : c === 2 ? j => px[j] - px[j+1] : j => px[j] + px[j+1];
    return (m(j) * (1 - fx) + m(j + 4) * fx) * (1 - fy) + (m(j + e) * (1 - fx) + m(j + e + 4) * fx) * fy;
  };
  for (const mid of [166, 103]) for (let k = 0; k < 20; k++) for (const da of [-6, -3, 0, 3, 6]) {
    const v = []; for (let i = 0; i <= 44; i++) v.push(pic(mid - 11 + i / 2, k * 18 + da, k % 2));
    if (v.some(Number.isNaN)) continue;
    let c = -1, top = -1e9;
    for (let i = 10; i <= 34; i++) { let t = 0; for (let j = -4; j <= 4; j++) t += v[i + j]; if (t > top) { top = t; c = i; } }
    top /= 9;
    const side = d => {
      let lo = 1e9; for (let i = c + d * 6; i !== c + d * 16 && i >= 0 && i <= 44; i += d) lo = Math.min(lo, v[i]);
      if (!(top - lo > 14)) return NaN;
      const h = (top + lo) / 2; let i = c; while (i > 0 && i < 44 && v[i] > h) i += d;
      return v[i] > h ? NaN : i - d * (h - v[i]) / ((v[i - d] - v[i]) || 1);
    };
    const a = side(-1), b = side(1), w = (b - a) / 2;
    if (w > 4.5 && w < 13) out.push([...gridTo(M, Hb, ...P(mid + (a + b) / 4 - 11, k * 18 + da)), mid]);
  }
  // a wire: red turns to green there, or black to cream
  for (let k = 0; k < 20; k++) for (const [r, c] of [[164.5, 2], [167.5, 2], [101.5, 2], [104.5, 2], [45, 3], [58, 3], [71, 3], [84, 3], [116, 3], [125, 3], [134, 3], [143, 3], [152, 3]]) {
    const al = 9 + 18 * k, mm = 57.29578 / r, n = r < 60 ? 11 : 16, v = [];
    for (let i = -n; i <= n; i++) v.push(pic(r, al + i / 2 * mm, c));
    if (v.some(Number.isNaN)) continue;
    let lo = 0, hi = 0; for (let i = 0; i < 5; i++) { lo += v[i] / 5; hi += v[2 * n - i] / 5; }
    if (Math.abs(hi - lo) < 30) continue;
    const h = (lo + hi) / 2, up = hi > lo ? 1 : -1; let at = null;
    for (let i = 3; i < 2 * n - 3; i++) if ((v[i] - h) * up <= 0 && (v[i + 1] - h) * up > 0) { const q = i + (h - v[i]) / (v[i + 1] - v[i]) - n; if (at === null || Math.abs(q) < Math.abs(at)) at = q; }
    if (at === null) continue;
    out.push([...gridTo(M, Hb, ...P(r, al + at / 2 * mm)), 0, Math.cos(al / 57.29578), Math.sin(al / 57.29578)]);
  }
  return out;
}
const gridOff = (M, o) => { const [x, y] = gridAt(M, o[0], o[1]); return o[2] ? Math.hypot(x, y) - o[2] : x * o[3] + y * o[4]; };
// LIM: how far each number may reasonably be from q0
function gridFit(M, obs, LIM = [.15, .15, .03, .03, .05, .05, .05, .05, .05, .05, .05, .05], q0 = new Array(12).fill(0)) {
  let q = M.q.slice();
  for (let it = 0; it < 7; it++) {
    const A = Array.from({length:12}, (_, i) => { const r = new Array(12).fill(0); r[i] = 1 / LIM[i] ** 2; return r; }), b = q.map((v, i) => (q0[i] - v) / LIM[i] ** 2);
    const T = q.map((v, i) => { const t = q.slice(); t[i] += 1e-4; return {H:M.H, q:t}; }), N0 = {H:M.H, q};
    for (const o of obs) {
      const e = gridOff(N0, o), g = 6 / (1 + (e / (it < 2 ? 2 : 0.6)) ** 2), J = T.map(t => (gridOff(t, o) - e) / 1e-4);
      for (let i = 0; i < 12; i++) { b[i] -= g * J[i] * e; for (let j = 0; j < 12; j++) A[i][j] += g * J[i] * J[j]; }
    }
    const d = solve(A, b); if (!d || !d.every(Number.isFinite)) return null;
    q = q.map((v, i) => v + d[i]);
  }
  return {H:M.H, q};
}
/* Hb: board to picture, H: back. `past`: what was seen in earlier pictures (it is added to).
   Null when the board can't be seen well enough: then the rings alone are measured. */
function measureGrid(px, W, H, Hb, past) {
  let M = {H, q:new Array(12).fill(0)}, see;
  for (let i = 0; i < 2; i++) {
    see = gridSee(px, W, M, Hb);
    const part = (f, n) => see.filter(f).length >= n;
    // enough of everything, and no big part of it missing
    if (!part(o => o[2] === 166, 50) || !part(o => o[2] === 103, 50) || !part(o => !o[2], 90)) return null;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (!part(o => { const g = gridAt(M, o[0], o[1]); return g[0] * a > 0 && g[1] * b > 0; }, 25)) return null;
    M = gridFit(M, see); if (!M) return null;
  }
  const mid = (M, l) => { const e = l.map(o => Math.abs(gridOff(M, o))).sort((a, b) => a - b); return e[e.length >> 1]; };
  // both rings and the wires, each on its own
  if (![166, 103, 0].every(r => mid(M, see.filter(o => o[2] === r)) < 0.9)) return null;
  // earlier pictures count too, as long as the camera hasn't moved since
  const old = past.filter(l => mid(M, l) < Math.max(0.8, 1.6 * mid(M, see)));
  past.splice(0, past.length, ...old.slice(-7), see);
  M = gridFit(M, past.flat()); if (!M) return null;
  // sane: nowhere on the board far from the calibration
  for (let a = 0; a < 360; a += 30) { const [x, y] = P(170, a), g = gridAt(M, ...ap(Hb, x, y)); if (!(Math.hypot(g[0] - x, g[1] - y) < 9)) return null; }
  return M;
}
/* The grid in one picture with darts in it: the same lens, but the phone may have moved a hair
   since. What the darts cover doesn't fit and hardly counts. */
function gridNow(px, W, M, Hb) {
  const see = gridSee(px, W, M, Hb); if (see.length < 150) return M;
  const N = gridFit(M, see, [1e-4, 1e-4, 1e-4, 1e-4, .01, .01, .01, .01, .01, .01, .01, .01], M.q); if (!N) return M;
  const e = see.map(o => Math.abs(gridOff(N, o))).sort((a, b) => a - b);
  return e[e.length >> 1] < 0.9 ? N : M;
}
// a place on the board, with the rings put where they were seen
function unbend(x, y, rings) {
  const r = Math.hypot(x, y);
  if (!rings || r <= RAD.obull) return [x, y];
  const w = ringWave(Math.atan2(x, -y) * 180 / Math.PI), sh = f => w.reduce((s, v, i) => s + v * f[i], 0), t = sh(rings.t), d = sh(rings.d);
  const s = r < 103 ? t * (r - RAD.obull) / (103 - RAD.obull) : r < 166 ? t + (d - t) * (r - 103) / 63 : d, q = Math.max(RAD.obull + .1, r - s) / r;
  return [x * q, y * q];
}

// grey-world white balance: channel gains so a warm (or cold) light doesn't hide the red and green rings
function balance(px) {
  let r = 0, g = 0, b = 0;
  for (let j = 0; j < px.length; j += 16) { r += px[j]; g += px[j+1]; b += px[j+2]; }
  const m = (r + g + b) / 3, cl = v => Math.min(1.5, Math.max(0.67, v));
  // a dim picture is brightened too, so the absolute thresholds still work
  const lift = Math.min(1.8, Math.max(1, 95 / Math.max(1, m / (px.length / 16))));
  return [cl(m / Math.max(1, r)) * lift, cl(m / Math.max(1, g)) * lift, cl(m / Math.max(1, b)) * lift];
}
// 1 = red, 2 = green, 0 = anything else
function colourOf(r, g, b) {
  // strongly coloured only: board green is much greener than blue (unlike a teal wall)
  if (Math.max(r, g, b) - Math.min(r, g, b) < 35) return 0;
  return r > 80 && r > g * 1.6 && r > b * 1.45 ? 1 : g > 55 && g > r * 1.25 && g > b * 1.2 ? 2 : 0;
}
// colour corrections to try: grey world, brightness only, and "brightest pixels are white".
// A strongly coloured wall fools grey world, so the one where the board pattern fits best wins.
function gainSets(px) {
  const gw = balance(px), n = px.length / 4;
  let m = 0; for (let j = 0; j < px.length; j += 16) m += px[j] + px[j+1] + px[j+2];
  m /= 3 * (n / 4);
  const lift = Math.min(1.8, Math.max(1, 95 / Math.max(1, m)));
  const hist = new Uint32Array(766);
  for (let j = 0; j < px.length; j += 8) hist[px[j] + px[j+1] + px[j+2]]++;
  let want = (n / 2) * 0.03, cut = 765;
  while (cut > 0 && want > 0) want -= hist[cut--];
  let r = 0, g = 0, b = 0, c = 0;
  for (let j = 0; j < px.length; j += 8) if (px[j] + px[j+1] + px[j+2] > cut) { r += px[j]; g += px[j+1]; b += px[j+2]; c++; }
  const mx = Math.max(r, g, b) / Math.max(1, c), cl = v => Math.min(1.5, Math.max(0.7, v));
  const wp = c ? [cl(mx / (r / c)), cl(mx / (g / c)), cl(mx / (b / c))].map(v => v * lift) : null;
  return [gw, [lift, lift, lift], wp].filter(Boolean);
}
function findBoard(px, w, h) {
  let best = null;
  for (const k of gainSets(px)) {
    const f = findBoardWith(px, w, h, k);
    if (!f) continue;
    f.score = f.persp ? f.persp.score : 0;
    if (!best || f.score > best.score) best = f;
    if (best.score > 0.85) break;
  }
  return best;
}
function findBoardWith(px, w, h, [kr, kg, kb]) {
  const col = new Uint8Array(w * h);
  let n = 0, sx = 0, sy = 0;
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    const c = colourOf(px[j] * kr, px[j+1] * kg, px[j+2] * kb);
    if (c) { col[i] = c; n++; sx += i % w; sy += (i / w) | 0; }
  }
  // the rings are made of small separate segments: a big patch of colour is a wall, a
  // cabinet or a shirt, so leave it out
  {
    const lab = new Int32Array(w * h), st = [], big = w * h * 0.02;
    let id = 0;
    for (let i = 0; i < w * h; i++) {
      if (!col[i] || lab[i]) continue;
      id++; const px = [i]; lab[i] = id; st.push(i);
      while (st.length) {
        const j = st.pop(), xx = j % w;
        for (const k of [xx > 0 ? j - 1 : -1, xx < w - 1 ? j + 1 : -1, j - w, j + w])
          if (k >= 0 && k < w * h && col[k] === col[i] && !lab[k]) { lab[k] = id; st.push(k); px.push(k); }
      }
      if (px.length > big) for (const j of px) { col[j] = 0; n--; sx -= j % w; sy -= (j / w) | 0; }
    }
  }
  // camera noise breaks a wall into specks that the step above misses; the board's rings
  // are thin, so a window that is mostly one colour is a wall: clear around it
  {
    const R = Math.max(8, Math.round(w / 32)), S = 2 * R + 1, wide = new Uint8Array(w * h);
    for (const c of [1, 2]) {
      const I = new Uint32Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += col[y*w + x] === c; I[(y+1)*(w+1) + x+1] = I[y*(w+1) + x+1] + row; } }
      const box = (x0, y0, x1, y1) => I[y1*(w+1) + x1] - I[y0*(w+1) + x1] - I[y1*(w+1) + x0] + I[y0*(w+1) + x0];
      // windows that are mostly this colour; a small cluster of them is the bull, not a wall
      const d = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(w, x + R + 1), y1 = Math.min(h, y + R + 1);
        if (box(x0, y0, x1, y1) > 0.6 * (x1 - x0) * (y1 - y0)) d[y*w + x] = 1;
      }
      let any = false;
      for (let i = 0; i < w * h; i++) {
        if (d[i] !== 1) continue;
        const st = [i], cl = [i]; d[i] = 2; let edge = false;
        while (st.length) { const j = st.pop(), xx = j % w, yy = (j / w) | 0;
          if (xx <= R || yy <= R || xx >= w - 1 - R || yy >= h - 1 - R) edge = true;
          for (const k of [xx > 0 ? j - 1 : -1, xx < w - 1 ? j + 1 : -1, j - w, j + w])
            if (k >= 0 && k < w * h && d[k] === 1) { d[k] = 2; st.push(k); cl.push(k); } }
        if (edge || cl.length > S * S) any = true; else for (const j of cl) d[j] = 3;
      }
      const D = new Uint32Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += d[y*w + x] === 2; D[(y+1)*(w+1) + x+1] = D[y*(w+1) + x+1] + row; } }
      if (!any) continue;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(w, x + R + 1), y1 = Math.min(h, y + R + 1);
        if (D[y1*(w+1) + x1] - D[y0*(w+1) + x1] - D[y1*(w+1) + x0] + D[y0*(w+1) + x0]) wide[y*w + x] = 1;
      }
    }
    for (let i = 0; i < w * h; i++) if (wide[i] && col[i]) { col[i] = 0; n--; sx -= i % w; sy -= (i / w) | 0; }
  }
  if (n < w * h * 0.004) return null;
  let cx = sx / n, cy = sy / n, fit = null, used = 0;
  // the red/green rings cover about 0.47·R² of a board of radius R
  const RAYS = 90, maxR = Math.hypot(w, h), minGap = 0.65 * Math.sqrt(n / 0.47);
  let cut = 0;
  for (let it = 0; it < 3; it++) {
    const pts = [];
    cut = 0;
    for (let k = 0; k < RAYS; k++) {
      const a = k / RAYS * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
      let far = -1, gap = 0, edge = false;
      for (let r = 2; r < maxR; r++) {
        const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r);
        if (x < 0 || y < 0 || x >= w || y >= h) { edge = far > 0 && gap <= 3; break; }
        if (col[y*w + x]) { far = r; gap = 0; } else if (far > 0 && ++gap > Math.max(far * 0.7, minGap) + 3) break;
      }
      // a ring that runs off the picture: its true edge is unknown, so leave it out of the fit
      if (edge) { cut++; continue; }
      if (far > 0) pts.push([cx + dx * far, cy + dy * far, far]);
    }
    if (pts.length + cut < RAYS * 0.55 || pts.length < RAYS * 0.3) return null;
    const ds = pts.map(p => p[2]).sort((a, b) => a - b), med = ds[ds.length >> 1];
    const keep = pts.filter(p => p[2] > med * 0.55 && p[2] < med * 1.6);
    if (keep.length < RAYS * 0.3) return null;
    fit = fitEllipse(keep);
    if (!fit) return null;
    cx = fit.cx; cy = fit.cy; used = keep.length;
  }
  const lo = Math.min(fit.a, fit.b), hi = Math.max(fit.a, fit.b);
  if (lo / hi < 0.3 || hi < w * 0.06 || hi > w * 1.2) return null;
  fit.quality = used / RAYS;
  fit.cut = cut / RAYS;              // share of the board's edge outside the picture
  fit.rot = findRotation(col, w, h, fit);
  fit.gain = [kr, kg, kb];
  fit.persp = perspective(px, col, w, h, fit);
  return fit;
}

/* ---------- camera pose ----------
   From the board→picture homography (picture in 0..1 units, principal point in the
   middle) recover the camera's rotation and position, so we can tell where a point
   standing off the board (a dart's flight) appears. Focal length is estimated from
   the homography when the view is oblique enough, otherwise a typical phone value. */
function cameraPose(H) {
  const h = [[H[0] - 0.5*H[6], H[1] - 0.5*H[7], H[2] - 0.5*H[8]], [H[3] - 0.5*H[6], H[4] - 0.5*H[7], H[5] - 0.5*H[8]], [H[6], H[7], H[8]]];
  // two equations in w = 1/f² (r1 ⟂ r2, |r1| = |r2|), solved together by least squares
  let f = 1.4;
  const a1 = h[0][0]*h[0][1] + h[1][0]*h[1][1], b1 = h[2][0]*h[2][1];
  const a2 = h[0][0]**2 + h[1][0]**2 - h[0][1]**2 - h[1][1]**2, b2 = h[2][0]**2 - h[2][1]**2;
  const den = a1*a1 + a2*a2;
  if (den > 1e-18) { const iw = -(a1*b1 + a2*b2) / den; if (iw > 1 / 16 && iw < 2) f = Math.sqrt(1 / iw); }
  const col = j => [h[0][j] / f, h[1][j] / f, h[2][j]];
  let r1 = col(0), r2 = col(1), t = col(2);
  const n1 = Math.hypot(...r1), n2 = Math.hypot(...r2), lam = 2 / (n1 + n2);
  r1 = r1.map(v => v / n1); r2 = r2.map(v => v / n2); t = t.map(v => v * lam);
  if (t[2] < 0) { r1 = r1.map(v => -v); r2 = r2.map(v => -v); t = t.map(v => -v); }
  const r3 = [r1[1]*r2[2] - r1[2]*r2[1], r1[2]*r2[0] - r1[0]*r2[2], r1[0]*r2[1] - r1[1]*r2[0]];
  // camera centre in board coordinates: C = -Rᵀt; its z sign says which side is the front
  const Cz = -(r3[0]*t[0] + r3[1]*t[1] + r3[2]*t[2]);
  const front = Cz > 0 ? 1 : -1;
  const proj = (x, y, z) => {
    const X = r1[0]*x + r2[0]*y + r3[0]*z + t[0], Y = r1[1]*x + r2[1]*y + r3[1]*z + t[1], Z = r1[2]*x + r2[2]*y + r3[2]*z + t[2];
    return [f * X / Z + 0.5, f * Y / Z + 0.5];
  };
  return {f, front, proj};
}

/* ---------- perspective calibration ----------
   Seen from the side, the board is a circle in perspective: the outer edge of the
   double ring is still an ellipse, but the bullseye is no longer at its centre and
   the near half looks bigger. With the ellipse (as a conic), the bullseye and the
   colour pattern, the full homography follows:
   - the polar of the bullseye is the image of the line at infinity;
   - perpendicular diameters meet that line in points conjugate w.r.t. the conic;
   so any image direction through the bullseye gives four points 90° apart on the
   ring, and the colour pattern picks the direction that matches the board. */
function conicOf(f) {
  const c = Math.cos(f.th), s = Math.sin(f.th), ia = 1 / (f.a * f.a), ib = 1 / (f.b * f.b);
  const A = c*c*ia + s*s*ib, B = c*s*(ia - ib), C = s*s*ia + c*c*ib;
  const D = -(A*f.cx + B*f.cy), E = -(B*f.cx + C*f.cy), F = A*f.cx*f.cx + 2*B*f.cx*f.cy + C*f.cy*f.cy - 1;
  return [[A, B, D], [B, C, E], [D, E, F]];
}
const mv = (M, v) => [M[0][0]*v[0] + M[0][1]*v[1] + M[0][2]*v[2], M[1][0]*v[0] + M[1][1]*v[1] + M[1][2]*v[2], M[2][0]*v[0] + M[2][1]*v[1] + M[2][2]*v[2]];
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];

// the bullseye: centre of the red/green pixels in a small window, refined a few times
function findBull(col, w, h, f) {
  let x = f.cx, y = f.cy;
  const R = Math.max(f.a, f.b) * 0.11;
  // the inner bull is the red dot in the middle; fall back to red and green together
  for (const want of [1, 0]) {
    let ok = true;
    x = f.cx; y = f.cy;
    for (let it = 0; it < 4; it++) {
      let sx = 0, sy = 0, n = 0;
      for (let yy = Math.max(0, Math.floor(y - R)); yy <= Math.min(h - 1, Math.ceil(y + R)); yy++)
        for (let xx = Math.max(0, Math.floor(x - R)); xx <= Math.min(w - 1, Math.ceil(x + R)); xx++) {
          const c = col[yy*w + xx];
          if (c && (!want || c === want) && (xx - x) ** 2 + (yy - y) ** 2 <= R * R) { sx += xx; sy += yy; n++; }
        }
      if (n < 6) { ok = false; break; }
      x = sx / n; y = sy / n;
    }
    if (ok) return [x + 0.5, y + 0.5];
  }
  return null;
}

/* Fine-tune the 4 calibration points so the model's red and green rings land on the
   picture's: many samples across the double and treble rings and just outside them,
   moved half a pixel at a time while the fit gets better. */
const REF_S = (() => {
  const S = [];
  for (let k = 0; k < 240; k++) {
    const a = k * 1.5, seg = Math.floor(((a + 9) % 360) / 18), want = seg % 2 ? 2 : 1;
    // stay off the wires between segments, where the colour is mixed anyway
    if (Math.abs(((a + 9) % 18) - 9) > 7.6) continue;
    for (const r of [93, 96, 100, 103, 106, 110, 113]) S.push([...P(r, a), r > 99 && r < 107 ? want : 0]);
    for (const r of [154, 158, 163, 166, 169, 173, 177]) S.push([...P(r, a), r > 162 && r < 170 ? want : 0]);
  }
  return S;
})();
// the same at a higher resolution, on the picture's own colours: sharper ring edges
function refineAt(px, w, gain, pts) {
  const col = new Uint8Array(w * w);
  for (let i = 0, j = 0; i < w * w; i++, j += 4) col[i] = colourOf(px[j] * gain[0], px[j+1] * gain[1], px[j+2] * gain[2]);
  return refine(pts.map(([x, y]) => [x * w, y * w]), col, w, w).map(([x, y]) => [x / w, y / w]);
}
function refine(pts, col, w, h) {
  const fit = q => {
    const H = homog(CAL_B, q);
    if (!H) return -1;
    let s = 0;
    for (const [bx, by, want] of REF_S) {
      const [x, y] = ap(H, bx, by), xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= w || yi >= h) continue;
      const c = col[yi * w + xi];
      if (want ? c === want : c === 0) s++;
    }
    return s;
  };
  let cur = pts.map(p => p.slice()), best = fit(cur);
  for (const st of [1, 0.5, 0.25]) {
    for (let it = 0, moved = true; moved && it < 8; it++) {
      moved = false;
      for (let i = 0; i < 4; i++) for (let d = 0; d < 2; d++) for (const sg of [-1, 1]) {
        const q = cur.map(p => p.slice()); q[i][d] += sg * st;
        const f = fit(q);
        if (f > best) { best = f; cur = q; moved = true; }
      }
    }
  }
  // never wander far: this only polishes a fit that was already found
  return cur.every((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) < w * 0.02) ? cur : pts;
}

function perspective(px, col, w, h, f) {
  const cmap = col;
  const bull = findBull(col, w, h, f);
  if (!bull) return null;
  const C = conicOf(f), B0 = [bull[0], bull[1], 1], L = mv(C, B0);   // L: image of the line at infinity
  if (dot(B0, L) >= 0) return null;                                   // bullseye must be inside the ellipse
  const end = d => {   // where the ray from the bullseye in direction d meets the ellipse
    const D = [d[0], d[1], 0], a = dot(D, mv(C, D)), b = 2 * dot(D, mv(C, B0)), c = dot(B0, L);
    const t = (-b + Math.sqrt(Math.max(0, b*b - 4*a*c))) / (2 * a);
    return [B0[0] + t * d[0], B0[1] + t * d[1]];
  };
  const pts4 = psi => {
    const d = [Math.cos(psi), Math.sin(psi)];
    const v = cross(cross(B0, [d[0], d[1], 0]), L);            // vanishing point of this diameter
    const v2 = cross(L, mv(C, v));                            // conjugate direction (perpendicular on the board)
    let d2 = [v2[0] - v2[2] * B0[0], v2[1] - v2[2] * B0[1]];
    const n2 = Math.hypot(d2[0], d2[1]) || 1;
    d2 = [d2[0] / n2, d2[1] / n2];
    if (d[0] * d2[1] - d[1] * d2[0] < 0) d2 = [-d2[0], -d2[1]];   // keep clockwise order
    return [end(d), end(d2), end([-d[0], -d[1]]), end([-d2[0], -d2[1]])];
  };
  const colour = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return cmap[y * w + x];
  };
  const S = [];
  for (let i = 0; i < 20; i++) for (const o of [-7.5, -4, 0, 4, 7.5]) for (const r of [103, 166]) S.push([P(r, i * 18 + o), i % 2 ? 2 : 1]);
  // Every candidate mapping is one base mapping with the board turned by some angle, so
  // search that angle directly, in half-degree steps (stepping through picture directions
  // instead skips the right angle in a steep view).
  const H0 = homog(CAL_B, pts4(0));
  if (!H0 || !H0.every(Number.isFinite)) return null;
  const turn = (x, y, al) => { const c = Math.cos(al), s = Math.sin(al); return [x * c - y * s, x * s + y * c]; };
  const STEP = 0.5, NA = 720, sc = new Int16Array(NA);
  for (let k = 0; k < NA; k++) {
    const al = k * STEP * Math.PI / 180;
    let s = 0;
    for (const [[bx, by], want] of S) { const [x, y] = ap(H0, ...turn(bx, by, al)); if (colour(x, y) === want) s++; }
    sc[k] = s;
  }
  const top = Math.max(...sc);
  if (top < S.length * 0.5) return null;
  // the board direction that shows straight up in the picture, under the base mapping
  const H0i = homog(pts4(0), CAL_B), R = Math.max(f.a, f.b) * 0.5, q0 = ap(H0i, bull[0], bull[1] - R);
  // runs of angles that fit the pattern (36° apart); take the one that puts the 20 on top
  let best = null;
  for (let k = 0; k < NA; k++) {
    if (sc[k] < top - 1 || sc[(k + NA - 1) % NA] >= top - 1) continue;     // start of a run
    let n = 0;
    while (n < NA && sc[(k + n) % NA] >= top - 1) n++;
    const al = (k + (n - 1) / 2) * STEP * Math.PI / 180, p = turn(q0[0], q0[1], -al);
    const up = Math.abs(Math.atan2(p[0], -p[1]) * 180 / Math.PI);
    if (!best || up < best.up) best = {up, al};
  }
  if (best) {
    const pts = CAL_B.map(([x, y]) => ap(H0, ...turn(x, y, best.al)));
    best.pts = refine(pts, cmap, w, h); best.H = homog(CAL_B, best.pts);
  }
  if (!best || best.up > 33) return null;
  // how the board sits in the picture: near half bigger on the camera's side
  const H = best.H, dist = (bx, by) => { const [x, y] = ap(H, bx, by); return Math.hypot(x - bull[0], y - bull[1]); };
  const wd = Math.hypot(...[0, 1].map(i => ap(H, 170, 0)[i] - ap(H, -170, 0)[i]));
  const ht = Math.hypot(...[0, 1].map(i => ap(H, 0, 170)[i] - ap(H, 0, -170)[i]));
  return {score:top / S.length, pts:best.pts.map(([x, y]) => [x / w, y / h]), bull:[bull[0] / w, bull[1] / h],
    side:dist(-170, 0) / dist(170, 0), squash:wd / ht, tilt:dist(0, -170) / dist(0, 170)};
}

// The rings alternate red (even segments: 20, 18, 13 …) and green, which repeats
// every 36°. Assuming the 20 is within ±18° of the top, the colour pattern
// gives the exact rotation of the board in the picture.
function findRotation(cmap, w, h, f) {
  const M = stretch(f);
  const col = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return cmap[y * w + x];
  };
  // score each rotation; samples near the segment edges make the best range narrow,
  // and the middle of that range is the answer
  const ds = [], sc = [];
  for (let d = -18; d <= 18; d += 0.5) {
    let s = 0;
    for (let i = 0; i < 20; i++) for (const o of [-7.5, -4, 0, 4, 7.5]) for (const r of [103, 166]) {
      const a = (i * 18 + o + d) * Math.PI / 180, ux = Math.sin(a) * r / RAD.dout, uy = -Math.cos(a) * r / RAD.dout;
      if (col(f.cx + M[0]*ux + M[1]*uy, f.cy + M[1]*ux + M[2]*uy) === (i % 2 ? 2 : 1)) s++;
    }
    ds.push(d); sc.push(s);
  }
  // the pattern repeats every 36°, so average on a circle of that period
  const top = Math.max(...sc), at = ds.filter((d, i) => sc[i] >= top - 1);
  let sx = 0, sy = 0;
  for (const d of at) { sx += Math.cos(d * Math.PI / 18); sy += Math.sin(d * Math.PI / 18); }
  return Math.atan2(sy, sx) * 18 / Math.PI;
}
// symmetric matrix that stretches the unit circle onto the ellipse
function stretch(f) {
  const c = Math.cos(f.th), s = Math.sin(f.th);
  return [f.a*c*c + f.b*s*s, (f.a - f.b)*c*s, f.a*s*s + f.b*c*c];
}

// ellipse in pixels -> the four calibration points, normalised 0..1
function boardCal(f, w, h) {
  const [m11, m12, m22] = stretch(f);
  return CAL_ANG.map(a => {
    a = (a + (f.rot || 0)) * Math.PI / 180;
    const ux = Math.sin(a), uy = -Math.cos(a);
    return [(f.cx + m11*ux + m12*uy) / w, (f.cy + m12*ux + m22*uy) / h];
  });
}

/* ---------- dart detector ----------
   Compares still frames: a new dart is what changed since the last still frame;
   the board going back to how it looked empty means the darts were pulled.
   opt: {thr(), tip(), H() -> image-to-board homography, onDart(x,y), onTakeout(), status(text, kind)} */
function makeDetector(opt) {
  const PW = 480, STABLE = 4, MINPX = 25;
  let onBoard = null, again = false, found = null, PH = 270, N = PW * PH, pc, pctx, mask, maskN = 1, ref = null, empty = null, emptyWas = null, prev = null, bin, dil, nosh, shad, lab32, stable = 0, lastBlob = null, lastBin = null, lastDart = null, dartAge = 99, onBoardDarts = [], hidden = [], hiEmpty = null, hiEmptyA = null, lens = [], warm = 0, warmNeed = 8, movedSince = false;

  function size(w, h) {
    PH = Math.round(PW * h / w); N = PW * PH;
    pc = document.createElement('canvas'); pc.width = PW; pc.height = PH;
    pctx = pc.getContext('2d', {willReadFrequently:true});
    bin = new Uint8Array(N); dil = new Uint8Array(N); nosh = new Uint8Array(N); shad = new Uint8Array(N); lab32 = new Int32Array(N);
    buildMask();
  }
  function buildMask() {
    if (!pc) return;
    const H = opt.H();
    mask = new Uint8Array(N); maskN = 0; onBoard = new Uint8Array(N);
    if (!H) return;
    const lim = RAD.dout * 1.45;
    // darts stick out towards the camera: their flights show up beside the board
    const out = [], sp = opt.space && opt.space();
    if (sp) for (const z of [50, 100, 145]) { const q = [[-170, 0], [0, -170], [170, 0], [0, 170]], h = homog(q.map(c => sp(c[0], c[1], z)), q); if (h) out.push(h); }
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const [bx, by] = ap(H, (x + .5) / PW, (y + .5) / PH), r = Math.hypot(bx, by);
      // the picture's border is left out: rounded corners, buttons and edge noise live there
      const mg = PW * 0.025;
      if (x < mg || y < mg || x > PW - 1 - mg || y > PH - 1 - mg) continue;
      if (r < lim || out.some(h => { const q = ap(h, (x + .5) / PW, (y + .5) / PH); return Math.hypot(q[0], q[1]) < RAD.dout + 6; })) { mask[y*PW + x] = 1; maskN++; }
      if (r < RAD.dout + 8) onBoard[y*PW + x] = 1;
    }
    reset();
  }
  let blocked = false, before = null, known = null, clean = false;
  // quick: the camera was steady already (a re-align, or the player asked for it), so a
  // short wait is enough before taking the new reference
  // board: the player says that the board is empty, whatever the turn says
  function reset(quick, board) { known = null; clean = !!board; blocked = false; found = null; ref = empty = emptyWas = prev = null; stable = 0; lastBin = null; lastBlob = null; lastDart = null; before = null; hiRef = null; onBoardDarts = []; hidden = []; hiEmpty = null; warm = 0; warmNeed = quick ? 2 : 8; }
  function grab(src, crop) {
    pctx.drawImage(src, crop[0], crop[1], crop[2], crop[3], 0, 0, PW, PH);
    const d = pctx.getImageData(0, 0, PW, PH).data;
    const g = new Float32Array(N), c = new Float32Array(N), m = new Float32Array(N), t = new Float32Array(N);
    // brightness, and a yellow–blue colour channel: a steel point on a cream segment is
    // almost the same brightness but clearly less yellow
    // and a green–magenta one, for cream that looks greenish under some lights
    for (let i = 0; i < N; i++) { g[i] = (d[4*i] + 2*d[4*i+1] + d[4*i+2]) / 4; c[i] = d[4*i] - d[4*i+2]; m[i] = d[4*i+1] - (d[4*i] + d[4*i+2]) / 2; }
    const blur = a => {
      for (let y = 0; y < PH; y++) { const o = y*PW; for (let x = 1; x < PW - 1; x++) t[o+x] = (a[o+x-1] + a[o+x] + a[o+x+1]) / 3; }
      for (let y = 1; y < PH - 1; y++) { const o = y*PW; for (let x = 0; x < PW; x++) a[o+x] = (t[o+x-PW] + t[o+x] + t[o+x+PW]) / 3; }
    };
    blur(g); blur(c); blur(m);
    let s = 0, sc = 0, sm = 0;
    for (let i = 0; i < N; i++) if (mask[i]) { s += g[i]; sc += c[i]; sm += m[i]; }
    g.mean = s / maskN; g.c = c; g.cmean = sc / maskN; g.m = m; g.mmean = sm / maskN;
    // edge strength: a real camera shimmers by a fraction of a pixel, which changes
    // the brightness on wires and segment edges a lot and on flat areas hardly at all
    const e = new Float32Array(N), ce = new Float32Array(N), me = new Float32Array(N);
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y*PW + x;
      e[i] = Math.max(Math.abs(g[i+1] - g[i-1]), Math.abs(g[i+PW] - g[i-PW]));
      ce[i] = Math.max(Math.abs(c[i+1] - c[i-1]), Math.abs(c[i+PW] - c[i-PW]));
      me[i] = Math.max(Math.abs(m[i+1] - m[i-1]), Math.abs(m[i+PW] - m[i-PW]));
    }
    g.edge = e; g.cedge = ce; g.medge = me;
    return g;
  }
  /* ---- the full-size picture, for a close look at a dart's point ---- */
  let hiCur = null, hiRef = null, hiRefA = null, src0 = null, crop0 = null;
  const ID = [1, 0, 0, 0, 1, 0];
  function hiGrab() {
    if (!src0) return null;
    const w = Math.round(Math.min(960, crop0 ? crop0[2] : src0.videoWidth || src0.width)), h = Math.round(w * PH / PW);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently:true});
    if (crop0) x.drawImage(src0, crop0[0], crop0[1], crop0[2], crop0[3], 0, 0, w, h); else x.drawImage(src0, 0, 0, w, h);
    return c;
  }
  function setRef(g, hi) { ref = g; hiRef = hi || hiGrab(); hiRefA = ID; }

  /* ---- shake: line two pictures up before comparing them ----
     Finds the small shift, turn and stretch (6 numbers) that puts the old picture on the new
     one: new(x, y) = old(x + a0 x + a1 y + a2, y + a3 x + a4 y + a5), x and y from the middle.
     Places that really changed (a dart, a hand) are given little say. */
  function align(g, r) {
    const off = (g.mean || 0) - (r.mean || 0), cx = PW / 2, cy = PH / 2;
    let a = [0, 0, 0, 0, 0, 0];
    // a rough first guess by trying shifts, so a big nudge is found too
    let bs = Infinity;
    for (let dy = -20; dy <= 20; dy += 5) for (let dx = -20; dx <= 20; dx += 5) {
      let t = (dx * dx + dy * dy) * 0.4, n = 0;
      for (let y = 24; y < PH - 24; y += 6) for (let x = 24 + (y % 5); x < PW - 24; x += 7) { const i = y * PW + x; if (mask[i]) { t += Math.min(40, Math.abs(g[i] - off - r[i + dy * PW + dx])); n++; } }
      if (n && t < bs) { bs = t; a[2] = dx; a[5] = dy; }
    }
    const at = (x, y) => { const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * PW + x0; return (r[i] * (1 - fx) + r[i+1] * fx) * (1 - fy) + (r[i+PW] * (1 - fx) + r[i+PW+1] * fx) * fy; };
    for (const [st, sm, full, its] of [[7, 6, false, 5], [6, 3, false, 4], [4, 1, true, 6]]) {
      for (let it = 0; it < its; it++) {
        const n = full ? 6 : 2, A = Array.from({length:n}, () => new Float64Array(n)), b = new Float64Array(n);
        const cut = full ? 14 : 40;
        for (let y = 10; y < PH - 10; y += st) for (let x = 10 + (y % st); x < PW - 10; x += st) {
          const i = y * PW + x;
          if (!mask[i]) continue;
          const X = x - cx, Y = y - cy, u = x + a[0]*X + a[1]*Y + a[2], v = y + a[3]*X + a[4]*Y + a[5];
          if (u < sm + 1 || v < sm + 1 || u > PW - sm - 3 || v > PH - sm - 3) continue;
          const gx = (at(u + sm, v) - at(u - sm, v)) / (2 * sm), gy = (at(u, v + sm) - at(u, v - sm)) / (2 * sm);
          if (gx * gx + gy * gy < 1) continue;
          const e = g[i] - off - at(u, v), w = 1 / (1 + (e / cut) ** 2) ** 2;
          const J = full ? [gx * X, gx * Y, gx, gy * X, gy * Y, gy] : [gx, gy];
          for (let p = 0; p < n; p++) { b[p] += w * J[p] * e; for (let q = 0; q < n; q++) A[p][q] += w * J[p] * J[q]; }
        }
        for (let p = 0; p < n; p++) A[p][p] = A[p][p] * 1.0001 + 1e-6;
        const d = solve(A.map(z => [...z]), [...b]);
        if (!d || !d.every(Number.isFinite)) return null;
        if (full) a = a.map((z, k) => z + d[k]); else { a[2] += d[0]; a[5] += d[1]; }
        if (Math.abs(a[2]) > PW * 0.06 || Math.abs(a[5]) > PW * 0.06) return null;
        if (Math.max(...d.map((z, k) => Math.abs(z) * (full && k % 3 < 2 ? PW / 3 : 1))) < 0.02) break;
      }
    }
    // the biggest shift anywhere on the board
    const q = PW * 0.35, mv = Math.max(...[[-q, -q], [q, -q], [-q, q], [q, q]].map(([X, Y]) => Math.hypot(a[0]*X + a[1]*Y + a[2], a[3]*X + a[4]*Y + a[5])));
    if (mv > PW * 0.09) return null;
    // as a map of picture positions: new (x, y) -> old (x, y)
    return {m:[1 + a[0], a[1], a[2] - a[0]*cx - a[1]*cy, a[3], 1 + a[4], a[5] - a[3]*cx - a[4]*cy], move:mv};
  }
  // how badly two pictures fit along the board's lines
  function misfit(g, r) {
    const off = (g.mean || 0) - (r.mean || 0); let t = 0, n = 0;
    for (let i = 0; i < N; i += 2) if (mask[i] && g.edge[i] > 12) { t += Math.min(25, Math.abs(g[i] - off - r[i])); n++; }
    return n ? t / n : 0;
  }
  function warp(f, m) {
    const one = a => {
      const o = new Float32Array(N);
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const u = Math.min(PW - 1.001, Math.max(0, m[0]*x + m[1]*y + m[2])), v = Math.min(PH - 1.001, Math.max(0, m[3]*x + m[4]*y + m[5]));
        const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, i = y0 * PW + x0;
        o[y*PW + x] = (a[i] * (1 - fx) + a[i+1] * fx) * (1 - fy) + (a[i+PW] * (1 - fx) + a[i+PW+1] * fx) * fy;
      }
      return o;
    };
    const o = one(f); o.c = one(f.c); o.m = one(f.m); o.edge = one(f.edge); o.cedge = one(f.cedge); o.medge = one(f.medge);
    o.mean = f.mean; o.cmean = f.cmean; o.mmean = f.mmean;
    return o;
  }
  const comp = (p, q) => [p[0]*q[0] + p[1]*q[3], p[0]*q[1] + p[1]*q[4], p[0]*q[2] + p[1]*q[5] + p[2], p[3]*q[0] + p[4]*q[3], p[3]*q[1] + p[4]*q[4], p[3]*q[2] + p[4]*q[5] + p[5]];
  const inv = m => { const d = m[0]*m[4] - m[1]*m[3]; return [m[4]/d, -m[1]/d, (m[1]*m[5] - m[2]*m[4])/d, -m[3]/d, m[0]/d, (m[2]*m[3] - m[0]*m[5])/d]; };
  // the camera was nudged: carry everything that is remembered over to the new view
  function shift(m) {
    ref = warp(ref, m); hiRefA = comp(hiRefA || ID, m);
    empty = empty ? warp(empty, m) : null;
    const back = inv(m), moved = new Map(), mv = px => moved.get(px) || (moved.set(px, move(px)), moved.get(px)), move = px => px.map(j => { const x = j % PW, y = (j / PW) | 0, u = Math.round(back[0]*x + back[1]*y + back[2]), v = Math.round(back[3]*x + back[4]*y + back[5]); return u >= 0 && v >= 0 && u < PW && v < PH ? v * PW + u : j; });
    onBoardDarts = onBoardDarts.map(mv);
    if (hiEmpty) hiEmptyA = comp(hiEmptyA || ID, m);
    const pt = q => [back[0]*q[0] + back[1]*q[1] + back[2], back[3]*q[0] + back[4]*q[1] + back[5]];
    if (known) known = known.map(pt);
    for (const h of hidden) { h.px = mv(h.px); h.tip = pt(h.tip); h.near = pt(h.near); h.far = pt(h.far); h.last = null; if (h.with) h.with = h.with.map(mv); }
    if (opt.onMove) opt.onMove((x, y) => { const X = x * PW - .5, Y = y * PH - .5; return [(back[0]*X + back[1]*Y + back[2] + .5) / PW, (back[3]*X + back[4]*Y + back[5] + .5) / PH]; });
  }

  /* ---- the close look: a small network finds where the point goes into the board ----
     It gets the place before and after the dart, flattened to the board (1 px = 1 mm) and
     turned along the dart, and learned from simulated darts to use the steel point as well
     as the shadows that meet it. */
  function closeLook(tip, u) {
    const net = opt.net && opt.net(), H = opt.H(), Hb = opt.Hinv && opt.Hinv();
    if (!net || !H || !Hb || !hiRef || !hiCur) return null;
    const P0 = (x, y) => ap(H, (x + .5) / PW, (y + .5) / PH);
    let O = P0(tip[0], tip[1]);
    const Q = P0(tip[0] - u[0] * 12, tip[1] - u[1] * 12), n = Math.hypot(O[0] - Q[0], O[1] - Q[1]);
    if (!(n > 0.5)) return null;
    const ax = [(O[0] - Q[0]) / n, (O[1] - Q[1]) / n], ay = [-ax[1], ax[0]], A = hiRefA || ID;
    const look = O => {
      const inp = new Float32Array(6 * 80 * 40);
      [[hiCur, ID, 0], [hiRef, A, 3]].forEach(([cv, m, ch]) => {
        const w = cv.width, h = cv.height, k = w / PW, pos = (gx, gy) => {
          const [ix, iy] = ap(Hb, O[0] + ax[0]*gx + ay[0]*gy, O[1] + ax[1]*gx + ay[1]*gy), X = ix * PW - .5, Y = iy * PH - .5;
          return [(m[0]*X + m[1]*Y + m[2] + .5) * k - .5, (m[3]*X + m[4]*Y + m[5] + .5) * k - .5];
        };
        const cs = [pos(-41, -21), pos(41, -21), pos(-41, 21), pos(41, 21)], lim = (v, hi) => Math.max(0, Math.min(hi, v));
        const x0 = lim(Math.floor(Math.min(...cs.map(c => c[0]))) - 1, w - 2), y0 = lim(Math.floor(Math.min(...cs.map(c => c[1]))) - 1, h - 2);
        const x1 = lim(Math.ceil(Math.max(...cs.map(c => c[0]))) + 2, w), y1 = lim(Math.ceil(Math.max(...cs.map(c => c[1]))) + 2, h), W = Math.max(2, x1 - x0), Hh = Math.max(2, y1 - y0);
        const d = cv.getContext('2d').getImageData(x0, y0, W, Hh).data, SS = k > 1.3 ? [-.25, .25] : [0];
        for (let gy = 0; gy < 40; gy++) for (let gx = 0; gx < 80; gx++) for (const sy of SS) for (const sx of SS) {
          const p = pos(gx - 39.5 + sx, gy - 19.5 + sy), px = lim(p[0] - x0, W - 1.001), py = lim(p[1] - y0, Hh - 1.001), xi = px | 0, yi = py | 0, fx = px - xi, fy = py - yi, j = (yi * W + xi) * 4;
          for (let c = 0; c < 3; c++) inp[(ch + c) * 3200 + gy * 80 + gx] += ((d[j+c] * (1 - fx) + d[j+4+c] * fx) * (1 - fy) + (d[j+W*4+c] * (1 - fx) + d[j+W*4+4+c] * fx) * fy) / (255 * SS.length * SS.length);
        }
      });
      if (globalThis.__patch) globalThis.__patch.push(Array.from(inp, v => Math.round(v * 255)));
      return net(inp);
    };
    let q = look(O);
    if (!q) return null;
    // a second look with the point in the middle
    const go = q => [O[0] + ax[0]*q[0] + ay[0]*q[1], O[1] + ax[1]*q[0] + ay[1]*q[1]];
    if (Math.hypot(q[0], q[1]) > 6) { O = go(q); const q2 = look(O); if (q2 && q2[2] > q[2] * 0.6) q = q2; else { q = [0, 0, q[2]]; } }
    const B = go(q), I = ap(Hb, B[0], B[1]);
    return {tip:[I[0] * PW - .5, I[1] * PH - .5], conf:q[2]};
  }
  const tmp = new Uint8Array(1);
  let cbin = tmp;
  // changed pixels between two frames; edges need a bigger change, and lone thin specks don't count
  function count(a, b, out, solid) {
    const T = opt.thr(), off = (a.mean || 0) - (b.mean || 0), eb = b.edge;
    const ac = a.c, bc = b.c, offc = (a.cmean || 0) - (b.cmean || 0), ceb = b.cedge, TC = T * 0.8;
    if (cbin.length !== N) cbin = new Uint8Array(N);
    const m = out || cbin;
    m.fill(0);
    let c = 0;
    for (let i = 0; i < N; i++) if (mask[i]) {
      const d = a[i] - b[i] - off, t = T + 0.7 * (eb ? eb[i] : 0);
      let hit = d > t || d < -t;
      if (!hit && ac && bc) { const dc = ac[i] - bc[i] - offc, tc = TC + 0.7 * ceb[i]; hit = dc > tc || dc < -tc; }
      if (hit) { m[i] = 1; c++; }
    }
    if (!solid) return c;
    // keep only pixels that sit inside a changed patch (3 of 4 neighbours changed too)
    c = 0;
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y*PW + x;
      if (m[i] && m[i-1] + m[i+1] + m[i-PW] + m[i+PW] >= 3) c++;
    }
    return c;
  }
  // a dart's shadow: the same board colour, only somewhat darker. A steel point greys the
  // colour out and a barrel is much darker, so neither looks like this. (On black there is
  // no telling, but a shadow is not seen there either.)
  function isShadow(g, r, i) {
    // too dark or too grey there: nothing to tell steel from shadow by
    if (r[i] < 70 || Math.abs(r.c[i]) + Math.abs(r.m[i]) < 30) return false;
    const k = (g[i] - (g.mean - r.mean)) / r[i];
    if (k < 0.68 || k > 1.08) return false;
    const dc = g.c[i] - k * r.c[i], dm = g.m[i] - k * r.m[i], tc = 10 + 0.15 * r.cedge[i], tm = 9 + 0.15 * r.medge[i];
    if (k < 1 && Math.abs(dc) < tc && Math.abs(dm) < tm) return true;
    // on cream with more than one lamp the shadow of one is tinted warm by the other
    return r[i] > 140 && r.c[i] > 34 && dc > -tc && dc < 70 && dm > -16 && dm < 24;
  }
  const middle = px => { let x = 0, y = 0; for (const j of px) { x += j % PW; y += (j / PW) | 0; } return [x / px.length, y / px.length]; };
  function aimsAt(c, main) {
    const p = middle(c), q = middle(main), tf = opt.tail && opt.tail(), d = tf && tf((p[0] + .5) / PW, (p[1] + .5) / PH);
    if (!d) return false;
    const vx = q[0] - p[0], vy = q[1] - p[1], n = Math.hypot(vx, vy), mm = n / (d[2] * PW);
    if (!(mm > 30 && mm < 160) || (vx * d[0] + vy * d[1]) / n < 0.85) return false;
    // spread of the piece along that line and across it
    let al = 0, ac = 0;
    for (const j of c) { const x = j % PW - p[0], y = ((j / PW) | 0) - p[1]; al += (x * vx + y * vy) ** 2; ac += (x * vy - y * vx) ** 2; }
    return al > ac * 9;
  }
  let seen = null, at = null;
  function locate(b, g, r) {
    seen = at = null;
    // leave the shadow out, unless hardly anything else is left
    let shN = 0;
    if (g && r) {
      let n = 0;
      for (let i = 0; i < N; i++) { nosh[i] = shad[i] = 0; if (b[i]) { n++; if (isShadow(g, r, i)) { shN++; shad[i] = 1; } else nosh[i] = 1; } }
      if (n - shN > n * 0.35) b = nosh; else shN = 0;
    }
    dil.fill(0);
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y*PW + x;
      if (b[i]) { dil[i] = dil[i-1] = dil[i+1] = dil[i-PW] = dil[i+PW] = dil[i-PW-1] = dil[i-PW+1] = dil[i+PW-1] = dil[i+PW+1] = 1; }
    }
    // a dart often breaks into pieces where it matches the board behind it:
    // take the biggest piece plus every piece close enough to belong to it
    lab32.fill(0);
    let id = 0;
    const st = [], comps = [], beside = [], taken = new Uint8Array(N);
    for (const px of onBoardDarts) for (const j of px) for (const o of [0, -3, 3, -3 * PW, 3 * PW]) if (j + o >= 0 && j + o < N) taken[j + o] = 1;
    for (let i = 0; i < N; i++) {
      if (!dil[i] || lab32[i]) continue;
      id++; const px = []; st.push(i); lab32[i] = id;
      while (st.length) {
        const j = st.pop(); px.push(j);
        const x = j % PW;
        const nb = [x > 0 ? j-1 : -1, x < PW-1 ? j+1 : -1, j-PW, j+PW];
        for (const k of nb) if (k >= 0 && k < N && dil[k] && !lab32[k]) { lab32[k] = id; st.push(k); }
      }
      // a dart's point is in the board: pieces that never touch it are noise on the surround
      // (or they start at another dart: the rest is hidden behind it)
      if (px.length < 6 || !(px.some(j => onBoard[j]) || (px.length > 40 && px.some(j => taken[j])))) { if (px.length > 40) beside.push(px); continue; }
      // slivers left over where a shadow crosses a wire: small, with shadow all around
      if (shN && px.length < PW * 0.25) {
        let s = 0, own = 0;
        for (const j of px) if (b[j]) own++; else if (shad[j]) s++;
        if (s > own * 0.5) continue;
      }
      comps.push(px);
    }
    if (!comps.length) return null;
    comps.sort((a, b) => b.length - a.length);
    const reach = PW * 0.1;
    const near = (a, b) => { for (let i = 0; i < a.length; i += 3) for (let k = 0; k < b.length; k += 3) { const p = a[i], q = b[k]; if (Math.abs(p % PW - q % PW) < reach && Math.abs(((p / PW) | 0) - ((q / PW) | 0)) < reach) return true; } return false; };
    const keep = [comps[0]];
    for (const c of comps.slice(1, 12)) if (keep.some(k => near(k, c))) keep.push(c);
    // a dark barrel over the black surround can't be seen: the point is a loose piece, further from
    // the flight, but it is thin and aims straight at it, the way darts lean from here
    for (const c of comps.slice(1, 12)) if (!keep.includes(c) && c.length >= 20 && aimsAt(c, comps[0])) keep.push(c);
    // a dart at the edge: its flight hangs beside the board, and what is left is too small alone
    if (keep.flat().length < 60) for (const c of beside) if (keep.some(k => near(k, c))) keep.push(c);
    const best = keep.flat();
    if (best.length < 30) return null;
    let mx = 0, my = 0;
    for (const j of best) { mx += j % PW; my += (j / PW) | 0; }
    mx /= best.length; my /= best.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const j of best) { const dx = j % PW - mx, dy = ((j / PW) | 0) - my; sxx += dx*dx; syy += dy*dy; sxy += dx*dy; }
    const th = 0.5 * Math.atan2(2*sxy, sxx - syy), ux = Math.cos(th), uy = Math.sin(th);
    let tmin = 1e9, tmax = -1e9;
    const ts = best.map(j => { const t = (j % PW - mx)*ux + (((j / PW) | 0) - my)*uy; if (t < tmin) tmin = t; if (t > tmax) tmax = t; return t; });
    const len = tmax - tmin || 1;
    const endPt = lo => {
      let sx = 0, sy = 0, c = 0;
      best.forEach((j, k) => { if (lo ? ts[k] <= tmin + Math.max(2, len*.04) : ts[k] >= tmax - Math.max(2, len*.04)) { sx += j % PW; sy += (j / PW) | 0; c++; } });
      return [sx / c, sy / c];
    };
    const A = endPt(true), B = endPt(false);
    let nA = 0, nB = 0;
    ts.forEach(t => { if (t <= tmin + len*.25) nA++; if (t >= tmax - len*.25) nB++; });
    let tip;
    switch (opt.tip()) {
      case 'low': tip = A[1] > B[1] ? A : B; break;
      case 'high': tip = A[1] < B[1] ? A : B; break;
      case 'left': tip = A[0] < B[0] ? A : B; break;
      case 'right': tip = A[0] > B[0] ? A : B; break;
      default: {
        // the flight stands off the board towards the camera: the camera pose says in which
        // direction that shows up in the picture, so the other end is the point
        const tl = opt.tail && opt.tail();
        if (tl) {
          const sc = (P, Q) => {
            const p = [(P[0] + .5) / PW, (P[1] + .5) / PH], d = tl(p[0], p[1]);
            if (!d) return 0;
            const vx = (Q[0] - P[0]) / PW, vy = (Q[1] - P[1]) / PH, n = Math.hypot(vx, vy) || 1;
            return (vx * d[0] + vy * d[1]) / n;
          };
          const sA = sc(A, B), sB = sc(B, A);
          if (Math.max(sA, sB) > 0.3) { tip = sA >= sB ? A : B; break; }
        }
        tip = nA <= nB ? A : B;   // fallback: the thin end is the point
      }
    }
    // the steel point is thin and faint (silver on cream): follow the dart's line past the
    // detected end with a lower threshold, up to about a quarter of the dart's length
    if (g && r) {
      const atA = tip === A, other = atA ? B : A, L = Math.hypot(tip[0] - other[0], tip[1] - other[1]) || 1;
      // the wide flight pulls a whole-dart fit off the shaft: take the direction from the half next to the point
      let ux2 = (tip[0] - other[0]) / L, uy2 = (tip[1] - other[1]) / L;
      {
        let n = 0, ax = 0, ay = 0, qxx = 0, qyy = 0, qxy = 0;
        best.forEach((j, k) => { if (atA ? ts[k] <= tmin + len * 0.5 : ts[k] >= tmax - len * 0.5) { const x = j % PW, y = (j / PW) | 0; n++; ax += x; ay += y; qxx += x*x; qyy += y*y; qxy += x*y; } });
        if (n > 15) {
          ax /= n; ay /= n; qxx = qxx / n - ax*ax; qyy = qyy / n - ay*ay; qxy = qxy / n - ax*ay;
          const t2 = 0.5 * Math.atan2(2*qxy, qxx - qyy);
          let vx = Math.cos(t2), vy = Math.sin(t2);
          if (vx * ux2 + vy * uy2 < 0) { vx = -vx; vy = -vy; }
          if (vx * ux2 + vy * uy2 > Math.cos(15 * Math.PI / 180)) { ux2 = vx; uy2 = vy; }
        }
      }
      const T2 = opt.thr() * 0.45, off = (g.mean || 0) - (r.mean || 0);
      // how far to look: a quarter of what was found, or the length of a point as the camera
      // pose says it shows up here (only part of a dart may have been found)
      let reach = L * 0.25;
      { const tf = opt.tail && opt.tail(), d = tf && tf((tip[0] + .5) / PW, (tip[1] + .5) / PH); if (d) reach = Math.max(reach, Math.min(PW * 0.12, 32 * d[2] * PW)); }
      // gaps are allowed: the point crosses wires and ring edges, where the threshold is higher
      let last = 0, miss = 0, lat = 0, lastLat = 0;
      for (let k = 1; k <= reach && miss <= Math.max(4, L * 0.06); k++) {
        let hs = 0, hn = 0;
        for (const s of [-2, -1, 0, 1, 2]) {
          const ls = lat + s, x = Math.round(tip[0] + ux2 * k - uy2 * ls), y = Math.round(tip[1] + uy2 * k + ux2 * ls);
          if (x < 1 || y < 1 || x >= PW - 1 || y >= PH - 1) continue;
          const i = y * PW + x;
          if (isShadow(g, r, i)) continue;
          const d = g[i] - r[i] - off, dc = g.c[i] - r.c[i] - (g.cmean - r.cmean), dm = g.m[i] - r.m[i] - (g.mmean - r.mmean);
          if (d > T2 + 0.4 * r.edge[i] || d < -T2 - 0.4 * r.edge[i] || Math.abs(dc) > T2 * 0.8 + 0.4 * r.cedge[i] || Math.abs(dm) > T2 * 0.7 + 0.4 * r.medge[i]) { hs += ls; hn++; }
        }
        // follow the point sideways a little, but never far from the line
        if (hn) { last = k; miss = 0; lastLat = hs / hn; lat = Math.max(-2, Math.min(2, lat * 0.5 + lastLat * 0.5)); } else miss++;
      }
      const near = tip; at = {near, u:[ux2, uy2], far:other};
      tip = [tip[0] + ux2 * last - uy2 * lastLat, tip[1] + uy2 * last + ux2 * lastLat];
      seen = closeLook(near, [ux2, uy2]);
      if (seen) { const t = seen.tip, al = (t[0] - near[0]) * ux2 + (t[1] - near[1]) * uy2; if (al > -L * 0.35 && al < reach * 1.5 + 6) tip = t; }
    }
    // a point at the very edge of the picture is the camera settling, not a dart
    if (tip[0] < PW * 0.03 || tip[1] < PH * 0.03 || tip[0] > PW * 0.97 || tip[1] > PH * 0.97) return null;
    const ti = Math.round(tip[1]) * PW + Math.round(tip[0]);
    // does it look like a dart? Long and thin, and leaning the way darts lean from here
    let wide = 0; for (const j of best) wide += (((j % PW) - mx) * uy - (((j / PW) | 0) - my) * ux) ** 2;
    wide = Math.sqrt(wide / best.length);
    let dartish = len > wide * 4;
    { const tf = opt.tail && opt.tail(), d = tf && tf((tip[0] + .5) / PW, (tip[1] + .5) / PH);
      if (d && d[2] * PW * 110 > 25) {
        const o = Math.hypot(A[0] - tip[0], A[1] - tip[1]) > Math.hypot(B[0] - tip[0], B[1] - tip[1]) ? A : B, vx = o[0] - tip[0], vy = o[1] - tip[1], n = Math.hypot(vx, vy) || 1;
        dartish = (n > d[2] * PW * 20 && (vx * d[0] + vy * d[1]) / n > 0.3) || (!!seen && (seen.conf > 0.88 && len > wide * 4 || seen.conf > 0.75 && len > wide * 6));   // (a very thin one may lean oddly)
      } }
    if (!dartish) { lastBlob = null; return null; }
    lastBlob = {A, B, n:best.length, px:Int32Array.from(best), on:!!onBoard[ti]};
    return [(tip[0] + .5) / PW, (tip[1] + .5) / PH];
  }

  /* ---- a dart behind another ----
     The point is always the part furthest back, so if an earlier dart is in front of the
     place where this one goes in, the point can't be seen. Then the best guess comes from how
     long this player's darts look from here, kept inside the stretch that is covered. The
     dart is remembered, and looked at again as soon as the ones in front are pulled. */
  const inMask = q => { const x = Math.round(q[0]), y = Math.round(q[1]); return x >= 0 && y >= 0 && x < PW && y < PH && !!mask[y * PW + x]; };
  const perMm = q => { const tf = opt.tail && opt.tail(), d = tf && tf((q[0] + .5) / PW, (q[1] + .5) / PH); return d ? d[2] * PW : 0; };
  // a flight is solid, also where it has the colour of the board behind it: fill the outline
  // of the outer third of a dart (the end that points the way flights point from here)
  function fillFlight(px, occ) {
    const tf = opt.tail && opt.tail(), c = [0, 0]; for (const j of px) { c[0] += j % PW / px.length; c[1] += ((j / PW) | 0) / px.length; }
    const d = tf && tf((c[0] + .5) / PW, (c[1] + .5) / PH); if (!d) return;
    const t = j => (j % PW) * d[0] + ((j / PW) | 0) * d[1]; let hi = -1e9; for (const j of px) hi = Math.max(hi, t(j));
    const P = Array.from(px).filter(j => t(j) > hi - 50 * d[2] * PW).map(j => [j % PW, (j / PW) | 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = q => { const h = []; for (const p of q) { while (h.length > 1 && (h[h.length-1][0] - h[h.length-2][0]) * (p[1] - h[h.length-2][1]) - (h[h.length-1][1] - h[h.length-2][1]) * (p[0] - h[h.length-2][0]) <= 0) h.pop(); h.push(p); } return h; };
    const lo = half(P), up = half(P.reverse());
    const at = (h, x) => { for (let i = 1; i < h.length; i++) { const a = h[i-1], b = h[i]; if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return null; };
    if (lo.length < 2) return;
    for (let x = lo[0][0]; x <= lo[lo.length-1][0]; x++) { const a = at(lo, x), b = at(up, x); if (a === null || b === null) continue; for (let y = Math.round(Math.min(a, b)); y <= Math.max(a, b); y++) occ[y*PW + x] = 1; }
  }
  // the flight may hang beside the board as a loose piece: follow the dart's line to its end
  function flightEnd(near, u, far) {
    const mm = perMm(near), f0 = (near[0] - far[0]) * u[0] + (near[1] - far[1]) * u[1], max = 200 * mm, n = new Int32Array(Math.ceil(max) + 2);
    if (!(mm > 0) || !lastBin) return far;
    const x0 = Math.min(near[0], near[0] - u[0] * max) - 14, x1 = Math.max(near[0], near[0] - u[0] * max) + 14, y0 = Math.min(near[1], near[1] - u[1] * max) - 14, y1 = Math.max(near[1], near[1] - u[1] * max) + 14;
    for (let y = Math.max(0, y0 | 0); y < Math.min(PH, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(PW, x1); x++) if (lastBin[y*PW + x]) {
      const dx = near[0] - x, dy = near[1] - y, a = dx * u[0] + dy * u[1], l = Math.abs(dx * u[1] - dy * u[0]);
      if (a >= 0 && a < max && l < 6 + a * 0.07) n[a | 0]++;
    }
    let end = f0, gap = 0;
    for (let a = Math.max(0, f0 | 0); a < max && gap < 45 * mm; a++) if (n[a] > 1) { end = a; gap = 0; } else gap++;
    return end > f0 + 3 ? [near[0] - u[0] * end, near[1] - u[1] * end] : far;
  }
  function behind(t) {
    if (!at || !lastBlob) return null;
    const {near, u} = at, far = flightEnd(at.near, at.u, at.far), tip = [t[0] * PW - .5, t[1] * PH - .5], mm = perMm(tip);
    if (!(mm > 0)) return null;
    const cut = [-4, 0, 4].some(k => !inMask([far[0] - u[0] * 4 + u[1] * k, far[1] - u[1] * 4 - u[0] * k])), full = Math.hypot(tip[0] - far[0], tip[1] - far[1]) / mm;
    const occ = new Uint8Array(N);
    for (const px of onBoardDarts) { for (const j of px) occ[j] = 1; fillFlight(px, occ); }
    const covered = k => { let c = 0; for (const s of [-1, 0, 1]) { const x = Math.round(near[0] + u[0]*k - u[1]*s), y = Math.round(near[1] + u[1]*k + u[0]*s); if (x >= 0 && y >= 0 && x < PW && y < PH && occ[y*PW + x]) c++; } return c > 1; };
    let k0 = null, k1 = 0;
    for (let k = -5; k < 75 * mm; k++) if (covered(k)) { if (k0 === null) k0 = k; k1 = k; } else if (k0 === null ? k > 6 : k > k1 + Math.max(3, 14 * mm)) break;   // (a flight has holes where it matches the board)
    const own = Math.round(tip[1]) * PW + Math.round(tip[0]);
    // the network sees the point itself, out in the open
    const open = seen && seen.conf > 0.85 && !occ[own];
    if (k0 === null || k1 - k0 < 5 || open) {
      if (!cut && !onBoardDarts.length && full > 60 && full < 190) { lens.push(full); if (lens.length > 9) lens.shift(); }
      // in view, but others are in the board: read it again when one of those is out
      if (!onBoardDarts.length) return null;
      return {tip, near, u, far, len:Math.max(0, (tip[0] - near[0]) * u[0] + (tip[1] - near[1]) * u[1]) + 40 * mm, px:lastBlob.px, last:null, conf:seen ? seen.conf : 0, with:onBoardDarts.slice()};
    }
    let k = (Math.max(0, k0) + Math.min(k1, k0 + 50 * mm)) / 2;
    if (!cut) {
      const L = lens.length ? lens.slice().sort((a, b) => a - b)[lens.length >> 1] : 145;
      k = L * mm - ((near[0] - far[0]) * u[0] + (near[1] - far[1]) * u[1]);
    }
    k = Math.max(0, Math.min(k1, k));
    return {tip:[near[0] + u[0]*k, near[1] + u[1]*k], near, u, far, len:Math.max(k1, k) + 15 * mm, px:lastBlob.px, last:null};
  }
  // the part of a dart that only it covers: where another one lies over or behind it, the
  // picture stays changed when this one is out
  function places(list) {
    const occ = new Uint8Array(N);
    for (const o of list) for (const j of o) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = j + b*PW + a; if (i >= 0 && i < N) occ[i] = 1; }
    for (const h of hidden) if (list.includes(h.px)) for (let k = 0; k < h.len; k++) for (let l = -6; l <= 6; l++) {
      const x = Math.round(h.near[0] + h.u[0]*k - h.u[1]*l), y = Math.round(h.near[1] + h.u[1]*k + h.u[0]*l); if (x >= 0 && y >= 0 && x < PW && y < PH) occ[y*PW + x] = 1;
    }
    return occ;
  }
  function mine(px) {
    const occ = places(onBoardDarts.filter(o => o !== px)), own = px.filter(j => !occ[j]);
    return own.length > Math.max(20, px.length * 0.1) ? own : px;
  }
  const share = px => { let n = 0; for (const j of px) if (bin[j]) n++; return n / px.length; };
  // every picture while darts are coming out, hand in view or not: is a hidden one free now?
  function recheck(g) {
    if (!hidden.length) return;
    if (opt.boardEmpty() || !empty || !hiEmpty) { hidden = []; return; }
    count(g, empty, bin);
    const still = new Set(onBoardDarts.filter(px => share(mine(px)) > 0.3));
    for (const h of hidden.slice()) {
      const own = new Uint8Array(N); for (const j of h.px) own[j] = 1;
      // the part that was always in view must still be there
      let n = 0, c = 0; for (const j of h.px) { n++; if (bin[j]) c++; }
      if (c < n * 0.4) { h.last = null; continue; }
      if (h.with && h.with.every(px => still.has(px))) { h.last = null; continue; }
      const other = new Uint8Array(N);
      for (const px of still) if (px !== h.px) for (const j of px) if (!own[j]) other[j] = 1;
      // around it the board must look empty: no flight in front, no hand
      const back = (h.near[0] - h.far[0]) * h.u[0] + (h.near[1] - h.far[1]) * h.u[1], b = new Uint8Array(N);
      let zone = 0, dirt = 0, cover = 0;
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const dx = x - h.near[0], dy = y - h.near[1], a = dx * h.u[0] + dy * h.u[1], l = Math.abs(dx * h.u[1] - dy * h.u[0]), i = y*PW + x;
        if (a < -back - 8 || a > h.len || l > 26) continue;
        if (a > -6 && l < 7 && other[i]) cover++;
        if (own[i] || (l < 8 && !other[i])) { if (bin[i]) b[i] = 1; continue; }
        if (a < -back * 0.75 || other[i] || !mask[i]) continue;
        zone++; if (bin[i]) dirt++;
      }
      // (once all is still, the rest of its own flight may show there)
      if (cover > 6 || !zone || dirt > zone * (stable > STABLE ? 0.15 : 0.06)) { h.last = null; continue; }
      const keep = [lastBlob, hiRef, hiRefA, hiCur];
      hiCur = hiGrab(); hiRef = hiEmpty; hiRefA = hiEmptyA;
      const t = locate(b, g, empty), conf = seen ? seen.conf : 0;
      [lastBlob, hiRef, hiRefA, hiCur] = keep;
      if (!t || conf < 0.4) { h.last = null; continue; }
      const q = [t[0] * PW, t[1] * PH], a = (q[0] - h.near[0]) * h.u[0] + (q[1] - h.near[1]) * h.u[1], l = Math.abs((q[0] - h.near[0]) * h.u[1] - (q[1] - h.near[1]) * h.u[0]);
      // a little beside where it was expected (that is a guess from the part in view): only when it is
      // seen clearly in the same place three times
      const off = a > h.len || l > 10;
      if (a < -12 || a > h.len + 18 || l > 16 || (off && conf < 0.85)) { h.last = null; continue; }
      if (off) { h.n = h.last && Math.hypot(h.last[0] - q[0], h.last[1] - q[1]) < 3 ? h.n + 1 : 1; if (h.n < 3) { h.last = q; continue; } }
      // sure at once, or twice the same (one that was hard to see before: at least as sure as then)
      if ((conf > 0.9 && !h.with) || ((!h.with || conf > (h.conf < 0.7 ? Math.max(0.6, h.conf) : 0.9)) && h.last && Math.hypot(h.last[0] - q[0], h.last[1] - q[1]) < 3)) {
        hidden.splice(hidden.indexOf(h), 1);
        // all of it is in view now
        for (const j of h.px) b[j] = 1;
        const all = Int32Array.from(b.keys()).filter(i => b[i]), swap = a => a.map(px => px === h.px ? all : px);
        onBoardDarts = swap(onBoardDarts); for (const o of hidden) if (o.with) o.with = swap(o.with);
        // (seen as well before, and in the same place: the score stays, also right at a wire)
        if (!h.with || h.conf < 0.7 || Math.hypot(h.tip[0] - q[0], h.tip[1] - q[1]) > 2) opt.onFix([(h.tip[0] + .5) / PW, (h.tip[1] + .5) / PH], t, !!h.with);
      } else h.last = q;
    }
  }
  function step(src, crop) {
    if (!pc || !maskN) return;
    const g = grab(src, crop);
    src0 = src; crop0 = crop;
    // the first reference waits for a steady picture: right after the screen changes the
    // camera may still be adjusting, or someone may still be in front of the board
    if (!ref) {
      if (prev && count(g, prev, null, true) <= Math.max(MINPX, maskN * 0.002)) warm++; else warm = 0;
      prev = g;
      if (warm >= warmNeed) { setRef(g); empty = g; known = clean || !opt.tips || opt.boardEmpty() ? null : opt.tips().map(q => [q[0] * PW - .5, q[1] * PH - .5]); stable = 0; opt.status('Watching', 'ok'); }
      return;
    }
    const mv = count(g, prev, null, true);
    prev = g; dartAge++;
    if (hidden.length && movedSince) recheck(g);
    if (mv > Math.max(MINPX, maskN * 0.002)) { stable = 0; if (dartAge > 3) lastDart = null; before = null; movedSince = true; opt.status('Movement…'); return; }
    stable++;
    if (stable === STABLE) evaluate(g);
    // like a referee: look again a moment later. If the place looks as it did before the
    // "dart", there is none (a shadow, a shake, or it fell out)
    else if (stable === STABLE + 6 && before) {
      const {was, px} = before, off = (g.mean || 0) - (was.mean || 0), T = opt.thr() * 0.7; before = null;
      let n = 0, c = 0;
      for (const j of px) if (mask[j]) { n++; if (Math.abs(g[j] - was[j] - off) > T || Math.abs(g.c[j] - was.c[j] - g.cmean + was.cmean) > T * 0.8) c++; }
      if (n && c < n * 0.2) { const px0 = onBoardDarts.pop(); hidden = hidden.filter(h => h.src !== px0); lastDart = null; setRef(g); if (opt.onGone) opt.onGone(); }
    }
    // still blocked after ~1.5 s of no movement: that is the scene now (or the start
    // picture had a hand in it), so take it as the new reference
    else if (blocked && stable === STABLE + 16) {
      blocked = false; setRef(g);
      if (opt.boardEmpty()) empty = g;
      opt.status('Watching', 'ok');
    }
    // a thin dart can land without enough change to count as movement: look again now and then
    // (once it is still: caught flying, it would count again where it lands)
    else if (stable > STABLE && (stable % 8 === 0 || again) && !blocked) {
      const n = count(g, ref, null, true); again = n >= MINPX * 1.5 && mv > n * 0.3;
      if (!again) evaluate(g, true);
    }
    else if (stable > STABLE && stable % 20 === 1) drift(g);
  }
  // (some of) the darts that were counted are out, but one that was never seen can still be there, behind them
  function another(g, rest = []) {
    if (!opt.more || !opt.more() || !empty || !hiEmpty) return false;
    const b = new Uint8Array(N);
    count(g, empty, b, true);
    const occ = places(rest); let n = 0; for (let i = 0; i < N; i++) if (occ[i]) b[i] = 0; else n += b[i];
    if (n < MINPX) return false;
    const keep = [lastBlob, hiRef, hiRefA, hiCur];
    hiCur = hiGrab(); hiRef = hiEmpty; hiRefA = hiEmptyA;
    const t = locate(b, g, empty), px = lastBlob && lastBlob.px, sure = t && px && seen && seen.conf > 0.9;
    [lastBlob, hiRef, hiRefA, hiCur] = keep;
    const q = sure && [t[0] * PW, t[1] * PH], was = found; found = q || null;
    if (!q) return false;
    if (!was || Math.hypot(was[0] - q[0], was[1] - q[1]) > 3) return true;   // look once more before it counts
    found = null; setRef(g); onBoardDarts = [...rest, px]; hidden = hidden.filter(h => rest.includes(h.px)); before = null; lastDart = null; movedSince = false;
    opt.onDart(t[0], t[1], false);
    return true;
  }
  /* ---- started again in the middle of a turn ----
     (the connection to the phone, a call, the phone turned.) There is no picture of the empty board
     then, but the turn says where its darts are: one of those that disappears is not a new dart. */
  function isOut(q, more) {
    const tf = opt.tail && opt.tail(), d = tf && tf((q[0] + .5) / PW, (q[1] + .5) / PH); if (!d) return false;
    const mm = d[2] * PW; let n = 0, c = 0;
    for (let k = 4; k < 32; k += 2) { n++; const w = 2 + k * mm * 0.3; for (let s = -w; s <= w; s++) { const x = Math.round(q[0] + d[0]*k*mm - d[1]*s), y = Math.round(q[1] + d[1]*k*mm + d[0]*s); if (x >= 0 && y >= 0 && x < PW && y < PH && bin[y*PW + x]) { c++; break; } } }
    if (c < 2 || more) return c > 1;
    // where a point was, and where one is now: [how sure, mm from the known place]
    const u = [-d[0], -d[1]], keep = [hiCur, hiRef, hiRefA], look = () => { const r = closeLook(q, u); return r ? [r.conf, Math.hypot(r.tip[0] - q[0], r.tip[1] - q[1]) / mm] : [0, 99]; };
    const came = look(); [hiCur, hiRef, hiRefA] = [hiRef, hiCur, ID];
    const went = look(); [hiCur, hiRef, hiRefA] = keep;
    // (a dark dart on black changes little, then its point has to be seen; a new dart close by has its own point)
    return c < n * 0.5 ? went[0] > 0.85 && went[1] < 3 : !(came[0] > 0.8 && came[1] > 6 && went[1] > 4);
  }
  function pulled(g, clear) {
    if (known && known.length) { onBoardDarts = []; hidden = []; before = null; setRef(g); opt.status('Dart pulled', 'ok'); return; }
    if (!clear && another(g)) return;
    found = null;
    // the hand may still be in this picture: remember what the empty board looked like before
    emptyWas = count(g, empty, null, true) > maskN * 0.01 ? {g:empty, hi:hiEmpty, A:hiEmptyA} : null;
    if (known) emptyWas = known = null;     // (that picture had the darts in it)
    setRef(g); empty = g; onBoardDarts = []; hidden = []; before = null;
    opt.status('Darts pulled', 'ok'); opt.onTakeout();
  }
  // most of what changed now matches the empty board again
  // (only where the last picture really differed from the empty board: a new thin dart
  // is a small change too, but there the last picture was the empty board already)
  function looksEmpty(g, part = 0.7) {
    if (!empty || empty === ref) return false;
    const T = opt.thr(), off = (g.mean || 0) - (empty.mean || 0), offR = (ref.mean || 0) - (empty.mean || 0);
    let all = 0, n = 0, same = 0;
    for (let i = 0; i < N; i++) if (bin[i]) {
      all++;
      if (Math.abs(ref[i] - empty[i] - offR) < T + 0.7 * empty.edge[i]) continue;
      n++; if (Math.abs(g[i] - empty[i] - off) < T + 0.7 * empty.edge[i]) same++;
    }
    return n > MINPX && n > all * 0.5 && same > n * part;
  }
  function evaluate(g, recheck) {
    blocked = false;
    let dRef = count(g, ref, bin), solid = count(g, ref, null, true);
    // the camera shook or was nudged: line the pictures up, so only real changes are left
    if (!recheck || solid >= MINPX) {
      const a = align(g, ref);
      if (a && a.move > 0.3) {
        const w = warp(ref, a.m);
        if (misfit(g, w) < misfit(g, ref) * (a.move > 3 ? 0.6 : 0.9)) {
          const s0 = solid;
          shift(a.m);
          dRef = count(g, ref, bin); solid = count(g, ref, null, true);
          if (s0 >= MINPX / 2 && solid < MINPX * 1.5 && solid < s0 * 0.6) { lastBin = bin.slice(); setRef(g); if (opt.boardEmpty()) empty = g; opt.status('Camera settled', 'ok'); return; }
        }
      }
    }
    // the hand that pulled the darts is gone and the board looks like before again: compare with
    // that from now on (a dart that came in at the same moment is still seen as a new one)
    if (emptyWas) {
      const w = emptyWas;
      if (!opt.boardEmpty()) emptyWas = null;
      else if (solid >= MINPX && count(g, w.g, null, true) < 0.4 * count(g, empty, null, true)) {
        emptyWas = null; empty = w.g; setRef(w.g, w.hi || hiGrab()); if (w.hi) hiRefA = w.A;
        return evaluate(g, recheck);
      }
    }
    lastBin = bin.slice();
    if (solid < (recheck ? MINPX * 1.5 : MINPX / 2)) { if (!recheck) opt.status('Watching', 'ok'); return; }
    // darts pulled: the board looks empty again, and most of what was there is gone
    // (a lone thin dart is a small change from the empty board too)
    if (opt.boardEmpty()) onBoardDarts = [];
    const left = opt.boardEmpty() ? 0 : count(g, empty, null, true);
    if (!opt.boardEmpty() && left < Math.max(MINPX * 2, maskN * 0.001) && left < 0.4 * count(ref, empty, null, true)) return pulled(g, true);
    blocked = dRef > maskN * 0.12;
    if (known && known.length && !blocked) {
      hiCur = hiGrab();
      // (one is out for certain: for the others a weaker sign will do)
      let rest = known.filter(q => !isOut(q)); if (rest.length < known.length) rest = rest.filter(q => !isOut(q, true));
      if (rest.length < known.length) {
        if (dRef > maskN * 0.04) return;       // a hand is still there
        known = rest; onBoardDarts = onBoardDarts.filter(px => { let c = 0; for (const j of px) if (bin[j]) c++; return c <= px.length * 0.3; });
        if (!known.length && !onBoardDarts.length) return pulled(g, true);
        setRef(g); opt.status('Dart pulled', 'ok'); return;
      }
    }
    // darts pulled, judged by the darts themselves: where each one was, the picture has changed
    // back (this works even when the empty-board picture is out of date, e.g. the camera moved)
    // (only darts in the board count, and a hand must have come by since the last one)
    // (and the change is mostly where those darts were: a new dart changes a fresh place)
    if (!blocked && movedSince && !opt.boardEmpty() && onBoardDarts.length && onBoardDarts.every(px => {
      let c = 0; for (const j of px) if (bin[j]) c++;
      return c > px.length * 0.35;
    })) {
      const foot = new Uint8Array(N);
      for (const px of onBoardDarts) for (const j of px) {
        const x = j % PW, y = (j / PW) | 0;
        for (let yy = Math.max(0, y - 3); yy <= Math.min(PH - 1, y + 3); yy++) for (let xx = Math.max(0, x - 3); xx <= Math.min(PW - 1, x + 3); xx++) foot[yy * PW + xx] = 1;
      }
      let all = 0, inF = 0;
      for (let i = 0; i < N; i++) if (bin[i]) { all++; if (foot[i]) inF++; }
      let fp = 0; for (const px of onBoardDarts) fp += px.length;
      if (inF > all * 0.6 || (all < fp * 3 && looksEmpty(g, 0.6))) return pulled(g);
    }
    // only some of them are out: the others stay as they are
    if (!blocked && movedSince && !opt.boardEmpty() && onBoardDarts.length) {
      const T = opt.thr(), off = (g.mean || 0) - (empty.mean || 0), like = j => Math.abs(g[j] - empty[j] - off) < T + 0.7 * empty.edge[j];
      const out = onBoardDarts.filter(px => { const q = mine(px); return share(q) > 0.3 && q.filter(like).length > q.length * 0.8; });
      if (out.length === onBoardDarts.length) return pulled(g);
      if (out.length) {
        let all = 0, ok = 0; for (let i = 0; i < N; i++) if (bin[i]) { all++; if (like(i)) ok++; }
        if (ok > all * 0.7) {
          const rest = onBoardDarts.filter(px => !out.includes(px)); if (another(g, rest)) return;
          found = null; onBoardDarts = rest; setRef(g); opt.status('Dart pulled', 'ok'); return; }
      }
    }
    // the turn was moved on by hand while darts were still in the board, and now they are
    // pulled: the change brings back the empty board, so it is not a new dart
    if (!blocked && opt.boardEmpty() && looksEmpty(g)) { setRef(g); empty = g; opt.status('Darts pulled', 'ok'); return; }
    if (blocked) { opt.status('Something is in front of the board', 'warn'); return; }
    // change that sits mostly on the board's wires and edges is the camera shifting a
    // little (focus, a nudge), not a dart: a dart also covers flat areas
    let en = 0, hi = 0;
    for (let i = 0; i < N; i++) if (bin[i]) { en++; if (ref.edge[i] > 25) hi++; }
    // (around the double ring all is near a wire: a dart whose point is surely seen counts)
    hiCur = hiGrab();
    const t = locate(bin, g, ref);
    if (hi > en * 0.45 && !(t && seen && seen.conf > 0.88)) {
      setRef(g);
      if (opt.boardEmpty()) empty = g;
      opt.status('Camera settled', 'ok');
      return;
    }
    // a turn that is full gets no more darts: this is a hand
    if (opt.full && opt.full()) { setRef(g, hiCur); opt.status('Turn finished: pull your darts', 'warn'); return; }
    const was = ref, watch = t && behind(t), hide = watch && !watch.with ? watch : null;
    if (opt.boardEmpty() && !onBoardDarts.length) { hiEmpty = hiRef; hiEmptyA = hiRefA; }
    setRef(g, hiCur);
    // more of the same dart showing up while nothing moved (its shaft or flight, a shadow):
    // a new dart flies in, and it isn't hidden along the last one's line. In the first second it
    // can be a lot: a dart seen while it still quivers looks different once it is at rest
    if (t && lastDart && lastBlob) {
      const [a, b, pn] = lastDart, ux = b[0] - a[0], uy = b[1] - a[1], n = Math.hypot(ux, uy) || 1;
      const off = p => Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) / n;
      const along = p => ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (n * n);
      const apart = seen && seen.conf > 0.9 && Math.hypot(t[0] * PW - lastDart[3][0], t[1] * PH - lastDart[3][1]) > 10;   // surely another point
      const inside = p => along(p) > -0.35 && along(p) < 1.35;
      if (!apart && Math.max(off(lastBlob.A), off(lastBlob.B)) < 4 + n * 0.08 && inside(lastBlob.A) && inside(lastBlob.B) && lastBlob.n < pn * (dartAge <= 10 ? 1.3 : 0.6)) { opt.status('Watching', 'ok'); return; }
    }
    if (hide) { t[0] = (hide.tip[0] + .5) / PW; t[1] = (hide.tip[1] + .5) / PH; hide.src = lastBlob.px; }
    if (t) { opt.onDart(t[0], t[1], !!hide); if (watch && !opt.boardEmpty()) hidden.push(watch); lastDart = lastBlob ? [lastBlob.A, lastBlob.B, lastBlob.n, [t[0] * PW, t[1] * PH]] : null; if (lastBlob && (lastBlob.on || hide)) onBoardDarts.push(lastBlob.px); movedSince = false; dartAge = 0; before = lastBlob ? {was, px:lastBlob.px} : null; }
    else opt.status('Watching', 'ok');
  }
  function drift(g) {
    const blend = a => {
      for (let i = 0; i < N; i++) { a[i] = a[i]*0.75 + g[i]*0.25; a.c[i] = a.c[i]*0.75 + g.c[i]*0.25; a.m[i] = a.m[i]*0.75 + g.m[i]*0.25; }
      a.mean = a.mean*0.75 + g.mean*0.25; a.cmean = a.cmean*0.75 + g.cmean*0.25; a.mmean = a.mmean*0.75 + g.mmean*0.25;
    };
    if (count(g, ref) < MINPX / 2) { blend(ref); hiRef = hiGrab(); hiRefA = ID; }
    if (opt.boardEmpty() && count(g, empty) < MINPX / 2) blend(empty);
  }
  return {size, buildMask, step, reset, hi:() => hiRef, still:() => stable > STABLE, waiting:() => hidden.length > 0, debug:() => ({bin:lastBin, PW, PH, blob:lastBlob})};
}
