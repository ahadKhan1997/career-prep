import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contextText } from '../../src/ai/context.js';

const all = {
  Settings: { rows: [{ key: 'target_date', value: '2027-08-22' }, { key: 'parttime_status', value: 'none' }, { key: 'oauth_secret', value: 'SHOULD-NOT-APPEAR' }] },
  'Weekly Plan': { rows: [
    { task_id: 'w-1', date: '2026-12-14', block: '09:30-11:00', track: 'DSA', title: 'Two Sum', est_min: '90', status: 'To do' },
    { task_id: 'w-2', date: '2026-12-15', block: '09:30-11:00', track: 'Cloud', title: 'Not today', est_min: '90', status: 'To do' },
  ] },
  DSA: { rows: [{ status: 'Done' }, { status: 'To do' }] },
  MSc: { rows: [{ module: 'Secure Programming', assessment: 'CA1', due_date: '20/12/2026', weight: '30%', status: 'To do' }] },
  'Cyber News': { rows: Array.from({ length: 8 }, (_, i) => ({ date: `2026-12-0${i + 1}`, title: `Story ${i + 1}`, org: 'Org', attack_type: 'Phishing', lesson: 'L', source_url: 'https://example.com' })) },
};

test("contextText lists today's tasks with ids, progress, deadlines and recent news", () => {
  const t = contextText(all, '2026-12-14');
  assert.ok(t.includes('2026-12-14'));
  assert.ok(t.includes('w-1') && t.includes('Two Sum') && t.includes('09:30-11:00'));
  assert.ok(!t.includes('Not today'));
  assert.ok(t.includes('DSA: 1/2'));
  assert.ok(t.includes('Secure Programming') && t.includes('2026-12-20'));
  assert.ok(t.includes('Story 8') && !t.includes('Story 1 '), 'latest 5 news only');
  assert.ok(t.includes('parttime_status: none'));
  assert.ok(!t.includes('SHOULD-NOT-APPEAR'), 'only known settings are shared');
});

test('contextText copes with no data', () => {
  assert.match(contextText(null, '2026-12-14'), /not loaded/i);
  assert.ok(contextText({}, '2026-12-14').includes('nothing planned'));
});
