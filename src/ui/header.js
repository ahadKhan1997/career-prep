import { h, s, link, domainOf, clear } from './dom.js';

/**
 * @typedef {object} ViewModel
 * @property {string} greeting
 * @property {string} name
 * @property {{number: number, name: string, daysToTarget: number}} phase
 * @property {number} streak
 * @property {'live' | 'mock' | 'offline'} source
 */

/**
 * Renders the header UI into the given element.
 * @param {HTMLElement} el - The host element.
 * @param {ViewModel} vm - The view model data.
 * @param {object} actions - Actions object (unused in this component but required by signature).
 */
export function render(el, vm, actions) {
  clear(el);

  const sourceDot = h('span', {
    'class': ['source-dot', `source-dot--${vm.source}`],
    attrs: {
      title: vm.source === 'live' ? 'Live Google Sheet' : vm.source === 'mock' ? 'Sample data' : 'Offline: showing last loaded data',
      'aria-label': vm.source === 'live' ? 'Live Google Sheet' : vm.source === 'mock' ? 'Sample data' : 'Offline: showing last loaded data',
    }
  }, null);

  const topBar = h('div', { 'class': 'topbar' },
    // Greeting section
    h('div', { 'class': 'greeting' },
      h('span', { 'class': 'greeting__hello' }, vm.greeting + ', '),
      h('strong', { 'class': 'greeting__name' }, vm.name)
    ),
    // Meta section
    h('div', { 'class': 'topbar__meta' },
      // Phase Pill
      h('span', { 'class': 'phase-pill' }, '● Phase ' + vm.phase.number + ' · ' + vm.phase.name),
      // Countdown
      h('span', { 'class': 'countdown' },
        h('b', { 'class': 'countdown__num' }, String(vm.phase.daysToTarget)),
        ' days to 22 Aug'
      ),
      // Streak Chip
      h('span', { 'class': 'streak-chip' }, '🔥 ' + vm.streak + ' day streak'),
      // Source Dot
      sourceDot
    )
  );

  el.append(topBar);
}
