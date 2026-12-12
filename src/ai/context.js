// A short plain-text digest of the workbook for Claude: what Ahad sees on the dashboard.
import { parseDate } from '../data/rows.js';
import { todayTasks, upcomingDeadlines } from '../domain/schedule.js';
import { trackProgress } from '../domain/progress.js';

const SHARED_SETTINGS = ['target_date', 'hours_budget', 'parttime_status', 'last_replan'];

export function contextText(all, today) {
  if (!all) return `Today is ${today}. Sheet data is not loaded.`;
  const lines = [`Today is ${today} (Europe/Dublin).`];

  const settings = Object.fromEntries((all.Settings?.rows ?? []).map((r) => [r.key, r.value]));
  const shared = SHARED_SETTINGS.filter((k) => settings[k]).map((k) => `${k}: ${settings[k]}`);
  if (shared.length) lines.push(`Settings: ${shared.join('; ')}`);

  const tasks = todayTasks(all['Weekly Plan']?.rows ?? [], today);
  lines.push('', "Today's plan:");
  if (!tasks.length) lines.push('- nothing planned today');
  for (const t of tasks) lines.push(`- [${t.task_id}] ${t.block} ${t.track}: ${t.title} (${t.est_min} min, ${t.status || 'To do'})`);

  lines.push('', 'Progress by track:');
  for (const p of trackProgress(all)) if (p.total) lines.push(`- ${p.tab}: ${p.done}/${p.total} (${p.pct}%)`);

  const due = upcomingDeadlines(all.MSc?.rows ?? [], today);
  if (due.length) {
    lines.push('', 'MSc deadlines in the next 3 weeks:');
    for (const d of due) lines.push(`- ${parseDate(d.due_date)} ${d.module}: ${d.assessment} (${d.weight || '?'}, ${d.status || 'To do'})`);
  }

  const news = [...(all['Cyber News']?.rows ?? [])].sort((a, b) => String(parseDate(b.date)).localeCompare(String(parseDate(a.date)))).slice(0, 5);
  if (news.length) {
    lines.push('', 'Latest cyber news in the Sheet:');
    for (const n of news) lines.push(`- ${parseDate(n.date)} ${n.title} (${n.org}, ${n.attack_type}). Lesson: ${n.lesson}. ${n.source_url}`);
  }
  return lines.join('\n');
}
