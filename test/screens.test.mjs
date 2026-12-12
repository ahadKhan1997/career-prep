import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, screenFromHash, panelsFor, pinnedDate } from '../src/screens.js';

test('five screens in tab order', () => {
  assert.deepEqual(SCREENS.map((s) => s.id), ['home', 'tasks', 'news', 'deadlines', 'jobs', 'ask']);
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
  assert.deepEqual(panelsFor('ask'), ['assistant']);
});

test('a hash like #tasks-2026-12-14 opens that tab and pins "today" (live page gets only the hash)', () => {
  assert.equal(screenFromHash('#tasks-2026-12-14'), 'tasks');
  assert.equal(pinnedDate('#tasks-2026-12-14'), '2026-12-14');
  assert.equal(pinnedDate('#home-2026-12-15'), '2026-12-15');
  assert.equal(pinnedDate('#tasks'), null);
  assert.equal(pinnedDate('#tasks-2026-02-31'), null); // impossible date
  assert.equal(pinnedDate(''), null);
  assert.equal(screenFromHash('#nope-2026-12-14'), 'home');
});
