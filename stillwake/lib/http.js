import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

export class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });

export const guard = (fn, { open = false } = {}) => async (req) => {
  try {
    if (!open && !signedIn(req)) throw new Problem(401, 'Enter your passcode to continue.');
    return await fn(req, new URL(req.url).searchParams);
  } catch (e) {
    if (!(e instanceof Problem)) console.error(e);
    return json({ error: e instanceof Problem ? e.message : 'Something broke on the server. Its log has the details.' }, e.status ?? 500);
  }
};

const DAYS = 60;
const same = (a, b) => {
  const h = (s) => createHash('sha256').update(String(s)).digest();
  return timingSafeEqual(h(a), h(b));
};
export const passcode = () => {
  const p = process.env.APP_PASSCODE ?? '';
  if (p.length < 12) throw new Problem(503, 'Set APP_PASSCODE to 12 characters or more, then restart or redeploy.');
  return p;
};
// Signing with the passcode means changing it signs every device out.
const sign = (exp) => createHmac('sha256', 'stillwake:' + passcode()).update(String(exp)).digest('base64url');

export function signedIn(req) {
  const m = /(?:^|;\s*)sw=(\d+)\.([\w-]+)/.exec(req.headers.get('cookie') ?? '');
  return !!m && Number(m[1]) > Date.now() && same(m[2], sign(m[1]));
}
export function login(req, given) {
  if (!same(given, passcode())) return null;
  const exp = Date.now() + DAYS * 864e5;
  const secure = new URL(req.url).protocol === 'https:' || process.env.VERCEL ? '; Secure' : '';
  return `sw=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DAYS * 86400}${secure}`;
}
export async function body(req) {
  try { return await req.json(); } catch { throw new Problem(400, 'The request was not valid JSON.'); }
}
