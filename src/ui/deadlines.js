import { h, s, link, domainOf, clear } from './dom.js';

/**
 * Renders the MSc deadlines view into the provided element.
 * @param {HTMLElement} el The element to render into.
 * @param {{items: {module: string, assessment: string, type: string, dueDate: string, daysLeft: number, weight?: string}[]}} vm The view model.
 * @param {object} actions Actions available to the view (unused in this specific implementation but kept for signature matching).
 */
export function render(el, vm, actions) {
  clear(el);

  const { items } = vm;
  el.append(h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'MSc deadlines')));

  if (!items || items.length === 0) {
    el.append(h('p', { class: 'empty' }, 'No MSc deadlines in the next 3 weeks.'));
    return;
  }

  const deadlineList = h('ul', { class: 'deadline-list' },
    items.map(item => {
      const isSoon = item.daysLeft <= 7;
      const liClass = ['deadline', isSoon ? 'is-soon' : ''].join(' ');

      const deadlineDueText =
        item.daysLeft === 0 ? 'today' :
        item.daysLeft === 1 ? 'tomorrow' :
        `in ${item.daysLeft} days`;

      const barWidthStyle = {
        width: Math.max(4, Math.round((21 - Math.min(item.daysLeft, 21)) / 21 * 100)) + '%',
      };

      return h('li', { class: liClass },
        h('span', { class: 'deadline__module' }, item.module),
        h('span', { class: 'deadline__what' }, `${item.assessment} · ${item.type}${item.weight ? ' · ' + item.weight : ''}`),
        h('span', {
          class: 'deadline__due',
          attrs: { title: item.dueDate },
        }, deadlineDueText),
        h('div', { class: 'bar' },
          h('span', { class: 'bar__fill', style: barWidthStyle })
        )
      );
    })
  );

  const sectionHead = h('h2', { class: 'section-title' }, 'MSc deadlines');

  el.append(
    sectionHead,
    deadlineList
  );
}
