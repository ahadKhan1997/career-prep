import { h, s, link, domainOf, clear } from './dom.js';

/**
 * Renders the weekly plan view.
 * @param {HTMLElement} el - The element to render into.
 * @param {object} vm - The view model containing plan data.
 * @param {object} actions - Actions, currently unused for this view.
 */
export function render(el, vm, actions) {
  clear(el);

  const next = vm.offset === 1;
  const pick = (n) => () => { if (n !== (next ? 1 : 0)) actions?.onWeekOffset?.(n); };
  const switchBtn = (label, n) => h('button', {
    type: 'button',
    class: ['week-switch__btn', (next ? 1 : 0) === n && 'is-active'],
    attrs: { 'aria-pressed': String((next ? 1 : 0) === n) },
    on: { click: pick(n) },
  }, label);

  // Section head: title plus the This week / Next week switch
  el.append(h('div', { class: 'section-head' },
    h('h2', { class: 'section-title' }, next ? 'Next week' : 'This week'),
    h('div', { class: 'week-switch', attrs: { role: 'group', 'aria-label': 'Which week' } },
      switchBtn('This week', 0), switchBtn('Next week', 1))));

  // Empty message if needed
  if (vm.empty) {
    el.append(h('p', { class: 'week__empty' }, next
      ? "Next week's plan isn't made yet: the Sunday replan (19:40) creates it. Ask your Claude Project for a preview."
      : 'No plan for this week yet. Last replan: ' + (vm.lastReplan || 'never') + '.'));
  }

  // Day Scroller
  const weekScroller = h('div', { class: 'week-scroller' },
    vm.days.map(day => {
      const dateStr = day.date;
      const dayOfMonth = String(Number(dateStr.slice(8)));
      const isToday = dateStr === vm.today;
      const isTuesday = day.isTuesday;

      const dayHeader = h('header', { class: 'day__head' },
        h('span', { class: 'day__name' }, day.dayName),
        h('span', { class: 'day__date' }, dayOfMonth),
        isTuesday && h('span', { class: 'day__badge' }, 'Free day')
      );

      // Blocks list
      const blockItems = day.blocks.length > 0 ? day.blocks.map(block => {
        const blockKind = `block--${block.kind}`;
        const isDone = block.status === 'Done' ? 'is-done' : '';
        const isBonus = block.bonus ? 'is-bonus' : '';

        const blockContent = h('li', {
          class: `block ${blockKind} ${isDone} ${isBonus}`,
          attrs: { 'aria-label': `${block.start}–${block.end} ${block.title}` },
        },
          h('span', { class: 'block__time' }, `${block.start}–${block.end}`),
          block.taskId && actions?.onOpenTask
            ? h('button', { type: 'button', class: 'block__title block__open', attrs: { 'aria-label': `Details for ${block.title}` }, on: { click: () => actions.onOpenTask(block.taskId) } }, block.title)
            : h('span', { class: 'block__title' }, block.title),
          block.bonus && h('span', { class: 'block__tag' }, 'bonus')
        );
        return blockContent;
      }) : [
        h('li', { class: 'block block--none' }, 'Free')
      ];

      const dayArticle = h('article', {
        class: `day ${isTuesday ? 'is-tuesday' : ''} ${isToday ? 'is-today' : ''}`
      },
        dayHeader,
        h('ul', { class: 'day__blocks' }, ...blockItems)
      );

      return dayArticle;
    })
  );

  el.append(weekScroller);
}
