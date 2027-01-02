// A QR code (up to 106 letters, always the same size) as the path of an svg of 45 × 45, white edge included; '' when the text is too long.
// Version 5, level L, mask 0: one block of 108 data and 26 check bytes.
function qrPath(text) {
  const b = [...new TextEncoder().encode(text)], N = 37, bits = [], put = (v, n) => { while (n--) bits.push(v >> n & 1); };
  if (b.length > 106) return '';
  put(4, 4); put(b.length, 8); b.forEach(v => put(v, 8)); put(0, 4);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xEC; d.length < 108; p ^= 0xEC ^ 0x11) d.push(p);
  // Reed-Solomon check bytes
  const mul = (x, y) => { let r = 0; for (; y; y >>= 1, x = x << 1 ^ (x > 127 ? 0x11D : 0)) if (y & 1) r ^= x; return r; };
  let g = [1]; for (let i = 0, a = 1; i < 26; i++, a = mul(a, 2)) g = [...g, 0].map((v, k) => v ^ (k ? mul(g[k - 1], a) : 0));
  const r = [...d, ...Array(26).fill(0)]; for (let i = 0; i < 108; i++) { const f = r[i]; g.forEach((v, k) => { r[i + k] ^= mul(v, f); }); }
  const all = [...d, ...r.slice(108)], M = Array.from({length:N}, () => Array(N).fill(null)), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) M[y][x] = v ? 1 : 0; };
  // the three corners, the small square, the dotted lines
  [[3, 3], [N - 4, 3], [3, N - 4]].forEach(([cx, cy]) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const m = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, m !== 2 && m < 4); } });
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(30 + x, 30 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  // level and mask, twice
  const F = [...'111011111000100'].map(Number);
  F.forEach((v, i) => {
    set(i < 6 ? i : i < 8 ? i + 1 : 8, i < 8 ? 8 : i === 8 ? 7 : 14 - i, v);
    if (i < 7) set(8, N - 1 - i, v); else set(N - 15 + i, 8, v);
  });
  set(8, N - 8, 1);
  let k = 0;
  for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) {
    if (x === 6) x--;
    for (let i = 0; i < N; i++) for (const c of [x, x - 1]) {
      const y = up ? N - 1 - i : i; if (M[y][c] !== null) continue;
      M[y][c] = ((all[k >> 3] >> 7 - (k & 7) & 1) ^ ((y + c) % 2 === 0)) & 1; k++;
    }
  }
  return M.map((l, y) => l.map((v, x) => v ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('');
}
