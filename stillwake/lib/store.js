// Two places to keep videos: Supabase when it is configured, a local folder when it is not.
import { mkdir, readFile, writeFile, rm, rename } from 'node:fs/promises';
import path from 'node:path';
import { Problem } from './http.js';

const TYPES = { mp4: 'video/mp4', jpg: 'image/jpeg' };
const BUCKET = 'stillwake';

function supabase() {
  const root = process.env.SUPABASE_URL.replace(/\/+$/, ''), k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // New-style keys (sb_secret_...) go in apikey only; the older JWT keys go in both.
  const auth = { apikey: k, ...(k.startsWith('sb_') ? {} : { authorization: `Bearer ${k}` }) };
  async function call(url, init = {}) {
    const r = await fetch(root + url, { ...init, headers: { ...auth, ...init.headers } }).catch(() => null);
    if (!r?.ok) {
      console.error('Supabase', init.method ?? 'GET', url, r?.status, await r?.text().catch(() => ''));
      throw new Problem(502, 'Supabase refused or did not answer. Check its keys and that schema.sql has been run.');
    }
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  const send = (method, url, data) => call(url, { method, body: JSON.stringify(data), headers: { 'content-type': 'application/json' } });
  const row = (id) => `/rest/v1/videos?id=eq.${encodeURIComponent(id)}`;
  return {
    list: () => call('/rest/v1/videos?select=*&order=created_at.desc&limit=200'),
    get: async (id) => (await call(row(id)))[0],
    add: (v) => send('POST', '/rest/v1/videos', v),
    set: (id, change) => send('PATCH', row(id), change),
    async remove(id) {
      await send('DELETE', `/storage/v1/object/${BUCKET}`, { prefixes: [`${id}.mp4`, `${id}.jpg`] });
      await call(row(id), { method: 'DELETE' });
    },
    put: (name, bytes) => call(`/storage/v1/object/${BUCKET}/${name}`, {
      method: 'POST', body: bytes, headers: { 'content-type': TYPES[name.split('.')[1]], 'x-upsert': 'true' },
    }),
    async serve(name, _req, saveAs) {
      const { signedURL } = await send('POST', `/storage/v1/object/sign/${BUCKET}/${name}`, { expiresIn: 3600 });
      const to = `${root}/storage/v1${signedURL}${saveAs ? `&download=${encodeURIComponent(saveAs)}` : ''}`;
      return new Response(null, { status: 302, headers: { location: to, 'cache-control': 'private, max-age=3000' } });
    },
  };
}

let queue = Promise.resolve();
function local() {
  const dir = process.env.DATA_DIR || path.resolve('.data'), db = path.join(dir, 'videos.json');
  const read = async () => {
    try { return JSON.parse(await readFile(db, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return []; throw e; }
  };
  const change = (fn) => {
    const run = queue.then(async () => {
      await mkdir(dir, { recursive: true });
      const next = fn(await read());
      await writeFile(db + '.tmp', JSON.stringify(next, null, 1));
      await rename(db + '.tmp', db);
    });
    queue = run.catch(() => {});
    return run;
  };
  return {
    list: read,
    get: async (id) => (await read()).find((v) => v.id === id),
    add: (v) => change((all) => [v, ...all]),
    set: (id, c) => change((all) => all.map((v) => (v.id === id ? { ...v, ...c } : v))),
    async remove(id) {
      await change((all) => all.filter((v) => v.id !== id));
      for (const x of ['mp4', 'jpg']) await rm(path.join(dir, `${id}.${x}`), { force: true });
    },
    async put(name, bytes) { await mkdir(dir, { recursive: true }); await writeFile(path.join(dir, name), bytes); },
    async serve(name, req, saveAs) {
      const bytes = await readFile(path.join(dir, name)).catch(() => { throw new Problem(404, 'That file is gone.'); });
      const headers = { 'content-type': TYPES[name.split('.')[1]], 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=3000' };
      if (saveAs) headers['content-disposition'] = `attachment; filename="${saveAs}"`;
      // Safari will not play video without range support.
      const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') ?? '');
      if (!m) return new Response(bytes, { headers });
      const from = Number(m[1]), to = Math.min(m[2] ? Number(m[2]) : Infinity, bytes.length - 1);
      if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${bytes.length}` } });
      return new Response(bytes.subarray(from, to + 1), { status: 206, headers: { ...headers, 'content-range': `bytes ${from}-${to}/${bytes.length}` } });
    },
  };
}

export function store() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabase();
  if (process.env.VERCEL) throw new Problem(503, 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy.');
  return local();
}
