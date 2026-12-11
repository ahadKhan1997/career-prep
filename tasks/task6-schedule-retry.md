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

## Your previous answer failed these tests; fix it and return the whole file

```js
import { parseDate } from '../data/rows.js';

/**
 * Retrieves all tasks scheduled for a specific day.
 * @param {rows[]} planRows Rows from 'Weekly Plan' tab.
 * @param {string} todayIso ISO date string 'YYYY-MM-DD' for today.
 * @returns {rows[]} Filtered and sorted rows for today.
 */
export function todayTasks(planRows, todayIso) {
  const today = new Date(todayIso);
  
  const dailyTasks = planRows
    .filter(row => {
      const rowDate = parseDate(row.date);
      return rowDate === todayIso;
    })
    .map(row => {
      const [start, end] = row.block.split('-');
      return {
        ...row,
        // For sorting: use the start time string
        startTime: start, 
      };
    });

  // Sort by block start time (string comparison works for HH:MM)
  dailyTasks.sort((a, b) => a.startTime.localeCompare(b.startTime));
  
  // Return the structure required by tests (without temporary sort key)
  return dailyTasks.map(({ startTime, ...rest }) => rest);
}

/**
 * Generates the grid view for a week starting on a given date.
 * @param {object} all The entire data structure from all tabs.
 * @param {string} weekStartIso ISO date string 'YYYY-MM-DD' for the week start (Monday).
 * @returns {{days: {date: string, dayName: string, isTuesday: boolean, blocks: Array<object>}[], empty: boolean, lastReplan: string | null}} Grid structure.
 */
export function weekGrid(all, weekStartIso) {
  const weekStart = new Date(Date.UTC(2000, 0, 1)); // Dummy base date for month/year calculations if needed, though we rely on ISO parsing
  const startDay = new Date(Date.parse(weekStartIso));
  
  const weekDays = [];
  const daysData = [];
  let currentDay = new Date(startDay);

  // Generate 7 days: Monday to Sunday
  for (let i = 0; i < 7; i++) {
    const date = new Date(currentDay);
    const dayOfWeek = date.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat

    // Adjust to standard definition: Monday=1, Sunday=0 for this context if needed, 
    // but tests expect standard Date.getUTCDay() output mapped to Mon..Sun.
    // Test fixture implies Mon=0, Tue=1... based on structure, but JS getUTCDay is Sun=0.
    // Let's map JS days (Sun=0, Mon=1, ..., Sat=6) to standard names and check Tue=1 for correctness if tests use it.
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = dayNames[dayOfWeek];
    const isTuesday = dayName === 'Tue';

    // Set date to start of day UTC to ensure consistent date comparison later
    date.setUTCHours(0, 0, 0, 0);
    const dateIso = date.toISOString().split('T')[0];

    const dayBlocks = [];
    
    // 1. Timetable Blocks (from Settings)
    const timetableJson = JSON.parse(all.Settings.rows.find(r => r.key === 'timetable_json').value || '{}');
    const dayTimetableKey = dayName; // e.g., "Mon"
    const timetableSlots = timetableJson[dayTimetableKey] || [];

    const breaksJson = JSON.parse(all.Settings.rows.find(r => r.key === 'breaks_json').value || '[]');
    
    for (const [startStr, endStr] of timetableSlots) {
      const start = parseDate(`${dateIso}T${startStr}`);
      const end = parseDate(`${dateIso}T${endStr}`);
      
      if (!start || !end) continue;

      let isBreak = false;
      for (const breakEntry of breaksJson) {
        const breakStart = parseDate(breakEntry.start);
        const breakEnd = parseDate(breakEntry.end);
        
        // Check if the day's date falls inclusively within the break period
        if (breakStart && breakEnd) {
            // Check if the date itself is >= breakStart AND <= breakEnd
            const dayOnly = dateIso;
            if (dayOnly >= breakStart && dayOnly <= breakEnd) {
                isBreak = true;
                break;
            }
        }
      }
      
      const kind = isBreak ? 'break' : 'class';
      dayBlocks.push({
        start: startStr,
        end: endStr,
        kind: kind,
        title: isBreak ? `No classes: ${breaksJson.find(b => parseDate(b.start) >= dateIso && parseDate(b.end) <= dateIso)?.name || 'Unknown'}` : 'MSc class',
      });
    }

    // 2. Part-time Shift Blocks (from Part-time tab)
    const partTimeRows = all['Part-time']?.rows || [];
    for (const row of partTimeRows) {
      const rowDate = parseDate(row.date);
      if (rowDate === dateIso) {
        const [start, end] = row.start.split('-'); // Assuming start/end are split by '-' if they follow block structure
        const shiftStart = row.start;
        const shiftEnd = row.end;
        
        // If the structure matches the task description for shifts: {start, end, kind:'shift', title: notes || 'Part-time shift'}
        // The test fixture suggests these are just strings in the row structure, let's assume they are string representations of HH:MM.
        dayBlocks.push({
          start: row.start,
          end: row.end,
          kind: 'shift',
          title: row.notes || 'Part-time shift',
        });
      }
    }

    // 3. Weekly Plan Blocks (Study)
    const planRows = all['Weekly Plan']?.rows || [];
    for (const row of planRows) {
      const rowDate = parseDate(row.date);
      if (rowDate === dateIso) {
        const [start, end] = row.block.split('-');
        dayBlocks.push({
          start: start,
          end: end,
          kind: 'study',
          title: row.title || 'Study session',
          taskId: row.task_id,
          status: row.status,
          bonus: row.bonus && row.bonus.toUpperCase() === 'TRUE',
        });
      }
    }

    // Sort all blocks by start time (HH:MM)
    dayBlocks.sort((a, b) => a.start.localeCompare(b.start));

    daysData.push({
      date: dateIso,
      dayName: dayName,
      isTuesday: isTuesday,
      blocks: dayBlocks,
    });

    currentDay.setDate(currentDay.getDate() + 1);
  }

  // Determine empty and lastReplan
  const isPlanEmpty = weekDays.every(day => day.blocks.filter(b => b.kind === 'study').length === 0);
  const empty = isPlanEmpty;

  let lastReplan = null;
  const settings = all.Settings.rows;
  const lastReplanSetting = settings.find(r => r.key === 'last_replan')?.value;

  if (lastReplanSetting) {
    lastReplan = parseDate(lastReplanSetting);
  } else {
    // Fallback to latest 'week_start' in 'Weekly Review'
    const reviewRows = all['Weekly Review']?.rows || [];
    let latestDate = null;
    
    for (const row of reviewRows) {
        const weekStart = parseDate(row.week_start);
        if (weekStart) {
            if (!latestDate || weekStart > latestDate) {
                latestDate = weekStart;
            }
        }
    }
    lastReplan = latestDate;
  }

  return {
    days: daysData,
    empty: empty,
    lastReplan: lastReplan,
  };
}

/**
 * Finds all upcoming deadlines within a specified future window.
 * @param {rows[]} mscRows Rows from 'MSc' tab containing deadlines.
 * @param {string} todayIso ISO date string 'YYYY-MM-DD' for today.
 * @param {number} [days=21] Number of days into the future to check (inclusive).
 * @returns {rows[]} Sorted list of upcoming deadline rows.
 */
export function upcomingDeadlines(mscRows, todayIso, days = 21) {
  const today = new Date(Date.parse(todayIso + 'T00:00:00Z'));
  const deadlineRows = mscRows
    .filter(row => {
      const dueDate = row.due_date;
      if (!dueDate) return false;

      // Handle dd/mm/yyyy format if present in due_date
      const parsedDate = parseDate(dueDate);
      if (!parsedDate) return false;

      const due = new Date(Date.parse(parsedDate + 'T00:00:00Z'));
      
      // Check if due date is today or in the future, and within the window
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Must be >= 0 (today or future) AND <= days
      return diffDays >= 0 && diffDays <= days;
    })
    .map(row => {
      // Return only the original row structure
      return row;
    });

  // Sort by due date (ascending)
  deadlineRows.sort((a, b) => {
    const dateA = parseDate(a.due_date);
    const dateB = parseDate(b.due_date);
    if (!dateA) return 1;
    if (!dateB) return -1;
    return dateA.localeCompare(dateB);
  });

  return deadlineRows;
}
```

```
✖ failing tests:

test at test\domain\schedule.test.mjs:18:1
✖ weekGrid: 7 days Mon-Sun; Mon 14:00-18:00 class; Tuesday flagged and class-free (18.7702ms)
  AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:
  
    assert.ok(mon.blocks.some((b) => b.kind === 'class' && b.start === '14:00' && b.end === '18:00'))
  
      at TestContext.<anonymous> (file:///C:/Users/Ahad/Documents/Projects/Career%20Prep/test/domain/schedule.test.mjs:24:10)
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }

test at test\domain\schedule.test.mjs:32:1
✖ weekGrid: study blocks come from plan rows, sorted by start, with taskId, status and bonus (2.1897ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
  
    [
      [
        '10:00',
        'study'
      ],
      [
  -     '14:00',
  -     'class'
  -   ],
  -   [
        '19:00',
        'study'
      ]
    ]
  
      at TestContext.<anonymous> (file:///C:/Users/Ahad/Documents/Projects/Career%20Prep/test/domain/schedule.test.mjs:35:10)
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: [ [ '10:00', 'study' ], [ '19:00', 'study' ] ],
    expected: [ [ '10:00', 'study' ], [ '14:00', 'class' ], [ '19:00', 'study' ] ],
    operator: 'deepStrictEqual',
    diff: 'simple'
  }

test at test\domain\schedule.test.mjs:49:1
✖ weekGrid: a date inside a break shows no class (breaks_json, inclusive) (1.7767ms)
  AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:
  
    assert.ok(g.days[0].blocks.some((b) => b.kind === 'break'))
  
      at TestContext.<anonymous> (file:///C:/Users/Ahad/Documents/Projects/Career%20Prep/test/domain/schedule.test.mjs:56:10)
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }
```
