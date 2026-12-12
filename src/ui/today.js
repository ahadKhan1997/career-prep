import { h, clear } from './dom.js';

/**
 * Formats total estimated minutes into a human-readable string (e.g., '1h 30m').
 * @param {number | string} estMin - Total estimated minutes.
 * @returns {string} Formatted time string.
 */
function formatMinutes(estMin) {
  const totalMinutes = Number(estMin) || 0;
  if (totalMinutes === 0) return '0m';
  
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let parts = [];
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  // Only show minutes if there are minutes remaining OR if hours is 0 (to show 'xxm' instead of empty string)
  if (minutes > 0 || hours === 0) {
    parts.push(`${minutes}m`);
  }
  
  // Fallback if somehow parts is empty (shouldn't happen if totalMinutes > 0)
  if (parts.length === 0) return '0m'; 

  return parts.join(' ');
}

/**
 * Renders the Today's Focus hero card.
 * @param {HTMLElement} el - The DOM element to render into.
 * @param {object} vm - View model containing state (date, tasks, etc.).
 * @param {object} actions - Object containing action handlers (e.g., onToggle).
 */
export function render(el, vm, actions) {
  clear(el);

  const renderTaskItem = (task) => {
    const isDone = task.status === 'Done';
    const isSaving = task.saving;
    
    const inputCheckbox = h('input', {
      type: 'checkbox',
      checked: isDone,
      disabled: isSaving || vm.readOnly,
      attrs: {
        'aria-label': `Mark ${task.title} done`
      },
      on: {
        change: (e) => actions.onToggle(task.taskId, e.target.checked ? 'Done' : 'To do')
      }
    });

    const taskListItem = h('li', {
      class: ['task', isDone ? 'is-done' : '', isSaving ? 'is-saving' : ''],
      attrs: {}
    },
      h('label', {
        class: ['task__label'],
        attrs: {}
      },
        inputCheckbox,
        h('span', { class: 'task__title' }, task.title)
      ),
      h('span', { class: 'task__meta' }, `${task.track} · ${task.block}`),
      actions?.onOpenTask && h('button', {
        type: 'button',
        class: 'task__more',
        attrs: { 'aria-label': `Details for ${task.title}`, title: 'Details' },
        on: { click: () => actions.onOpenTask(task.taskId) },
      }, 'Details'),
      isSaving ? h('span', { class: 'task__state' }, 'saving…') : null
    );

    return taskListItem;
  };

  if (vm.empty) {
    el.append(
      h('p', { class: 'hero__kicker' }, 'TODAY\'S FOCUS'),
      h('h2', { class: 'hero__title' }, 'No plan for this week yet'),
      h('p', { class: 'hero__sub' }, `Last replan: ${vm.lastReplan || 'never'}. The Sunday replan fills this in.`)
    );
    return;
  }

  if (vm.tasks.length === 0) {
    el.append(
      h('p', { class: 'hero__kicker' }, 'TODAY\'S FOCUS'),
      h('h2', { class: 'hero__title' }, 'Nothing planned today'),
      h('p', { class: 'hero__sub' }, 'Enjoy the break, or pull a bonus item from the week.')
    );
    return;
  }

  // Tasks exist
  const firstTask = vm.tasks[0];
  const totalEstMin = vm.tasks.reduce((sum, task) => sum + (Number(task.estMin) || 0), 0);
  const formattedTime = formatMinutes(totalEstMin);

  const taskListItems = vm.tasks.map(renderTaskItem);

  el.append(
    h('p', { class: 'hero__kicker' }, 'TODAY\'S FOCUS'),
    h('h2', { class: 'hero__title' }, firstTask.title),
    h('p', { class: 'hero__sub' }, `${vm.tasks.length} tasks · ${formattedTime}`),
    vm.compact
      ? h('a', { class: 'btn btn--primary hero__go', attrs: { href: '#tasks' } }, "Open today's tasks ▶")
      : h('ul', { class: 'task-list', attrs: { 'aria-live': 'polite' } }, ...taskListItems)
  );
}
