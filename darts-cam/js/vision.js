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
  let onBoard = null, PH = 270, N = PW * PH, pc, pctx, mask, maskN = 1, ref = null, empty = null, prev = null, bin, dil, nosh, shad, lab32, stable = 0, lastBlob = null, lastBin = null, lastDart = null, onBoardDarts = [], warm = 0, warmNeed = 8, movedSince = false;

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
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const [bx, by] = ap(H, (x + .5) / PW, (y + .5) / PH), r = Math.hypot(bx, by);
      // the picture's border is left out: rounded corners, buttons and edge noise live there
      const mg = PW * 0.025;
      if (x < mg || y < mg || x > PW - 1 - mg || y > PH - 1 - mg) continue;
      if (r < lim) { mask[y*PW + x] = 1; maskN++; }
      if (r < RAD.dout + 8) onBoard[y*PW + x] = 1;
    }
    reset();
  }
  let blocked = false;
  // quick: the camera was steady already (a re-align, or the player asked for it), so a
  // short wait is enough before taking the new reference
  function reset(quick) { blocked = false; ref = empty = prev = null; stable = 0; lastBin = null; lastBlob = null; lastDart = null; onBoardDarts = []; warm = 0; warmNeed = quick ? 2 : 8; }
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
  function locate(b, g, r) {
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
    const st = [], comps = [];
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
      if (px.length < 6 || !px.some(j => onBoard[j])) continue;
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
      tip = [tip[0] + ux2 * last - uy2 * lastLat, tip[1] + uy2 * last + ux2 * lastLat];
    }
    // a point at the very edge of the picture is the camera settling, not a dart
    if (tip[0] < PW * 0.03 || tip[1] < PH * 0.03 || tip[0] > PW * 0.97 || tip[1] > PH * 0.97) return null;
    const ti = Math.round(tip[1]) * PW + Math.round(tip[0]);
    lastBlob = {A, B, n:best.length, px:Int32Array.from(best), on:!!onBoard[ti]};
    return [(tip[0] + .5) / PW, (tip[1] + .5) / PH];
  }
  function step(src, crop) {
    if (!pc || !maskN) return;
    const g = grab(src, crop);
    // the first reference waits for a steady picture: right after the screen changes the
    // camera may still be adjusting, or someone may still be in front of the board
    if (!ref) {
      if (prev && count(g, prev, null, true) <= Math.max(MINPX, maskN * 0.002)) warm++; else warm = 0;
      prev = g;
      if (warm >= warmNeed) { ref = empty = g; stable = 0; opt.status('Watching', 'ok'); }
      return;
    }
    const mv = count(g, prev, null, true);
    prev = g;
    if (mv > Math.max(MINPX, maskN * 0.002)) { stable = 0; lastDart = null; movedSince = true; opt.status('Movement…'); return; }
    stable++;
    if (stable === STABLE) evaluate(g);
    // still blocked after ~1.5 s of no movement: that is the scene now (or the start
    // picture had a hand in it), so take it as the new reference
    else if (blocked && stable === STABLE + 16) {
      blocked = false; ref = g;
      if (opt.boardEmpty()) empty = g;
      opt.status('Watching', 'ok');
    }
    // a thin dart can land without enough change to count as movement: look again now and then
    else if (stable > STABLE && stable % 8 === 0 && !blocked) evaluate(g, true);
    else if (stable > STABLE && stable % 20 === 1) drift(g);
  }
  function pulled(g) {
    ref = g; empty = g; onBoardDarts = [];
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
    const dRef = count(g, ref, bin), solid = count(g, ref, null, true);
    lastBin = bin.slice();
    if (solid < (recheck ? MINPX * 1.5 : MINPX / 2)) { if (!recheck) opt.status('Watching', 'ok'); return; }
    // darts pulled: the board looks empty again, and most of what was there is gone
    // (a lone thin dart is a small change from the empty board too)
    if (opt.boardEmpty()) onBoardDarts = [];
    const left = opt.boardEmpty() ? 0 : count(g, empty, null, true);
    if (!opt.boardEmpty() && left < Math.max(MINPX * 2, maskN * 0.001) && left < 0.4 * count(ref, empty, null, true)) return pulled(g);
    blocked = dRef > maskN * 0.12;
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
    // the turn was moved on by hand while darts were still in the board, and now they are
    // pulled: the change brings back the empty board, so it is not a new dart
    if (!blocked && opt.boardEmpty() && looksEmpty(g)) { ref = g; empty = g; opt.status('Darts pulled', 'ok'); return; }
    if (blocked) { opt.status('Something is in front of the board', 'warn'); return; }
    // change that sits mostly on the board's wires and edges is the camera shifting a
    // little (focus, a nudge), not a dart: a dart also covers flat areas
    let en = 0, hi = 0;
    for (let i = 0; i < N; i++) if (bin[i]) { en++; if (ref.edge[i] > 25) hi++; }
    if (hi > en * 0.45) {
      ref = g;
      if (opt.boardEmpty()) empty = g;
      opt.status('Camera settled', 'ok');
      return;
    }
    const t = locate(bin, g, ref);
    ref = g;
    // more of the same dart showing up while nothing moved (its shaft or flight, a shadow):
    // a new dart flies in, and it isn't hidden along the last one's line
    if (t && lastDart && lastBlob) {
      const [a, b, pn] = lastDart, ux = b[0] - a[0], uy = b[1] - a[1], n = Math.hypot(ux, uy) || 1;
      const off = p => Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) / n;
      const along = p => ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (n * n);
      const inside = p => along(p) > -0.35 && along(p) < 1.35;
      if (Math.max(off(lastBlob.A), off(lastBlob.B)) < 4 + n * 0.08 && inside(lastBlob.A) && inside(lastBlob.B) && lastBlob.n < pn * 0.6) { opt.status('Watching', 'ok'); return; }
    }
    if (t) { opt.onDart(t[0], t[1]); lastDart = lastBlob ? [lastBlob.A, lastBlob.B, lastBlob.n] : null; if (lastBlob && lastBlob.on) onBoardDarts.push(lastBlob.px); movedSince = false; }
    else opt.status('Watching', 'ok');
  }
  function drift(g) {
    const blend = a => {
      for (let i = 0; i < N; i++) { a[i] = a[i]*0.75 + g[i]*0.25; a.c[i] = a.c[i]*0.75 + g.c[i]*0.25; a.m[i] = a.m[i]*0.75 + g.m[i]*0.25; }
      a.mean = a.mean*0.75 + g.mean*0.25; a.cmean = a.cmean*0.75 + g.cmean*0.25; a.mmean = a.mmean*0.75 + g.mmean*0.25;
    };
    if (count(g, ref) < MINPX / 2) blend(ref);
    if (opt.boardEmpty() && count(g, empty) < MINPX / 2) blend(empty);
  }
  return {size, buildMask, step, reset, still:() => stable > STABLE, debug:() => ({bin:lastBin, PW, PH, blob:lastBlob})};
}
