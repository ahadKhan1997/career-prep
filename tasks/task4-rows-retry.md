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

## Your previous attempt
```js
// src/data/rows.js

/**
 * Converts a 2D array of values (where row 1 is header) into an array of objects.
 * Row numbers are 1-based Sheet row numbers.
 * @param {string[][]} values - The raw sheet data.
 * @returns {{rowNumber: number, [key: string]: any}[]} Array of structured objects.
 */
export function rowsToObjects(values) {
  if (!values || values.length === 0) {
    return [];
  }

  const headerRow = values[0];
  const headers = headerRow.map(String).filter(h => h !== '');
  const results = [];

  for (let i = 1; i < values.length; i++) {
    const rowData = values[i];
    const rowNumber = i + 1;

    // Check if the row is fully blank (empty or all cells are whitespace/empty)
    const isRowBlank = rowData.every(cell => 
      typeof cell === 'string' ? cell.trim() === '' : 
      cell === null || cell === undefined || String(cell).trim() === ''
    );

    if (isRowBlank) {
      // Skip adding, but the rowNumber is implicitly tracked by the loop
      continue;
    }

    const rowObject = { rowNumber };

    // Map data fields
    headers.forEach((header, index) => {
      let value = rowData[index];
      
      if (value === undefined || value === null) {
        value = '';
      } else if (typeof value !== 'string') {
        value = String(value);
      }
      
      // Handle missing trailing cells mapping to ''
      rowObject[header] = value === undefined ? '' : value;
    });
    
    // Ensure all mapped headers have a value, defaulting to '' if the row was shorter
    headers.forEach(header => {
        if (!(header in rowObject)) {
            rowObject[header] = '';
        }
    });

    results.push(rowObject);
  }

  return results;
}

/**
 * Converts a 0-based column index to its Excel column letter representation.
 * @param {number} index0 - The 0-based column index.
 * @returns {string} The column letter (e.g., 'A', 'AA').
 */
export function columnLetter(index0) {
  let dividend = index0 + 1;
  let column = '';
  while (dividend > 0) {
    const remainder = (dividend - 1) % 26;
    column = String.fromCharCode(65 + remainder) + column;
    dividend = Math.floor((dividend - 1) / 26);
  }
  return column;
}

/**
 * Generates an A1 style cell range string.
 * @param {string} tab - The name of the worksheet tab.
 * @param {string[]} headers - Array of known column headers.
 * @param {string} field - The header name to locate.
 * @param {number} rowNumber - The 1-based row number.
 * @returns {string} The cell range string (e.g., 'Sheet'!K7).
 * @throws {Error} If the field is not found in headers.
 */
export function cellRange(tab, headers, field, rowNumber) {
  const fieldIndex = headers.indexOf(field);
  if (fieldIndex === -1) {
    throw new Error(`Field '${field}' not found in headers.`);
  }

  const columnLetterStr = columnLetter(fieldIndex);
  const range = `${columnLetterStr}${rowNumber}`;
  
  // Escape single quotes in tab name
  const escapedTab = tab.replace(/'/g, "''");
  
  return `'${escapedTab}'!${range}`;
}

/**
 * Parses a date string into 'YYYY-MM-DD' format if valid, otherwise returns null.
 * Accepts 'YYYY-MM-DD', 'd/m/yyyy', or 'dd/mm/yyyy'.
 * @param {string} s - The date string to parse.
 * @returns {'YYYY-MM-DD' | null} The ISO date string or null.
 */
export function parseDate(s) {
  if (typeof s !== 'string') {
    return null;
  }
  s = s.trim();
  if (s.length === 0) {
    return null;
  }

  let date;

  // 1. Try ISO format: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    date = new Date(s + 'T00:00:00Z');
  } 
  // 2. Try d/m/yyyy or dd/mm/yyyy (Day first)
  else if (/\d{1,2}\/\d{1,2}\/\d{4}/.test(s)) {
    const parts = s.split('/');
    let day, month, year;

    if (parts.length === 3) {
      // Assume D/M/Y format for flexibility
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10);
      year = parseInt(parts[2], 10);
      
      // Date constructor expects month to be 0-indexed (0=Jan, 11=Dec)
      // We create it in UTC to avoid local timezone shifting issues for validation
      date = new Date(Date.UTC(year, month - 1, day));
    } else {
      return null; // Should not happen based on regex, but safe fallback
    }
  } else {
    return null; // Unrecognized format
  }

  // Validation: Check if the Date object created matches the input values (round-trip check)
  if (!date || isNaN(date.getTime())) {
    return null;
  }
  
  // Check if UTC values match input parts (prevents invalid dates like 31/02/2027 being coerced)
  // We check based on the UTC representation derived from the input logic above.
  const yearUTC = Math.floor(date.toUTCString().match(/(\d{4})/)?.[1] || date.getUTCFullYear());
  const monthUTC = date.getUTCMonth() + 1; // 1-based month
  const dayUTC = date.getUTCDate();

  // Reconstruct the canonical ISO string from the validated UTC date
  const isoString = `${yearUTC}-${String(monthUTC).padStart(2, '0')}-${String(dayUTC).padStart(2, '0')}`;
  
  // For the d/m/yyyy parsing path, we need to confirm the original input structure matched the coerced date's structure.
  if (s.includes('/') && date.getTime() !== Date.UTC(parseInt(s.split('/')[2]), parseInt(s.split('/')[1]) - 1, parseInt(s.split('/')[0]))) {
      // This check is robust against JavaScript's flexible date parsing when using the constructor directly.
      // Since we used Date.UTC for '/' input, if the result's UTC components differ from the parsed components, it's invalid.
      return null;
  }

  return isoString;
}

/**
 * Gets the calendar date string for 'now' in a specified time zone using 'en-CA' format.
 * @param {Date} now - The Date object to use.
 * @param {string} [tz='Europe/Dublin'] - The target timezone string.
 * @returns {string} The date in 'YYYY-MM-DD' format specific to the target timezone.
 */
export function todayIso(now, tz = 'Europe/Dublin') {
  const options = {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  };
  // Use 'en-CA' for YYYY-MM-DD formatting consistency
  return new Intl.DateTimeFormat('en-CA', options).format(now);
}
```

## It failed this test; fix it and return the whole file
```
✖ parseDate returns null for non-dates and impossible dates (1.4027ms)
✔ todayIso uses the Europe/Dublin calendar day (22.9482ms)
ℹ tests 12
ℹ suites 0
ℹ pass 11
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 192.1389

✖ failing tests:

test at test\data\rows.test.mjs:87:1
✖ parseDate returns null for non-dates and impossible dates (1.4027ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  
  + '2027-03-03'
  - null
  
      at TestContext.<anonymous> (file:///C:/Users/Ahad/Documents/Projects/Career%20Prep/test/data/rows.test.mjs:91:10)
```
