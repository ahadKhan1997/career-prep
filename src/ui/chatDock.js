// The floating chat: a button in the corner that opens a small chat window over any tab,
// so Claude is at hand while solving a problem. The chat itself lives in `body`
// (the page moves the one assistant panel between here and the full Ask tab).
import { h } from './dom.js';

export function mountDock(root, { onExpand = () => {}, onOpen = () => {} } = {}) {
  let isOpen = false;
  const body = h('div', { class: 'chat-dock__body' });

  const fab = h('button', {
    type: 'button',
    class: 'chat-fab',
    attrs: { 'aria-label': 'Chat with Claude', 'aria-expanded': 'false', 'aria-controls': 'chat-dock', title: 'Chat with Claude' },
    on: { click: () => (isOpen ? close() : open()) },
  }, h('span', { class: 'chat-fab__icon', attrs: { 'aria-hidden': 'true' } }, '✦'), h('span', { class: 'chat-fab__text' }, 'Ask Claude'));

  const iconButton = (label, glyph, onClick) => h('button', { type: 'button', class: 'chat-dock__btn', attrs: { 'aria-label': label, title: label }, on: { click: onClick } }, glyph);

  const panel = h('div', {
    class: 'chat-dock',
    id: 'chat-dock',
    hidden: true,
    attrs: { role: 'dialog', 'aria-label': 'Chat with Claude' },
    on: { keydown: (e) => { if (e.key === 'Escape') { close(); fab.focus?.(); } } },
  },
  h('div', { class: 'chat-dock__head' },
    h('span', { class: 'chat-dock__title' }, '✦ Claude'),
    h('div', { class: 'chat-dock__tools' },
      iconButton('Open full screen', '⤢', () => { close(); onExpand(); }),
      iconButton('Close chat', '✕', () => close()))),
  body);

  function open() {
    isOpen = true;
    panel.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    fab.classList.add('is-open');
    onOpen();
  }
  function close() {
    isOpen = false;
    panel.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
    fab.classList.remove('is-open');
  }

  root.append(panel, fab);
  return {
    body,
    open,
    close,
    isOpen: () => isOpen,
    setAvailable(on) {
      fab.hidden = !on;
      if (!on) close();
    },
  };
}
