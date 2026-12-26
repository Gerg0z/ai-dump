import { guard, json, login, signedIn, passcode, body, Problem } from '../lib/http.js';

export const GET = guard(async (req) => { passcode(); return json({ signedIn: signedIn(req) }); }, { open: true });

export const POST = guard(async (req) => {
  const cookie = login(req, (await body(req))?.passcode ?? '');
  if (!cookie) {
    await new Promise((r) => setTimeout(r, 1000)); // slows guessing
    throw new Problem(401, 'That passcode is not right.');
  }
  return json({ signedIn: true }, 200, { 'set-cookie': cookie });
}, { open: true });
