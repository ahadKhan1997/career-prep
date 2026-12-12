// Turns the readAll() workbook plus UI state into one view-model per panel. Pure.
import { parseDate, todayIso } from './data/rows.js';
import { TABS } from './schema.js';
import { currentPhase } from './domain/phase.js';
import { trackProgress, dsaBreakdown, streak } from './domain/progress.js';
import { todayTasks, weekGrid, upcomingDeadlines } from './domain/schedule.js';

const TZ = 'Europe/Dublin';
export const JOBS_URL = 'https://claude.ai/artifact/7Y9x6aU9v1tMBLM8xpKe1W';
const DAY_MS = 86400000;
const utc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export function weekStartOf(iso) {
  const t = utc(iso);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // Mon = 0
  return new Date(t - dow * DAY_MS).toISOString().slice(0, 10);
}

export function greetingFor(now) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(now));
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// The plan's own dates (Global Constraints), used when the Sheet has never loaded.
const DEFAULT_SETTINGS = { start_date: '2026-12-14', phase1_end: '2027-02-28', phase2_end: '2027-05-30', target_date: '2027-08-22', maintenance_end: '2027-11-30' };
const emptyWorkbook = () => {
  const all = Object.fromEntries(TABS.map((t) => [t.name, { headers: t.headers, rows: [] }]));
  all.Settings.rows = Object.entries(DEFAULT_SETTINGS).map(([key, value], i) => ({ rowNumber: i + 2, key, value }));
  return all;
};
const rowsOf = (all, tab) => all[tab]?.rows ?? [];
const statusRank = { 'In progress': 0, 'To do': 1, Done: 2, Skipped: 3 };

/** One task's detail card: the plan row joined with its topic item (link, difficulty, companies…). */
export function taskDetail(all, taskId) {
  const row = (all?.['Weekly Plan']?.rows ?? []).find((r) => r.task_id === taskId);
  if (!row) return null;
  const item = row.item_tab && row.item_id ? (all[row.item_tab]?.rows ?? []).find((r) => r.id === row.item_id) : null;
  return {
    taskId: row.task_id,
    title: row.title,
    track: row.track,
    date: parseDate(row.date) ?? '',
    block: row.block,
    estMin: Number(row.est_min) || 0,
    status: row.status || 'To do',
    itemTab: item ? row.item_tab : '',
    category: item?.category ?? '',
    difficulty: item?.difficulty ?? '',
    link: item?.link ?? '',
    companies: item?.companies ?? '',
    notes: item?.notes ?? '',
  };
}

export function buildViewModels(workbook, { now, source, readOnly, saving, reason, shiftStatus, weekOffset = 0, openTask = null }) {
  const all = workbook ?? emptyWorkbook();
  const today = todayIso(now, TZ);
  const plan = rowsOf(all, 'Weekly Plan');
  const grid = weekGrid(all, weekStartOf(today));
  // The week panel can look one week ahead; today's cards always read this week.
  const offset = weekOffset === 1 ? 1 : 0;
  const shownWeek = offset ? weekGrid(all, new Date(utc(weekStartOf(today)) + 7 * DAY_MS).toISOString().slice(0, 10)) : grid;
  const phase = currentPhase(rowsOf(all, 'Settings'), today);
  const streakDays = streak(plan, today);

  const tracks = trackProgress(all);
  const topicTotals = tracks.reduce((a, t) => ({ done: a.done + t.done, total: a.total + t.total }), { done: 0, total: 0 });
  const hoursDone = Math.round((plan.filter((r) => r.status === 'Done').reduce((m, r) => m + (Number(r.est_min) || 0), 0) / 60) * 10) / 10;

  const todayVm = {
    date: today,
    readOnly,
    empty: grid.empty,
    lastReplan: grid.lastReplan,
    tasks: todayTasks(plan, today).map((r) => ({
      taskId: r.task_id,
      title: r.title,
      track: r.track,
      block: r.block,
      estMin: Number(r.est_min) || 0,
      status: r.status,
      saving: saving.has(r.task_id),
    })),
  };

  return {
    header: { greeting: greetingFor(now), name: 'AHAD', phase, streak: streakDays, source },
    banner: { reason: reason ?? null },
    today: todayVm,
    focus: { ...todayVm, compact: true },
    tasks: todayVm,
    jobs: { title: 'Job applications', url: JOBS_URL },
    week: { ...shownWeek, today, offset },
    detail: openTask ? taskDetail(all, openTask) : null,
    progress: {
      tracks,
      dsa: dsaBreakdown(rowsOf(all, 'DSA')),
      stats: {
        hoursDone,
        dsaSolved: rowsOf(all, 'DSA').filter((r) => r.status === 'Done').length,
        streak: streakDays,
        planPct: topicTotals.total ? Math.round((topicTotals.done / topicTotals.total) * 100) : 0,
      },
    },
    deadlines: {
      items: upcomingDeadlines(rowsOf(all, 'MSc'), today).map((r) => {
        const dueDate = parseDate(r.due_date);
        return { module: r.module, assessment: r.assessment, type: r.type, dueDate, daysLeft: Math.round((utc(dueDate) - utc(today)) / DAY_MS), weight: r.weight };
      }),
    },
    news: {
      news: rowsOf(all, 'Cyber News')
        .map((r) => ({ date: parseDate(r.date) ?? '', title: r.title, org: r.org, attackType: r.attack_type, sourceUrl: r.source_url }))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
        .slice(0, 6),
      trends: rowsOf(all, 'GenAI & Trends')
        .filter((r) => r.status !== 'Skipped')
        .map((r, i) => ({ r, i }))
        .sort((a, b) => (statusRank[a.r.status] ?? 1) - (statusRank[b.r.status] ?? 1) || a.i - b.i)
        .slice(0, 5)
        .map(({ r }) => ({ title: r.title, link: r.link, status: r.status })),
    },
    shiftForm: { readOnly, status: shiftStatus ?? null },
  };
}
