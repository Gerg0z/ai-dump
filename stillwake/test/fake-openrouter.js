// Stands in for OpenRouter so tests cost nothing.
import http from 'node:http';
export function fake(video = Buffer.from('fake video bytes')) {
  const seen = { posts: [], polls: 0, auth: [], failNext: null, end: 'completed' };
  const s = http.createServer(async (q, r) => {
    let b = ''; for await (const c of q) b += c;
    seen.auth.push(q.headers.authorization);
    const base = `http://127.0.0.1:${s.address().port}`;
    const send = (o, c = 200) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (q.url === '/api/v1/videos/models') return send({ data: [
      { id: 'other/upscaler', name: 'Upscaler', upscale_factor: { min: 1, max: 4 } },
      { id: 'other/clip-1', name: 'Clip 1', supported_durations: [6], supported_resolutions: ['768p'], supported_aspect_ratios: ['16:9'], supported_frame_images: [], generate_audio: false, required_input_modalities: [], pricing_skus: null },
      { id: 'alibaba/wan-3.0', name: 'Alibaba: Wan 3.0', supported_durations: [2, 3, 4, 5, 6, 8, 10, 15, 30], supported_resolutions: ['480p', '720p', '1080p'], supported_aspect_ratios: ['16:9', '9:16', '1:1', '4:3', '3:4'], supported_frame_images: ['first_frame', 'last_frame'], generate_audio: true, required_input_modalities: [], pricing_skus: { duration_seconds_480p: '0.05', duration_seconds_720p: '0.10', duration_seconds_1080p: '0.20' } },
    ] });
    if (q.method === 'POST') {
      if (seen.failNext) { const f = seen.failNext; seen.failNext = null; return send({ error: { message: 'nope' } }, f); }
      seen.posts.push(JSON.parse(b)); seen.polls = 0;
      return send({ id: 'gen-vid-1', status: 'pending', polling_url: `${base}/api/v1/videos/gen-vid-1` }, 202);
    }
    if (q.url.endsWith('/content?index=0')) { r.writeHead(200, { 'content-type': 'video/mp4' }); return r.end(video); }
    if (++seen.polls < 3) return send({ id: 'gen-vid-1', status: 'in_progress', progress: seen.polls * 35 });
    send({ id: 'gen-vid-1', status: seen.end, error: seen.end === 'failed' ? 'Blocked by the safety filter' : undefined, unsigned_urls: [`${base}/api/v1/videos/gen-vid-1/content?index=0`], usage: { cost: 0.5 } });
  });
  return { server: s, seen, listen: (p = 0) => new Promise((ok) => s.listen(p, '127.0.0.1', () => ok(s.address().port))) };
}
