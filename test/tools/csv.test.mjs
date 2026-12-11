import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../../tools/csv-to-rows.mjs';

test('quoted comma stays in one field', () => {
  assert.deepEqual(parseCsv('a,"b,c",d\n'), [['a', 'b,c', 'd']]);
});
test('quoted newline stays in one field', () => {
  assert.deepEqual(parseCsv('a,"line1\nline2"\n'), [['a', 'line1\nline2']]);
});
test('escaped quote', () => {
  assert.deepEqual(parseCsv('"say ""hi"""\n'), [['say "hi"']]);
});
test('trailing newline adds no extra row', () => {
  assert.equal(parseCsv('a,b\nc,d\n').length, 2);
});
