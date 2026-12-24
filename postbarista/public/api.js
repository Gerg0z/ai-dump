// Two ways to run: with the server (server.js), or as a plain web page that keeps
// everything in this browser. Both use the same rules from core.js.
import * as core from './core.js';
import { SAMPLE_WS, SAMPLE_LINE, SAMPLE_PLAN } from './sample.js';

const KEY = 'postbarista.v1';
export let mode = 'browser';
export let data = { state: core.emptyState(), writer: 'templates', connections: {}, publicUrl: false };
let sample = null;

async function call(name, body) {
  const res = await fetch('api/' + name, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .catch(() => { throw new Error('Could not reach the server.'); });
  const out = await res.json();
  if (!res.ok) throw new Error(out.error);
  data = out;
  return out.result;
}
function store() {
  try { localStorage.setItem(KEY, JSON.stringify(data.state)); }
  catch { throw new Error('This browser is out of space. Remove some uploaded photos.'); }
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return { ...core.emptyState(), ...s }; } catch { /* start fresh */ }
  const s = core.emptyState();
  const id = core.applyOp(s, { type: 'saveWorkspace', workspace: { ...SAMPLE_WS, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
  const ws = s.workspaces.find((w) => w.id === id);
  core.applyPlan(s, ws, SAMPLE_LINE, core.checkPlan(SAMPLE_PLAN, core.PHOTOS), 'example', core.firstDay(s, ws));
  return s;
}

export async function start(onChange) {
  try {
    const res = await fetch('api/state');
    if (res.ok && /json/.test(res.headers.get('content-type'))) { data = await res.json(); mode = 'server'; return; }
  } catch { /* no server: run in the browser */ }
  data.state = load();
  // On claude.ai the page can ask the viewer's own Claude.
  window.claude?.use?.('sample').then((s) => { if (s) { sample = s; data.writer = 'claude'; onChange(); } });
}
export async function refresh() {
  if (mode === 'server') return call('state');
  if (core.takeDue(data.state, () => false).changed) store();
}
export async function op(o) {
  if (mode === 'server') return call('op', o);
  const r = core.applyOp(data.state, o); store(); return r;
}
export async function generate(ws, line, onStep) {
  if (mode === 'server') return call('generate', { ws: ws.id, line });
  const { state } = data;
  const photos = core.photosFor(state, ws.id);
  let plan, writer = 'templates';
  if (sample) {
    const seen = ['"launch"', '"followups"'];
    try {
      const { text } = await sample(core.planPrompt(ws, line, photos, core.firstDay(state, ws)), {
        onText: ({ text: t }) => onStep(seen.filter((k) => t.includes(k)).length),
      });
      plan = core.checkPlan(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)), photos);
      writer = 'claude';
    } catch (e) {
      if (e instanceof SyntaxError) throw new Error('Claude sent an answer that could not be read. Try again.');
      if (e?.code === 'rate_limited') throw new Error('Claude is busy right now. Try again in a minute.');
      if (e?.code !== 'not_granted') throw e;
      sample = null; data.writer = 'templates';
    }
  }
  plan ??= core.templatePlan(ws, line, photos);
  const added = core.applyPlan(state, ws, line, plan, writer, core.firstDay(state, ws));
  store();
  return added[0].id;
}
export async function upload(ws, dataUrl, about) {
  if (mode === 'server') return call('upload', { ws: ws.id, data: dataUrl, about });
  const u = { id: core.newId(), ws: ws.id, about, url: dataUrl };
  data.state.uploads.unshift(u);
  try { store(); } catch (e) { data.state.uploads.shift(); throw e; }
  return u.id;
}
export const server = (name, body) => call(name, body);
