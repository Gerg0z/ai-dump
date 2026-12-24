import * as core from './core.js';
import * as api from './api.js';
const { CHANNELS, CHANNEL_IDS, dayKey, timeKey, addDays } = core;

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const remember = (k, v) => { try { if (v === undefined) return localStorage.getItem('postbarista.' + k); localStorage.setItem('postbarista.' + k, v); } catch { return null; } };

const ui = { view: 'studio', tab: 'preview', ws: remember('ws'), sel: null, day: null, month: null, q: '', menu: false, busy: null, line: remember('line') || '' };
const S = () => api.data.state;
const ws = () => S().workspaces.find((w) => w.id === ui.ws) || S().workspaces[0];
const posts = () => S().posts.filter((p) => p.ws === ws()?.id).sort((a, b) => a.at.localeCompare(b.at));
const open = (p) => !['posted', 'publishing'].includes(p.status);
const today = () => dayKey(Date.now(), ws().tz);
const fmtDay = (day, o = { weekday: 'long', month: 'long', day: 'numeric' }) => new Date(day + 'T00:00:00Z').toLocaleDateString('en', { ...o, timeZone: 'UTC' });
const conn = () => api.data.connections[ws()?.id];
const auto = (c) => Boolean(conn() && (c === 'facebook' || (conn().instagram && c !== 'tiktok')));
const current = () => {
  const all = posts();
  return all.find((p) => p.id === ui.sel) || all.find((p) => p.status === 'due') || all.find(open) || all.at(-1);
};

const I = {
  studio: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>', queue: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', analytics: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  automations: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', check: '<path d="M6 12l4 4 8-9"/>', down: '<path d="M7 10l5 5 5-5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/>', chat: '<path d="M5 5h14v11H10l-5 4z"/>', send: '<path d="M4 11l16-7-6 16-3-7z"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.5"/>', facebook: '<path d="M16 5h-1a3 3 0 00-3 3v12M8 12h7"/>', story: '<circle cx="12" cy="12" r="8" stroke-dasharray="7 4"/>', tiktok: '<path d="M13 4v11a3.5 3.5 0 11-3.5-3.5M13 4c0 3 2 5 5 5"/>',
};
const icon = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const badge = (c) => `<span class="ch ${c}" title="${CHANNELS[c].name}">${icon(c, 15)}</span>`;
const ava = (w) => `<span class="ava">${esc([...w.name][0].toUpperCase())}</span>`;
const LABEL = { draft: 'Needs your OK', scheduled: 'Scheduled', publishing: 'Posting', posted: 'Posted', due: 'Post by hand', failed: 'Failed' };
const st = (p) => `<span class="st ${p.status}">${LABEL[p.status]}</span>`;

// ---- screens ----
function shell(inner) {
  const w = ws(), waiting = posts().filter(open).length;
  const nav = [['studio', 'Studio'], ['queue', 'Queue'], ['calendar', 'Calendar'], ['analytics', 'Analytics'], ['automations', 'Automations']];
  const here = ui.view === 'studio' && ui.tab !== 'preview' ? ui.tab : ui.view;
  return `<div class="brand"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path fill="currentColor" d="M3 7h19v3h2a5 5 0 010 10h-2.5A9 9 0 0113 26h-1A9 9 0 013 17zM22 13v4h1.5a2 2 0 000-4z"/><path fill="#fff" d="M9 11l9 4.5-3.5 1.200L13 20z"/></svg><span>Postbarista</span></div>
  <div class="top"><div class="wsw"><button class="wsb" data-act="menu" aria-expanded="${ui.menu}">${ava(w)}<span>${esc(w.name)}</span>${icon('down', 16)}</button>
  ${ui.menu ? `<div class="menu">${S().workspaces.map((x) => `<button data-act="ws" data-id="${x.id}" aria-current="${x.id === w.id}">${ava(x)}<span>${esc(x.name)}</span></button>`).join('')}<button data-act="newws">${icon('plus')}Add a café</button></div>` : ''}</div>
  <input class="search" id="search" type="search" placeholder="Search posts" aria-label="Search posts" value="${esc(ui.q)}"><span class="clock" id="clock"></span></div>
  <aside class="side"><nav aria-label="Main">${nav.map(([k, n]) => `<button data-act="nav" data-id="${k}" aria-label="${n}" ${here === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${n}</span>${k === 'queue' && waiting ? `<b class="n">${waiting}</b>` : ''}</button>`).join('')}</nav>
  <div class="chs">${CHANNEL_IDS.filter((c) => w.channels[c]).map((c) => `<div>${badge(c)}<span>${CHANNELS[c].name}<small>${auto(c) ? 'Posts by itself' : 'Reminds you'}</small></span></div>`).join('')}</div>
  <div class="saved">Your time saved this week<b>${savedTime()}</b>Estimate, ${w.minutes} min per post</div></aside>${inner}`;
}
function savedTime() {
  const from = Date.now() - 7 * 864e5;
  const m = posts().filter((p) => p.status === 'posted' && Date.parse(p.postedAt) > from).length * ws().minutes;
  return `${Math.floor(m / 60)}h ${String(Math.round(m % 60)).padStart(2, '0')}m`;
}
function studio() {
  const w = ws(), p = current(), b = ui.busy;
  const steps = ['Write the announcement in your voice', 'Plan the rest of the week', 'Pick photos and make a version for each channel'];
  const count = CHANNEL_IDS.filter((c) => w.channels[c]).length;
  return `<main><section class="studio" aria-label="Studio"><div class="head"><h1>What’s new at the café?</h1></div>
  <form class="ask" id="ask"><textarea id="line" rows="2" maxlength="500" aria-label="What’s new at the café?" placeholder="New pumpkin latte, now on the menu" ${b ? 'disabled' : ''}>${esc(ui.line)}</textarea>
  <div><span class="chip">${api.data.writer === 'claude' ? 'Claude writes' : 'Simple templates'}</span><span class="chip">${count} channel${count > 1 ? 's' : ''}</span><button class="pri" ${b ? 'disabled' : ''}>${b ? 'Writing' : 'Write my week'}</button></div></form>
  ${b ? `<ul class="steps" aria-live="polite">${steps.map((s, i) => `<li class="${i < b.step ? 'ok' : i === b.step ? 'on' : ''}"><i>${i < b.step ? icon('check', 14) : ''}</i>${s}</li>`).join('')}</ul>` : ''}
  ${p ? editor(p) : `<p class="hint">One line is enough. You get a week of posts, each with its own text, hashtags and photo, already planned.</p>`}
  ${api.mode === 'browser' ? '<p class="hint">Try-out version: the café is an example, and everything stays in this browser. Nothing is posted to real accounts.</p>' : ''}</section>
  <section class="panel" aria-label="Posts"><div class="tabs" role="tablist">${['preview', 'queue', 'calendar'].map((t) => `<button role="tab" data-act="tab" data-id="${t}" aria-selected="${ui.tab === t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
  ${{ preview, queue, calendar }[ui.tab]()}</section></main>`;
}
function editor(p) {
  const w = ws(), off = open(p) ? '' : 'disabled';
  return `<div class="edit"><div class="head"><h2>${CHANNELS[p.channel].name}, ${esc(fmtDay(dayKey(p.at, w.tz), { weekday: 'long', month: 'short', day: 'numeric' }))}</h2>${st(p)}</div>
  <label>${p.channel === 'story' ? 'Headline on the picture' : 'Caption'}<textarea id="caption" data-edit="caption" rows="${p.channel === 'story' ? 2 : 4}" ${off}>${esc(p.caption)}</textarea></label>
  ${p.channel === 'instagram' || p.channel === 'tiktok' ? `<label>Hashtags<input id="tags" data-edit="tags" value="${esc(p.tags.map((t) => '#' + t).join(' '))}" ${off}></label>` : ''}
  <div class="pic"><img src="${esc(core.photoUrl(S(), p.photo))}" alt="Photo for this post"><button class="sec" data-act="photos" ${off}>Change photo</button></div>
  <div class="two"><label>Day<input id="day" type="date" data-edit="day" value="${dayKey(p.at, w.tz)}" ${off}></label><label>Time<input id="time" type="time" data-edit="time" value="${timeKey(p.at, w.tz)}" ${off}></label></div></div>`;
}
function preview() {
  const p = current();
  if (!p) return '<div class="stage"><p class="state">Your first post shows up here.</p></div>';
  const w = ws(), src = esc(core.photoUrl(S(), p.photo)), sib = posts().filter((x) => x.group === p.group);
  const tags = p.tags.length ? `\n\n<em>${esc(p.tags.map((t) => '#' + t).join(' '))}</em>` : '';
  const look = {
    instagram: () => `<article class="card"><header>${ava(w)}<span><b>${esc(w.handle)}</b><small>${esc(w.city || w.name)}</small></span></header><img class="img" src="${src}" alt=""><div class="ico">${icon('heart', 24)}${icon('chat', 24)}${icon('send', 24)}</div><p><b>${esc(w.handle)}</b> ${esc(p.caption)}${tags}</p></article>`,
    facebook: () => `<article class="card"><header>${ava(w)}<span><b>${esc(w.name)}</b><small>${timeKey(p.at, w.tz)}</small></span></header><p>${esc(p.caption)}</p><img class="img" src="${src}" alt=""><div class="fb"><span>Like</span><span>Comment</span><span>Share</span></div></article>`,
    story: () => `<article class="phone"><canvas id="story" width="1080" height="1920" role="img" aria-label="Story: ${esc(p.caption)}"></canvas></article>`,
    tiktok: () => `<article class="phone"><img src="${src}" alt=""><div class="cap"><b>@${esc(w.handle)}</b><br>${esc(p.caption)}<br>${esc(p.tags.map((t) => '#' + t).join(' '))}</div><div class="rail">${icon('heart', 28)}${icon('chat', 28)}${icon('send', 28)}</div></article>`,
  }[p.channel]();
  const say = {
    draft: 'Waiting for your OK.', publishing: 'Going out right now.', posted: 'This one is out.', failed: 'This could not be posted.',
    due: 'It’s time. Copy the text, save the picture, and post it from your phone.',
    scheduled: auto(p.channel) ? 'Goes out by itself at the planned time.' : 'You get a reminder here at the planned time.',
  }[p.status];
  const acts = [];
  if (p.status === 'draft') acts.push(['approve', 'Approve']);
  if (open(p) && auto(p.channel)) acts.push(['postNow', p.status === 'failed' ? 'Try again' : 'Post now']);
  acts.push(['copy', 'Copy text'], ['save', 'Save picture']);
  if (open(p)) acts.push(['markPosted', 'I posted it']);
  if (p.status !== 'publishing') acts.push(['delete', 'Delete', 'bad']);
  return `<div class="stage"><div class="pick">${sib.map((x) => `<button data-act="sel" data-id="${x.id}" aria-pressed="${x === p}">${CHANNELS[x.channel].name}</button>`).join('')}</div>${look}
  <p class="state">${say}${p.note ? `<br>${esc(p.note)}` : ''}</p><div class="acts">${acts.map(([a, n, c]) => `<button data-act="${a}" data-id="${p.id}" class="${c || ''}">${n}</button>`).join('')}</div></div>`;
}
const rows = (list) => `<div class="list">${list.map((p) => `<button class="row ${p.id === ui.sel ? 'sel' : ''}" data-act="openpost" data-id="${p.id}"><time>${timeKey(p.at, ws().tz)}</time>${badge(p.channel)}<img src="${esc(core.photoUrl(S(), p.photo))}" alt="" loading="lazy"><span><b>${CHANNELS[p.channel].name}</b><span>${esc(p.caption)}</span></span>${st(p)}</button>`).join('')}</div>`;
function group(list) {
  const by = Map.groupBy ? Map.groupBy(list, (p) => dayKey(p.at, ws().tz)) : list.reduce((m, p) => { const k = dayKey(p.at, ws().tz); return m.set(k, [...(m.get(k) || []), p]); }, new Map());
  return [...by].map(([d, l]) => `<h3>${d === today() ? 'Today' : d === addDays(today(), 1) ? 'Tomorrow' : esc(fmtDay(d))}</h3>${rows(l)}`).join('');
}
function queue() {
  const all = posts(), w = ws(), q = ui.q.trim().toLowerCase();
  if (q) {
    const hit = all.filter((p) => `${core.fullCaption(p)} ${CHANNELS[p.channel].name}`.toLowerCase().includes(q));
    return `<div class="queue"><h2>${hit.length} result${hit.length === 1 ? '' : 's'}</h2>${group(hit)}</div>`;
  }
  const day = ui.day || today(), drafts = all.filter((p) => p.status === 'draft').length;
  const late = all.filter((p) => ['due', 'failed'].includes(p.status) && dayKey(p.at, w.tz) < day);
  const list = all.filter((p) => dayKey(p.at, w.tz) >= day);
  return `<div class="queue"><div class="week">${Array.from({ length: 7 }, (_, i) => addDays(today(), i)).map((d) => { const n = all.filter((p) => dayKey(p.at, w.tz) === d).length; return `<button data-act="day" data-id="${d}" aria-pressed="${d === day}" aria-label="${esc(fmtDay(d))}, ${n} posts"><span>${fmtDay(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b><small>${n || '–'}</small></button>`; }).join('')}</div>
  ${drafts ? `<div class="note"><span>${drafts} post${drafts > 1 ? 's need' : ' needs'} your OK</span><button class="sec" data-act="approveAll">Approve all</button></div>` : ''}
  ${late.length ? `<h3>Still waiting for you</h3>${rows(late)}` : ''}${group(list)}
  ${late.length || list.length ? '' : '<p class="empty">Nothing planned from this day on. Write one line in the Studio to fill the week.</p>'}</div>`;
}
function calendar() {
  const w = ws(), m = ui.month || today().slice(0, 7), first = m + '-01';
  const lead = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7, start = addDays(first, -lead), next = addDays(first, 32).slice(0, 7);
  const cells = Math.ceil((lead + (Date.parse(next + '-01') - Date.parse(first)) / 864e5) / 7) * 7, all = posts();
  return `<div class="queue"><div class="bar"><h2>${fmtDay(first, { month: 'long', year: 'numeric' })}</h2><button class="sec" data-act="month" data-id="${addDays(first, -1).slice(0, 7)}">Earlier</button><button class="sec" data-act="month" data-id="${next}">Later</button></div>
  <div class="month">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}${Array.from({ length: cells }, (_, i) => addDays(start, i)).map((d) => { const l = all.filter((p) => dayKey(p.at, w.tz) === d); return `<button data-act="day" data-id="${d}" aria-label="${esc(fmtDay(d))}, ${l.length} posts" class="${d.startsWith(m) ? '' : 'out'} ${d === today() ? 'today' : ''}">${+d.slice(8)}<span class="dots">${l.slice(0, 8).map((p) => `<i class="${p.channel}"></i>`).join('')}</span></button>`; }).join('')}</div></div>`;
}
function analytics() {
  const all = posts(), done = all.filter((p) => p.status === 'posted'), max = Math.max(1, ...CHANNEL_IDS.map((c) => done.filter((p) => p.channel === c).length));
  const runs = S().runs.filter((r) => r.ws === ws().id);
  return `<main class="one"><h1>What went out</h1><div class="figs"><div><b>${done.length}</b>posted</div><div><b>${all.filter((p) => p.status === 'scheduled').length}</b>scheduled</div><div><b>${all.filter((p) => ['due', 'failed', 'draft'].includes(p.status)).length}</b>waiting for you</div><div><b>${savedTime()}</b>saved this week, estimated</div></div>
  <h2>Posted by channel</h2>${CHANNEL_IDS.map((c) => { const n = done.filter((p) => p.channel === c).length; return `<div class="hb"><span>${CHANNELS[c].name}</span><div><i style="width:${n / max * 100}%"></i></div><b>${n}</b></div>`; }).join('')}
  <p class="hint">Likes and reach are not collected yet. You can see those in each app.</p>
  <h2 style="margin-top:30px">What you announced</h2><div class="runs">${runs.map((r) => `<div><b>${esc(r.line)}</b><br><span class="hint">${esc(fmtDay(dayKey(r.at, ws().tz)))}, ${r.added} posts${r.replaced ? `, replaced ${r.replaced} waiting ones` : ''}${{ claude: ', written by Claude', templates: ', from templates', example: ', example' }[r.writer]}</span></div>`).join('') || '<p class="hint">Nothing yet.</p>'}</div></main>`;
}
const wsFields = (w) => `<div class="two"><label>Café name<input name="name" id="f-name" required maxlength="60" value="${esc(w.name)}"></label><label>Instagram name<input name="handle" id="f-handle" maxlength="40" placeholder="yourcafe" value="${esc(w.handle)}"></label></div>
  <div class="two"><label>City<input name="city" id="f-city" maxlength="60" value="${esc(w.city)}"></label><label>Posts are written in<input name="language" id="f-lang" maxlength="30" value="${esc(w.language || 'English')}"></label></div>
  <label>How the café sounds<textarea name="voice" id="f-voice" rows="2" maxlength="400" placeholder="Warm and friendly, like a regular talking to a regular">${esc(w.voice)}</textarea></label>`;
function automations() {
  const w = ws(), c = conn();
  return `<main class="one"><h1>Café autopilot</h1><form id="auto">
  <div class="rule"><b>When</b><div><p>You send one line about what’s new at the café.</p></div></div>
  <div class="rule"><b>Do</b><div><p>Write a week of posts in the café’s own voice, with hashtags and a matching photo.</p>${wsFields(w)}</div></div>
  <div class="rule"><b>Do</b><div><p>Make a version for each channel and plan it at this time. TikTok gets the announcement only.</p>${CHANNEL_IDS.map((k) => `<div class="slot"><input type="checkbox" id="c-${k}" name="c-${k}" ${w.channels[k] ? 'checked' : ''}>${badge(k)}<label for="c-${k}">${CHANNELS[k].name}</label><input type="time" id="s-${k}" name="s-${k}" aria-label="${CHANNELS[k].name} time" value="${w.slots[k]}"></div>`).join('')}
  <div class="two"><label>Time zone<input name="tz" id="f-tz" value="${esc(w.tz)}" list="zones"></label><label>Minutes a post takes by hand<input name="minutes" id="f-min" type="number" min="0" max="120" value="${w.minutes}"></label></div><datalist id="zones">${(Intl.supportedValuesOf?.('timeZone') || []).map((z) => `<option>${z}`).join('')}</datalist></div></div>
  <div class="rule"><b>Then</b><div><label class="check"><input type="checkbox" id="f-auto" name="autopilot" ${w.autopilot ? 'checked' : ''}>Schedule everything without asking me first</label><p class="hint">Switched off, each post waits for your OK.</p></div></div>
  <div class="bar"><button class="pri">Save changes</button><button type="button" class="danger ghost" data-act="delws">Remove this café</button></div></form>
  <div class="rule" style="margin-top:28px"><b>Accounts</b><div>${api.mode === 'browser' ? '<p>Automatic posting to Facebook and Instagram needs the server version of Postbarista. Here you get reminders, with the text and picture ready to use.</p>'
    : c ? `<p>Connected to <b>${esc(c.page)}</b> on Facebook${c.instagram ? ' and its Instagram account' : '. No Instagram business account is linked to this Page'}.</p><button class="sec" data-act="disconnect">Disconnect</button>`
      : !api.data.publicUrl ? '<p>Set PUBLIC_URL on the server to connect Facebook and Instagram. Until then you get reminders, with the text and picture ready to use.</p>'
        : `<form id="meta" class="list"><label>Facebook Page ID<input name="pageId" id="m-page" inputmode="numeric" required></label><label>Page access token<input name="token" id="m-token" type="password" autocomplete="off" required></label><div><button class="pri">Connect</button></div></form>`}
  <p class="hint">TikTok is always by hand: it only opens automatic posting to apps it has reviewed.</p></div></div></main>`;
}

let storyJob = 0;
async function drawStory(canvas, p) {
  const onScreen = Boolean(canvas.id), job = onScreen ? ++storyJob : 0, w = ws(), img = new Image();
  img.src = core.photoUrl(S(), p.photo);
  await Promise.all([img.decode(), document.fonts.load('800 100px Figtree').catch(() => {})]);
  if (onScreen && job !== storyJob) return; // another post was opened meanwhile
  const g = canvas.getContext('2d'), W = 1080, H = 1920, k = Math.max(W / img.width, H / img.height);
  g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  const shade = g.createLinearGradient(0, H * 0.45, 0, H);
  shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#000d');
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  let size = 124, lines;
  do { // shrink until the headline fits in four lines
    g.font = `800 ${size}px Figtree, sans-serif`; lines = [''];
    for (const word of p.caption.split(/\s+/)) {
      const t = (lines.at(-1) + ' ' + word).trim();
      if (lines.at(-1) && g.measureText(t).width > W - 180) lines.push(word); else lines[lines.length - 1] = t;
    }
    size -= 8;
  } while (size > 50 && (lines.length > 4 || lines.some((l) => g.measureText(l).width > W - 180)));
  const lh = (size + 8) * 1.06;
  lines.forEach((l, i) => g.fillText(l, 90, H - 400 - (lines.length - 1 - i) * lh));
  g.font = '600 46px Figtree, sans-serif'; g.fillText('@' + w.handle, 90, H - 300);
}
async function pictureOf(p) {
  if (p.channel === 'story') { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; await drawStory(c, p); return c; }
  const img = new Image(); img.src = core.photoUrl(S(), p.photo); await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c;
}
// Stories that go out by themselves need their finished picture on the server.
let rendering = false;
async function renderStories() {
  if (rendering || api.mode !== 'server' || !auto('story')) return;
  rendering = true;
  try {
    for (const p of posts().filter((x) => x.channel === 'story' && x.status === 'scheduled' && !x.rendered)) {
      const c = await pictureOf(p);
      await api.server('render', { id: p.id, caption: p.caption, photo: p.photo, data: c.toDataURL('image/jpeg', 0.88) });
    }
  } catch (e) { console.warn(e); } finally { rendering = false; }
}

// ---- drawing and events ----
function render() {
  if (!S().workspaces.length) { $('#app').innerHTML = ''; if (!$('#dlg').open) cafeDialog(); return; }
  const id = document.activeElement?.id, el = document.activeElement, pos = el?.selectionStart;
  $('#app').innerHTML = shell(ui.view === 'analytics' ? analytics() : ui.view === 'automations' ? automations() : studio());
  if (id && $('#app').contains(document.getElementById(id))) { const n = document.getElementById(id); n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch { /* not a text field */ } }
  clock();
  const canvas = $('#story'); if (canvas) drawStory(canvas, current()).catch(() => {});
  renderStories();
}
function clock() { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleString('en', { timeZone: ws().tz, weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
let toastTimer;
function toast(t) { $('#toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 4500); }
async function run(fn, ok) { try { const r = await fn(); render(); if (ok) toast(ok); return r ?? true; } catch (e) { render(); toast(e.message || 'Something went wrong.'); return null; } }

function dialog(html, onSubmit, must) {
  const d = $('#dlg');
  d.innerHTML = `<form method="dialog">${html}</form>`;
  d.oncancel = must ? (e) => e.preventDefault() : null;
  d.firstChild.onsubmit = async (e) => { e.preventDefault(); if (await onSubmit(new FormData(e.target)) !== false) d.close(); };
  if (!d.open) d.showModal();
}
const ask = (title, body, yes, fn) => dialog(`<h2>${esc(title)}</h2><p>${esc(body)}</p><div class="bar"><button type="button" class="sec" data-act="close">Keep it</button><button class="pri">${esc(yes)}</button></div>`, fn);
function cafeDialog() {
  const must = !S().workspaces.length;
  dialog(`<h2>${must ? 'Welcome. Tell us about the café' : 'Add a café'}</h2>${wsFields({})}<div class="bar">${must ? '' : '<button type="button" class="sec" data-act="close">Cancel</button>'}<button class="pri">Add café</button></div>`, async (f) => {
    const id = await run(() => api.op({ type: 'saveWorkspace', workspace: { ...Object.fromEntries(f), tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }));
    if (!id) return false;
    setWs(id); render();
  }, must);
}
function setWs(id) { Object.assign(ui, { ws: id, sel: null, day: null, month: null, menu: false }); remember('ws', id); }
function photoDialog() {
  const p = current();
  dialog(`<h2>Choose a photo</h2><label class="upl">Upload your own photo<input type="file" id="file" accept="image/*"></label><div class="photos">${core.photosFor(S(), ws().id).map((x) => `<button type="button" data-act="setphoto" data-id="${x.id}" aria-label="${esc(x.about)}" aria-pressed="${x.id === p.photo}"><img src="${esc(x.url)}" alt="" loading="lazy"></button>`).join('')}</div><div class="bar"><button type="button" class="sec" data-act="close">Close</button></div>`, () => {});
}
async function uploadFile(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode().catch(() => { throw new Error('That picture could not be opened. Try a JPEG or PNG.'); });
    // Square, because Instagram and Facebook both show it well.
    const s = Math.min(img.width, img.height), out = api.mode === 'server' ? 1080 : 720, c = document.createElement('canvas');
    c.width = c.height = out;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out, out);
    g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, out, out);
    return await api.upload(ws(), c.toDataURL('image/jpeg', 0.85), file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '));
  } finally { URL.revokeObjectURL(url); }
}
async function savePicture(p) {
  const c = await pictureOf(p), blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)), name = `${p.channel}-${dayKey(p.at, ws().tz)}.jpg`;
  if (window.claude?.use) {
    const dl = await window.claude.use('downloads');
    if (!dl) throw new Error('Saving is not available here.');
    return dl.save({ filename: name, data: blob });
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const post = (id) => S().posts.find((p) => p.id === id);
const showPanel = () => { if (innerWidth <= 860) $('.panel')?.scrollIntoView({ block: 'start' }); };

const acts = {
  menu() { ui.menu = !ui.menu; render(); },
  ws(id) { setWs(id); render(); },
  newws() { ui.menu = false; render(); cafeDialog(); },
  nav(id) { if (id === 'queue' || id === 'calendar') { ui.view = 'studio'; ui.tab = id; ui.q = ''; } else { ui.view = id; if (id === 'studio') ui.tab = 'preview'; } render(); if (id === 'queue' || id === 'calendar') showPanel(); else scrollTo(0, 0); },
  tab(id) { ui.tab = id; ui.q = ''; render(); },
  day(id) { ui.day = id; ui.tab = 'queue'; render(); },
  month(id) { ui.month = id; render(); },
  sel(id) { ui.sel = id; render(); },
  openpost(id) { ui.sel = id; ui.tab = 'preview'; ui.q = ''; render(); showPanel(); },
  close() { $('#dlg').close(); },
  photos: photoDialog,
  async setphoto(id) { const p = current(); $('#dlg').close(); await run(() => api.op({ type: 'editPost', id: p.id, edit: { photo: id } }), 'Photo changed'); },
  approve(id) { ui.sel = id; run(() => api.op({ type: 'approve', id }), 'Approved'); },
  approveAll() { run(() => api.op({ type: 'approve', ws: ws().id }), 'All approved'); },
  postNow(id) { ask('Post this now?', `It goes out on ${CHANNELS[post(id).channel].name} right away.`, 'Post now', () => { ui.sel = id; run(() => api.op({ type: 'postNow', id }), 'Posting'); }); },
  markPosted(id) { ui.sel = id; run(() => api.op({ type: 'markPosted', id }), 'Marked as posted'); },
  delete(id) { const p = post(id); ask('Delete this post?', p.status === 'posted' ? 'It is removed from this list only. The post itself stays online.' : 'It will not go out.', 'Delete', () => { ui.sel = posts().find((x) => x.group === p.group && x !== p)?.id; run(() => api.op({ type: 'deletePost', id }), 'Deleted'); }); },
  async copy(id) { try { await navigator.clipboard.writeText(core.fullCaption(post(id))); toast('Text copied'); } catch { toast('Copying was blocked. Select the caption and copy it.'); } },
  async save(id) { try { await savePicture(post(id)); } catch (e) { if (e?.code !== 'declined') toast(e?.message || 'The picture was not saved.'); } },
  delws() { ask(`Remove ${ws().name}?`, 'Its planned posts, uploaded photos and history are deleted for good.', 'Remove', () => { const id = ws().id; ui.view = 'studio'; setWs(null); run(() => api.op({ type: 'removeWorkspace', ws: id })); }); },
  disconnect() { run(() => api.server('disconnect', { ws: ws().id }), 'Disconnected'); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) { if (!b.disabled) acts[b.dataset.act](b.dataset.id); } else if (ui.menu) { ui.menu = false; render(); }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'line') { ui.line = e.target.value; remember('line', ui.line); }
  if (e.target.id === 'search') { ui.q = e.target.value; if (ui.q) { ui.view = 'studio'; ui.tab = 'queue'; } render(); }
});
document.addEventListener('change', async (e) => {
  const k = e.target.dataset.edit;
  if (k) { const p = current(); ui.sel = p.id; await run(() => api.op({ type: 'editPost', id: p.id, edit: { [k]: e.target.value } }), 'Saved'); }
  if (e.target.id === 'file' && e.target.files[0]) { const p = current(), f = e.target.files[0]; if (await run(async () => { const id = await uploadFile(f); await api.op({ type: 'editPost', id: p.id, edit: { photo: id } }); }, 'Photo added')) $('#dlg').close(); }
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'line' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#ask').requestSubmit(); }
  if (e.key === 'Escape' && ui.menu) { ui.menu = false; render(); }
});
document.addEventListener('submit', async (e) => {
  if (e.target.closest('dialog')) return;
  e.preventDefault();
  const f = new FormData(e.target);
  if (e.target.id === 'ask' && !ui.busy) {
    const line = ui.line.trim();
    if (!line) { toast('Write one line about what’s new.'); $('#line').focus(); return; }
    ui.busy = { step: 0 }; render();
    const target = ws(), id = await run(async () => {
      try { return await api.generate(target, line, (n) => { if (ui.busy && n !== ui.busy.step) { ui.busy.step = n; render(); } }); } finally { ui.busy = null; }
    });
    if (id) { const d = dayKey(post(id).at, target.tz); Object.assign(ui, { sel: id, line: '', tab: 'preview', day: null }); remember('line', ''); render(); toast(`Your week is ready. It starts ${d === today() ? 'today' : fmtDay(d, { weekday: 'long' })}.`); }
  }
  if (e.target.id === 'auto') {
    const v = Object.fromEntries(f);
    await run(() => api.op({ type: 'saveWorkspace', ws: ws().id, workspace: { ...v, autopilot: f.has('autopilot'), channels: Object.fromEntries(CHANNEL_IDS.map((c) => [c, f.has('c-' + c)])), slots: Object.fromEntries(CHANNEL_IDS.map((c) => [c, v['s-' + c]])) } }), 'Saved');
  }
  if (e.target.id === 'meta') await run(() => api.server('connect', { ws: ws().id, ...Object.fromEntries(f) }), 'Connected');
});

await api.start(() => { if (!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(); });
render();
setInterval(clock, 20_000);
setInterval(async () => {
  if (ui.busy || document.hidden || $('#dlg').open) return;
  const before = JSON.stringify(S());
  await api.refresh().catch(() => {});
  if (JSON.stringify(S()) !== before && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render();
}, 10_000);
