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
