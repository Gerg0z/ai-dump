import { Problem } from './http.js';

const base = () => process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
const key = () => {
  if (!process.env.OPENROUTER_API_KEY) throw new Problem(503, 'Set OPENROUTER_API_KEY, then restart or redeploy.');
  return process.env.OPENROUTER_API_KEY;
};
// Links in job replies are absolute. The key only ever goes to OpenRouter itself.
function trusted(url) {
  const u = new URL(url), b = new URL(base());
  return u.origin === b.origin || (u.protocol === 'https:' && (u.hostname === 'openrouter.ai' || u.hostname.endsWith('.openrouter.ai')));
}
const resolve = (url) => new URL(url, base()).href;

async function call(url, init = {}) {
  let r;
  try {
    r = await fetch(url, {
      ...init, signal: AbortSignal.timeout(45000),
      headers: { authorization: `Bearer ${key()}`, 'content-type': 'application/json' },
    });
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new Problem(502, 'OpenRouter did not answer.');
  }
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const said = data?.error?.message ?? (typeof data?.error === 'string' ? data.error : '');
    const why = r.status === 401 ? 'OpenRouter did not accept the API key.'
      : r.status === 402 ? 'Your OpenRouter balance is too low for this video.'
      : r.status === 429 ? 'OpenRouter is limiting requests. Try again in a minute.'
      : `OpenRouter refused the request${said ? `: ${said}` : ` (${r.status}).`}`;
    const p = new Problem(502, why);
    p.refused = r.status < 500;
    throw p;
  }
  if (!data) throw new Problem(502, 'OpenRouter sent an unreadable answer.');
  return data;
}

export async function models() {
  const { data = [] } = await call(`${base()}/videos/models`);
  return data
    // Skip upscalers and models that need an input this app cannot give them.
    .filter((m) => !m.upscale_factor && !(m.required_input_modalities ?? []).some((x) => x === 'video' || x === 'audio'))
    .map((m) => ({
      id: m.id, name: m.name,
      needsImage: (m.required_input_modalities ?? []).includes('image'),
      image: (m.supported_frame_images ?? []).includes('first_frame'),
      durations: (m.supported_durations ?? []).filter((d) => d > 0),
      resolutions: m.supported_resolutions ?? [],
      ratios: m.supported_aspect_ratios ?? [],
      audio: !!m.generate_audio,
      prices: m.pricing_skus ?? {},
    }));
}
export const submit = (request) => call(`${base()}/videos`, { method: 'POST', body: JSON.stringify(request) });

export function poll(video) {
  const url = video.polling_url ? resolve(video.polling_url) : '';
  return call(url && trusted(url) ? url : `${base()}/videos/${encodeURIComponent(video.job_id)}`);
}
export async function download(job) {
  const url = job.unsigned_urls?.[0] ?? job.urls?.[0];
  if (!url) throw new Problem(502, 'The video finished, but OpenRouter gave no download link.');
  const full = resolve(url);
  const r = await fetch(full, {
    headers: trusted(full) ? { authorization: `Bearer ${key()}` } : {}, signal: AbortSignal.timeout(50000),
  }).catch(() => null);
  if (!r?.ok) throw new Problem(502, 'The video is finished, but downloading it failed. Trying again.');
  return Buffer.from(await r.arrayBuffer());
}
