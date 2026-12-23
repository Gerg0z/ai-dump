import torch,base64,json,numpy as np,sys
from train import Net,prep,decode
n=Net();n.load_state_dict(torch.load(sys.argv[1] if len(sys.argv)>1 else 'net.pt'));P=[];blob=b''
for k,m in n.named_children():
    w=m.weight.detach();s=w.abs().flatten(1).max(1)[0].clamp(min=1e-8)/127
    q=(w/s[:,None,None,None]).round().clamp(-127,127).to(torch.int8).numpy();m.weight.data=torch.tensor(q).float()*s[:,None,None,None]
    P.append([k,*w.shape,m.stride[0],m.padding[0],m.dilation[0]])
    blob+=q.tobytes()+b'\0'*((-q.size)%4)+s.numpy().astype('<f4').tobytes()+m.bias.detach().numpy().astype('<f4').tobytes()
js='''/* Darts cam — the small network that finds where a dart's point goes into the board.
   Trained on simulated darts only. Input: 6 x 40 x 80 (the place after and before the dart, RGB
   0..1, 1 px = 1 mm, the dart pointing right). Output: [mm along the dart, mm across, confidence]. */
const tipNet = (() => {
  const SHAPE = %s;
  const B64 = '%s';
  let L = null;
  function load() {
    const s = atob(B64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    let p = 0; L = {};
    for (const [k, no, ni, kh, kw, st, pad, dil] of SHAPE) {
      const n = no * ni * kh * kw, q = new Int8Array(u.buffer, p, n); p += (n + 3) & ~3;
      const sc = new Float32Array(u.buffer, p, no); p += no * 4; const b = new Float32Array(u.buffer, p, no); p += no * 4;
      const w = new Float32Array(n), m = n / no; for (let i = 0; i < n; i++) w[i] = q[i] * sc[(i / m) | 0];
      L[k] = {w, b, no, ni, k:kh, st, pad, dil};
    }
  }
  function conv(l, x, H, W, relu) {
    const {w, b, no, ni, k, st, pad, dil} = l, h = Math.floor((H + 2 * pad - dil * (k - 1) - 1) / st) + 1, v = Math.floor((W + 2 * pad - dil * (k - 1) - 1) / st) + 1;
    const o = new Float32Array(no * h * v), PWd = W + 2 * pad, PHt = H + 2 * pad, X = pad ? new Float32Array(ni * PHt * PWd) : x;
    if (pad) for (let i = 0; i < ni; i++) for (let y = 0; y < H; y++) X.set(x.subarray((i * H + y) * W, (i * H + y + 1) * W), (i * PHt + y + pad) * PWd + pad);
    const buf = new Float32Array(v);
    for (let c = 0; c < no; c++) for (let y = 0; y < h; y++) {
      buf.fill(b[c]);
      for (let i = 0; i < ni; i++) for (let ky = 0; ky < k; ky++) {
        const q = ((c * ni + i) * k + ky) * k, r = (i * PHt + y * st + ky * dil) * PWd;
        if (k === 3) { const f0 = w[q], f1 = w[q+1], f2 = w[q+2], r1 = r + dil, r2 = r1 + dil; for (let z = 0, s = 0; z < v; z++, s += st) buf[z] += f0 * X[r + s] + f1 * X[r1 + s] + f2 * X[r2 + s]; }
        else for (let kx = 0; kx < k; kx++) { const f = w[q + kx], r1 = r + kx * dil; for (let z = 0, s = r1; z < v; z++, s += st) buf[z] += f * X[s]; }
      }
      o.set(buf, (c * h + y) * v);
    }
    if (relu) for (let i = 0; i < o.length; i++) if (o[i] < 0) o[i] = 0;
    return o;
  }
  function run(x) {
    const a = conv(L.a, x, 40, 80, true), b = conv(L.b, a, 20, 40, true);
    let y = conv(L.c, b, 20, 40, true);
    for (const k of ['d', 'e', 'f']) { const z = conv(L[k], y, 10, 20, true); for (let i = 0; i < y.length; i++) y[i] += z[i]; }
    const nb = L.b.no, nc = L.c.no, m = new Float32Array((nb + nc) * 800); m.set(b);
    for (let c = 0; c < nc; c++) for (let r = 0; r < 20; r++) for (let q = 0; q < 40; q++) m[((nb + c) * 20 + r) * 40 + q] = y[(c * 10 + (r >> 1)) * 20 + (q >> 1)];
    return conv(L.h, conv(L.g, m, 20, 40, true), 20, 40, false);
  }
  return inp => {
    if (!L) load();
    // the brightness of the old picture sets the scale, so a dim room looks like a bright one
    const g = new Float32Array(3200); for (let i = 0; i < 3200; i++) g[i] = (inp[9600 + i] + inp[12800 + i] + inp[16000 + i]) / 3;
    const k = Math.max(0.08, g.sort()[3200 - 480]), P = new Float32Array(800), X = new Float32Array(800), Y = new Float32Array(800);
    // the picture and its mirror image, averaged
    for (const mir of [0, 1]) {
      const x = new Float32Array(19200);
      for (let c = 0; c < 3; c++) for (let y = 0; y < 40; y++) for (let q = 0; q < 80; q++) {
        const s = (mir ? 39 - y : y) * 80 + q, n = inp[c * 3200 + s] / k, r = inp[(c + 3) * 3200 + s] / k, t = y * 80 + q;
        x[c * 3200 + t] = n - 0.5; x[(c + 3) * 3200 + t] = (n - r) * 2;
      }
      const o = run(x); let mx = -1e9, sum = 0; for (let i = 0; i < 800; i++) if (o[i] > mx) mx = o[i];
      const e = new Float32Array(800); for (let i = 0; i < 800; i++) sum += e[i] = Math.exp(o[i] - mx);
      for (let r = 0; r < 20; r++) for (let q = 0; q < 40; q++) {
        const i = r * 40 + q, t = (mir ? 19 - r : r) * 40 + q, p = e[i] / sum / 2;
        P[t] += p; X[t] += p * (q * 2 - 39 + o[800 + i] * 4); Y[t] += p * (r * 2 - 19 + o[1600 + i] * 4) * (mir ? -1 : 1);
      }
    }
    let b = 0; for (let i = 1; i < 800; i++) if (P[i] > P[b]) b = i;
    let s = 0, sx = 0, sy = 0;
    for (let i = 0; i < 800; i++) { const dx = (i %% 40 - b %% 40) * 2, dy = ((i / 40 | 0) - (b / 40 | 0)) * 2; if (dx * dx + dy * dy < 20) { s += P[i]; sx += X[i]; sy += Y[i]; } }
    return [sx / s, sy / s, s];
  };
})();
'''%(json.dumps(P,separators=(',',':')),base64.b64encode(blob).decode())
open('../../js/tipnet.js','w').write(js);print(len(js)//1024,'KB')
# reference outputs to compare the JS with
D=torch.load('d0_0.pt');C,R,L=[d[:40] for d in D]
with torch.no_grad(): p=(decode(n(prep(C,R)))[0]+decode(n(prep(C.flip(2),R.flip(2))))[0]*torch.tensor([1,-1.]))/2
json.dump(dict(inp=torch.cat([C,R],1).flatten(1).tolist(),p=p.tolist(),l=L.tolist()),open('chk.json','w'))
