import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fake } from './fake-openrouter.js';
import { server } from '../server.js';

const or = fake(); let url, cookie, dir;
const JPG = 'data:image/jpeg;base64,/9j/4AAQ';
const call = (p, o = {}) => fetch(url + p, { ...o, headers: { cookie: cookie ?? '', ...o.headers } });
const post = (p, d) => call(p, { method: 'POST', body: JSON.stringify(d) });

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'sw-'));
  for (const k of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VERCEL', 'DEFAULT_MODEL']) delete process.env[k];
  Object.assign(process.env, { DATA_DIR: dir, APP_PASSCODE: 'a long passcode', OPENROUTER_API_KEY: 'k', OPENROUTER_BASE_URL: `http://127.0.0.1:${await or.listen()}/api/v1` });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  url = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); or.server.close(); server.closeAllConnections(); or.server.closeAllConnections(); await rm(dir, { recursive: true }); });

test('nothing opens without the passcode', async () => {
  for (const p of ['/api/videos', '/api/models', '/api/file?id=x']) assert.equal((await call(p)).status, 401);
  assert.equal((await post('/api/videos', { model: 'm', prompt: 'x' })).status, 401);
  assert.equal((await post('/api/login', { passcode: 'wrong' })).status, 401);
  assert.equal((await call('/api/videos', { headers: { cookie: `sw=${Date.now() + 1e6}.forged` } })).status, 401);
  assert.equal(or.seen.auth.length, 0);
  const r = await post('/api/login', { passcode: 'a long passcode' });
  cookie = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/api/videos')).status, 200);
});
test('models: Wan is picked, upscalers are left out', async () => {
  const d = await (await call('/api/models')).json();
  assert.equal(d.pick, 'alibaba/wan-3.0');
  assert.ok(!d.models.some((m) => m.id === 'other/upscaler'));
});
test('picture to video, start to finish', async () => {
  const v = await (await post('/api/videos', { model: 'alibaba/wan-3.0', prompt: 'waves', move: 'push', image: JPG, duration: 5, resolution: '720p', audio: false })).json();
  const sent = or.seen.posts.at(-1);
  assert.match(sent.prompt, /^waves\n\nCamera: .*push in/);
  assert.deepEqual(sent.frame_images, [{ type: 'image_url', image_url: { url: JPG }, frame_type: 'first_frame' }]);
  assert.equal(sent.generate_audio, false);
  let s; for (let i = 0; i < 3; i++) s = await (await call(`/api/videos?id=${v.id}`)).json();
  assert.equal(s.status, 'ready'); assert.equal(s.cost, 0.5); assert.equal(s.job_id, undefined);
  assert.equal(await (await call(`/api/file?id=${v.id}`)).text(), 'fake video bytes');
  const part = await call(`/api/file?id=${v.id}`, { headers: { range: 'bytes=5-9' } });
  assert.equal(part.status, 206); assert.equal(await part.text(), 'video');
  assert.equal((await call(`/api/videos?id=${v.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await call(`/api/file?id=${v.id}`)).status, 404);
});
test('a failed job and a refused request both say why', async () => {
  or.seen.end = 'failed';
  const v = await (await post('/api/videos', { model: 'm', prompt: 'x' })).json();
  let s; for (let i = 0; i < 3; i++) s = await (await call(`/api/videos?id=${v.id}`)).json();
  assert.equal(s.status, 'failed'); assert.match(s.error, /safety filter/);
  or.seen.failNext = 402;
  const r = await post('/api/videos', { model: 'm', prompt: 'x' });
  assert.equal(r.status, 502); assert.match((await r.json()).error, /balance/);
  assert.equal((await post('/api/videos', { model: 'm' })).status, 400);
});
test('files outside public/ are not served', async () => {
  for (const p of ['/..%2f.env', '/%2e%2e/server.js', '/..%2fpublic-x']) assert.equal((await call(p)).status, 404);
});
