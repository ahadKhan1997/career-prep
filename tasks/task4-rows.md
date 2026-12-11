# Task 4: src/data/rows.js

File path: `src/data/rows.js` (pure module: no DOM, no network, no imports needed).

## Interfaces (export exactly these)

- `rowsToObjects(values: string[][]) -> {rowNumber:number, ...fields}[]`
  - Row 1 (`values[0]`) is the header row. Each later row becomes an object keyed by header name.
  - `rowNumber` is the 1-based Sheet row (the header is row 1, so `values[1]` is row 2).
  - A row is fully blank when it is empty or every cell is empty/whitespace; skip it (but count it for rowNumber).
  - Missing trailing cells map to `''`. Unknown columns are kept. Non-string cells are converted with `String()`; `null`/`undefined` become `''`.
  - Empty input or header-only input returns `[]`.
- `columnLetter(index0:number) -> string`: 0 → 'A', 25 → 'Z', 26 → 'AA', 701 → 'ZZ', 702 → 'AAA'.
- `cellRange(tab:string, headers:string[], field:string, rowNumber:number) -> string`: e.g. `'Weekly Plan'!K7` (tab name wrapped in single quotes, any `'` inside the name doubled). Throws an Error if `field` is not in `headers`.
- `parseDate(s:string) -> 'YYYY-MM-DD' | null`: accepts `YYYY-MM-DD` and `d/m/yyyy` or `dd/mm/yyyy` (day first). Trims input. Returns null for anything else, for non-strings, and for impossible dates (e.g. 31/02/2027, month 13). Validate with `Date.UTC` round-trip.
- `todayIso(now:Date, tz='Europe/Dublin') -> string`: the calendar date in that time zone, using `Intl.DateTimeFormat('en-CA', {timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit'})`.

## Tests your file must pass (test/data/rows.test.mjs)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rowsToObjects, columnLetter, cellRange, parseDate, todayIso } from '../../src/data/rows.js';
import { TABS } from '../../src/schema.js';

const PLAN_HEADERS = TABS.find((t) => t.name === 'Weekly Plan').headers;

test('rowsToObjects maps by header name, so reordered columns give the same objects', () => {
  const a = rowsToObjects([
    ['id', 'title', 'status'],
    ['dsa-001', 'Two Sum', 'To do'],
  ]);
  const b = rowsToObjects([
    ['status', 'id', 'title'],
    ['To do', 'dsa-001', 'Two Sum'],
  ]);
  assert.deepEqual(a, b);
  assert.deepEqual(a, [{ rowNumber: 2, id: 'dsa-001', title: 'Two Sum', status: 'To do' }]);
});

test('rowsToObjects keeps unknown (hand-added) columns', () => {
  const rows = rowsToObjects([
    ['id', 'my_extra', 'title'],
    ['dsa-001', 'note to self', 'Two Sum'],
  ]);
  assert.equal(rows[0].my_extra, 'note to self');
});

test('rowsToObjects skips fully blank rows and rowNumbers still match the Sheet', () => {
  const rows = rowsToObjects([
    ['id', 'title'],
    ['a', 'A'],
    ['', '  '],
    [],
    ['b', 'B'],
  ]);
  assert.deepEqual(
    rows.map((r) => [r.id, r.rowNumber]),
    [['a', 2], ['b', 5]],
  );
});

test('rowsToObjects maps missing trailing cells to empty strings', () => {
  const headers = TABS.find((t) => t.name === 'DSA').headers;
  const rows = rowsToObjects([
    headers,
    ['dsa-001', 'Arrays & Hashing', 'Contains Duplicate', 'https://leetcode.com/problems/contains-duplicate/', 'Easy', 'To do'],
  ]);
  assert.equal(rows[0].companies, '');
  assert.equal(rows[0].notes, '');
  assert.equal(rows[0].status, 'To do');
});

test('rowsToObjects on empty input returns []', () => {
  assert.deepEqual(rowsToObjects([]), []);
  assert.deepEqual(rowsToObjects([['id', 'title']]), []);
});

test('columnLetter converts 0-based indexes to Sheet letters', () => {
  assert.equal(columnLetter(0), 'A');
  assert.equal(columnLetter(10), 'K');
  assert.equal(columnLetter(25), 'Z');
  assert.equal(columnLetter(26), 'AA');
  assert.equal(columnLetter(27), 'AB');
  assert.equal(columnLetter(701), 'ZZ');
  assert.equal(columnLetter(702), 'AAA');
});

test('cellRange builds a quoted A1 range from a header name', () => {
  assert.equal(cellRange('Weekly Plan', PLAN_HEADERS, 'status', 7), "'Weekly Plan'!K7");
  assert.equal(cellRange('DSA', ['id', 'status'], 'id', 3), "'DSA'!A3");
});

test('cellRange throws on an unknown field', () => {
  assert.throws(() => cellRange('DSA', ['id'], 'nope', 2));
});

test('parseDate reads dd/mm/yyyy as day first (en_IE)', () => {
  assert.equal(parseDate('03/04/2027'), '2027-04-03');
  assert.equal(parseDate('3/4/2027'), '2027-04-03');
});

test('parseDate accepts ISO dates', () => {
  assert.equal(parseDate('2027-04-03'), '2027-04-03');
});

test('parseDate returns null for non-dates and impossible dates', () => {
  assert.equal(parseDate('soon'), null);
  assert.equal(parseDate(''), null);
  assert.equal(parseDate(undefined), null);
  assert.equal(parseDate('31/02/2027'), null);
  assert.equal(parseDate('2027-13-01'), null);
});

test('todayIso uses the Europe/Dublin calendar day', () => {
  assert.equal(todayIso(new Date('2026-12-13T23:30:00Z')), '2026-12-13');
  // Irish summer time (UTC+1): 23:30Z on 30 June is already 1 July in Dublin.
  assert.equal(todayIso(new Date('2027-06-30T23:30:00Z')), '2027-07-01');
});
```
