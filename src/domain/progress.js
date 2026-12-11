// Progress view-models: per-track completion, DSA breakdown, daily streak. Pure.
import { parseDate } from '../data/rows.js';
import { TOPIC_TABS } from '../schema.js';

const counted = (rows) => rows.filter((r) => r.status !== 'Skipped');
const isDone = (r) => r.status === 'Done';

export function trackProgress(all) {
  return TOPIC_TABS.map((tab) => {
    const rows = counted(all[tab]?.rows ?? []);
    const done = rows.filter(isDone).length;
    const total = rows.length;
    return { tab, done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  });
}

export function dsaBreakdown(dsaRows) {
  const byCat = new Map();
  const byDifficulty = { Easy: { done: 0, total: 0 }, Medium: { done: 0, total: 0 }, Hard: { done: 0, total: 0 } };
  for (const r of counted(dsaRows)) {
    if (!byCat.has(r.category)) byCat.set(r.category, { category: r.category, done: 0, total: 0 });
    const c = byCat.get(r.category);
    c.total++;
    if (isDone(r)) c.done++;
    const d = byDifficulty[r.difficulty];
    if (d) {
      d.total++;
      if (isDone(r)) d.done++;
    }
  }
  return { byCategory: [...byCat.values()], byDifficulty };
}

const shiftDay = (iso, delta) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
};

// Consecutive days with at least one Done task, ending today (or yesterday if
// nothing is done yet today, so the streak doesn't look broken in the morning).
export function streak(planRows, todayIso) {
  const days = new Set(planRows.filter(isDone).map((r) => parseDate(r.date)).filter(Boolean));
  let day = days.has(todayIso) ? todayIso : shiftDay(todayIso, -1);
  let n = 0;
  while (days.has(day)) {
    n++;
    day = shiftDay(day, -1);
  }
  return n;
}
