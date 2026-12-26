// Runs the app on your own computer. On Vercel, public/ and api/ are served directly and this file is not used.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';

const here = import.meta.dirname;
try { process.loadEnvFile(path.join(here, '.env')); } catch {}
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain' };
const API = new Set(['login', 'models', 'videos', 'file']);
const LIMIT = 4.5e6; // the same body limit Vercel has

async function answer(req) {
  const { pathname } = new URL(req.url);
  const api = /^\/api\/(\w+)$/.exec(pathname)?.[1];
  if (api) {
    const fn = API.has(api) && (await import(`./api/${api}.js`))[req.method];
    return fn ? fn(req) : new Response('Not found', { status: 404 });
  }
  const file = path.join(here, 'public', path.normalize(decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
  if (!file.startsWith(path.join(here, 'public') + path.sep)) return new Response('Not found', { status: 404 });
  try { return new Response(await readFile(file), { headers: { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-cache' } }); }
  catch { return new Response('Not found', { status: 404 }); }
}
export const server = http.createServer(async (q, s) => {
  try {
    const parts = []; let size = 0;
    for await (const c of q) { size += c.length; if (size > LIMIT) { s.writeHead(413).end(); return; } parts.push(c); }
    const r = await answer(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, body: size ? Buffer.concat(parts) : undefined }));
    s.writeHead(r.status, Object.fromEntries(r.headers));
    r.body ? Readable.fromWeb(r.body).pipe(s) : s.end();
  } catch (e) { console.error(e); if (!s.headersSent) s.writeHead(500); s.end(); }
});
if (process.argv[1] === import.meta.filename) {
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '127.0.0.1', () => console.log(`Stillwake: http://localhost:${port}`));
}
