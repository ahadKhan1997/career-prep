// Builds the eval snapshots from the seed workbook (mock/sheet.json): node skills/weekly-prep-replan/evals/build-fixtures.mjs
// A snapshot is {tabName: values[][]}, exactly what get_values returns per tab.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(readFileSync(join(here, '../../../mock/sheet.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(seed));

const set = (snap, tab, key, keyCol, field, value) => {
  const [h, ...rows] = snap[tab];
  const r = rows.find((x) => x[h.indexOf(keyCol)] === key);
  if (!r) throw new Error(`${tab}: no ${key}`);
  while (r.length < h.length) r.push('');
  r[h.indexOf(field)] = value;
};

// Week 1 (14 Dec) played out: about 60% of planned minutes done, one item skipped.
function weekOneDone(snap) {
  const done = ['w20261214-1', 'w20261214-2', 'w20261214-3', 'w20261214-4', 'w20261214-5', 'w20261214-6', 'w20261214-8', 'w20261214-13'];
  for (const id of done) set(snap, 'Weekly Plan', id, 'task_id', 'status', 'Done');
  set(snap, 'Weekly Plan', 'w20261214-7', 'task_id', 'status', 'Skipped'); // dsa-005 goes back to its queue
  const topic = [['DSA', 'dsa-001', '2026-12-14', '2'], ['DSA', 'dsa-003', '2026-12-15', '4'], ['Computer Networks', 'cn-001', '2026-12-14', ''],
    ['OOP & LLD', 'oop-001', '2026-12-15', ''], ['GenAI & Trends', 'ai-001', '2026-12-15', ''], ['System Design', 'sd-001', '2026-12-17', '']];
  for (const [tab, id, date, conf] of topic) {
    set(snap, tab, id, 'id', 'status', 'Done');
    set(snap, tab, id, 'id', 'date_done', date);
    if (conf) set(snap, tab, id, 'id', 'confidence', conf);
  }
  return snap;
}

// All three start as 'employed' with next week's shifts entered (as the live Sheet would be).
function employed(snap) {
  snap.Settings.find((r) => r[0] === 'parttime_status')[1] = 'employed';
  snap['Part-time'].push(['2026-12-23', '18:00', '22:00', 'Shop'], ['2026-12-26', '10:00', '18:00', 'Shop']);
  return snap;
}

const cases = {
  'normal-week-sixty-percent': employed(weekOneDone(clone())),
  'msc-deadline-halves-budget': (() => {
    const s = employed(weekOneDone(clone()));
    s.MSc.push(['Cloud Computing', 'Project report', 'CA', '23/12/2026', '40%', 'To do']); // en_IE date on purpose
    return s;
  })(),
  'no-part-time-adds-bonus': employed(weekOneDone(clone())), // the prompt says he stopped working
};

for (const [name, snap] of Object.entries(cases)) {
  mkdirSync(join(here, name, 'files'), { recursive: true });
  writeFileSync(join(here, name, 'files', 'snapshot.json'), JSON.stringify(snap, null, 1) + '\n');
}
console.log('wrote', Object.keys(cases).join(', '));
