import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import * as core from './public/core.js';
import * as meta from './meta.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT ?? 3000);
const PASSWORD = process.env.APP_PASSWORD || '';
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-6';
const LOCAL = ['127.0.0.1', 'localhost', '::1'];

if (!PASSWORD && (PUBLIC_URL || !LOCAL.includes(HOST))) {
  console.error('Set APP_PASSWORD before putting this on the internet.');
  process.exit(1);
}

// ---- storage: two small JSON files, written atomically ----
const MEDIA = path.join(DATA, 'media');
fs.mkdirSync(MEDIA, { recursive: true });
const read = (f, fallback) => {
  const file = path.join(DATA, f);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
};
const write = (f, v) => {
  const file = path.join(DATA, f);
  fs.writeFileSync(file + '.tmp', JSON.stringify(v), { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
};
const state = { ...core.emptyState(), ...read('state.json', {}) };
const connections = read('connections.json', {}); // holds access tokens, never sent to the browser
const save = () => write('state.json', state);
for (const p of state.posts) if (p.status === 'publishing') {
  p.status = 'due';
  p.note = 'The app stopped while sending this. Check whether it is online before posting it again.';
}
save();

// ---- writing with Claude ----
const claude = process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? new Anthropic() : null;
async function writeWeek(ws, line, photos, start) {
  if (!claude) return { plan: core.templatePlan(ws, line, photos), writer: 'templates' };
  const res = await claude.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: core.planSchema(photos.map((p) => p.id)) } },
    messages: [{ role: 'user', content: core.planPrompt(ws, line, photos, start) }],
  });
  if (res.stop_reason === 'refusal') throw new Error('Claude would not write this one. Try wording it differently.');
  if (res.stop_reason !== 'end_turn') throw new Error('Claude did not finish the week. Try again.');
  const json = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return { plan: core.checkPlan(JSON.parse(json), photos), writer: 'claude' };
}
function aiError(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'The Claude API key was not accepted. Check ANTHROPIC_API_KEY.';
  if (e instanceof Anthropic.RateLimitError) return 'Claude is busy right now. Try again in a minute.';
  if (e instanceof Anthropic.APIConnectionError) return 'Could not reach Claude. Check the internet connection.';
  if (e instanceof Anthropic.APIError) return `Claude returned an error: ${e.message}`;
  if (e instanceof SyntaxError) return 'Claude sent an answer that could not be read. Try again.';
  return e.message;
}

// ---- the clock ----
const canPublish = (p) => {
  const c = connections[p.ws];
  return Boolean(c && PUBLIC_URL && (p.channel === 'facebook' || (c.igId && (p.channel === 'instagram' || p.channel === 'story'))));
};
async function tick() {
  const { go, changed } = core.takeDue(state, canPublish);
  if (changed) save(); // "publishing" is on disk before anything is sent, so a crash can't post twice
  await Promise.all(go.map(async (p) => {
    try {
      const image = `${PUBLIC_URL}/${p.rendered || core.photoUrl(state, p.photo)}`;
      p.remoteId = await meta.publish(connections[p.ws], p.channel, image, core.fullCaption(p));
      p.status = 'posted'; p.postedAt = new Date().toISOString(); delete p.note;
    } catch (e) {
      p.status = 'failed';
      p.note = e.name === 'TimeoutError' ? 'Meta did not answer in time. Check whether the post is online before trying again.' : e.message;
    }
    save();
  }));
}
const timer = setInterval(() => tick().catch(console.error), 10_000);

// ---- http ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const hash = (s) => createHash('sha256').update(s).digest();
const allowed = (req) => {
  if (!PASSWORD) return LOCAL.includes((req.headers.host || '').replace(/:\d+$/, '').replace(/^\[|\]$/g, ''));
  const [, b64 = ''] = (req.headers.authorization || '').split(' ');
  return timingSafeEqual(hash(Buffer.from(b64, 'base64').toString().replace(/^[^:]*:/, '')), hash(PASSWORD));
};
const view = () => ({
  state, writer: claude ? 'claude' : 'templates', publicUrl: Boolean(PUBLIC_URL),
  connections: Object.fromEntries(Object.entries(connections).map(([k, c]) => [k, { page: c.page, instagram: Boolean(c.igId) }])),
});
async function body(req) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Error('Expected JSON.');
  const parts = []; let size = 0;
  for await (const c of req) { if ((size += c.length) > 6e6) throw new Error('That file is too large.'); parts.push(c); }
  return JSON.parse(Buffer.concat(parts).toString());
}
function saveJpeg(dataUrl) {
  const buf = Buffer.from(String(dataUrl).replace(/^data:image\/jpeg;base64,/, ''), 'base64');
  if (buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('Only pictures can be uploaded.');
  const name = `${randomUUID()}.jpg`;
  fs.writeFileSync(path.join(MEDIA, name), buf);
  return `media/${name}`;
}
const findWs = (id) => {
  const ws = state.workspaces.find((w) => w.id === id);
  if (!ws) throw new Error('Add your café first.');
  return ws;
};
const writing = new Set();
const routes = {
  async op(b) { const result = core.applyOp(state, b); if (b.type === 'removeWorkspace') { delete connections[b.ws]; write('connections.json', connections); } save(); if (b.type === 'postNow') tick().catch(console.error); return { result }; },
  async generate(b) {
    const ws = findWs(b.ws);
    const line = String(b.line || '').trim().slice(0, 500);
    if (!line) throw new Error("Write one line about what's new.");
    if (writing.has(ws.id)) throw new Error('A week is already being written.');
    writing.add(ws.id);
    try {
      const photos = core.photosFor(state, ws.id);
      const { plan, writer } = await writeWeek(ws, line, photos, core.firstDay(state, ws));
      const now = findWs(b.ws); // it may have changed while Claude was writing
      const added = core.applyPlan(state, now, line, plan, writer, core.firstDay(state, now));
      save();
      return { result: added[0].id };
    } catch (e) { throw new Error(aiError(e)); } finally { writing.delete(ws.id); }
  },
  async upload(b) {
    findWs(b.ws);
    const u = { id: core.newId(), ws: b.ws, about: String(b.about || '').slice(0, 120), url: saveJpeg(b.data) };
    state.uploads.unshift(u); save();
    return { result: u.id };
  },
  async render(b) { // the finished Story picture, with its headline, drawn by the browser
    const p = state.posts.find((x) => x.id === b.id);
    if (p?.channel === 'story' && p.caption === b.caption && p.photo === b.photo && p.status !== 'posted') { p.rendered = saveJpeg(b.data); save(); }
    return {};
  },
  async connect(b) {
    findWs(b.ws);
    if (!PUBLIC_URL) throw new Error('Set PUBLIC_URL first, so Instagram and Facebook can fetch the photos.');
    connections[b.ws] = await meta.connect(String(b.pageId || '').trim(), String(b.token || '').trim());
    write('connections.json', connections);
    return {};
  },
  async disconnect(b) { delete connections[b.ws]; write('connections.json', connections); return {}; },
};

export const server = http.createServer(async (req, res) => {
  const send = (code, data, type = 'application/json') => {
    res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Cache-Control': type === 'image/jpeg' ? 'public, max-age=86400' : 'no-cache' });
    res.end(type === 'application/json' ? JSON.stringify(data) : data);
  };
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    // Photos are public: Meta has to be able to fetch them.
    if (!/^\/(photos|media)\/[\w-]+\.jpg$/.test(url) && !allowed(req)) {
      if (PASSWORD) res.setHeader('WWW-Authenticate', 'Basic realm="Postbarista", charset="UTF-8"');
      return send(PASSWORD ? 401 : 403, { error: 'Not allowed.' });
    }
    if (url === '/api/state' && req.method === 'GET') return send(200, view());
    if (url.startsWith('/api/')) {
      const name = url.slice(5);
      if (req.method !== 'POST' || !Object.hasOwn(routes, name)) return send(404, { error: 'Not found.' });
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(403, { error: 'Not allowed.' });
      try {
        const out = await routes[name](await body(req));
        return send(200, { ...view(), ...out });
      } catch (e) { return send(400, { error: e.message }); }
    }
    const base = url.startsWith('/media/') ? DATA : path.join(ROOT, 'public');
    const file = path.join(base, url === '/' ? 'index.html' : url);
    if (!file.startsWith(base + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(404, { error: 'Not found.' });
    send(200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(500, { error: 'Something went wrong.' });
  }
});
server.on('close', () => clearInterval(timer));
server.listen(PORT, HOST, () => console.log(`Postbarista is running at http://${HOST}:${server.address().port} (writing with ${claude ? 'Claude' : 'templates, no API key set'})`));
