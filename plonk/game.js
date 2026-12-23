// Beat the Ball: three rounds of three darts each, against the mascot.
import { T, GREEN, CREAM, RED, clamp, mix, ease, calm, fonts, gloss, mesh, setup, makeBoard, dartKit, makeBall, scoreAt } from './models.js';

const $ = id => document.getElementById(id), P = window.PLONK, canvas = $('gc'), wait = ms => new Promise(r => setTimeout(r, ms));
const START = [.62, .1];                              // ring radius when you start holding, and at its smallest (100 mm units)
const pick = a => a[Math.floor(Math.random() * a.length)];
const SAY = {
  hi: ['After you.', 'I’ve been practising.', 'No pressure.'],
  mine: ['Watch and learn.', 'My turn.', 'Stand back.'],
  good: ['Beautiful, if I say so.', 'Did you see that?', 'Easy.'],
  bad: ['The board moved.', 'I have no hands, OK?', 'That was a warm-up.'],
  ouch: ['Lucky.', 'Hey!', 'Do that again. No, don’t.'],
};
// One try a week, kept in this browser. It counts from the first dart and opens again seven days later.
let nextTry = 0; try { nextTry = +localStorage.getItem('plonk-next-try') || 0; } catch {}
const locked = () => { try { nextTry = Math.max(nextTry, +localStorage.getItem('plonk-next-try') || 0); } catch {} return Date.now() < nextTry; };
const useTry = () => { const d = new Date(); nextTry = +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7); try { localStorage.setItem('plonk-next-try', nextTry); } catch {} };
const nextDay = () => new Date(nextTry).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
let made = false;
const near = new IntersectionObserver(async e => { if (!made && e.some(x => x.isIntersecting)) { made = true; near.disconnect(); await fonts; try { play(); } catch (err) { console.warn('Game is off:', err.message); $('panel').innerHTML = '<h3>No 3D here</h3><p>This browser can’t run the game. Come and beat the Ball in person.</p>'; } } }, { rootMargin: '600px' });
near.observe($('oche'));

function play() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 60), { gl, sun } = setup(canvas, scene, 7);
  scene.background = new T.Color(RED); sun.position.set(-4, 7, 10);
  const wall = mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ color: '#3d0f05', opacity: .4 }), 0, 0, -.58, scene); wall.castShadow = false;
  const board = makeBoard(GREEN), ledge = mesh(new T.BoxGeometry(60, .5, 4), gloss(GREEN), 0, 0, 1, scene); scene.add(board);
  const foe = makeBall(); scene.add(foe.g);
  const kits = [dartKit(RED), dartKit(CREAM)];
  const ring = (c, w, o) => { const m = new T.Mesh(new T.RingGeometry(1 - w, 1, 64), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false })); m.renderOrder = 9; m.position.z = .2; scene.add(m); return m; };
  const outer = ring('#0a1a11', .16, .55), inner = ring('#ffffff', .1, 1), pip = ring('#ffffff', 1, 1);

  let W, H, home = [4.4, -2.2], R = .95;
  const size = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false); cam.aspect = W / H;
    const wide = cam.aspect > 1.25, tan = Math.tan(Math.PI / 10), halfH = wide ? 3.45 : 4.1, halfW = wide ? 5.6 : 2.65;
    const d = Math.max(halfH / tan, halfW / tan / cam.aspect), cy = wide ? 0 : -.75;
    cam.position.set(0, cy, d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
    R = wide ? 1 : .82; const top = wide ? -2.95 : -3.9; ledge.position.y = top - .25; home = [wide ? 4.15 : 1.5, top + R];
  };
  size(); new ResizeObserver(size).observe(canvas);

  // ---- state
  let on = false, busy = true, held = 0, aim = new T.Vector2(0, .2), spot = new T.Vector2(), ringR = START[0], stuck = [], flying = [], hop = 0, mood = 0, look = [0, 0], rounds, shake = 0, gameId = 0, bubbleT;
  const say = (k, ms = 1800) => { const b = $('bubble'); b.textContent = pick(SAY[k]); b.hidden = false; clearTimeout(bubbleT); bubbleT = setTimeout(() => b.hidden = true, ms); };
  const call = s => $('call').textContent = s;
  const total = w => rounds[w].flat().reduce((a, b) => a + b, 0);
  const board2 = (w, r) => { [0, 1].forEach(i => { const c = $('s' + i).cells; for (let n = 0; n < 3; n++) { const v = rounds[i][n]; c[n + 1].textContent = v.length ? v.reduce((a, b) => a + b, 0) : '–'; } c[4].textContent = total(i); $('s' + i).className = i === w ? 'on' : ''; }); };
  const fly = (who, x, y) => new Promise(done => { const d = kits[who](scene); flying.push({ d, x, y, t: performance.now(), from: who ? [home[0] - .6, home[1] + .4, 1.6] : [mix(0, x, .4), -2.4, cam.position.z - 2.5], ms: who ? 420 : 300, done, tilt: [(Math.random() - .5) * .16, (Math.random() - .5) * .2] }); });
  const clear = () => { stuck.forEach(d => scene.remove(d)); stuck = []; };

  let threw = null;                                   // resolves with where your dart went
  async function throwNow() {
    if (!held || busy) return; held = 0; busy = true;
    const a = Math.random() * 6.283, r = ringR * Math.sqrt(Math.random()); threw?.([spot.x + r * Math.cos(a), spot.y + r * Math.sin(a)]);
  }
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());

  async function match() {
    if (locked()) return shut();
    const id = ++gameId; rounds = [[[], [], []], [[], [], []]]; clear(); $('panel').hidden = true; on = true; mood = 0; $('oche').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); canvas.focus({ preventScroll: true }); say('hi');
    for (let r = 0; r < 3; r++) {
      board2(0, r); call(r === 2 ? 'Last round' : `Round ${r + 1}`);
      for (let n = 0; n < 3; n++) {
        busy = false; const [x, y] = await new Promise(res => threw = res); if (id !== gameId) return; if (!r && !n) useTry();
        await fly(0, x, y); const [pts, name] = scoreAt(x, y); rounds[0][r].push(pts); board2(0, r); call(name); if (pts >= 40) { mood = -1; say('ouch', 1200); } else mood = pts < 6 ? 1 : 0;
        await wait(350);
      }
      await wait(700); clear(); board2(1, r); call('The Ball'); say('mine', 1200); mood = 0; await wait(800);
      for (let n = 0; n < 3; n++) {
        const s = P.ballMiss / 100, bull = Math.random() < .12, x = gauss() * s, y = (bull ? 0 : 1.03) + gauss() * s; hop = performance.now(); await wait(180);
        await fly(1, x, y); const [pts, name] = scoreAt(x, y); rounds[1][r].push(pts); board2(1, r); call(name); mood = pts >= 40 ? 1 : pts < 6 ? -1 : 0; await wait(480);
      }
      const got = rounds[1][r].reduce((a, b) => a + b, 0); say(got >= 60 ? 'good' : 'bad', 1500); await wait(1000); clear();
    }
    finish();
  }
  function finish() {
    on = false; busy = true; board2(-1); call(''); $('bubble').hidden = true;
    const a = total(0), b = total(1), win = a >= b; mood = win ? -1 : 1;
    if (win) {
      let code; try { code = JSON.parse(localStorage.getItem('plonk-win'))?.code; } catch {}
      if (!code) { const L = 'ACDEFHJKLMNPRTUVWXY34679'; code = 'PLONK-'; for (let i = 0; i < 5; i++) code += pick(L); }
      window.plonkWin(code); $('ptitle').textContent = a > b ? 'You beat him!' : 'A tie! We’ll give you that.'; $('ptext').textContent = `${a} to ${b}. That’s ${P.discount}% off your next booking.`; $('code').textContent = code;
    } else { $('ptitle').textContent = 'Plonk wins'; $('ptext').textContent = `${b} to ${a}. ${b - a < 25 ? 'So close. ' : ''}Your next try is on ${nextDay()}.`; }
    $('code').hidden = $('copy').hidden = $('use').hidden = !win; $('start').hidden = true; $('use').classList.toggle('line', !win);
    $('panel').hidden = false; $(win ? 'copy' : 'ptitle').focus({ preventScroll: true });
  }
  function shut() { $('ptitle').textContent = 'One try a week'; $('ptext').textContent = `You’ve had yours. Your next try is on ${nextDay()}.`; $('start').hidden = true; }
  if (locked()) shut();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !on && !locked()) $('start').hidden = false; });
  $('start').onclick = match;
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('code').textContent); $('copy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('code')); $('copy').textContent = 'Selected'; } setTimeout(() => $('copy').textContent = 'Copy code', 1600); };

  // ---- aiming
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -.1), hit = new T.Vector3();
  const point = e => { const b = canvas.getBoundingClientRect(), lift = e.pointerType === 'touch' ? 56 : 0; ray.setFromCamera(new T.Vector2((e.clientX - b.left) / W * 2 - 1, 1 - (e.clientY - lift - b.top) / H * 2), cam); if (ray.ray.intersectPlane(plane, hit)) aim.set(clamp(hit.x, -2.4, 2.4), clamp(hit.y, -2.4, 2.4)); };
  canvas.onpointermove = point;
  canvas.onpointerdown = e => { point(e); if (on && !busy) { canvas.setPointerCapture(e.pointerId); held = performance.now(); } };
  canvas.onpointerup = throwNow; canvas.onpointercancel = () => held = 0; canvas.oncontextmenu = e => e.preventDefault();
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  canvas.onkeydown = e => { if (!on) return; const k = keys[e.key]; if (k) { e.preventDefault(); aim.set(clamp(aim.x + k[0] * .07, -2.4, 2.4), clamp(aim.y + k[1] * .07, -2.4, 2.4)); } else if (e.key === ' ') { e.preventDefault(); if (!e.repeat && !busy) held = performance.now(); } };
  canvas.onkeyup = e => { if (e.key === ' ') { e.preventDefault(); throwNow(); } };

  // ---- drawing
  let visible = false, last = 0;
  new IntersectionObserver(e => { const v = e.at(-1).isIntersecting; if (v && !visible) { visible = true; requestAnimationFrame(draw); } visible = v; }).observe(canvas);
  const v3 = new T.Vector3();
  function draw(now) {
    if (!visible) return; requestAnimationFrame(draw); const dt = Math.min(.05, (now - last) / 1000); last = now;
    // the ring: shrinks while you hold, then starts to wobble back open
    const h = held ? (now - held) / 1000 : 0, [r0, r1] = START, goal = !held ? r0 : h < .9 ? mix(r0, r1, ease(h / .9)) : r1 + .13 * (1 - Math.cos((h - .9) * 3.6));
    ringR = held ? goal : mix(ringR, goal, 1 - Math.exp(-dt * 14));
    const sw = held ? .035 : .09; spot.set(aim.x + Math.sin(now / 430) * sw + Math.sin(now / 710) * sw * .6, aim.y + Math.cos(now / 520) * sw + Math.sin(now / 890) * sw * .6);
    const show = on && !busy; [outer, inner, pip].forEach(m => { m.visible = show; m.position.x = spot.x; m.position.y = spot.y; }); outer.scale.setScalar(ringR * 1.04); inner.scale.setScalar(ringR); pip.scale.setScalar(.028); inner.material.color.set(held && ringR < .16 ? '#ffd9a0' : '#ffffff');

    flying = flying.filter(f => {
      const t = clamp((now - f.t) / f.ms), e = t * .75 + t * t * .25; f.d.position.set(mix(f.from[0], f.x, e), mix(f.from[1], f.y, e) + Math.sin(e * Math.PI) * .5, mix(f.from[2], .06, e)); f.d.rotation.set(mix(.3, -.08, e) + f.tilt[0], f.tilt[1] - (f.from[0] - f.x) * .05 * (1 - e), t * 4);
      const s = mix(.8, 1, t); f.d.scale.setScalar(s); if (t < 1) return true; stuck.push(f.d); shake = 1; f.done(); return false;
    });
    shake *= Math.exp(-dt * 12); board.position.z = calm ? 0 : -shake * .06; board.rotation.z = calm ? 0 : Math.sin(now / 18) * shake * .006;

    // the Ball
    const u = clamp((now - hop) / 420), y = hop && u < 1 ? Math.sin(u * Math.PI) * .7 : calm ? 0 : Math.max(0, Math.sin(now / 420)) * (mood === 1 ? .22 : 0);
    foe.g.position.set(home[0], home[1] + y, 1.5); foe.g.scale.setScalar(R); foe.g.rotation.set(-.06, clamp(-home[0] * .1, -.4, 0), calm ? 0 : Math.sin(now / 900) * .04);
    const f = flying[0]?.d.position, tx = f ? f.x : show ? spot.x : 0, ty = f ? f.y : show ? spot.y : .3; look = [mix(look[0], clamp((tx - home[0]) / 2.4, -1, 1), .16), mix(look[1], clamp((ty - home[1]) / 2.4, -1, 1), .16)];
    foe.pose({ look, mood, now: calm ? 0 : now });
    v3.set(home[0], home[1] + R * 1.45, 1.5).project(cam); const b = $('bubble'); b.style.left = clamp((v3.x + 1) / 2 * W, 100, W - 100) + 'px'; b.style.top = Math.max(90, (1 - v3.y) / 2 * H) + 'px';
    gl.render(scene, cam);
  }
  rounds = [[[], [], []], [[], [], []]];
}
