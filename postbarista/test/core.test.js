import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../public/core.js';
import { SAMPLE_PLAN } from '../public/sample.js';

const NOW = Date.parse('2026-10-14T06:00:00Z'); // 08:00 in Budapest
function cafe(extra = {}) {
  const state = core.emptyState();
  core.applyOp(state, { type: 'saveWorkspace', workspace: { name: 'Test Café', tz: 'Europe/Budapest', ...extra } }, NOW);
  return { state, ws: state.workspaces[0] };
}
const plan = core.checkPlan(SAMPLE_PLAN, core.PHOTOS);
const fill = (state, ws, now = NOW) => core.applyPlan(state, ws, 'x', plan, 'claude', core.firstDay(state, ws, now), now);

test('local times survive clock changes', () => {
  assert.equal(core.zoned('2026-10-24', '09:00', 'Europe/Budapest'), '2026-10-24T07:00:00.000Z');
  assert.equal(core.zoned('2026-10-25', '09:00', 'Europe/Budapest'), '2026-10-25T08:00:00.000Z');
  assert.equal(core.zoned('2026-03-08', '09:00', 'America/New_York'), '2026-03-08T13:00:00.000Z');
  assert.equal(core.zoned('2026-06-01', '00:30', 'Pacific/Auckland'), '2026-05-31T12:30:00.000Z');
});
test('a week is 4 launch posts and 3 a day after that', () => {
  const { state, ws } = cafe();
  assert.equal(fill(state, ws).length, 22);
  assert.equal(core.dayKey(state.posts[0].at, ws.tz), '2026-10-14');
  assert.equal(state.posts.filter((p) => p.channel === 'tiktok').length, 1);
});
test('the week starts tomorrow once a slot has passed', () => {
  const { state, ws } = cafe();
  assert.equal(core.firstDay(state, ws, NOW + 2 * 3600e3), '2026-10-15');
});
test('new news replaces waiting filler but keeps edited posts and other announcements', () => {
  const { state, ws } = cafe();
  fill(state, ws);
  const filler = state.posts.find((p) => p.kind === 'followup' && p.at.startsWith('2026-10-17'));
  core.applyOp(state, { type: 'editPost', id: filler.id, edit: { caption: 'Mine' } }, NOW);
  fill(state, ws);
  assert.equal(state.posts.filter((p) => p.kind === 'launch').length, 8);
  assert.ok(state.posts.some((p) => p.caption === 'Mine'));
  const seen = state.posts.map((p) => p.channel + core.dayKey(p.at, ws.tz));
  assert.equal(new Set(seen).size, seen.length, 'no channel has two posts on a day');
});
test('without autopilot posts wait for approval', () => {
  const { state, ws } = cafe({ autopilot: false });
  fill(state, ws);
  assert.equal(core.takeDue(state, () => true, NOW + 864e5).go.length, 0);
  core.applyOp(state, { type: 'approve', ws: ws.id });
  assert.ok(state.posts.every((p) => p.status === 'scheduled'));
});
test('due posts go out once; late ones become reminders', () => {
  const { state, ws } = cafe();
  fill(state, ws);
  const at = Date.parse('2026-10-14T07:00:30Z');
  assert.equal(core.takeDue(state, (p) => p.channel === 'instagram', at).go.length, 1);
  assert.equal(core.takeDue(state, () => true, at).go.length, 0);
  assert.equal(state.posts.find((p) => p.channel === 'tiktok').status, 'due');
  assert.equal(core.takeDue(state, () => true, at + 6 * 3600e3).go.length, 0);
  assert.match(state.posts.find((p) => p.channel === 'facebook').note, /was off/);
});
test('changing a slot moves waiting posts, switching a channel off removes them', () => {
  const { state, ws } = cafe();
  fill(state, ws);
  core.applyOp(state, { type: 'saveWorkspace', ws: ws.id, workspace: { ...ws, slots: { ...ws.slots, instagram: '10:30' }, channels: { ...ws.channels, facebook: false } } }, NOW);
  assert.ok(state.posts.filter((p) => p.channel === 'instagram').every((p) => core.timeKey(p.at, ws.tz) === '10:30'));
  assert.equal(state.posts.filter((p) => p.channel === 'facebook').length, 0);
});
test('bad input is refused', () => {
  const { state, ws } = cafe();
  fill(state, ws);
  const id = state.posts[0].id, edit = (e) => () => core.applyOp(state, { type: 'editPost', id, edit: e }, NOW);
  assert.throws(edit({ day: '2020-01-01' }), /passed/);
  assert.throws(edit({ time: '25:00' }), /Pick/);
  assert.throws(edit({ caption: ' ' }), /text/);
  assert.throws(edit({ photo: '../x' }), /gone/);
  assert.throws(() => core.checkPlan({ ...SAMPLE_PLAN, followups: [] }, core.PHOTOS), /incomplete/);
  assert.deepEqual(core.cleanTags('#a, #a  b!c <x>'), ['a', 'bc', 'x']);
});
test('templates pick a fitting photo and fill the week', () => {
  const { ws } = cafe();
  const p = core.templatePlan(ws, 'new matcha latte on the menu!', core.PHOTOS);
  assert.equal(p.launch.photo, 'matcha');
  assert.equal(p.followups.length, 6);
});
