// Page functions Claude may call while answering: they stand in for plugins.
import { todayTasks } from '../domain/schedule.js';
import { trackProgress } from '../domain/progress.js';

/**
 * client: the Sheets client (setTaskStatus, readAll); getAll(): the workbook the
 * page already holds (or null); today(): YYYY-MM-DD in Dublin; onChanged(): refresh the page.
 */
export function sheetTools({ client, getAll, today, onChanged = () => {} }) {
  const workbook = async () => getAll?.() ?? (await client.readAll());
  const todays = async () => todayTasks((await workbook())['Weekly Plan']?.rows ?? [], today());

  return [
    {
      name: 'get_today_tasks',
      description: "Returns today's study blocks from Ahad's Weekly Plan: task_id, block (time), track, title, est_min, status and bonus. Use it before talking about today's plan or marking something done.",
      async execute() {
        const tasks = (await todays()).map(({ task_id, block, track, title, est_min, status, bonus }) => ({ task_id, block, track, title, est_min, status, bonus }));
        return { date: today(), tasks };
      },
    },
    {
      name: 'get_progress',
      description: 'Returns progress per topic track (DSA, System Design, OOP & LLD, Computer Networks, Cloud, Cyber Security, GenAI & Trends, SQL): items done, total and percent.',
      async execute() {
        return { tracks: trackProgress(await workbook()) };
      },
    },
    {
      name: 'mark_task_done',
      description: "Marks one of today's Weekly Plan tasks as Done in the Sheet (and its topic item). Takes the task_id from get_today_tasks. Only call it when Ahad asks to mark something done.",
      inputSchema: { type: 'object', properties: { task_id: { type: 'string', description: 'The task_id, e.g. w20261214-3' } }, required: ['task_id'] },
      async execute(input) {
        const id = String(input?.task_id ?? '').trim();
        if (!id) throw new Error('task_id is required');
        if (!(await todays()).some((t) => t.task_id === id)) throw new Error(`No task ${id} in today's plan`);
        const res = await client.setTaskStatus(id, 'Done', today());
        if (!res?.ok) throw new Error(`Could not update the Sheet (${res?.reason ?? 'error'})`);
        onChanged();
        return { ok: true, task_id: id };
      },
    },
  ];
}
