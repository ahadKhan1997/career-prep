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

test('weekGrid: a break written with "label" instead of "name" still shows its name', () => {
  const all = makeAll({
    settings: { breaks_json: JSON.stringify([{ start: '2026-12-25', end: '2027-01-01', label: 'Christmas break' }]) },
    tabs: { 'Weekly Plan': [{ task_id: 'x', date: '2026-12-28', block: '10:00-11:00', title: 'x', status: 'To do' }] },
  });
  const br = weekGrid(all, '2026-12-28').days[0].blocks.find((b) => b.kind === 'break');
  assert.equal(br.title, 'No classes: Christmas break');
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
