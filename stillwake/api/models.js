import { guard, json } from '../lib/http.js';
import { models } from '../lib/openrouter.js';

// Preferred in this order when DEFAULT_MODEL is not set. Matched against the live list.
const PREFER = [/^alibaba\/happy-?wan/, /^alibaba\/wan-3\.0$/, /^alibaba\/(wan|happy)/];

export const GET = guard(async () => {
  const list = await models();
  const pick = list.find((m) => m.id === process.env.DEFAULT_MODEL)
    ?? PREFER.map((re) => list.find((m) => re.test(m.id))).find(Boolean) ?? list[0];
  return json({ models: list, pick: pick?.id ?? null });
});
