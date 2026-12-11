# Task 6a: src/domain/phase.js

File path: `src/domain/phase.js` (pure module). Import `parseDate` from `'../data/rows.js'`.

## Interfaces (export exactly these)

- `currentPhase(settingsRows, todayIso) -> {number: 1|2|3|4, name: string, daysToTarget: number}`
  - `settingsRows` is an array of `{key, value}` rows (the `Settings` tab). Read `phase1_end`, `phase2_end`, `target_date` by key and parse each with `parseDate`.
  - `today <= phase1_end` → 1 `'Foundations'` (this includes dates before `start_date`); `<= phase2_end` → 2 `'Core'`; `<= target_date` → 3 `'Interview mode'`; later → 4 `'Maintenance'`. End dates are inclusive.
  - `daysToTarget` = whole calendar days from today to `target_date`, never below 0. Compute with `Date.UTC` on the ISO parts (no local time zones).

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

## Tests your file must pass (test/domain/phase.test.mjs)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentPhase } from '../../src/domain/phase.js';
import { settingsRows } from './fixtures.mjs';

const S = settingsRows();

test('currentPhase follows the phase end dates (inclusive)', () => {
  assert.equal(currentPhase(S, '2026-12-14').number, 1);
  assert.equal(currentPhase(S, '2027-02-28').number, 1);
  assert.equal(currentPhase(S, '2027-03-01').number, 2);
  assert.equal(currentPhase(S, '2027-05-30').number, 2);
  assert.equal(currentPhase(S, '2027-05-31').number, 3);
  assert.equal(currentPhase(S, '2027-08-22').number, 3);
  assert.equal(currentPhase(S, '2027-08-23').number, 4);
});

test('currentPhase names come from the spec', () => {
  assert.equal(currentPhase(S, '2027-01-10').name, 'Foundations');
  assert.equal(currentPhase(S, '2027-04-01').name, 'Core');
  assert.equal(currentPhase(S, '2027-07-01').name, 'Interview mode');
  assert.equal(currentPhase(S, '2027-09-01').name, 'Maintenance');
});

test('daysToTarget counts calendar days to target_date', () => {
  assert.equal(currentPhase(S, '2026-12-14').daysToTarget, 251);
  assert.equal(currentPhase(S, '2027-08-22').daysToTarget, 0);
  assert.equal(currentPhase(S, '2027-08-25').daysToTarget, 0); // never negative
});

test('before start_date counts as phase 1; settings dates may be dd/mm/yyyy (en_IE)', () => {
  assert.equal(currentPhase(S, '2026-12-01').number, 1);
  const ie = settingsRows({ phase1_end: '28/02/2027', target_date: '22/08/2027' });
  assert.equal(currentPhase(ie, '2027-03-01').number, 2);
  assert.equal(currentPhase(ie, '2026-12-14').daysToTarget, 251);
});
```

## Your previous answer failed these tests; fix it and return the whole file

```js
import { parseDate } from '../data/rows.js';

/**
 * Determines the current operational phase based on the given settings and the current date.
 *
 * @param {Array<{key: string, value: string}>} settingsRows - Array of settings rows from the Settings tab.
 * @param {string} todayIso - The current date in ISO format ('YYYY-MM-DD').
 * @returns {{number: 1|2|3|4, name: string, daysToTarget: number}} The current phase details.
 */
export function currentPhase(settingsRows, todayIso) {
  const settingsMap = settingsRows.reduce((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});

  const today = new Date(todayIso + 'T00:00:00Z');

  // Parse critical dates, handling potential nulls
  const startDateStr = settingsMap.start_date;
  const phase1EndStr = settingsMap.phase1_end;
  const phase2EndStr = settingsMap.phase2_end;
  const targetDateStr = settingsMap.target_date;

  const startDate = startDateStr ? parseDate(startDateStr) : null;
  const phase1End = phase1EndStr ? parseDate(phase1EndStr) : null;
  const phase2End = phase2EndStr ? parseDate(phase2EndStr) : null;
  const targetDate = targetDateStr ? parseDate(targetDateStr) : null;

  // --- Phase Logic ---

  let phaseNumber;
  let phaseName;

  // 1. Foundations
  // today <= phase1_end (this includes dates before start_date)
  if (phase1End && today <= phase1End) {
    phaseNumber = 1;
    phaseName = 'Foundations';
  }
  // 2. Core
  // <= phase2_end
  else if (phase2End && today <= phase2End) {
    phaseNumber = 2;
    phaseName = 'Core';
  }
  // 3. Interview mode
  // <= target_date
  else if (targetDate && today <= targetDate) {
    phaseNumber = 3;
    phaseName = 'Interview mode';
  }
  // 4. Maintenance
  // later
  else {
    phaseNumber = 4;
    phaseName = 'Maintenance';
  }

  // --- Days to Target Calculation ---

  let daysToTarget = 0;

  if (targetDate) {
    // Compute with Date.UTC on the ISO parts (no local time zones).
    // targetDate is already a string 'YYYY-MM-DD' if valid.
    const targetUTC = Date.UTC(
      parseInt(targetDate.substring(0, 4)),
      parseInt(targetDate.substring(5, 7)) - 1, // Month is 0-indexed
      parseInt(targetDate.substring(8, 10))
    );

    // today is parsed from todayIso ('YYYY-MM-DD')
    const todayUTC = Date.UTC(
      parseInt(todayIso.substring(0, 4)),
      parseInt(todayIso.substring(5, 7)) - 1,
      parseInt(todayIso.substring(8, 10))
    );

    // Difference in days: (timestamp / (1000 * 60 * 60 * 24))
    let diffDays = Math.floor((targetUTC - todayUTC) / (1000 * 60 * 60 * 24));

    // never below 0
    daysToTarget = Math.max(0, diffDays);
  }

  return {
    number: phaseNumber,
    name: phaseName,
    daysToTarget: daysToTarget,
  };
}
```

```
✖ failing tests:

test at test\domain\phase.test.mjs:8:1
✖ currentPhase follows the phase end dates (inclusive) (3.7136ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  
  4 !== 1
  
      at TestContext.<anonymous> (file:///C:/Users/Ahad/Documents/Projects/Career%20Prep/test/domain/phase.test.mjs:9:10)
      at Test.runInAsyncScope (node:async_hooks:228:14)
      at Test.run (node:internal/test_runner/test:1118:25)
      at Test.start (node:internal/test_runner/test:1015:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:358:17) {
```
