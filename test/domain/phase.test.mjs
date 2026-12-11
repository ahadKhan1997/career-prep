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
