import { randomUUID } from 'node:crypto';
import { guard, json, body, Problem } from '../lib/http.js';
import { store } from '../lib/store.js';
import { submit, poll, download } from '../lib/openrouter.js';
import { MOVES } from '../public/moves.js';

const show = ({ polling_url, job_id, ...v }) => v;
const UUID = /^[0-9a-f-]{36}$/;
async function find(q) {
  const id = q.get('id') ?? '';
  const v = UUID.test(id) ? await store().get(id) : null;
  if (!v) throw new Problem(404, 'That video is no longer here.');
  return v;
}

export const GET = guard(async (_req, q) => {
  if (!q.has('id')) return json({ videos: (await store().list()).map(show) });
  const v = await find(q);
  if (!v.job_id || !['working', 'saving'].includes(v.status)) return json(show(v));

  const save = async (change) => { await store().set(v.id, change); return json(show({ ...v, ...change })); };
  const job = await poll(v);
  if (job.status === 'completed') {
    if (v.status !== 'saving') await store().set(v.id, { status: 'saving', progress: 100 });
    // If this fails the row stays on "saving", so the next check tries again.
    await store().put(`${v.id}.mp4`, await download(job));
    return save({ status: 'ready', progress: 100, cost: job.usage?.cost ?? null });
  }
  if (['failed', 'cancelled', 'expired'].includes(job.status)) {
    const error = typeof job.error === 'string' ? job.error : job.error?.message;
    return save({ status: 'failed', error: error || `The model stopped (${job.status}).`, cost: job.usage?.cost ?? null });
  }
  return typeof job.progress === 'number' && job.progress !== v.progress ? save({ progress: job.progress }) : json(show(v));
});

export const POST = guard(async (req) => {
  const b = await body(req);
  const prompt = String(b.prompt ?? '').trim().slice(0, 2500);
  const move = MOVES.find((m) => m.id === b.move) ?? MOVES[0];
  if (typeof b.model !== 'string' || !b.model) throw new Problem(400, 'Pick a model.');
  let image = null;
  if (b.image) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.image);
    if (!m) throw new Problem(400, 'That picture could not be read.');
    image = Buffer.from(m[1], 'base64');
  }
  if (!prompt && !image) throw new Problem(400, 'Add a picture or describe the shot.');

  const request = { model: b.model, prompt: [prompt, move.prompt].filter(Boolean).join('\n\n') || 'Bring this picture to life with natural, subtle motion.' };
  if (Number.isInteger(b.duration) && b.duration > 0) request.duration = b.duration;
  if (b.resolution) request.resolution = String(b.resolution);
  if (b.ratio) request.aspect_ratio = String(b.ratio);
  if (typeof b.audio === 'boolean') request.generate_audio = b.audio;
  if (image) request.frame_images = [{ type: 'image_url', image_url: { url: b.image }, frame_type: 'first_frame' }];

  // Written before anything is paid for, so a storage problem cannot lose a paid video.
  const v = {
    id: randomUUID(), created_at: new Date().toISOString(), status: 'submitting', prompt, move: move.id, model: b.model,
    settings: { duration: request.duration, resolution: request.resolution, ratio: request.aspect_ratio, audio: request.generate_audio },
    job_id: null, polling_url: null, progress: null, cost: null, error: null, has_poster: !!image,
  };
  if (image) await store().put(`${v.id}.jpg`, image);
  await store().add(v);
  let job;
  try { job = await submit(request); } catch (e) {
    const error = e.refused ? e.message : `${e.message} It may still have started: check your OpenRouter activity before trying again.`;
    await store().set(v.id, { status: 'failed', error });
    throw new Problem(e.status ?? 502, error);
  }
  const change = { status: 'working', job_id: job.id, polling_url: job.polling_url ?? null };
  await store().set(v.id, change).catch(() => store().set(v.id, change));
  return json(show({ ...v, ...change }), 201);
});

export const DELETE = guard(async (_req, q) => { await store().remove((await find(q)).id); return json({ ok: true }); });
