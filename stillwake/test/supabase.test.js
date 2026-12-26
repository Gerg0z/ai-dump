import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { store } from '../lib/store.js';

test('Supabase: requests go to the right places with the right key', async () => {
  const seen = [];
  const s = http.createServer(async (q, r) => {
    let b = ''; for await (const c of q) b += c;
    seen.push({ at: `${q.method} ${q.url}`, b, h: q.headers });
    r.setHeader('content-type', 'application/json');
    if (q.url.includes('/sign/')) return r.end('{"signedURL":"/object/sign/stillwake/a.mp4?token=t"}');
    r.end(q.method === 'GET' ? '[{"id":"a"}]' : '');
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${s.address().port}`;
  Object.assign(process.env, { SUPABASE_URL: url + '/', SUPABASE_SERVICE_ROLE_KEY: 'old.jwt.key' });
  const db = store();
  assert.deepEqual(await db.get('a'), { id: 'a' });
  await db.add({ id: 'a' }); await db.set('a', { status: 'ready' }); await db.put('a.mp4', Buffer.from('x'));
  const r = await db.serve('a.mp4', null, 'clip.mp4');
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), `${url}/storage/v1/object/sign/stillwake/a.mp4?token=t&download=clip.mp4`);
  await db.remove('a');
  assert.deepEqual(seen.map((x) => x.at), ['GET /rest/v1/videos?id=eq.a', 'POST /rest/v1/videos', 'PATCH /rest/v1/videos?id=eq.a', 'POST /storage/v1/object/stillwake/a.mp4', 'POST /storage/v1/object/sign/stillwake/a.mp4', 'DELETE /storage/v1/object/stillwake', 'DELETE /rest/v1/videos?id=eq.a']);
  assert.equal(seen[3].h['content-type'], 'video/mp4');
  assert.equal(seen[0].h.authorization, 'Bearer old.jwt.key');
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_x';
  await store().list();
  assert.equal(seen.at(-1).h.authorization, undefined);
  s.close(); s.closeAllConnections();
});
