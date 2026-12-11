// The dashboard's tabs and which panels each one shows. Pure.
export const SCREENS = [
  { id: 'home', label: 'Home', panels: ['focus', 'progress', 'week'] },
  { id: 'tasks', label: "Today's tasks", panels: ['tasks', 'shift'] },
  { id: 'news', label: 'News', panels: ['news'] },
  { id: 'deadlines', label: 'Deadlines', panels: ['deadlines'] },
  { id: 'jobs', label: 'Jobs', panels: ['jobs'] },
];

export function screenFromHash(hash) {
  const id = String(hash ?? '').replace(/^#/, '');
  return SCREENS.some((s) => s.id === id) ? id : 'home';
}

export function panelsFor(id) {
  return [...(SCREENS.find((s) => s.id === id) ?? SCREENS[0]).panels];
}
