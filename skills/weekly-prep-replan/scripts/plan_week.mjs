#!/usr/bin/env node
// Plans one week of the "SDE Prep 2027" sheet from a snapshot of its tabs.
//
//   node plan_week.mjs --snapshot snapshot.json [--week 2026-12-21] [--today 2026-12-20] [--out plan.json]
//
// snapshot.json is {"<tab name>": values[][]}: what get_values returns for each tab (header row first).
// The output holds the new week's rows, the review of the week just ended, notes, and `writes`:
// the exact update_values / append_values calls that apply it to the sheet. No dependencies.
//
// Rules (spec 5.5): never plan more than the budget; skipped items return to their queue and
// don't pile up; an MSc deadline week gets 50%; part-time "none" adds a ~4 h bonus list that
// isn't counted; DSA problems with confidence <= 2 come back 7 and 21 days after they were done;
// keep phase dates and trim rather than overload; after the target date, maintenance mode.

import { readFileSync, writeFileSync } from 'node:fs';

const PLAN_HEADERS = ['task_id', 'week_start', 'date', 'day', 'block', 'track', 'item_tab', 'item_id', 'title', 'est_min', 'status', 'bonus', 'notes'];
const REVIEW_HEADERS = ['week_start', 'planned_min', 'done_min', 'by_track_json', 'notes'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_BUDGET = 870; // the default 14.5 h mix below is designed at this size

// ---------------------------------------------------------------- dates
export function parseDate(s) {
  const t = String(s ?? '').trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  let y, mo, d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) [d, mo, y] = [+m[1], +m[2], +m[3]]; // en_IE: day first
  else return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}
const utc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const addDays = (iso, n) => new Date(utc(iso) + n * 86400000).toISOString().slice(0, 10);
const dayName = (iso) => DAY[new Date(utc(iso)).getUTCDay()];
const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);
const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t ?? '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
const todayDublin = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// ---------------------------------------------------------------- sheet helpers
function tab(snapshot, name) {
  const values = snapshot[name] ?? [];
  const headers = (values[0] ?? []).map(String);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i] ?? [];
    if (r.every((c) => String(c ?? '').trim() === '')) continue;
    const o = { _row: i + 1 };
    headers.forEach((h, j) => { o[h] = String(r[j] ?? ''); });
    rows.push(o);
  }
  return { headers, rows };
}
export function columnLetter(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
const q = (name) => `'${name.replace(/'/g, "''")}'`;

// ---------------------------------------------------------------- settings and phase
function settingsOf(snapshot) {
  const s = Object.fromEntries(tab(snapshot, 'Settings').rows.map((r) => [r.key, r.value]));
  const json = (v, d) => { try { return v ? JSON.parse(v) : d; } catch { return d; } };
  return {
    raw: s,
    start: parseDate(s.start_date) ?? '2026-12-14',
    phase1End: parseDate(s.phase1_end) ?? '2027-02-28',
    phase2End: parseDate(s.phase2_end) ?? '2027-05-30',
    target: parseDate(s.target_date) ?? '2027-08-22',
    maintenanceEnd: parseDate(s.maintenance_end) ?? '2027-11-30',
    hours: Number(s.hours_budget) || 14.5,
    maintenanceHours: Number(s.maintenance_hours) || 5,
    bonusHours: Number(s.bonus_hours) || 4,
    partTime: String(s.parttime_status ?? 'none').trim().toLowerCase() || 'none',
    timetable: json(s.timetable_json, {}),
    breaks: (json(s.breaks_json, []) || []).map((b) => ({ start: parseDate(b.start), end: parseDate(b.end), name: b.name ?? b.label ?? '' })).filter((b) => b.start && b.end),
  };
}
function phaseFor(date, st) {
  if (date <= st.phase1End) return { number: 1, name: 'Foundations' };
  if (date <= st.phase2End) return { number: 2, name: 'Core' };
  if (date <= st.target) return { number: 3, name: 'Interview mode' };
  if (date <= st.maintenanceEnd) return { number: 4, name: 'Maintenance' };
  return { number: 5, name: 'Finished' };
}

// ---------------------------------------------------------------- items
const EST = { 'System Design': 90, 'OOP & LLD': 90, 'Computer Networks': 60, Cloud: 90, 'GenAI & Trends': 90, 'Cyber Security': 30 };
const SQL_EST = { Easy: 30, Medium: 45, Hard: 60 };
const estFor = (tabName, item) => (tabName === 'DSA' ? (item.difficulty === 'Hard' ? 90 : 60)
  : tabName === 'SQL' ? SQL_EST[item.difficulty] ?? 45 : EST[tabName] ?? 60);

function queueOf(snapshot, tabName) {
  const rows = tab(snapshot, tabName).rows.filter((r) => r.id && r.status !== 'Done' && r.status !== 'Skipped');
  return [...rows.filter((r) => r.status === 'In progress'), ...rows.filter((r) => r.status !== 'In progress')];
}

// Pulls items from one or more topic tabs in turn, never the same item twice in a week.
function makeSource(snapshot, tabs, used) {
  const queues = tabs.map((t) => ({ tab: t, items: queueOf(snapshot, t) }));
  let turn = 0;
  return {
    next(maxMin = Infinity) {
      for (let k = 0; k < queues.length; k++) {
        const qd = queues[(turn + k) % queues.length];
        const idx = qd.items.findIndex((it) => !used.has(`${qd.tab}/${it.id}`) && estFor(qd.tab, it) <= maxMin);
        if (idx < 0) continue;
        const [it] = qd.items.splice(idx, 1);
        used.add(`${qd.tab}/${it.id}`);
        turn = (turn + k + 1) % queues.length;
        return { track: qd.tab, item_tab: qd.tab, item_id: it.id, title: it.title, est: estFor(qd.tab, it) };
      }
      return null;
    },
    remaining: () => queues.reduce((n, qd) => n + qd.items.filter((it) => !used.has(`${qd.tab}/${it.id}`)).length, 0),
  };
}

function revisitsFor(snapshot, weekStart, used, { maxConfidence = 2, maintenance = false } = {}) {
  const weekEnd = addDays(weekStart, 6);
  const inWeek = (d) => d && d >= weekStart && d <= weekEnd;
  const out = [];
  const rows = tab(snapshot, 'DSA').rows;
  const weak = (r) => r.status === 'Done' && r.confidence !== '' && Number(r.confidence) <= maxConfidence;
  const candidates = maintenance
    ? rows.filter(weak).sort((a, b) => (parseDate(a.date_done) ?? '').localeCompare(parseDate(b.date_done) ?? ''))
    : rows.filter((r) => {
      const done = parseDate(r.date_done);
      const due = weak(r) && done && (inWeek(addDays(done, 7)) || inWeek(addDays(done, 21)));
      return due || inWeek(parseDate(r.revisit_date));
    });
  for (const r of candidates) {
    if (used.has(`DSA/${r.id}`)) continue;
    used.add(`DSA/${r.id}`);
    out.push({ track: 'DSA', item_tab: 'DSA', item_id: r.id, title: `Revisit: ${r.title}`, est: 30 });
  }
  return out;
}

// ---------------------------------------------------------------- the week's task list
function buildTasks(snapshot, st, phase, weekStart, budget, notes, used = new Set(), kept = []) {
  const fixed = [];
  // A mid-week replan keeps ticked rows: don't add a weekly task again if one is already kept.
  const keptTitles = new Set(kept.map((r) => r.title));
  const ONCE_PER_WEEK = new Set(['Professional Networking', 'Review']);
  const keptTracks = new Set(kept.map((r) => r.track));
  const fx = (track, title, est, extra = {}) => {
    if (keptTitles.has(title) || (ONCE_PER_WEEK.has(track) && keptTracks.has(track))) return;
    fixed.push({ track, item_tab: '', item_id: '', title, est, ...extra });
  };

  if (phase.number === 4) {
    const tasks = [];
    let left = budget - 30;
    for (const r of revisitsFor(snapshot, weekStart, used, { maxConfidence: 3, maintenance: true })) {
      if (left - r.est < 90 || tasks.length >= 6) break; // keep ~90 min for company prep
      tasks.push(r); left -= r.est;
    }
    const live = tab(snapshot, 'Companies').rows.filter((c) => /interview|applied|offer|screen/i.test(c.status));
    if (live.length) for (const c of live) { if (left < 45) break; tasks.push({ track: 'Companies', item_tab: '', item_id: '', title: `Company prep: ${c.company}${c.focus ? ` (${c.focus})` : ''}`, est: 45 }); left -= 45; }
    else if (left >= 60) { const est = Math.min(90, left - (left % 15)); tasks.push({ track: 'Companies', item_tab: '', item_id: '', title: 'Company prep: interview formats and behavioural stories', est }); left -= est; }
    tasks.push({ track: 'Review', item_tab: '', item_id: '', title: 'Weekly review: tick off, note blockers', est: 30, day: 'Sun' });
    return { main: tasks, used };
  }

  // Every week, every phase: a cyber concept plus the news digest, networking, one review.
  const conceptKept = kept.some((r) => r.track === 'Cyber Security' && r.item_id);
  const cyber = conceptKept ? null : makeSource(snapshot, ['Cyber Security'], used).next();
  if (cyber) fixed.push(cyber);
  fx('Cyber Security', "Read this week's cyber news digest", 30);
  const people = tab(snapshot, 'Networking (People)').rows.filter((p) => p.next_step && (!parseDate(p.next_date) || parseDate(p.next_date) <= addDays(weekStart, 6)));
  fx('Professional Networking', people.length ? `Networking: ${people.slice(0, 3).map((p) => `${p.next_step} (${p.name})`).join('; ')}` : 'Update LinkedIn; message 3 engineers at target companies', 60, { day: 'Sun' });
  fx('Review', 'Weekly review: tick off, note blockers', 30, { day: 'Sun' });
  if (phase.number === 3) {
    fx('Mock Interviews', 'Mock interview: DSA (45 min, timed)', 45);
    fx('Mock Interviews', 'Mock interview: system design (45 min)', 45);
  }

  const targets = phase.number === 3
    ? [['DSA', ['DSA'], 360], ['SD', ['System Design', 'OOP & LLD'], 150], ['NET', ['Computer Networks', 'Cloud'], 60], ['AI', ['GenAI & Trends'], 90]]
    // Phases 1-2: SQL gets 1 h, taken from networks/cloud (still one item a week, the pace that
    // track needs). Once the SQL queue is empty, the top-up pass below hands that hour back.
    : [['DSA', ['DSA'], 300], ['SD', ['System Design', 'OOP & LLD'], 180], ['NET', ['Computer Networks', 'Cloud'], 90], ['AI', ['GenAI & Trends'], 90], ['SQL', ['SQL'], 60]];
  const fixedMin = fixed.reduce((s, t) => s + t.est, 0);
  const variableFull = targets.reduce((s, t) => s + t[2], 0);
  const scale = Math.max(0, budget - fixedMin) / variableFull;
  let total = fixedMin;
  const lanes = targets.map(([key, tabs, full]) => ({ key, tabs, target: Math.floor(full * scale), used: 0, tasks: [], src: makeSource(snapshot, tabs, used) }));

  // DSA revisits come first in the DSA lane.
  const dsa = lanes[0];
  for (const r of revisitsFor(snapshot, weekStart, used)) {
    if (total + r.est > budget) break;
    dsa.tasks.push(r); dsa.used += r.est; total += r.est;
  }
  // Pass 1: each lane up to its share. Pass 2: top up in priority order while the budget allows.
  for (const lane of lanes) {
    for (let t; (t = lane.src.next(Math.min(lane.target - lane.used, budget - total))); ) { lane.tasks.push(t); lane.used += t.est; total += t.est; }
  }
  for (let added = true; added; ) {
    added = false;
    for (const lane of lanes) {
      const t = lane.src.next(budget - total);
      if (t) { lane.tasks.push(t); lane.used += t.est; total += t.est; added = true; }
    }
  }
  // Interleave lanes so each day gets a mix.
  const main = [...fixed];
  for (let i = 0; lanes.some((l) => i < l.tasks.length); i++) for (const l of lanes) if (l.tasks[i]) main.push(l.tasks[i]);

  // Behind? Say so (once, briefly) and trim rather than overload later weeks. A week cut on purpose
  // (MSc deadline, ticked rows kept) isn't a pace problem, so it isn't flagged.
  if (budget >= Math.round(st.hours * 60)) {
    const weeksLeft = Math.max(1, Math.floor(daysBetween(weekStart, st.target) / 7) + 1);
    const behind = lanes.map((lane) => {
      const left = lane.src.remaining();
      const perWeek = lane.tasks.filter((t) => !t.title.startsWith('Revisit')).length;
      return left > 0 && perWeek * weeksLeft < left ? `${lane.tabs.join('/')} ${left} left (~${Math.ceil(left / weeksLeft)}/wk needed, ${perWeek} planned)` : null;
    }).filter(Boolean);
    if (behind.length) notes.push(`Behind pace, trimmed to budget: ${behind.join('; ')}.`);
  }

  // Bonus list when not working part-time: ~4 h, not counted in progress.
  const bonus = [];
  if (st.partTime === 'none' && phase.number <= 3) {
    const target = Math.round(st.bonusHours * 60);
    const src = makeSource(snapshot, ['DSA', 'Computer Networks', 'OOP & LLD', 'Cloud', 'System Design'], used);
    let sum = 0;
    for (let t; (t = src.next(target - sum)); ) { bonus.push({ ...t, title: `Bonus: ${t.title}`, bonus: true }); sum += t.est; }
  }
  return { main, bonus, used };
}

// ---------------------------------------------------------------- scheduling
const WINDOWS = { Mon: [[570, 780], [840, 1080], [1140, 1260]], Tue: [[570, 780], [840, 1080], [1140, 1260]], Wed: [[570, 780], [840, 1080], [1140, 1260]], Thu: [[570, 780], [840, 1080], [1140, 1260]], Fri: [[570, 780], [840, 1080], [1140, 1260]], Sat: [[600, 780], [840, 1020]], Sun: [[600, 750]] };
const CAPS = { Tue: 270, Mon: 150, Wed: 120, Thu: 120, Fri: 120, Sat: 90, Sun: 90 };
const GAP = 15;

function subtract(free, [bs, be]) {
  const out = [];
  for (const [s, e] of free) {
    if (be <= s || bs >= e) { out.push([s, e]); continue; }
    if (bs > s) out.push([s, bs]);
    if (be < e) out.push([be, e]);
  }
  return out;
}

function buildDays(snapshot, st, weekStart, notes, { today = '', kept = [] } = {}) {
  const shifts = tab(snapshot, 'Part-time').rows.map((r) => ({ date: parseDate(r.date), s: toMin(r.start), e: toMin(r.end) })).filter((x) => x.date && x.s != null && x.e != null);
  const weekShifts = shifts.filter((x) => x.date >= weekStart && x.date <= addDays(weekStart, 6));
  const assumeShifts = st.partTime !== 'none' && weekShifts.length === 0;
  if (assumeShifts) notes.push('Part-time status is employed but no shifts are entered for this week: planned around default shift blocks (weekday evenings, weekends). Add shifts to free up time.');
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i);
    const name = dayName(date);
    let free = WINDOWS[name].map((w) => [...w]);
    const inBreak = st.breaks.some((b) => b.start <= date && date <= b.end);
    if (!inBreak) for (const [cs, ce] of st.timetable[name] ?? []) { const s = toMin(cs), e = toMin(ce); if (s != null && e != null) free = subtract(free, [s - 30, e + 60]); }
    for (const x of weekShifts.filter((x) => x.date === date)) free = subtract(free, [x.s - 30, x.e + 30]);
    for (const k of kept.filter((k) => parseDate(k.date) === date)) { const [a, b] = String(k.block).split('-').map(toMin); if (a != null && b != null) free = subtract(free, [a, b + GAP]); }
    if (date < today) free = [];
    if (assumeShifts) free = name === 'Sat' || name === 'Sun' ? [] : subtract(free, [1050, 1320]);
    days.push({ date, name, free, used: 0 });
  }
  return days;
}

function place(day, est) {
  for (let i = 0; i < day.free.length; i++) {
    const [s, e] = day.free[i];
    if (e - s >= est) {
      day.free[i] = [s + est + GAP, e];
      if (day.free[i][0] >= day.free[i][1]) day.free.splice(i, 1);
      day.used += est;
      return s;
    }
  }
  return null;
}

function schedule(tasks, days, { caps, order }) {
  const placed = [];
  const dropped = [];
  for (const t of tasks) {
    const prefer = t.day ? [t.day, 'Sat', ...order] : order;
    let at = null;
    let day = null;
    for (const pass of caps ? [true, false] : [false]) {
      for (const name of prefer) {
        day = days.find((d) => d.name === name);
        if (pass && day.used + t.est > caps[name]) continue;
        at = place(day, t.est);
        if (at != null) break;
      }
      if (at != null) break;
    }
    if (at == null) dropped.push(t);
    else placed.push({ ...t, date: day.date, dayName: day.name, start: at });
  }
  return { placed, dropped };
}

// ---------------------------------------------------------------- review of the week just ended
function reviewOf(snapshot, prevWeek, notes) {
  const rows = tab(snapshot, 'Weekly Plan').rows.filter((r) => parseDate(r.week_start) === prevWeek && String(r.bonus).toUpperCase() !== 'TRUE');
  if (!rows.length) return null;
  const by = {};
  let planned = 0, done = 0;
  for (const r of rows) {
    const m = Number(r.est_min) || 0;
    by[r.track] ??= { planned: 0, done: 0 };
    by[r.track].planned += m; planned += m;
    if (r.status === 'Done') { by[r.track].done += m; done += m; }
  }
  const skipped = rows.filter((r) => r.status === 'Skipped').length;
  const pct = planned ? Math.round((done / planned) * 100) : 0;
  const text = [`Done ${done} of ${planned} min (${pct}%).`];
  if (skipped) text.push(`${skipped} skipped, back in their queues.`);
  text.push(...notes);
  return { week_start: prevWeek, planned_min: planned, done_min: done, by_track_json: JSON.stringify(by), notes: text.join(' ') };
}

// ---------------------------------------------------------------- writes
// Rows he already ticked (or skipped) in the week being replanned are a record: never rewritten.
const isKept = (r) => !['', 'to do'].includes(String(r.status).trim().toLowerCase());
function planWrites(snapshot, weekStart, rows, review, today) {
  const updates = [];
  const appends = [];
  const plan = tab(snapshot, 'Weekly Plan');
  const headers = plan.headers.length ? plan.headers : PLAN_HEADERS;
  const last = columnLetter(headers.length - 1);
  const asValues = (o) => headers.map((h) => o[h] ?? '');
  const existing = plan.rows.filter((r) => parseDate(r.week_start) === weekStart && !isKept(r)).map((r) => r._row);
  rows.forEach((r, i) => {
    if (i < existing.length) updates.push({ range: `${q('Weekly Plan')}!A${existing[i]}:${last}${existing[i]}`, values: [asValues(r)] });
  });
  if (rows.length > existing.length) appends.push({ range: `${q('Weekly Plan')}!A1`, values: rows.slice(existing.length).map(asValues) });
  for (const r of existing.slice(rows.length)) updates.push({ range: `${q('Weekly Plan')}!A${r}:${last}${r}`, values: [headers.map(() => '')] });

  if (review) {
    const wr = tab(snapshot, 'Weekly Review');
    const h = wr.headers.length ? wr.headers : REVIEW_HEADERS;
    const vals = [h.map((k) => (review[k] ?? '') + '')];
    const hit = wr.rows.find((r) => parseDate(r.week_start) === review.week_start);
    if (hit) updates.push({ range: `${q('Weekly Review')}!A${hit._row}:${columnLetter(h.length - 1)}${hit._row}`, values: vals });
    else appends.push({ range: `${q('Weekly Review')}!A1`, values: vals });
  }

  const set = tab(snapshot, 'Settings');
  const hit = set.rows.find((r) => r.key === 'last_replan');
  if (hit) updates.push({ range: `${q('Settings')}!${columnLetter(set.headers.indexOf('value'))}${hit._row}`, values: [[today]] });
  else appends.push({ range: `${q('Settings')}!A1`, values: [set.headers.map((h) => (h === 'key' ? 'last_replan' : h === 'value' ? today : ''))] });
  return { updates, appends };
}

/** Applies planned writes to a snapshot copy (for dry runs and tests). */
export function applyWrites(snapshot, { updates = [], appends = [] }) {
  const out = JSON.parse(JSON.stringify(snapshot));
  const parse = (range) => {
    const m = /^'((?:[^']|'')*)'!([A-Z]+)(\d+)(?::[A-Z]+\d+)?$/.exec(range);
    if (!m) throw new Error(`bad range ${range}`);
    const col = [...m[2]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
    return { name: m[1].replace(/''/g, "'"), col, row: +m[3] };
  };
  for (const u of updates) {
    const { name, col, row } = parse(u.range);
    const t = (out[name] ??= []);
    while (t.length < row) t.push([]);
    const r = t[row - 1];
    u.values[0].forEach((v, i) => { while (r.length < col + i) r.push(''); r[col + i] = v; });
  }
  for (const a of appends) out[parse(a.range).name].push(...a.values.map((v) => [...v]));
  return out;
}

// ---------------------------------------------------------------- main entry
export const REQUIRED_TABS = ['Settings', 'Weekly Plan', 'DSA', 'System Design', 'OOP & LLD', 'Computer Networks', 'Cloud', 'Cyber Security', 'Cyber News', 'GenAI & Trends', 'SQL', 'MSc', 'Part-time', 'Networking (People)', 'Companies', 'Weekly Review'];

export function planWeek(snapshot, { weekStart, today = todayDublin() }) {
  if (!parseDate(weekStart) || dayName(weekStart) !== 'Mon') throw new Error(`weekStart must be a Monday (YYYY-MM-DD), got ${weekStart}`);
  // An incomplete snapshot is dangerous: a missing Weekly Plan, for one, makes the week look empty and its rows get appended twice.
  const missing = REQUIRED_TABS.filter((t) => !Array.isArray(snapshot[t]) || !Array.isArray(snapshot[t][0]) || snapshot[t][0].length === 0);
  if (missing.length) throw new Error(`Snapshot is missing tabs or their header rows: ${missing.join(', ')}. Copy every tab exactly as get_values returned it.`);
  const rowCounts = Object.fromEntries(REQUIRED_TABS.map((t) => [t, tab(snapshot, t).rows.length]));
  const st = settingsOf(snapshot);
  const phase = phaseFor(weekStart, st);
  const notes = [];
  const prevWeek = addDays(weekStart, -7);

  if (phase.number === 5) {
    notes.push(`The plan finished on ${st.maintenanceEnd}; nothing new to schedule.`);
    const review = reviewOf(snapshot, prevWeek, []);
    return { weekStart, phase, budgetMin: 0, plannedMin: 0, bonusMin: 0, rows: [], review, notes, rowCounts, writes: planWrites(snapshot, weekStart, [], review, today) };
  }

  let budget = phase.number === 4 ? Math.round(st.maintenanceHours * 60) : Math.round(st.hours * 60);
  const weekEnd = addDays(weekStart, 6);
  const msc = tab(snapshot, 'MSc').rows.filter((r) => { const d = parseDate(r.due_date); return d && d >= weekStart && d <= weekEnd && !/^(done|submitted)$/i.test(r.status); });
  if (msc.length) {
    budget = Math.floor(budget / 2 / 5) * 5;
    notes.push(`MSc deadline this week (${msc.map((r) => `${r.module} ${r.assessment}, ${parseDate(r.due_date)}`).join('; ')}): 50% budget.`);
  }

  const kept = tab(snapshot, 'Weekly Plan').rows.filter((r) => parseDate(r.week_start) === weekStart && isKept(r));
  const used = new Set(kept.filter((r) => r.item_id).map((r) => `${r.item_tab}/${r.item_id}`));
  const keptMin = kept.filter((r) => String(r.bonus).toUpperCase() !== 'TRUE').reduce((n, r) => n + (Number(r.est_min) || 0), 0);
  if (kept.length) notes.push(`Kept ${kept.length} rows already ticked this week (${keptMin} min counted in the budget).`);
  const { main, bonus = [] } = buildTasks(snapshot, st, phase, weekStart, Math.max(0, budget - keptMin), notes, used, kept);
  const days = buildDays(snapshot, st, weekStart, notes, { today: kept.length || today > weekStart ? today : '', kept });
  const freeMin = Object.fromEntries(days.map((d) => [d.name, d.free.reduce((n, [a, b]) => n + b - a, 0)]));
  const scale = budget / FULL_BUDGET;
  const caps = Object.fromEntries(Object.entries(CAPS).map(([k, v]) => [k, Math.ceil((v * scale) / 15) * 15]));
  const a = schedule(main, days, { caps, order: ['Tue', 'Mon', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] });
  const b = schedule(bonus, days, { caps: null, order: ['Wed', 'Thu', 'Sat', 'Mon', 'Fri', 'Tue', 'Sun'] });
  const dropped = [...a.dropped, ...b.dropped];
  if (dropped.length) notes.push(`No free slot for: ${dropped.map((t) => t.title).join('; ')}.`);

  const all = [...a.placed, ...b.placed].sort((x, y) => x.date.localeCompare(y.date) || x.start - y.start);
  const id = weekStart.replace(/-/g, '');
  // Number after every id this week has ever had (kept AND rewritten rows), so an id an open
  // dashboard still shows can never come back meaning a different task: a stale tick then
  // finds no row and says "This task changed, refresh" instead of ticking the wrong one.
  const weekRows = tab(snapshot, 'Weekly Plan').rows.filter((r) => parseDate(r.week_start) === weekStart);
  const firstN = weekRows.reduce((n, r) => Math.max(n, Number(/-(\d+)$/.exec(r.task_id)?.[1]) || 0), 0) + 1;
  const rows = all.map((t, i) => ({
    task_id: `w${id}-${firstN + i}`,
    week_start: weekStart,
    date: t.date,
    day: t.dayName,
    block: `${hhmm(t.start)}-${hhmm(t.start + t.est)}`,
    track: t.track,
    item_tab: t.item_tab,
    item_id: t.item_id,
    title: t.title,
    est_min: String(t.est),
    status: 'To do',
    bonus: t.bonus ? 'TRUE' : 'FALSE',
    notes: '',
  }));
  const plannedMin = rows.filter((r) => r.bonus !== 'TRUE').reduce((s, r) => s + +r.est_min, 0);
  const bonusMin = rows.filter((r) => r.bonus === 'TRUE').reduce((s, r) => s + +r.est_min, 0);
  const review = reviewOf(snapshot, prevWeek, notes);
  return { weekStart, phase, budgetMin: budget, plannedMin, bonusMin, rows, review, notes, freeMin, rowCounts, writes: planWrites(snapshot, weekStart, rows, review, today) };
}

// ---------------------------------------------------------------- CLI
function nextMonday(iso) {
  const d = new Date(utc(iso)).getUTCDay();
  return addDays(iso, ((8 - d) % 7) || 7);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, a) => (v.startsWith('--') ? [...acc, [v.slice(2), a[i + 1]]] : acc), []));
  if (!args.snapshot) {
    console.error('Usage: node plan_week.mjs --snapshot snapshot.json [--week YYYY-MM-DD] [--today YYYY-MM-DD] [--out plan.json]');
    process.exit(2);
  }
  const today = args.today ?? todayDublin();
  const out = planWeek(JSON.parse(readFileSync(args.snapshot, 'utf8')), { weekStart: args.week ?? nextMonday(today), today });
  const json = JSON.stringify(out, null, 1);
  if (args.out) writeFileSync(args.out, json + '\n');
  console.log(args.out ? `Planned ${out.rows.length} rows (${out.plannedMin}/${out.budgetMin} min, bonus ${out.bonusMin}) for ${out.weekStart}; wrote ${args.out}\nRows read per tab (check against get_values before writing): ${JSON.stringify(out.rowCounts)}` : json);
}
