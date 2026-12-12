// The dashboard's tabs and which panels each one shows. Pure.
import { parseDate } from './data/rows.js';
export const SCREENS = [
  { id: 'home', label: 'Home', panels: ['focus', 'progress', 'week'] },
  { id: 'tasks', label: "Today's tasks", panels: ['tasks', 'shift'] },
  { id: 'news', label: 'News', panels: ['news'] },
  { id: 'deadlines', label: 'Deadlines', panels: ['deadlines'] },
  { id: 'jobs', label: 'Jobs', panels: ['jobs'] },
  { id: 'ask', label: 'Ask Claude', panels: ['assistant'] },
];

// '#tasks' or '#tasks-2026-12-14' (a tab plus a pinned "today", for testing a given day).
const HASH = /^#?([a-z]+)(?:-(\d{4}-\d{2}-\d{2}))?$/;

export function screenFromHash(hash) {
  const id = HASH.exec(String(hash ?? ''))?.[1];
  return SCREENS.some((s) => s.id === id) ? id : 'home';
}

export function pinnedDate(hash) {
  const d = HASH.exec(String(hash ?? ''))?.[2];
  return d ? parseDate(d) : null;
}

export function panelsFor(id) {
  return [...(SCREENS.find((s) => s.id === id) ?? SCREENS[0]).panels];
}
