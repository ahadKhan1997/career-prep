# Task 6c: src/domain/schedule.js

File path: `src/domain/schedule.js` (pure module). Import `parseDate` from `'../data/rows.js'`.

## Interfaces (export exactly these)

- `todayTasks(planRows, todayIso) -> rows[]`: rows with `parseDate(row.date) === todayIso`, sorted by the block start time (`block` looks like `'10:00-11:30'`; start is the part before `-`).
- `weekGrid(all, weekStartIso) -> {days, empty, lastReplan}`
  - `days`: 7 entries for weekStart and the 6 days after: `{date, dayName, isTuesday, blocks}`. `dayName` is `'Mon'..'Sun'` from the real weekday (use `new Date(Date.UTC(y, m-1, d)).getUTCDay()`); `isTuesday = dayName === 'Tue'`.
  - Settings come from `all.Settings.rows` (`{key, value}`). `timetable_json` is JSON like `{"Mon": [["14:00","18:00"]], "Wed": [["09:00","13:00"]]}`. `breaks_json` is JSON like `[{"start":"2026-12-21","end":"2027-01-11","name":"Christmas"}]` (inclusive dates; may be `[]` or blank).
  - For each timetable slot on that weekday: if the date is inside any break, add `{start, end, kind:'break', title: 'No classes: ' + name}`; otherwise `{start, end, kind:'class', title:'MSc class'}`.
  - For each `all['Part-time'].rows` row whose `parseDate(date)` is that day: `{start, end, kind:'shift', title: notes || 'Part-time shift'}`.
  - For each `all['Weekly Plan'].rows` row whose `parseDate(date)` is that day: `{start, end, kind:'study', title, taskId: task_id, status, bonus: bonus.toUpperCase() === 'TRUE'}` with start/end split from `block`.
  - Sort each day's blocks by `start` (string compare of `HH:MM`).
  - `empty` is true when no `Weekly Plan` row falls in the 7 days.
  - `lastReplan`: `parseDate` of the Settings `last_replan` value; if that is null, the latest `parseDate(week_start)` in `all['Weekly Review'].rows`; else `null`.
- `upcomingDeadlines(mscRows, todayIso, days = 21) -> rows[]`: rows whose `parseDate(due_date)` is between today and today + `days` (both inclusive), sorted by due date. Rows without a valid date are dropped.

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

## Tests your file must pass (test/domain/schedule.test.mjs)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayTasks, weekGrid, upcomingDeadlines } from '../../src/domain/schedule.js';
import { makeAll, tab } from './fixtures.mjs';

const PLAN = [
  { task_id: 'w1-2', date: '2026-12-14', block: '19:00-20:00', track: 'Computer Networks', title: 'OSI model', status: 'To do', bonus: 'FALSE' },
  { task_id: 'w1-1', date: '2026-12-14', block: '10:00-11:30', track: 'DSA', title: 'Two Sum', status: 'Done', bonus: 'FALSE' },
  { task_id: 'w1-3', date: '15/12/2026', block: '09:00-13:00', track: 'DSA', title: 'Sliding window', status: 'To do', bonus: 'TRUE' },
];

test('todayTasks returns today\'s plan rows sorted by block start', () => {
  const rows = tab('Weekly Plan', PLAN).rows;
  assert.deepEqual(todayTasks(rows, '2026-12-14').map((r) => r.task_id), ['w1-1', 'w1-2']);
  assert.deepEqual(todayTasks(rows, '2026-12-15').map((r) => r.task_id), ['w1-3']); // dd/mm/yyyy date
});

test('weekGrid: 7 days Mon-Sun; Mon 14:00-18:00 class; Tuesday flagged and class-free', () => {
  const g = weekGrid(makeAll({ tabs: { 'Weekly Plan': PLAN } }), '2026-12-14');
  assert.equal(g.days.length, 7);
  assert.deepEqual(g.days.map((d) => d.dayName), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.deepEqual(g.days.map((d) => d.date), ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
  const mon = g.days[0];
  assert.ok(mon.blocks.some((b) => b.kind === 'class' && b.start === '14:00' && b.end === '18:00'));
  const tue = g.days[1];
  assert.equal(tue.isTuesday, true);
  assert.equal(mon.isTuesday, false);
  assert.ok(!tue.blocks.some((b) => b.kind === 'class'));
  assert.equal(g.empty, false);
});

test('weekGrid: study blocks come from plan rows, sorted by start, with taskId, status and bonus', () => {
  const g = weekGrid(makeAll({ tabs: { 'Weekly Plan': PLAN } }), '2026-12-14');
  const mon = g.days[0].blocks;
  assert.deepEqual(mon.map((b) => [b.start, b.kind]), [['10:00', 'study'], ['14:00', 'class'], ['19:00', 'study']]);
  assert.deepEqual(
    { start: mon[0].start, end: mon[0].end, kind: mon[0].kind, title: mon[0].title, taskId: mon[0].taskId, status: mon[0].status, bonus: mon[0].bonus },
    { start: '10:00', end: '11:30', kind: 'study', title: 'Two Sum', taskId: 'w1-1', status: 'Done', bonus: false },
  );
  assert.equal(g.days[1].blocks[0].bonus, true);
});

test('weekGrid: shifts come from Part-time', () => {
  const g = weekGrid(makeAll({ tabs: { 'Weekly Plan': PLAN, 'Part-time': [{ date: '2026-12-19', start: '18:00', end: '22:00', notes: 'Tesco' }] } }), '2026-12-14');
  const sat = g.days[5].blocks;
  assert.deepEqual(sat.map((b) => [b.kind, b.start, b.end]), [['shift', '18:00', '22:00']]);
});

test('weekGrid: a date inside a break shows no class (breaks_json, inclusive)', () => {
  const all = makeAll({
    settings: { breaks_json: JSON.stringify([{ start: '2026-12-21', end: '2027-01-11', name: 'Christmas' }]) },
    tabs: { 'Weekly Plan': [{ task_id: 'x', date: '2026-12-21', block: '10:00-11:00', title: 'x', status: 'To do' }] },
  });
  const g = weekGrid(all, '2026-12-21');
  for (const d of g.days) assert.ok(!d.blocks.some((b) => b.kind === 'class'), d.date);
  assert.ok(g.days[0].blocks.some((b) => b.kind === 'break'));
  // The week before is outside the break: Monday's class is there.
  assert.ok(weekGrid(all, '2026-12-14').days[0].blocks.some((b) => b.kind === 'class'));
});

test('weekGrid: a week with no plan rows is empty and reports last_replan from Settings (RF5)', () => {
  const g = weekGrid(makeAll({ tabs: { 'Weekly Plan': PLAN } }), '2026-12-28');
  assert.equal(g.empty, true);
  assert.equal(g.lastReplan, '2026-12-11');
  assert.equal(g.days.length, 7); // classes still shown
});

test('weekGrid: without last_replan, lastReplan falls back to the latest Weekly Review week, else null', () => {
  const noSetting = { last_replan: '' };
  const withReview = makeAll({ settings: noSetting, tabs: { 'Weekly Review': [{ week_start: '2026-12-07' }, { week_start: '14/12/2026' }] } });
  assert.equal(weekGrid(withReview, '2026-12-28').lastReplan, '2026-12-14');
  assert.equal(weekGrid(makeAll({ settings: noSetting }), '2026-12-28').lastReplan, null);
});

test('upcomingDeadlines keeps the next 21 days (inclusive), sorted by due date', () => {
  const rows = tab('MSc', [
    { module: 'A', assessment: 'late', due_date: '2027-01-20' },
    { module: 'B', assessment: 'soon', due_date: '20/12/2026' },
    { module: 'C', assessment: 'past', due_date: '2026-12-13' },
    { module: 'D', assessment: 'today', due_date: '2026-12-14' },
    { module: 'E', assessment: 'edge', due_date: '2027-01-04' },
    { module: 'F', assessment: 'nodate', due_date: '' },
  ]).rows;
  assert.deepEqual(upcomingDeadlines(rows, '2026-12-14').map((r) => r.assessment), ['today', 'soon', 'edge']);
  assert.deepEqual(upcomingDeadlines(rows, '2026-12-14', 60).map((r) => r.assessment), ['today', 'soon', 'edge', 'late']);
});
```
