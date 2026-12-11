// Jobs tab: a card that opens Ahad's "Job applications" page in a new tab.
// (A Claude page can't reliably frame another claude.ai page, so it links out.)
import { h, link, safeUrl } from './dom.js';

export function render(el, vm) {
  el.replaceChildren();
  const url = safeUrl(vm.url);
  el.append(
    h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, vm.title)),
    h('p', { class: 'jobs__lead' }, 'Your LinkedIn job tracker: new roles, tailored applications and where each one stands.'),
    url
      ? link('Open job applications ↗', url, { class: 'btn btn--primary jobs__open' })
      : h('p', { class: 'empty' }, 'No job tracker link set.'),
    h('p', { class: 'jobs__note' }, 'Opens in a new tab. Only you can see it.'),
  );
}
