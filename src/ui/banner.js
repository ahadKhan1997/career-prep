import { h, clear } from './dom.js';

/**
 * @param {null | 'unavailable' | 'read' | 'missing' | 'error'} reason
 * @returns {string}
 */
export function bannerMessage(reason) {
  switch (reason) {
    case 'unavailable':
      return "Can't reach your Google Sheet. Showing the last data loaded, read-only.";
    case 'read':
      return "Couldn't read your Google Sheet. Showing the last data loaded, read-only.";
    case 'missing':
      return 'This task changed, refresh to see the new plan.';
    case 'error':
      return "Couldn't save to your Google Sheet. Nothing was changed; try again.";
    default:
      return '';
  }
}

/**
 * Renders the banner UI based on the VM state.
 * @param {HTMLElement} el - The element to render into.
 * @param {{reason: null | 'unavailable' | 'read' | 'missing' | 'error'}} vm - The view model containing the reason.
 * @param {object} actions - Actions (unused in this implementation but kept for signature matching).
 */
export function render(el, vm, actions) {
  clear(el);

  const message = bannerMessage(vm.reason);

  if (!message) {
    el.hidden = true;
    return;
  }

  el.hidden = false;
  el.setAttribute('role', 'alert');

  const icon = h('span', { class: 'banner__icon', attrs: { 'aria-hidden': 'true' } }, '!');
  const text = h('span', { class: 'banner__text' }, message);

  el.append(icon, text);
}
