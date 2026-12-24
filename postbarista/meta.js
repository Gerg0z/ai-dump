// Posting to a Facebook Page and the Instagram business account linked to it,
// through Meta's Graph API.
const BASE = process.env.GRAPH_URL || 'https://graph.facebook.com/v24.0';

async function call(method, path, token, params = {}) {
  const body = new URLSearchParams(params);
  const url = `${BASE}/${path}${method === 'GET' && body.size ? '?' + body : ''}`;
  const res = await fetch(url, {
    method, body: method === 'POST' ? body : undefined,
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error?.message || `Meta answered ${res.status}`);
  return data;
}

export async function connect(pageId, token) {
  if (!/^\d+$/.test(pageId)) throw new Error('The Page ID is a number.');
  const page = await call('GET', pageId, token, { fields: 'name,instagram_business_account' });
  return { pageId, token, page: page.name, igId: page.instagram_business_account?.id || null };
}

export async function publish(conn, channel, imageUrl, caption, wait = 2000) {
  if (channel === 'facebook') {
    const r = await call('POST', `${conn.pageId}/photos`, conn.token, { url: imageUrl, caption });
    return r.post_id || r.id;
  }
  const media = channel === 'story' ? { image_url: imageUrl, media_type: 'STORIES' } : { image_url: imageUrl, caption };
  const { id } = await call('POST', `${conn.igId}/media`, conn.token, media);
  for (let i = 0; i < 30; i++) {
    const { status_code: s } = await call('GET', id, conn.token, { fields: 'status_code' });
    if (s === 'FINISHED') return (await call('POST', `${conn.igId}/media_publish`, conn.token, { creation_id: id })).id;
    if (s === 'ERROR' || s === 'EXPIRED') throw new Error('Instagram could not use this picture.');
    await new Promise((r) => setTimeout(r, wait));
  }
  throw new Error('Instagram took too long to accept the picture.');
}
