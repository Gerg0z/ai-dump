// Runs the real server against stand-ins for Claude and Meta.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { SAMPLE_PLAN } from '../public/sample.js';

const seen = { claude: [], meta: [] };
let failMeta = false, base, child, fake;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-'));
const AUTH = 'Basic ' + Buffer.from('barista:secret').toString('base64');

before(async () => {
  fake = http.createServer(async (req, res) => {
    let b = ''; for await (const c of req) b += c;
    const json = (v, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)); };
    if (req.url.startsWith('/v1/messages')) {
      seen.claude.push({ headers: req.headers, body: JSON.parse(b) });
      return json({ id: 'msg_1', type: 'message', role: 'assistant', model: 'm', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(SAMPLE_PLAN) }], usage: { input_tokens: 1, output_tokens: 1 } });
    }
    seen.meta.push({ method: req.method, url: req.url, auth: req.headers.authorization, body: Object.fromEntries(new URLSearchParams(b)) });
    if (failMeta) return json({ error: { message: 'Token expired' } }, 400);
    if (req.url.includes('fields=name')) return json({ name: 'Test Page', instagram_business_account: { id: '222' } });
    if (req.url.includes('status_code')) return json({ status_code: 'FINISHED' });
    json({ id: '999' });
  });
  await new Promise((r) => fake.listen(0, '127.0.0.1', r));
  const up = `http://127.0.0.1:${fake.address().port}`;
  child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(import.meta.dirname, '..'),
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: dir, APP_PASSWORD: 'secret', PUBLIC_URL: 'https://cafe.example', ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: up, GRAPH_URL: up, NO_PROXY: '127.0.0.1', NODE_USE_ENV_PROXY: '' },
  });
  child.stderr.on('data', (d) => process.stderr.write(d));
  base = await new Promise((r, no) => { child.stdout.on('data', (d) => { const m = /http:\S+/.exec(d); if (m) r(m[0]); }); child.on('exit', no); });
});
after(() => { child.kill(); fake.close(); fs.rmSync(dir, { recursive: true }); });

const api = async (name, body, headers = {}) => {
  const r = await fetch(`${base}/api/${name}`, { method: body ? 'POST' : 'GET', headers: { Authorization: AUTH, 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
};
const until = async (f) => { for (let i = 0; i < 100; i++) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } throw new Error('timed out'); };
let ws;

test('the password protects everything except photos', async () => {
  assert.equal((await fetch(base + '/')).status, 401);
  assert.equal((await fetch(base + '/api/state')).status, 401);
  assert.equal((await fetch(base + '/photos/matcha.jpg')).status, 200);
  assert.equal((await fetch(base + '/', { headers: { Authorization: AUTH } })).status, 200);
  assert.equal((await api('op', { type: 'approve' }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await fetch(base + '/%2e%2e%2fserver.js', { headers: { Authorization: AUTH } })).status, 404);
  assert.equal((await fetch(base + '/media/%2e%2e%2fconnections.json', { headers: { Authorization: AUTH } })).status, 404);
});
test('one line becomes a planned week, written by Claude', async () => {
  ws = (await api('op', { type: 'saveWorkspace', workspace: { name: 'Test Café', tz: 'UTC' } })).result;
  const r = await api('generate', { ws, line: 'New pumpkin latte' });
  assert.equal(r.status, 200, r.error);
  assert.equal(r.state.posts.length, 22);
  const q = seen.claude[0].body;
  assert.match(q.messages[0].content, /New pumpkin latte/);
  assert.equal(q.output_config.format.type, 'json_schema');
});
test('connected accounts get the post, with the token kept on the server', async () => {
  const r = await api('connect', { ws, pageId: '111', token: 'tok-secret' });
  assert.deepEqual(r.connections[ws], { page: 'Test Page', instagram: true });
  assert.ok(!JSON.stringify(r).includes('tok-secret'));
  for (const channel of ['instagram', 'facebook', 'story']) {
    const p = r.state.posts.find((x) => x.channel === channel);
    await api('op', { type: 'postNow', id: p.id });
    await until(async () => (await api('state')).state.posts.find((x) => x.id === p.id).status === 'posted');
  }
  const sent = seen.meta.filter((m) => m.method === 'POST');
  assert.ok(sent.every((m) => m.auth === 'Bearer tok-secret'));
  const ig = sent.find((m) => m.url === '/222/media');
  assert.match(ig.body.image_url, /^https:\/\/cafe\.example\/photos\/\w+\.jpg$/);
  assert.match(ig.body.caption, /#pumpkinlatte/);
  assert.equal(sent.filter((m) => m.url === '/222/media_publish').length, 2);
  assert.equal(sent.filter((m) => m.url === '/111/photos').length, 1);
  assert.equal(sent.filter((m) => m.body.media_type === 'STORIES').length, 1);
});
test('a refused post says why and can be tried again', async () => {
  failMeta = true;
  const p = (await api('state')).state.posts.find((x) => x.channel === 'facebook' && x.status === 'scheduled');
  await api('op', { type: 'postNow', id: p.id });
  const failed = await until(async () => { const x = (await api('state')).state.posts.find((y) => y.id === p.id); return x.status === 'failed' && x; });
  assert.equal(failed.note, 'Token expired');
  failMeta = false;
  await api('op', { type: 'postNow', id: p.id });
  await until(async () => (await api('state')).state.posts.find((x) => x.id === p.id).status === 'posted');
});
test('uploads must be pictures', async () => {
  assert.equal((await api('upload', { ws, data: 'data:image/jpeg;base64,' + Buffer.from('<script>').toString('base64') })).status, 400);
  const jpg = fs.readFileSync(path.join(import.meta.dirname, '../public/photos/matcha.jpg')).toString('base64');
  const r = await api('upload', { ws, data: 'data:image/jpeg;base64,' + jpg });
  assert.equal((await fetch(`${base}/${r.state.uploads[0].url}`)).status, 200);
});
test('it will not start on the internet without a password', async () => {
  const c = spawn(process.execPath, ['server.js'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, HOST: '0.0.0.0', APP_PASSWORD: '', DATA_DIR: dir } });
  assert.equal(await new Promise((r) => c.on('exit', r)), 1);
});
