import { guard, Problem } from '../lib/http.js';
import { store } from '../lib/store.js';

export const GET = guard(async (req, q) => {
  const id = q.get('id') ?? '';
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Problem(400, 'Unknown video.');
  if (q.get('poster')) return store().serve(`${id}.jpg`, req);
  return store().serve(`${id}.mp4`, req, q.get('save') ? `stillwake-${id.slice(0, 8)}.mp4` : '');
});
