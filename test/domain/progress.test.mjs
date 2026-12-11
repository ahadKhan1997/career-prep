import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackProgress, dsaBreakdown, streak } from '../../src/domain/progress.js';
import { makeAll, tab } from './fixtures.mjs';
import { TOPIC_TABS } from '../../src/schema.js';

test('trackProgress covers the 7 topic tabs in schema order and excludes Skipped from total', () => {
  const all = makeAll({
    tabs: {
      DSA: [
        { id: 'a', status: 'Done' },
        { id: 'b', status: 'Skipped' },
        { id: 'c', status: 'To do' },
        { id: 'd', status: 'In progress' },
      ],
    },
  });
  const out = trackProgress(all);
  assert.deepEqual(out.map((t) => t.tab), TOPIC_TABS);
  assert.deepEqual(out[0], { tab: 'DSA', done: 1, total: 3, pct: 33 });
  assert.deepEqual(out[1], { tab: 'System Design', done: 0, total: 0, pct: 0 });
});

test('dsaBreakdown groups by category (first-seen order) and difficulty, Skipped excluded', () => {
  const { rows } = tab('DSA', [
    { id: '1', category: 'Arrays & Hashing', difficulty: 'Easy', status: 'Done' },
    { id: '2', category: 'Arrays & Hashing', difficulty: 'Medium', status: 'To do' },
    { id: '3', category: 'Two Pointers', difficulty: 'Medium', status: 'Done' },
    { id: '4', category: 'Two Pointers', difficulty: 'Hard', status: 'Skipped' },
  ]);
  assert.deepEqual(dsaBreakdown(rows), {
    byCategory: [
      { category: 'Arrays & Hashing', done: 1, total: 2 },
      { category: 'Two Pointers', done: 1, total: 1 },
    ],
    byDifficulty: {
      Easy: { done: 1, total: 1 },
      Medium: { done: 1, total: 2 },
      Hard: { done: 0, total: 0 },
    },
  });
});

const plan = (pairs) => tab('Weekly Plan', pairs.map(([date, status], i) => ({ task_id: `t${i}`, date, status }))).rows;

test('streak counts consecutive days with a Done task, ending today', () => {
  const rows = plan([['2026-12-14', 'Done'], ['2026-12-15', 'Done'], ['2026-12-16', 'Done'], ['2026-12-16', 'To do']]);
  assert.equal(streak(rows, '2026-12-16'), 3);
});

test('streak ends yesterday when nothing is done yet today', () => {
  const rows = plan([['2026-12-14', 'Done'], ['2026-12-15', 'Done'], ['2026-12-16', 'To do']]);
  assert.equal(streak(rows, '2026-12-16'), 2);
});

test('streak across a gap returns only the run after the gap', () => {
  const rows = plan([['2026-12-10', 'Done'], ['2026-12-11', 'Done'], ['2026-12-13', 'Done'], ['2026-12-14', 'Done']]);
  assert.equal(streak(rows, '2026-12-14'), 2);
});

test('streak is 0 with nothing done today or yesterday; dd/mm/yyyy dates count', () => {
  assert.equal(streak(plan([['2026-12-10', 'Done']]), '2026-12-14'), 0);
  assert.equal(streak(plan([['13/12/2026', 'Done'], ['14/12/2026', 'Done']]), '2026-12-14'), 2);
});
