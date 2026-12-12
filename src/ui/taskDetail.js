// A task's detail card: opens over the page when he taps a task, with the problem or
// reading link, difficulty, category, companies and notes from the topic tab, plus a
// button that hands the task to the Claude chat. Sheet text only ever goes in as text.
import { h, link, safeUrl, clear } from './dom.js';

/** The question the chat is prefilled with ({modeId, text}); he can edit it before sending. */
export function askPrompt(vm) {
  const about = [vm.difficulty, vm.category].filter(Boolean).join(', ');
  const name = `"${vm.title}"${about ? ` (${about})` : ''}`;
  if (vm.track === 'DSA' || vm.itemTab === 'DSA') {
    return {
      modeId: 'explain-dsa',
      text: `Help me with ${name}: the pattern, the approach from brute force to optimal, and the edge cases.${vm.link ? ` Problem: ${vm.link}` : ''}`,
    };
  }
  return {
    modeId: 'general',
    text: `Explain ${name} from ${vm.track} with examples, and what interviewers ask about it.${vm.link ? ` Reading: ${vm.link}` : ''}`,
  };
}

const row = (label, value) => (value ? h('div', { class: 'detail__row' }, h('dt', {}, label), h('dd', {}, value)) : null);

export function render(el, vm, actions) {
  clear(el);
  if (!vm) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  const close = () => actions.onCloseTask?.();
  const isDsa = vm.track === 'DSA' || vm.itemTab === 'DSA';
  const chips = [vm.track, vm.difficulty, vm.category].filter(Boolean);
  const when = [vm.date, vm.block, vm.estMin ? `${vm.estMin} min` : ''].filter(Boolean).join(' · ');
  const href = link(isDsa ? 'Open problem ↗' : 'Open reading ↗', vm.link, { class: 'btn btn--primary detail__link' });

  const dialog = h('div', {
    class: ['detail', vm.difficulty && `detail--${vm.difficulty.toLowerCase()}`],
    attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title', tabindex: '-1' },
    on: { keydown: (e) => { if (e.key === 'Escape') close(); } },
  },
  h('header', { class: 'detail__head' },
    h('div', { class: 'detail__chips' }, chips.map((c) => h('span', { class: 'chip' }, c))),
    h('button', { type: 'button', class: 'detail__close', attrs: { 'aria-label': 'Close' }, on: { click: close } }, '✕')),
  h('h2', { class: 'detail__title', id: 'detail-title' }, vm.title),
  h('p', { class: 'detail__when' }, `${when}${vm.status ? ` · ${vm.status}` : ''}`),
  h('dl', { class: 'detail__facts' },
    row('Asked at', vm.companies),
    row('Your notes', vm.notes),
    row('In the Sheet', vm.itemTab ? `${vm.itemTab} tab` : '')),
  h('div', { class: 'detail__actions' },
    safeUrl(vm.link) ? href : null,
    h('button', { type: 'button', class: 'btn detail__ask', on: { click: () => actions.onAskAbout?.(vm) } }, '✦ Ask Claude about this')));

  el.append(h('div', {
    class: 'detail__backdrop',
    on: { click: (e) => { if (e.target === e.currentTarget) close(); } },
  }, dialog));
  dialog.focus?.();
}
