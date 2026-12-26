import { MOVES } from './moves.js';
const $ = (id) => document.getElementById(id);
const stage = $('stage'), err = document.querySelector('#make .err');
let models = [], videos = [], picture = null, open = null, timer, busy = false;

async function api(path, init) {
  let r;
  try { r = await fetch('/api/' + path, init); } catch { throw new Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (r.ok) return d;
  if (r.status === 401 && path !== 'login') { clearTimeout(timer); gate(); }
  throw new Error(d.error || (r.status === 413 ? 'That picture is too large.' : 'Something went wrong. Try again.'));
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// ---- signing in
function gate(message = '') {
  $('app').hidden = true; $('gate').hidden = false;
  $('gate').querySelector('.err').textContent = message;
}
$('gate').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('gate').querySelector('button'); b.disabled = true;
  try { await api('login', { method: 'POST', body: JSON.stringify({ passcode: $('pass').value }) }); $('pass').value = ''; await start(); }
  catch (x) { gate(x.message); }
  b.disabled = false;
};
async function start() {
  $('gate').hidden = true; $('app').hidden = false;
  const [m, v] = await Promise.allSettled([api('models'), api('videos')]);
  if ($('app').hidden) return;
  if (v.status === 'fulfilled') { videos = v.value.videos; } else err.textContent = v.reason.message;
  if (m.status === 'fulfilled') {
    models = m.value.models;
    $('model').replaceChildren(...models.map((x) => new Option(x.name, x.id)));
    if (m.value.pick) $('model').value = m.value.pick;
  } else err.textContent = m.reason.message;
  settings(); list(); show(); watch();
}

// ---- the form
$('moves').append(...MOVES.map((m, i) => el('label', {}, el('input', { type: 'radio', name: 'move', value: m.id, checked: !i }), el('span', { textContent: m.name }))));
const move = () => document.querySelector('[name=move]:checked').value;
const model = () => models.find((m) => m.id === $('model').value);

function fill(select, values, label, want) {
  const old = select.value;
  select.replaceChildren(...values.map((v) => new Option(label(v), v)));
  const all = values.map(String);
  select.value = all.includes(old) ? old : all.includes(want) ? want : all[0] ?? '';
  select.disabled = values.length < 2;
}
function settings() {
  const m = model(); $('go').disabled = !m || busy; if (!m) return;
  fill($('duration'), m.durations.length ? m.durations : [''], (d) => (d ? `${d} seconds` : 'Automatic'), '5');
  fill($('resolution'), m.resolutions.length ? m.resolutions : [''], (r) => r || 'Automatic', '720p');
  fill($('ratio'), picture ? ['', ...m.ratios] : m.ratios.length ? m.ratios : [''], (r) => r || (picture ? 'Match the picture' : 'Automatic'), picture ? '' : '16:9');
  $('soundrow').hidden = !m.audio;
  cost(); shape();
}
function cost() {
  const m = model(), sec = Number($('duration').value), res = $('resolution').value.toLowerCase();
  let p = Object.entries(m.prices).filter(([k, v]) => /second/i.test(k) && Number(v) > 0);
  const named = p.filter(([k]) => res && k.toLowerCase().includes(res));
  if (named.length) p = named;
  const n = p.map(([, v]) => Number(v) * sec), lo = Math.min(...n), hi = Math.max(...n), f = (x) => `$${x.toFixed(2)}`;
  $('cost').textContent = !sec || !n.length ? 'The price shows once the video is done.' : `Estimated ${f(lo) === f(hi) ? f(lo) : `${f(lo)} to ${f(hi)}`} from your OpenRouter balance`;
}
function setShape(r) { stage.style.setProperty('--arn', r); stage.style.setProperty('--ar', r); }
function shape() {
  if (open) return;
  const [w, h] = $('ratio').value.split(':').map(Number);
  setShape(h ? w / h : picture ? picture.w / picture.h : 16 / 9);
}
for (const id of ['model', 'duration', 'resolution', 'ratio']) $(id).onchange = settings;
$('moves').onchange = () => { open = null; list(); show(); };

async function take(file) {
  if (!file) return;
  err.textContent = '';
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = el('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    picture = { w: c.width, h: c.height, data: c.toDataURL('image/jpeg', 0.86) };
  } catch { err.textContent = 'This browser cannot open that picture. Try a JPG or PNG.'; return; }
  $('drop').querySelector('b').textContent = 'Change picture';
  $('drop').querySelector('span').textContent = file.name;
  $('ratio').value = ''; // a new picture sets the shape
  open = null; paintPicture();
}
function paintPicture() {
  $('photo').hidden = !picture; if (picture) $('photo').src = picture.data;
  for (const s of document.querySelectorAll('.cam svg')) s.style.display = picture ? 'none' : '';
  $('unpic').hidden = !picture; settings(); list(); show();
}
$('file').onchange = (e) => { take(e.target.files[0]); e.target.value = ''; };
$('unpic').onclick = () => {
  picture = null;
  $('drop').querySelector('b').textContent = 'Add a picture';
  $('drop').querySelector('span').textContent = 'It becomes the first frame. Or skip it and just describe the shot.';
  paintPicture();
};
for (const t of ['dragover', 'dragleave', 'drop']) $('make').addEventListener(t, (e) => {
  e.preventDefault(); $('drop').classList.toggle('over', t === 'dragover');
  if (t === 'drop') take([...e.dataTransfer.files].find((f) => f.type.startsWith('image/')));
});

$('make').onsubmit = async (e) => {
  e.preventDefault(); if (busy) return;
  const m = model(), prompt = $('prompt').value.trim(); err.textContent = '';
  if (!prompt && !picture) { err.textContent = 'Add a picture or describe the shot.'; return $('prompt').focus(); }
  if (picture && !m.image) { err.textContent = `${m.name} cannot start from a picture. Remove it or pick another model.`; return; }
  if (!picture && m.needsImage) { err.textContent = `${m.name} needs a picture to start from.`; return; }
  busy = true; $('go').disabled = true; $('go').textContent = 'Sending…';
  try {
    const v = await api('videos', { method: 'POST', body: JSON.stringify({
      model: m.id, prompt, move: move(), image: picture?.data, duration: Number($('duration').value) || undefined,
      resolution: $('resolution').value || undefined, ratio: $('ratio').value || undefined, audio: m.audio ? $('audio').checked : undefined,
    }) });
    videos.unshift(v); choose(v.id); watch();
    $('view').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (x) { err.textContent = x.message; }
  busy = false; $('go').disabled = false; $('go').textContent = 'Make video';
};

// ---- videos
const moveName = (v) => MOVES.find((m) => m.id === v.move)?.name;
const title = (v) => v.prompt || (v.move === 'none' ? 'Picture brought to life' : moveName(v));
const LABEL = { submitting: 'Starting', working: 'Working', saving: 'Saving', failed: 'Failed' };

function list() {
  $('none').hidden = videos.length > 0;
  $('list').replaceChildren(...videos.map((v) => {
    const t = el('span', { className: 'thumb' });
    if (v.has_poster) t.append(el('img', { src: `/api/file?id=${v.id}&poster=1`, alt: '', loading: 'lazy' }));
    else if (v.status === 'ready') t.append(el('video', { src: `/api/file?id=${v.id}#t=0.1`, muted: true, playsInline: true, preload: 'metadata' }));
    if (LABEL[v.status]) t.append(el('b', { textContent: LABEL[v.status] }));
    const b = el('button', { type: 'button', onclick: () => { choose(v.id); $('view').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }, t, el('span', { className: 'cap', textContent: title(v) }));
    if (v.id === open) b.setAttribute('aria-current', 'true');
    return el('li', {}, b);
  }));
}
function choose(id) { open = id; list(); show(); }

function show() {
  const v = videos.find((x) => x.id === open), p = $('player'), ready = v?.status === 'ready';
  stage.dataset.move = v ? '' : move();
  $('preview').hidden = !!v;
  $('poster').hidden = !v?.has_poster || ready; if (v?.has_poster) $('poster').src = `/api/file?id=${v.id}&poster=1`;
  p.hidden = !ready;
  const src = ready ? `/api/file?id=${v.id}` : '';
  if (p.dataset.src !== src) { p.dataset.src = src; if (src) { p.src = src; p.play().catch(() => {}); } else { p.removeAttribute('src'); p.load(); } }
  $('over').hidden = !v || ready;
  if (v && !ready) {
    const bar = $('over').querySelector('progress'); bar.hidden = v.status === 'failed';
    if (v.progress > 0) bar.value = v.progress; else bar.removeAttribute('value');
    $('over').querySelector('p').textContent = v.status === 'failed' ? v.error : v.status === 'saving' ? 'Saving your video' : 'Making your video. This can take a few minutes, and you can close the page.';
  }
  if (v) { const [w, h] = (v.settings.ratio ?? '').split(':').map(Number); setShape(h ? w / h : 16 / 9); } else shape();
  $('caption').firstElementChild.textContent = !v ? (move() === 'none' ? 'Pick a camera move to preview it here for free.' : `Preview of ${MOVES.find((m) => m.id === move()).name}. A rough idea of the movement; the model does the rest.`)
    : [title(v), v.prompt && v.move !== 'none' && moveName(v), v.cost != null && `$${Number(v.cost).toFixed(2)}`].filter(Boolean).join(' · ');
  $('acts').replaceChildren(...(!v ? [] : [
    ready && el('a', { className: 'plain', href: `/api/file?id=${v.id}&save=1`, textContent: 'Download' }),
    el('button', { className: 'plain', type: 'button', textContent: 'Use again', onclick: () => again(v) }),
    ['ready', 'failed', 'submitting'].includes(v.status) && el('button', { className: 'plain', type: 'button', textContent: 'Delete', onclick: () => remove(v) }),
  ].filter(Boolean)));
}
$('poster').onload = (e) => { const v = videos.find((x) => x.id === open); if (v && !v.settings.ratio) setShape(e.target.naturalWidth / e.target.naturalHeight); };
$('player').onloadedmetadata = (e) => { if (open && e.target.videoWidth) setShape(e.target.videoWidth / e.target.videoHeight); };

async function again(v) {
  $('prompt').value = v.prompt;
  document.querySelector(`[name=move][value="${v.move}"]`).checked = true;
  if (models.some((m) => m.id === v.model)) $('model').value = v.model;
  if (v.has_poster) { const r = await fetch(`/api/file?id=${v.id}&poster=1`).catch(() => null); if (r?.ok) await take(new File([await r.blob()], 'Picture from your earlier video')); }
  else if (picture) $('unpic').onclick();
  open = null; settings(); list(); show(); $('make').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
async function remove(v) {
  if (!confirm('Delete this video for good?')) return;
  try { await api(`videos?id=${v.id}`, { method: 'DELETE' }); videos = videos.filter((x) => x !== v && x.id !== v.id); open = null; list(); show(); }
  catch (x) { err.textContent = x.message; }
}
function watch() {
  clearTimeout(timer);
  if (!videos.some((v) => ['working', 'saving'].includes(v.status))) return;
  timer = setTimeout(async () => {
    for (const v of videos.filter((x) => ['working', 'saving'].includes(x.status))) {
      try {
        const n = await api(`videos?id=${v.id}`), i = videos.findIndex((x) => x.id === v.id);
        if (i < 0) continue;
        const changed = n.status !== v.status; videos[i] = n;
        if (changed) list(); if (n.id === open) show();
      } catch { /* the next round tries again */ }
    }
    if (!$('app').hidden) watch();
  }, 5000);
}

api('login').then((d) => (d.signedIn ? start() : gate()), (x) => gate(x.message));
