import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, screenFromHash, panelsFor } from '../src/screens.js';

test('five screens in tab order', () => {
  assert.deepEqual(SCREENS.map((s) => s.id), ['home', 'tasks', 'news', 'deadlines', 'jobs']);
  assert.ok(SCREENS.every((s) => typeof s.label === 'string' && s.label));
});

test('screenFromHash picks the screen from the URL hash; anything else is home', () => {
  assert.equal(screenFromHash('#tasks'), 'tasks');
  assert.equal(screenFromHash('#jobs'), 'jobs');
  assert.equal(screenFromHash(''), 'home');
  assert.equal(screenFromHash('#'), 'home');
  assert.equal(screenFromHash('#nope'), 'home');
  assert.equal(screenFromHash(undefined), 'home');
});

test('each screen shows the panels asked for', () => {
  assert.deepEqual(panelsFor('home'), ['focus', 'progress', 'week']);
  assert.deepEqual(panelsFor('tasks'), ['tasks', 'shift']);
  assert.deepEqual(panelsFor('news'), ['news']);
  assert.deepEqual(panelsFor('deadlines'), ['deadlines']);
  assert.deepEqual(panelsFor('jobs'), ['jobs']);
});
