import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sheetTools } from '../../src/ai/tools.js';

const all = {
  'Weekly Plan': { rows: [
    { task_id: 'w1-1', date: '2026-12-14', block: '11:00-12:00', track: 'DSA', title: 'Two Sum', est_min: '60', status: 'To do', bonus: 'FALSE' },
    { task_id: 'w1-2', date: '2026-12-14', block: '09:30-11:00', track: 'Cloud', title: 'Regions', est_min: '90', status: 'Done', bonus: 'FALSE' },
    { task_id: 'w1-3', date: '2026-12-15', block: '09:30-10:00', track: 'DSA', title: 'Tomorrow', est_min: '30', status: 'To do', bonus: 'FALSE' },
  ] },
  DSA: { rows: [{ id: 'dsa-1', status: 'Done' }, { id: 'dsa-2', status: 'To do' }] },
};
const make = (over = {}) => {
  const calls = [];
  const client = { setTaskStatus: async (...a) => { calls.push(a); return { ok: true }; }, readAll: async () => all };
  const changed = [];
  const tools = sheetTools({ client, getAll: () => all, today: () => '2026-12-14', onChanged: () => changed.push(1), ...over });
  return { tools, calls, changed, byName: (n) => tools.find((t) => t.name === n) };
};

test('offers the three Sheet tools with descriptions and schemas', () => {
  const { tools } = make();
  assert.deepEqual(tools.map((t) => t.name), ['get_today_tasks', 'get_progress', 'mark_task_done']);
  for (const t of tools) { assert.ok(t.description.length > 20); assert.equal(typeof t.execute, 'function'); }
  assert.deepEqual(tools[2].inputSchema.required, ['task_id']);
});

test("get_today_tasks returns today's rows only, small and in time order", async () => {
  const { byName } = make();
  const out = await byName('get_today_tasks').execute({});
  assert.equal(out.date, '2026-12-14');
  assert.deepEqual(out.tasks.map((t) => t.task_id), ['w1-2', 'w1-1']);
  assert.deepEqual(Object.keys(out.tasks[0]).sort(), ['block', 'bonus', 'est_min', 'status', 'task_id', 'title', 'track']);
});

test('get_progress returns per-track done/total', async () => {
  const { byName } = make();
  const out = await byName('get_progress').execute({});
  const dsa = out.tracks.find((t) => t.tab === 'DSA');
  assert.deepEqual(dsa, { tab: 'DSA', done: 1, total: 2, pct: 50 });
});

test("mark_task_done calls setTaskStatus(id, 'Done', today) and returns {ok}", async () => {
  const { byName, calls, changed } = make();
  const out = await byName('mark_task_done').execute({ task_id: 'w1-1' });
  assert.deepEqual(calls, [['w1-1', 'Done', '2026-12-14']]);
  assert.deepEqual(out, { ok: true, task_id: 'w1-1' });
  assert.equal(changed.length, 1, 'the dashboard is told to refresh');
});

test('mark_task_done throws a readable error for an unknown task or a failed write', async () => {
  const { byName, calls } = make();
  await assert.rejects(byName('mark_task_done').execute({ task_id: 'nope' }), /nope/);
  await assert.rejects(byName('mark_task_done').execute({}), /task_id/);
  assert.equal(calls.length, 0);
  const failing = make({ client: { setTaskStatus: async () => ({ ok: false, reason: 'unavailable' }) } });
  await assert.rejects(failing.byName('mark_task_done').execute({ task_id: 'w1-1' }), /unavailable/);
});

test('tools read fresh data when the page has none loaded yet', async () => {
  const { byName } = make({ getAll: () => null });
  const out = await byName('get_today_tasks').execute({});
  assert.equal(out.tasks.length, 2);
});
