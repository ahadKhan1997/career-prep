import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { TABS, TOPIC_TABS, STATUS, TARGET_COMPANIES } from '../src/schema.js';
import { parseCsv } from '../tools/csv-to-rows.mjs';

const load = (slug) => {
  const rows = parseCsv(readFileSync(new URL(`../seed/${slug}.csv`, import.meta.url), 'utf8'));
  const [headers, ...body] = rows;
  return { headers, rows: body.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? '']))) };
};
const slugOf = (name) => TABS.find((t) => t.name === name).slug;

test('every tab has a seed CSV with exactly its headers', () => {
  for (const t of TABS) {
    assert.ok(existsSync(new URL(`../seed/${t.slug}.csv`, import.meta.url)), t.slug);
    assert.deepEqual(load(t.slug).headers, t.headers, t.name);
  }
});

test('topic ids are unique, links https, status To do', () => {
  for (const name of TOPIC_TABS) {
    const { rows } = load(slugOf(name));
    const ids = rows.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, `${name} ids unique`);
    for (const r of rows) {
      assert.match(r.link, /^https:\/\//, `${name} ${r.id} link`);
      assert.equal(r.status, 'To do', `${name} ${r.id} status`);
      assert.ok(STATUS.includes(r.status));
    }
  }
});

test('content sizes are within 15% of the spec', () => {
  const target = { 'DSA': 170, 'System Design': 32, 'OOP & LLD': 24, 'Computer Networks': 15, 'Cloud': 15, 'Cyber Security': 20, 'GenAI & Trends': 12, 'SQL': 25 };
  for (const [name, n] of Object.entries(target)) {
    const got = load(slugOf(name)).rows.length;
    assert.ok(Math.abs(got - n) <= Math.ceil(n * 0.15), `${name}: ${got} vs ${n}`);
  }
});

test('cyber news rows have https sources', () => {
  const { rows } = load('cyber-news');
  assert.ok(rows.length >= 3 && rows.length <= 5);
  for (const r of rows) assert.match(r.source_url, /^https:\/\//);
});

test('companies contain all 15 targets', () => {
  const names = load('companies').rows.map((r) => r.company);
  for (const c of TARGET_COMPANIES) assert.ok(names.includes(c), c);
});

test('settings hold the spec dates and budget', () => {
  const s = Object.fromEntries(load('settings').rows.map((r) => [r.key, r.value]));
  assert.equal(s.start_date, '2026-12-14');
  assert.equal(s.phase1_end, '2027-02-28');
  assert.equal(s.phase2_end, '2027-05-30');
  assert.equal(s.target_date, '2027-08-22');
  assert.equal(s.maintenance_end, '2027-11-30');
  assert.equal(s.hours_budget, '14.5');
  assert.equal(s.parttime_status, 'none');
});

test('week 1 plan fits the budget and bonus is about 4h', () => {
  const { rows } = load('weekly-plan');
  const core = rows.filter((r) => r.bonus === 'FALSE').reduce((a, r) => a + Number(r.est_min), 0);
  const bonus = rows.filter((r) => r.bonus === 'TRUE').reduce((a, r) => a + Number(r.est_min), 0);
  assert.ok(core <= 14.5 * 60, `core ${core}`);
  assert.equal(bonus, 240);
  const ids = rows.map((r) => r.task_id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of rows) if (r.item_id) {
    const tab = load(slugOf(r.item_tab)).rows;
    assert.ok(tab.some((x) => x.id === r.item_id), `${r.task_id} -> ${r.item_tab}/${r.item_id}`);
  }
});
