// Rules shared by the server and the browser: planning a week, checking what the
// AI wrote, and moving posts through the queue. No DOM and no network in here.

export const CHANNELS = {
  instagram: { name: 'Instagram', slot: '09:00' },
  facebook: { name: 'Facebook', slot: '12:00' },
  story: { name: 'Story', slot: '19:00' },
  tiktok: { name: 'TikTok', slot: '09:00' },
};
export const CHANNEL_IDS = Object.keys(CHANNELS);
const DAYS = 7;

const P = (id, about, words) => ({ id, about, words, url: `photos/${id}.jpg` });
export const PHOTOS = [
  P('cappuccino', 'cappuccino with a latte-art heart on a dark table', 'pumpkin cappuccino latte spice autumn fall coffee drink'),
  P('lattes', 'three lattes among green plants', 'latte flat white oat spring coffee'),
  P('pour', 'milk being poured into a cup held in one hand', 'barista latte art milk workshop class'),
  P('glass', 'latte in a clear glass on a wooden table', 'chai glass vanilla cortado latte'),
  P('filter', 'black filter coffee from above', 'filter black americano brew morning batch'),
  P('espresso', 'portafilters with ground coffee and beans', 'espresso shot grinder machine'),
  P('beans', 'roasted coffee beans filling the frame', 'beans roast origin bag decaf blend'),
  P('iced', 'iced coffee with cream swirling in', 'iced cold summer brew ice lemonade tonic'),
  P('matcha', 'matcha latte with latte art', 'matcha green tea'),
  P('chocolate', 'hot chocolate being poured into a mug', 'chocolate cocoa winter mocha hot'),
  P('croissant', 'croissants dusted with sugar', 'croissant pastry bakery bake bread bun cinnamon roll'),
  P('cake', 'chocolate layer cake on a stand', 'cake birthday chocolate slice bake cookie brownie'),
  P('dessert', 'brownie with ice cream and caramel', 'dessert brownie ice cream caramel sweet'),
  P('toast', 'avocado toast with a fried egg', 'toast breakfast brunch egg avocado lunch sandwich food'),
  P('cheers', 'three hands bringing coffees together', 'friends meet event weekend community two offer'),
  P('room', 'bright café room with wooden tables', 'open opening hours space event music night'),
  P('lounge', 'café with armchairs and a big plant', 'cozy sit work laptop wifi evening'),
  P('bar', 'coffee bar with hanging bulbs', 'counter bar team hiring barista'),
  P('sign', 'lit café sign above the bar', 'sign new open'),
  P('terrace', 'French press on a table by large windows', 'terrace garden window rain outside'),
];

export const newId = () => crypto.randomUUID().slice(0, 13).replace('-', '');
export const emptyState = () => ({ workspaces: [], posts: [], uploads: [], runs: [] });

// ---- dates, always in the café's own time zone ----
export const dayKey = (when, tz) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(when));
export const timeKey = (when, tz) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(when));
export function addDays(day, n) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function zoned(day, time, tz) {
  const want = Date.parse(`${day}T${time}:00Z`);
  let at = want;
  // Two passes settle the offset, also around clock changes.
  for (let i = 0; i < 2; i++) at += want - Date.parse(`${dayKey(at, tz)}T${timeKey(at, tz)}:00Z`);
  return new Date(at).toISOString();
}

// ---- workspaces ----
const text = (v, max) => String(v ?? '').trim().slice(0, max);
const isTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'));
function validZone(tz) {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz; } catch { return 'UTC'; }
}
export function cleanWorkspace(w, old = {}) {
  const name = text(w.name, 60);
  if (!name) throw new Error('Give the café a name.');
  const minutes = Number(w.minutes ?? old.minutes ?? 12);
  const ws = {
    id: old.id || newId(), name,
    handle: text(w.handle, 40).replace(/^@/, '').replace(/[^\w.]/g, '') || name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30) || 'cafe',
    city: text(w.city, 60),
    voice: text(w.voice, 400) || 'Warm and friendly, short sentences, like a regular talking to a regular.',
    language: text(w.language, 30) || 'English',
    tz: validZone(w.tz || old.tz || 'UTC'),
    autopilot: w.autopilot !== false,
    minutes: Number.isFinite(minutes) ? Math.min(120, Math.max(0, minutes)) : 12,
    channels: {}, slots: {},
  };
  for (const c of CHANNEL_IDS) {
    ws.channels[c] = w.channels?.[c] !== false;
    ws.slots[c] = isTime(w.slots?.[c]) ? w.slots[c] : CHANNELS[c].slot;
  }
  if (!CHANNEL_IDS.some((c) => ws.channels[c])) throw new Error('Keep at least one channel on.');
  return ws;
}

// ---- what the AI is asked for, and the check on what comes back ----
const str = { type: 'string' };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export function planSchema(photoIds) {
  const day = { photo: { type: 'string', enum: photoIds }, headline: str, instagram: str, facebook: str, tiktok: str };
  return obj({ hashtags: { type: 'array', items: str }, launch: obj(day), followups: { type: 'array', items: obj(day) } });
}
export function planPrompt(ws, line, photos, firstDay) {
  const names = Array.from({ length: DAYS }, (_, i) =>
    new Date(addDays(firstDay, i) + 'T00:00:00Z').toLocaleDateString('en', { weekday: 'long', timeZone: 'UTC' }));
  return `You write the social posts for a café. The owner sent one line about what's new. Turn it into a week of posts.

<cafe>
Name: ${ws.name}
City: ${ws.city || 'not given'}
Voice: ${ws.voice}
</cafe>
<owner_line>${line}</owner_line>
<photos>
${photos.map((p) => `${p.id}: ${p.about}`).join('\n')}
</photos>

Write in ${ws.language}. Days: ${names.join(', ')}. "launch" is ${names[0]} and announces the news. "followups" has exactly ${DAYS - 1} entries, for ${names.slice(1).join(', ')} in that order. Each one takes a different angle (a moment of the day, a pairing, a question to regulars, the weekend) and mentions the news only where it fits.

For every day write:
- instagram: 1 to 3 short sentences, at most two emoji, no hashtags
- facebook: a little fuller, conversational, no hashtags
- tiktok: one punchy sentence, no hashtags
- headline: at most 6 words, printed large on the Story picture, no emoji
- photo: the id of the photo that fits best. Never describe something the photo contradicts, and vary the photos.
"hashtags": 5 tags without spaces, a mix of topic, café and local.

Only state facts from the owner's line and the café details. Never make up prices, discounts, ingredients, opening hours, events or reviews.

Answer with JSON only: {"hashtags":[...],"launch":{"photo","headline","instagram","facebook","tiktok"},"followups":[the same shape, ${DAYS - 1} times]}`;
}
export function checkPlan(raw, photos) {
  const ids = new Set(photos.map((p) => p.id));
  const day = (d) => {
    const out = { photo: ids.has(d?.photo) ? d.photo : photos[0].id };
    for (const k of ['headline', 'instagram', 'facebook', 'tiktok']) {
      out[k] = typeof d?.[k] === 'string' ? text(d[k], k === 'headline' ? 80 : 1800) : '';
      if (!out[k]) throw new Error('The AI left a post empty. Try again.');
    }
    return out;
  };
  if (!Array.isArray(raw?.followups) || raw.followups.length < DAYS - 1) throw new Error('The AI returned an incomplete week. Try again.');
  return { hashtags: cleanTags(raw.hashtags), launch: day(raw.launch), followups: raw.followups.slice(0, DAYS - 1).map(day) };
}
export function cleanTags(tags) {
  const list = Array.isArray(tags) ? tags : String(tags ?? '').split(/[\s,]+/);
  return [...new Set(list.map((t) => String(t).replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 40)).filter(Boolean))].slice(0, 10);
}

// ---- the writer used when no AI is available (English only) ----
export function templatePlan(ws, line, photos) {
  const news = text(line, 200).replace(/[.!\s]+$/, '');
  const News = news[0].toUpperCase() + news.slice(1);
  const words = news.toLowerCase().match(/[\p{L}]{3,}/gu) || [];
  const has = (p, w) => (p.words || '').split(' ').includes(w);
  // A rare word ("matcha") says more about the picture than a common one ("latte").
  const score = (p) => words.reduce((n, w) => n + (has(p, w) ? 1 / photos.filter((x) => has(x, w)).length : 0), 0);
  const main = photos.reduce((a, b) => (score(b) > score(a) ? b : a)).id;
  const topic = words.filter((w) => !['new', 'now', 'the', 'our', 'and', 'for', 'from', 'menu', 'with', 'this', 'are'].includes(w)).slice(0, 2).join('');
  const D = (photo, headline, instagram, facebook, tiktok) => ({ photo, headline, instagram, facebook, tiktok });
  return checkPlan({
    hashtags: [topic, ws.handle.replace(/\W/g, ''), ws.city && ws.city + 'coffee', 'coffeelovers', 'shoplocal', 'cafelife'].filter(Boolean).slice(0, 5),
    launch: D(main, news.split(/[,.]/)[0], `${News}. Come by and say hi ☕`, `${News}. Drop in at ${ws.name} and tell us what you think.`, `${News}.`),
    followups: [
      D('filter', 'First cup of the day', 'Slow start or fast start? Either way, we have the coffee on.', 'How do you take your first coffee of the day? Tell us below and we will know next time you walk in.', 'POV: the first coffee of the day.'),
      D(main, 'Have you tried it yet?', `Still on our minds: ${news}. Have you been in yet?`, `In case you missed it: ${news}. Bring someone who would like it too.`, `Did you hear? ${News}.`),
      D('cheers', 'Bring a friend', 'Coffee tastes better with company. Who are you bringing?', 'Tag the friend you owe a coffee. We will save you both a warm welcome.', 'Send this to someone who owes you a coffee.'),
      D('pour', 'Made by hand', 'Every cup, poured by hand.', 'A small thing we never get tired of: pouring your coffee and getting it just right.', 'Wait for the pour.'),
      D('lounge', 'Take your time', 'Some days are for sitting a little longer.', 'No rush today. Find a seat and stay a while.', 'Your new favourite seat, found.'),
      D('lattes', 'See you this week', 'Thank you for this week. Same place, next cup?', 'Thank you to everyone who came by this week. We loved having you.', 'One more round?'),
    ],
  }, photos);
}

// ---- turning a plan into queued posts ----
const waiting = (p) => p.status === 'scheduled' || p.status === 'draft';
export function firstDay(state, ws, now = Date.now()) {
  const on = CHANNEL_IDS.filter((c) => ws.channels[c]);
  const busy = new Set(state.posts.filter((p) => p.ws === ws.id && p.kind === 'launch' && waiting(p)).map((p) => dayKey(p.at, ws.tz)));
  let day = dayKey(now, ws.tz);
  if (on.some((c) => Date.parse(zoned(day, ws.slots[c], ws.tz)) <= now)) day = addDays(day, 1);
  while (busy.has(day)) day = addDays(day, 1);
  return day;
}
export function applyPlan(state, ws, line, plan, writer, start, now = Date.now()) {
  const campaign = newId();
  const mine = state.posts.filter((p) => p.ws === ws.id);
  // A new announcement replaces the waiting filler, but never anything the owner edited.
  const dropped = new Set(mine.filter((p) => p.kind === 'followup' && waiting(p) && !p.edited).map((p) => p.id));
  const kept = mine.filter((p) => !dropped.has(p.id));
  const added = [];
  [plan.launch, ...plan.followups].forEach((d, i) => {
    const day = addDays(start, i);
    const group = newId();
    for (const channel of CHANNEL_IDS) {
      if (!ws.channels[channel] || (i > 0 && channel === 'tiktok')) continue;
      const at = zoned(day, ws.slots[channel], ws.tz);
      if (i > 0 && kept.some((p) => p.channel === channel && dayKey(p.at, ws.tz) === day)) continue;
      added.push({
        id: newId(), ws: ws.id, campaign, group, kind: i ? 'followup' : 'launch', channel, at,
        caption: channel === 'story' ? d.headline : d[channel],
        tags: channel === 'instagram' || channel === 'tiktok' ? plan.hashtags : [],
        photo: d.photo, status: ws.autopilot ? 'scheduled' : 'draft',
      });
    }
  });
  state.posts = state.posts.filter((p) => !dropped.has(p.id)).concat(added);
  state.runs = [{ ws: ws.id, at: new Date(now).toISOString(), line, writer, added: added.length, replaced: dropped.size }, ...state.runs].slice(0, 200);
  return added;
}

export const photosFor = (state, wsId) =>
  state.uploads.filter((u) => u.ws === wsId).map((u) => ({ id: u.id, about: u.about || 'photo uploaded by the owner', words: (u.about || '').toLowerCase(), url: u.url })).concat(PHOTOS);
export const photoUrl = (state, id) => (state.uploads.find((u) => u.id === id) || PHOTOS.find((p) => p.id === id) || PHOTOS[0]).url;
export const fullCaption = (p) => [p.caption, p.tags.map((t) => '#' + t).join(' ')].filter(Boolean).join('\n\n');

// ---- every change the screens can make, except generating and uploading ----
export function applyOp(state, op, now = Date.now()) {
  const ws = state.workspaces.find((w) => w.id === op.ws);
  const post = state.posts.find((p) => p.id === op.id);
  const needPost = () => {
    if (!post) throw new Error('That post no longer exists.');
    if (post.status === 'publishing') throw new Error('This post is going out right now.');
    return post;
  };
  switch (op.type) {
    case 'saveWorkspace': {
      const clean = cleanWorkspace(op.workspace || {}, ws);
      if (ws) {
        const autopilotOn = clean.autopilot && !ws.autopilot;
        // Waiting posts follow a changed time or a channel that was switched off.
        state.posts = state.posts.filter((p) => p.ws !== ws.id || !waiting(p) || clean.channels[p.channel]);
        for (const p of state.posts) if (p.ws === ws.id && waiting(p) && Date.parse(p.at) > now) {
          const wasSlot = timeKey(p.at, ws.tz) === ws.slots[p.channel];
          const at = zoned(dayKey(p.at, ws.tz), wasSlot ? clean.slots[p.channel] : timeKey(p.at, ws.tz), clean.tz);
          if (Date.parse(at) > now) p.at = at;
          if (autopilotOn) p.status = 'scheduled';
        }
        Object.assign(ws, clean);
      } else state.workspaces.push(clean);
      return clean.id;
    }
    case 'removeWorkspace':
      state.workspaces = state.workspaces.filter((w) => w.id !== op.ws);
      for (const k of ['posts', 'runs', 'uploads']) state[k] = state[k].filter((x) => x.ws !== op.ws);
      return;
    case 'editPost': {
      const p = needPost();
      if (p.status === 'posted') throw new Error('This post is already out.');
      const e = op.edit || {};
      if ('caption' in e) { const c = text(e.caption, 1800); if (!c) throw new Error('A post needs some text.'); p.caption = c; }
      if ('tags' in e) p.tags = cleanTags(e.tags);
      if ('photo' in e) {
        if (!photosFor(state, p.ws).some((x) => x.id === e.photo)) throw new Error('That photo is gone.');
        p.photo = e.photo;
      }
      if ('day' in e || 'time' in e) {
        const { tz } = state.workspaces.find((w) => w.id === p.ws);
        const day = e.day ?? dayKey(p.at, tz), time = e.time ?? timeKey(p.at, tz);
        if (!isDay(day) || !isTime(time)) throw new Error('Pick a day and a time.');
        const at = zoned(day, time, tz);
        if (Date.parse(at) <= now) throw new Error('That time has already passed.');
        p.at = at;
        if (p.status !== 'draft') p.status = 'scheduled';
        delete p.note;
      }
      p.edited = true;
      delete p.rendered;
      return;
    }
    case 'deletePost': needPost(); state.posts = state.posts.filter((p) => p !== post); return;
    case 'approve':
      for (const p of state.posts) if (p.status === 'draft' && (op.id ? p.id === op.id : p.ws === op.ws)) p.status = 'scheduled';
      return;
    case 'postNow': {
      const p = needPost();
      if (p.status === 'posted') throw new Error('This post is already out.');
      p.at = new Date(now).toISOString(); p.status = 'scheduled'; delete p.note;
      return;
    }
    case 'markPosted': { const p = needPost(); p.status = 'posted'; p.postedAt = new Date(now).toISOString(); delete p.note; return; }
    default: throw new Error('Unknown action.');
  }
}

// Posts whose time has come. canPublish(post) says whether the server can send it itself;
// everything else becomes "due", a reminder for the owner to post it by hand.
const LATE = 2 * 60 * 60 * 1000;
export function takeDue(state, canPublish, now = Date.now()) {
  const go = [];
  let changed = false;
  for (const p of state.posts) {
    if (p.status !== 'scheduled' || Date.parse(p.at) > now) continue;
    changed = true;
    if (!canPublish(p)) p.status = 'due';
    else if (now - Date.parse(p.at) > LATE) { p.status = 'due'; p.note = 'The app was off at the planned time, so this was not posted late on its own.'; }
    else { p.status = 'publishing'; go.push(p); }
  }
  return { go, changed };
}
