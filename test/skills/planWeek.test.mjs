import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planWeek, applyWrites } from '../../skills/weekly-prep-replan/scripts/plan_week.mjs';

const evals = new URL('../../skills/weekly-prep-replan/evals/', import.meta.url);
const snapshot = (name) => JSON.parse(readFileSync(new URL(`${name}/files/snapshot.json`, evals), 'utf8'));
const WEEK = '2026-12-21';
const TODAY = '2026-12-20';

const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const span = (r) => r.block.split('-').map(toMin);
const mainMin = (rows) => rows.filter((r) => r.bonus !== 'TRUE').reduce((s, r) => s + Number(r.est_min), 0);
const bonusMin = (rows) => rows.filter((r) => r.bonus === 'TRUE').reduce((s, r) => s + Number(r.est_min), 0);
const setSetting = (snap, key, value) => { snap.Settings.find((r) => r[0] === key)[1] = value; return snap; };

// ---------------------------------------------------------------- shared invariants
function checkInvariants(out) {
  const { rows } = out;
  assert.ok(rows.length > 0, 'plans something');
  // Never more than the budget (bonus excluded).
  assert.ok(mainMin(rows) <= out.budgetMin, `${mainMin(rows)} <= ${out.budgetMin}`);
  // Each item at most once, so a skipped item never appears twice.
  const ids = rows.filter((r) => r.item_id).map((r) => `${r.item_tab}/${r.item_id}`);
  assert.equal(new Set(ids).size, ids.length, `duplicate items: ${ids}`);
  // task_id = w<YYYYMMDD>-<n>, numbered 1..n.
  assert.deepEqual(rows.map((r) => r.task_id), rows.map((_, i) => `w20261221-${i + 1}`));
  for (const r of rows) {
    assert.equal(r.week_start, WEEK);
    assert.ok(r.date >= '2026-12-21' && r.date <= '2026-12-27', r.date);
    assert.equal(r.status, 'To do');
    assert.match(r.block, /^\d{2}:\d{2}-\d{2}:\d{2}$/);
    const [s, e] = span(r);
    assert.equal(e - s, Number(r.est_min), `${r.title} block matches est_min`);
  }
  // No two blocks overlap on the same day.
  const byDay = Object.groupBy(rows, (r) => r.date);
  for (const day of Object.values(byDay)) {
    const sorted = day.map(span).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i][0] >= sorted[i - 1][1], `overlap on ${day[0].date}`);
  }
}

// ---------------------------------------------------------------- eval (a)
test('(a) normal week, 60% done: plans next week within budget and reviews the week just ended', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  checkInvariants(out);
  assert.equal(out.budgetMin, 870);
  assert.ok(mainMin(out.rows) >= 700, `uses most of the budget (${mainMin(out.rows)})`);
  assert.equal(out.review.week_start, '2026-12-14');
  assert.equal(out.review.planned_min, 870);
  assert.equal(out.review.done_min, 570); // 90+60+90+90+90+30+90+30 → 66%
  assert.match(out.review.notes, /66%/);
  const byTrack = JSON.parse(out.review.by_track_json);
  assert.deepEqual(byTrack.DSA, { planned: 300, done: 180 });
});

test('(a) a skipped item goes back to its queue: planned again once, not piled on', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  assert.equal(out.rows.filter((r) => r.item_id === 'dsa-005').length, 1);
});

test('(a) done items are not planned again, except as revisits', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  const fresh = out.rows.filter((r) => !r.title.startsWith('Revisit'));
  for (const id of ['dsa-001', 'dsa-003', 'cn-001', 'oop-001', 'ai-001', 'sd-001']) assert.ok(!fresh.some((r) => r.item_id === id), id);
});

test('(a) a low-confidence DSA problem comes back 7 days later; a confident one does not', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  const revisit = out.rows.find((r) => r.item_id === 'dsa-001');
  assert.ok(revisit, 'dsa-001 (confidence 2, done 14 Dec) revisited');
  assert.match(revisit.title, /^Revisit: /);
  assert.equal(revisit.track, 'DSA');
  assert.ok(!out.rows.some((r) => r.item_id === 'dsa-003'), 'dsa-003 has confidence 4');
});

test('(a) a 21-day revisit lands in the right week', () => {
  const snap = snapshot('normal-week-sixty-percent');
  const out = planWeek(snap, { weekStart: '2027-01-04', today: '2027-01-03' }); // 14 Dec + 21 = 4 Jan
  assert.ok(out.rows.some((r) => r.item_id === 'dsa-001' && r.title.startsWith('Revisit')));
});

test('(a) study blocks avoid MSc classes; Tuesday carries the most study time', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  const classes = { '2026-12-21': [[840, 1080]], '2026-12-23': [[540, 780]], '2026-12-24': [[540, 780]], '2026-12-25': [[540, 780]] };
  for (const r of out.rows) {
    const [s, e] = span(r);
    for (const [cs, ce] of classes[r.date] ?? []) assert.ok(e <= cs || s >= ce, `${r.title} clashes with class on ${r.date}`);
  }
  const perDay = {};
  for (const r of out.rows.filter((x) => x.bonus !== 'TRUE')) perDay[r.day] = (perDay[r.day] ?? 0) + Number(r.est_min);
  assert.equal(Object.entries(perDay).sort((a, b) => b[1] - a[1])[0][0], 'Tue');
  assert.ok(perDay.Tue >= 240 && perDay.Tue <= 300, `Tue ${perDay.Tue}`);
});

test('(a) every week keeps a cyber concept + news digest, a GenAI slot, networking and one review', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  const main = out.rows.filter((r) => r.bonus !== 'TRUE');
  assert.ok(main.some((r) => r.track === 'Cyber Security' && r.item_id));
  assert.ok(main.some((r) => r.track === 'Cyber Security' && /news digest/i.test(r.title)));
  assert.ok(main.some((r) => r.track === 'GenAI & Trends'));
  assert.ok(main.some((r) => r.track === 'Professional Networking'));
  assert.equal(main.filter((r) => r.track === 'Review').length, 1);
});

// ---------------------------------------------------------------- eval (b)
test('(b) a week with an MSc deadline gets 50% of the budget', () => {
  const out = planWeek(snapshot('msc-deadline-halves-budget'), { weekStart: WEEK, today: TODAY });
  checkInvariants(out);
  assert.equal(out.budgetMin, 435);
  assert.ok(mainMin(out.rows) <= 435);
  assert.ok(out.notes.some((n) => /MSc/.test(n)));
});

// ---------------------------------------------------------------- eval (c)
test('(c) part-time status none adds about 4 h of bonus rows, marked bonus and not counted', () => {
  const out = planWeek(setSetting(snapshot('no-part-time-adds-bonus'), 'parttime_status', 'none'), { weekStart: WEEK, today: TODAY });
  checkInvariants(out);
  const bonus = out.rows.filter((r) => r.bonus === 'TRUE');
  assert.ok(bonus.length > 0);
  assert.ok(bonusMin(out.rows) >= 180 && bonusMin(out.rows) <= 270, `bonus ${bonusMin(out.rows)}`);
  assert.ok(bonus.every((r) => r.title.startsWith('Bonus: ')));
  assert.equal(out.plannedMin, mainMin(out.rows));
});

test('(c) when employed, no bonus list, and shifts block study time', () => {
  const snap = snapshot('no-part-time-adds-bonus');
  snap['Part-time'].push(['2026-12-22', '09:00', '17:00', 'Shop']); // Tuesday shift
  const out = planWeek(snap, { weekStart: WEEK, today: TODAY });
  checkInvariants(out);
  assert.equal(bonusMin(out.rows), 0);
  for (const r of out.rows.filter((x) => x.date === '2026-12-22')) {
    const [s, e] = span(r);
    assert.ok(e <= 540 || s >= 1020, `${r.title} clashes with the shift`);
  }
});

test('(c) employed with no shifts entered: assumes evenings and weekends and says so', () => {
  const snap = snapshot('no-part-time-adds-bonus');
  snap['Part-time'] = snap['Part-time'].slice(0, 1);
  const out = planWeek(snap, { weekStart: WEEK, today: TODAY });
  assert.ok(out.notes.some((n) => /default/i.test(n) && /shift/i.test(n)));
  assert.ok(!out.rows.some((r) => r.day === 'Sat' || r.day === 'Sun' || toMin(r.block.split('-')[1]) > 1080));
});

// ---------------------------------------------------------------- breaks, phases
test('a semester break frees class time', () => {
  const opts = { weekStart: WEEK, today: TODAY };
  const term = planWeek(snapshot('normal-week-sixty-percent'), opts);
  const snap = setSetting(snapshot('normal-week-sixty-percent'), 'breaks_json', JSON.stringify([{ start: '2026-12-19', end: '2027-01-11', name: 'Christmas' }]));
  const out = planWeek(snap, opts);
  checkInvariants(out);
  assert.ok(out.freeMin.Mon > term.freeMin.Mon, `Mon free ${out.freeMin.Mon} > ${term.freeMin.Mon}`);
  assert.ok(out.freeMin.Wed > term.freeMin.Wed);
  assert.equal(out.freeMin.Tue, term.freeMin.Tue, 'no class on Tuesday either way');
});

test('Phase 4 maintenance: 5 h budget of weak-problem revisits and company prep', () => {
  const snap = snapshot('normal-week-sixty-percent');
  const out = planWeek(snap, { weekStart: '2027-09-06', today: '2027-09-05' });
  assert.equal(out.phase.number, 4);
  assert.equal(out.budgetMin, 300);
  assert.ok(mainMin(out.rows) <= 300);
  assert.equal(bonusMin(out.rows), 0);
  assert.ok(out.rows.some((r) => r.item_id === 'dsa-001' && r.title.startsWith('Revisit')));
});

test('after maintenance ends there is nothing to plan', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: '2027-12-06', today: '2027-12-05' });
  assert.deepEqual(out.rows, []);
  assert.ok(out.notes.some((n) => /finished/i.test(n)));
});

test('weekStart must be a Monday', () => {
  assert.throws(() => planWeek(snapshot('normal-week-sixty-percent'), { weekStart: '2026-12-22', today: TODAY }), /Monday/);
});

// ---------------------------------------------------------------- sheet writes
test('writes: appends the new week in the sheet\'s header order, appends the review, updates last_replan', () => {
  const snap = snapshot('normal-week-sixty-percent');
  const out = planWeek(snap, { weekStart: WEEK, today: TODAY });
  const { updates, appends } = out.writes;
  const planAppend = appends.find((a) => a.range === "'Weekly Plan'!A1");
  assert.equal(planAppend.values.length, out.rows.length);
  assert.equal(planAppend.values[0][0], 'w20261221-1');
  assert.ok(appends.some((a) => a.range === "'Weekly Review'!A1" && a.values[0][0] === '2026-12-14'));
  assert.ok(updates.some((u) => u.range === "'Settings'!B13" && u.values[0][0] === TODAY));
});

test('writes: replanning a week overwrites its rows in place and blanks leftovers (past weeks kept)', () => {
  const snap = snapshot('normal-week-sixty-percent');
  const first = planWeek(snap, { weekStart: WEEK, today: TODAY });
  const after = applyWrites(snap, first.writes);
  // Replan the same week with half the budget: fewer rows.
  after.MSc.push(['Cloud Computing', 'Report', 'CA', '2026-12-23', '40%', 'To do']);
  const second = planWeek(after, { weekStart: WEEK, today: TODAY });
  const final = applyWrites(after, second.writes);
  const [h, ...rows] = final['Weekly Plan'];
  const col = (n) => h.indexOf(n);
  const week2 = rows.filter((r) => r[col('week_start')] === WEEK);
  assert.equal(week2.length, second.rows.length, 'only the new rows remain for that week');
  assert.equal(rows.filter((r) => r[col('week_start')] === '2026-12-14').length, 16, 'week 1 history kept');
  assert.ok(rows.some((r) => r.every((c) => c === '')), 'leftover rows blanked, not deleted');
  // The review row for 14 Dec is updated, not duplicated.
  assert.equal(final['Weekly Review'].filter((r) => r[0] === '2026-12-14').length, 1);
});

test('writes follow the header, not the position, when columns were moved by hand', () => {
  const snap = snapshot('normal-week-sixty-percent');
  // Move 'title' to the front of Weekly Plan.
  snap['Weekly Plan'] = snap['Weekly Plan'].map((r) => { const c = [...r]; while (c.length < 13) c.push(''); const t = c.splice(8, 1)[0]; return [t, ...c]; });
  const out = planWeek(snap, { weekStart: WEEK, today: TODAY });
  const planAppend = out.writes.appends.find((a) => a.range === "'Weekly Plan'!A1");
  assert.equal(planAppend.values[0][0], out.rows[0].title);
  assert.equal(planAppend.values[0][1], 'w20261221-1');
});

test('mid-week replan keeps ticked rows, plans only from today on, and counts done time in the budget', () => {
  const snap0 = snapshot('normal-week-sixty-percent');
  const week = applyWrites(snap0, planWeek(snap0, { weekStart: WEEK, today: TODAY }).writes);
  const [h, ...body] = week['Weekly Plan'];
  const c = (n) => h.indexOf(n);
  const mine = body.filter((r) => r[c('week_start')] === WEEK);
  const ticked = mine.slice(0, 2);
  for (const r of ticked) r[c('status')] = 'Done';
  const before = JSON.stringify(ticked);
  const out = planWeek(week, { weekStart: WEEK, today: '2026-12-23' });
  const after = applyWrites(week, out.writes);
  const rows = after['Weekly Plan'].slice(1).filter((r) => r[c('week_start')] === WEEK);
  assert.equal(JSON.stringify(rows.filter((r) => r[c('status')] === 'Done')), before, 'ticked rows untouched');
  for (const r of out.rows) assert.ok(r.date >= '2026-12-23', `${r.title} on ${r.date} is in the past`);
  const doneMin = ticked.reduce((s, r) => s + Number(r[c('est_min')]), 0);
  assert.ok(mainMin(out.rows) + doneMin <= out.budgetMin);
  const ids = rows.map((r) => r[c('task_id')]);
  assert.equal(new Set(ids).size, ids.length, 'task ids unique');
  assert.ok(!out.rows.some((r) => ticked.some((t) => t[c('item_id')] && t[c('item_id')] === r.item_id)), 'ticked items not planned again');
});

test('behind-pace flags: one short note at full budget, none in a deliberately reduced (MSc) week', () => {
  // A close target date makes DSA's pace impossible at a full budget.
  const full = planWeek(setSetting(snapshot('normal-week-sixty-percent'), 'target_date', '2027-07-11'), { weekStart: WEEK, today: TODAY });
  const behind = full.notes.filter((n) => /behind/i.test(n));
  assert.equal(behind.length, 1, full.notes.join(' | '));
  assert.ok(behind[0].length <= 160, behind[0]);
  assert.match(behind[0], /DSA/);
  const msc = planWeek(snapshot('msc-deadline-halves-budget'), { weekStart: WEEK, today: TODAY });
  assert.equal(msc.notes.filter((n) => /behind|items left/i.test(n)).length, 0, msc.notes.join(' | '));
});

test('refuses a snapshot missing a tab (a Weekly Plan left out would duplicate the week)', () => {
  const snap = snapshot('normal-week-sixty-percent');
  delete snap['Weekly Plan'];
  assert.throws(() => planWeek(snap, { weekStart: WEEK, today: TODAY }), /Weekly Plan/);
  const noHeader = snapshot('normal-week-sixty-percent');
  noHeader.DSA = [];
  assert.throws(() => planWeek(noHeader, { weekStart: WEEK, today: TODAY }), /DSA/);
});

test('reports data-row counts per tab so the run can compare them with what it read', () => {
  const snap = snapshot('normal-week-sixty-percent');
  const out = planWeek(snap, { weekStart: WEEK, today: TODAY });
  assert.equal(out.rowCounts['Weekly Plan'], 16);
  assert.equal(out.rowCounts.DSA, snap.DSA.length - 1);
  assert.equal(out.rowCounts.MSc, 0);
});

// Week planned, Mon-Tue all ticked, replanned on Wednesday (the reviewer's repro).
function midWeekReplan() {
  const snap0 = snapshot('normal-week-sixty-percent');
  const week = applyWrites(snap0, planWeek(snap0, { weekStart: WEEK, today: TODAY }).writes);
  const [h] = week['Weekly Plan'];
  const c = (n) => h.indexOf(n);
  const mine = () => week['Weekly Plan'].slice(1).filter((r) => r[c('week_start')] === WEEK);
  const before = mine().map((r) => ({ id: r[c('task_id')], title: r[c('title')] }));
  for (const r of mine()) if (r[c('date')] <= '2026-12-22') r[c('status')] = 'Done';
  const out = planWeek(week, { weekStart: WEEK, today: '2026-12-23' });
  const after = applyWrites(week, out.writes)['Weekly Plan'].slice(1).filter((r) => r[c('week_start')] === WEEK && r[c('task_id')]);
  return { out, before, after, c };
}

test('mid-week replan never reuses a task_id for a different task (review I1)', () => {
  const { out, before } = midWeekReplan();
  const oldTitle = new Map(before.map((b) => [b.id, b.title]));
  for (const r of out.rows) {
    assert.ok(!oldTitle.has(r.task_id) || oldTitle.get(r.task_id) === r.title,
      `${r.task_id} was "${oldTitle.get(r.task_id)}", now "${r.title}"`);
  }
});

test('mid-week replan does not add the weekly fixed tasks again when they are already kept (review M1)', () => {
  const { after, c } = midWeekReplan();
  const titles = after.map((r) => r[c('title')]);
  for (const t of ["Read this week's cyber news digest", 'Weekly review: tick off, note blockers']) {
    assert.ok(titles.filter((x) => x === t).length <= 1, `${t} appears ${titles.filter((x) => x === t).length} times`);
  }
  const concepts = after.filter((r) => r[c('track')] === 'Cyber Security' && r[c('item_id')]);
  assert.ok(concepts.length <= 1, `cyber concepts: ${concepts.map((r) => r[c('title')])}`);
});

test('SKILL.md describes mid-week replans the way the planner now works (review: stale docs)', () => {
  const skill = readFileSync(new URL('../../skills/weekly-prep-replan/SKILL.md', import.meta.url), 'utf8');
  assert.doesNotMatch(skill, /ticks on rows it rewrites are lost/);
  assert.doesNotMatch(skill, /set the Done rows' items to Done in their topic tabs in the snapshot/);
  assert.match(skill, /ticked rows (are|stay) kept/i);
});

test('phases 1-2 give SQL about an hour a week, items sized by difficulty, without going over budget', () => {
  const out = planWeek(snapshot('normal-week-sixty-percent'), { weekStart: WEEK, today: TODAY });
  const main = out.rows.filter((r) => r.bonus !== 'TRUE');
  const sql = main.filter((r) => r.track === 'SQL');
  assert.ok(sql.length >= 1, 'at least one SQL item');
  const sqlMin = sql.reduce((s, r) => s + Number(r.est_min), 0);
  assert.ok(sqlMin >= 30 && sqlMin <= 90, `SQL minutes ${sqlMin}`);
  assert.equal(sql[0].item_id, 'sql-001', 'SQL starts from the first item');
  assert.equal(sql[0].est_min, '30', 'Easy SQL items are 30 min');
  assert.ok(out.plannedMin <= out.budgetMin);
  assert.ok(main.some((r) => r.track === 'Computer Networks' || r.track === 'Cloud'), 'networks/cloud still weekly');
});

test('an empty SQL queue hands its hour back to the other lanes', () => {
  const snap = snapshot('normal-week-sixty-percent');
  const h = snap.SQL[0];
  for (const r of snap.SQL.slice(1)) { while (r.length < h.length) r.push(''); r[h.indexOf('status')] = 'Done'; }
  const out = planWeek(snap, { weekStart: WEEK, today: TODAY });
  assert.ok(!out.rows.some((r) => r.track === 'SQL'));
  assert.ok(out.plannedMin >= out.budgetMin - 30, `${out.plannedMin}/${out.budgetMin}`);
});

test('refuses a snapshot without the SQL tab', () => {
  const snap = snapshot('normal-week-sixty-percent');
  delete snap.SQL;
  assert.throws(() => planWeek(snap, { weekStart: WEEK, today: TODAY }), /SQL/);
});
