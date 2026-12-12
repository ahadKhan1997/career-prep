// Schedule view-models: today's tasks, the week grid, upcoming MSc deadlines. Pure.
import { parseDate } from '../data/rows.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toUtc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const addDays = (iso, n) => {
  const t = toUtc(iso);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const splitBlock = (block = '') => {
  const [start = '', end = ''] = block.split('-').map((s) => s.trim());
  return { start, end };
};
const byStart = (a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0);

function parseJson(text, fallback) {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback; // a hand-mangled Settings cell must not break the page
  }
}

const settingsOf = (all) => Object.fromEntries((all.Settings?.rows ?? []).map((r) => [r.key, r.value]));

export function todayTasks(planRows, todayIso) {
  return planRows
    .filter((r) => parseDate(r.date) === todayIso)
    .sort((a, b) => byStart(splitBlock(a.block), splitBlock(b.block)));
}

export function weekGrid(all, weekStartIso) {
  const settings = settingsOf(all);
  const timetable = parseJson(settings.timetable_json, {});
  const breaks = (parseJson(settings.breaks_json, []) || [])
    .map((b) => ({ start: parseDate(b.start), end: parseDate(b.end), name: b.name ?? b.label ?? '' }))
    .filter((b) => b.start && b.end);
  const plan = all['Weekly Plan']?.rows ?? [];
  const shifts = all['Part-time']?.rows ?? [];

  let planCount = 0;
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStartIso, i);
    const dayName = DAY_NAMES[toUtc(date).getUTCDay()];
    const blocks = [];
    const inBreak = breaks.find((b) => b.start <= date && date <= b.end);
    for (const [start, end] of timetable[dayName] ?? []) {
      blocks.push(inBreak
        ? { start, end, kind: 'break', title: `No classes: ${inBreak.name}` }
        : { start, end, kind: 'class', title: 'MSc class' });
    }
    for (const s of shifts) {
      if (parseDate(s.date) === date) blocks.push({ start: s.start, end: s.end, kind: 'shift', title: s.notes || 'Part-time shift' });
    }
    for (const r of plan) {
      if (parseDate(r.date) !== date) continue;
      planCount++;
      blocks.push({
        ...splitBlock(r.block),
        kind: 'study',
        title: r.title,
        taskId: r.task_id,
        status: r.status,
        bonus: String(r.bonus).toUpperCase() === 'TRUE',
      });
    }
    blocks.sort(byStart);
    days.push({ date, dayName, isTuesday: dayName === 'Tue', blocks });
  }

  let lastReplan = parseDate(settings.last_replan);
  if (!lastReplan) {
    const weeks = (all['Weekly Review']?.rows ?? []).map((r) => parseDate(r.week_start)).filter(Boolean).sort();
    lastReplan = weeks.at(-1) ?? null;
  }
  return { days, empty: planCount === 0, lastReplan };
}

export function upcomingDeadlines(mscRows, todayIso, days = 21) {
  const last = addDays(todayIso, days);
  return mscRows
    .map((r) => ({ r, due: parseDate(r.due_date) }))
    .filter(({ due }) => due && todayIso <= due && due <= last)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
    .map(({ r }) => r);
}
