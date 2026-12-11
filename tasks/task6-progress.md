# Task 6b: src/domain/progress.js

File path: `src/domain/progress.js` (pure module). Import `parseDate` from `'../data/rows.js'` and `TOPIC_TABS` from `'../schema.js'` (an array of the 7 topic tab names in order: DSA, System Design, OOP & LLD, Computer Networks, Cloud, Cyber Security, GenAI & Trends).

## Interfaces (export exactly these)

- `trackProgress(all) -> [{tab, done, total, pct}]`, one entry per `TOPIC_TABS` name in that order. `total` counts rows whose `status` is not `'Skipped'`; `done` counts `status === 'Done'`; `pct = total ? Math.round(done / total * 100) : 0`. A tab missing from `all` counts as 0/0.
- `dsaBreakdown(dsaRows) -> {byCategory: [{category, done, total}], byDifficulty: {Easy:{done,total}, Medium:{done,total}, Hard:{done,total}}}`. Skipped rows are excluded everywhere. Categories in first-seen order. All three difficulty keys are always present.
- `streak(planRows, todayIso) -> number`: collect the set of `parseDate(row.date)` for rows with `status === 'Done'`. If today is in the set, count back day by day from today; otherwise count back from yesterday. Return the number of consecutive days in the set. Step days with `Date.UTC` arithmetic.

## Data shapes

`rowsToObjects` (src/data/rows.js) turns a tab into rows like `{rowNumber, <header>: string, ...}`; every cell is a string, missing cells are `''`. `parseDate(s)` returns `'YYYY-MM-DD'` or `null` and accepts `YYYY-MM-DD` and `dd/mm/yyyy`: **always run Sheet dates through `parseDate`** before comparing. `all` is `{[tabName]: {headers, rows}}` with every tab. `Settings` rows are `{key, value}`.

## Test fixture (test/domain/fixtures.mjs)

```js
// Builds the readAll() shape ({tab: {headers, rows}}) from plain objects, via the real row mapper.
import { rowsToObjects } from '../../src/data/rows.js';
import { TABS } from '../../src/schema.js';

export const DEFAULT_SETTINGS = {
  start_date: '2026-12-14',
  phase1_end: '2027-02-28',
  phase2_end: '2027-05-30',
  target_date: '2027-08-22',
  maintenance_end: '2027-11-30',
  timetable_json: JSON.stringify({ Mon: [['14:00', '18:00']], Wed: [['09:00', '13:00']], Thu: [['09:00', '13:00']], Fri: [['09:00', '13:00']] }),
  breaks_json: '[]',
  last_replan: '2026-12-11',
};

export function settingsRows(overrides = {}) {
  const s = { ...DEFAULT_SETTINGS, ...overrides };
  return rowsToObjects([['key', 'value'], ...Object.entries(s)]);
}

export function tab(name, objects = []) {
  const headers = TABS.find((t) => t.name === name).headers;
  return { headers, rows: rowsToObjects([headers, ...objects.map((o) => headers.map((h) => o[h] ?? ''))]) };
}

export function makeAll(parts = {}) {
  const all = Object.fromEntries(TABS.map((t) => [t.name, tab(t.name)]));
  all.Settings = { headers: ['key', 'value'], rows: settingsRows(parts.settings) };
  for (const [name, objects] of Object.entries(parts.tabs ?? {})) all[name] = tab(name, objects);
  return all;
}
```

## Tests your file must pass (test/domain/progress.test.mjs)

```js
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
```
