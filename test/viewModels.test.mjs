import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildViewModels, weekStartOf, greetingFor } from '../src/viewModels.js';
import { makeAll } from './domain/fixtures.mjs';

const all = () => makeAll({
  tabs: {
    'Weekly Plan': [
      { task_id: 't1', date: '2026-12-14', block: '10:00-11:30', track: 'DSA', title: 'Two Sum', est_min: '90', status: 'Done', bonus: 'FALSE' },
      { task_id: 't2', date: '2026-12-15', block: '09:00-10:00', track: 'Cloud', title: 'IAM', est_min: '60', status: 'To do', bonus: 'FALSE' },
    ],
    DSA: [{ id: 'dsa-001', category: 'Arrays', difficulty: 'Easy', status: 'Done' }, { id: 'dsa-002', category: 'Arrays', difficulty: 'Medium', status: 'To do' }],
    'Cyber News': [
      { date: '2026-12-08', title: 'Older', org: 'A', attack_type: 'XSS', source_url: 'https://a.example' },
      { date: '09/12/2026', title: 'Newer', org: 'B', attack_type: 'Patch', source_url: 'https://b.example' },
    ],
    'GenAI & Trends': [{ id: 'ai-1', title: 'Agents', link: 'https://x.example', status: 'To do' }, { id: 'ai-2', title: 'RAG', link: 'https://y.example', status: 'In progress' }],
    MSc: [{ module: 'Cloud', assessment: 'Project', type: 'CA', due_date: '2026-12-18', weight: '40%' }],
  },
});

const now = new Date('2026-12-15T19:30:00Z'); // Tue 19:30 Dublin

test('weekStartOf returns the Monday of the week', () => {
  assert.equal(weekStartOf('2026-12-15'), '2026-12-14');
  assert.equal(weekStartOf('2026-12-14'), '2026-12-14');
  assert.equal(weekStartOf('2026-12-20'), '2026-12-14');
});

test('greetingFor uses Dublin time of day', () => {
  assert.equal(greetingFor(new Date('2026-12-15T08:00:00Z')), 'Good morning');
  assert.equal(greetingFor(new Date('2026-12-15T13:00:00Z')), 'Good afternoon');
  assert.equal(greetingFor(new Date('2026-12-15T19:30:00Z')), 'Good evening');
  assert.equal(greetingFor(new Date('2027-06-30T23:30:00Z')), 'Good evening'); // 00:30 IST is still "evening" for a night owl
});

test('buildViewModels: header, today and week', () => {
  const vm = buildViewModels(all(), { now, source: 'live', readOnly: false, saving: new Set(['t2']), reason: null, shiftStatus: null });
  assert.equal(vm.header.name, 'AHAD');
  assert.equal(vm.header.greeting, 'Good evening');
  assert.equal(vm.header.phase.number, 1);
  assert.equal(vm.header.streak, 1); // Mon done, Tue not yet: streak runs to yesterday
  assert.deepEqual(vm.today.tasks, [{ taskId: 't2', title: 'IAM', track: 'Cloud', block: '09:00-10:00', estMin: 60, status: 'To do', saving: true }]);
  assert.equal(vm.today.date, '2026-12-15');
  assert.equal(vm.today.empty, false);
  assert.equal(vm.week.today, '2026-12-15');
  assert.deepEqual(vm.focus, { ...vm.today, compact: true }); // Home tab: focus card
  assert.deepEqual(vm.tasks, vm.today); // Today's tasks tab: full checklist
  assert.deepEqual(vm.jobs, { title: 'Job applications', url: 'https://claude.ai/artifact/7Y9x6aU9v1tMBLM8xpKe1W' });
  assert.equal(vm.week.days[0].date, '2026-12-14');
});

test('buildViewModels: weekOffset 1 shows next week in the week panel only', () => {
  const vm = buildViewModels(all(), { now, source: 'live', readOnly: false, saving: new Set(), reason: null, shiftStatus: null, weekOffset: 1 });
  assert.equal(vm.week.offset, 1);
  assert.equal(vm.week.days[0].date, '2026-12-21');
  assert.equal(vm.week.days[6].date, '2026-12-27');
  assert.equal(vm.week.today, '2026-12-15');
  assert.equal(vm.today.empty, false, "today's card still reads this week");
  assert.equal(vm.today.tasks.length, 1);
  const now0 = buildViewModels(all(), { now, source: 'live', readOnly: false, saving: new Set(), reason: null, shiftStatus: null });
  assert.equal(now0.week.offset, 0);
  assert.equal(now0.week.days[0].date, '2026-12-14');
});

test('buildViewModels: progress stats, deadlines, news and trends', () => {
  const vm = buildViewModels(all(), { now, source: 'live', readOnly: false, saving: new Set(), reason: null, shiftStatus: null });
  assert.equal(vm.progress.stats.hoursDone, 1.5);
  assert.equal(vm.progress.stats.dsaSolved, 1);
  assert.equal(vm.progress.stats.planPct, 25); // 1 of 4 topic items (DSA 2 + GenAI 2) done
  assert.equal(vm.progress.tracks[0].tab, 'DSA');
  assert.deepEqual(vm.deadlines.items, [{ module: 'Cloud', assessment: 'Project', type: 'CA', dueDate: '2026-12-18', daysLeft: 3, weight: '40%' }]);
  assert.deepEqual(vm.news.news.map((n) => n.title), ['Newer', 'Older']);
  assert.deepEqual(vm.news.news[0], { date: '2026-12-09', title: 'Newer', org: 'B', attackType: 'Patch', sourceUrl: 'https://b.example' });
  assert.deepEqual(vm.news.trends.map((t) => t.title), ['RAG', 'Agents']); // in progress first
  assert.deepEqual(vm.banner, { reason: null });
  assert.deepEqual(vm.shiftForm, { readOnly: false, status: null });
});

test('buildViewModels works on an empty workbook (first load failed)', () => {
  const vm = buildViewModels(null, { now, source: 'offline', readOnly: true, saving: new Set(), reason: 'unavailable', shiftStatus: null });
  assert.equal(vm.today.empty, true);
  assert.equal(vm.today.readOnly, true);
  assert.equal(vm.banner.reason, 'unavailable');
  assert.equal(vm.header.source, 'offline');
  assert.deepEqual(vm.header.phase, { number: 1, name: 'Foundations', daysToTarget: 250 }); // plan dates, not 'Maintenance'
});
