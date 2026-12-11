import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCsv } from '../../tools/csv-to-rows.mjs';
import { buildSyllabus, TOPIC_FILES } from '../../tools/syllabus.mjs';

const seed = (f) => parseCsv(readFileSync(new URL(`../../seed/${f}`, import.meta.url), 'utf8'));

test('every topic seed row appears exactly once, with its id, title and link', () => {
  const md = buildSyllabus();
  let total = 0;
  for (const f of Object.values(TOPIC_FILES)) {
    const [h, ...rows] = seed(f);
    for (const r of rows) {
      const id = r[h.indexOf('id')];
      const line = md.split('\n').filter((l) => l.includes(`\`${id}\``));
      assert.equal(line.length, 1, `${id} appears ${line.length} times`);
      assert.ok(line[0].includes(r[h.indexOf('title')].replace(/\|/g, '\\|')), `${id} title`);
      assert.ok(line[0].includes(r[h.indexOf('link')]), `${id} link`);
      total++;
    }
  }
  assert.ok(total > 250, `${total} rows`);
  assert.match(md, new RegExp(`${total} items`));
});

test('companies are listed once each', () => {
  const md = buildSyllabus();
  const [, ...rows] = seed('companies.csv');
  for (const r of rows) assert.equal(md.split('\n').filter((l) => l.startsWith(`| ${r[0]} |`)).length, 1, r[0]);
});

test('the committed syllabus is up to date with the seed', () => {
  const file = readFileSync(new URL('../../project/knowledge/syllabus.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(file, buildSyllabus());
});
