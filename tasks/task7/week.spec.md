# Task 7: src/ui/week.js

`render(el, vm)` where `vm = {today, empty, lastReplan, days: [{date, dayName, isTuesday, blocks: [{start, end, kind, title, taskId?, status?, bonus?}]}]}`; `kind` is `'class' | 'shift' | 'study' | 'break'`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'This week'`.
- If `vm.empty`: `p.week__empty` with `'No plan for this week yet. Last replan: ' + (vm.lastReplan || 'never') + '.'` (the days are still shown below).
- `div.week-scroller` with one `article` per day. Its classes: `day`, plus `is-tuesday` when `isTuesday`, plus `is-today` when `date === vm.today`. Inside:
  - `header.day__head` → `span.day__name` (dayName), `span.day__date` (the day of month, e.g. `'14'` from `'2026-12-14'`; use `String(Number(date.slice(8)))`). When `isTuesday` also `span.day__badge` `'Free day'`.
  - `ul.day__blocks`: one `li` per block with classes `block`, `'block--' + kind`, plus `is-done` when `status === 'Done'`, plus `is-bonus` when `bonus`. Inside: `span.block__time` `start + '–' + end` (en dash), `span.block__title` with title, and for bonus blocks `span.block__tag` `'bonus'`.
  - when a day has no blocks: `li.block.block--none` with text `'Free'`.

## Rules for every view file

- The file is an ES module in `src/ui/`. It exports `render(el, vm, actions)` (plus anything else the task names).
- Build DOM **only** with the helpers from `./dom.js` (below): `h`, `s`, `link`, `domainOf`, `clear`. Import them with `import { h, s, link, domainOf, clear } from './dom.js';` (import only what you use).
- **Never** use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `document.querySelector`, `document.getElementById`, or `document` at all. Never use template strings to build markup. Text goes in as plain strings; `h` turns them into text nodes.
- `render` starts with `clear(el)` and then `el.append(...)`, so calling it twice gives the same result.
- Links: always `link(text, url)`. It makes an anchor only for `https://` URLs.
- Use exactly the CSS class names the task gives (the stylesheet relies on them). Add `aria-*` labels where the task says.
- Keep it small and readable. No state between calls, no timers, no network.

## src/ui/dom.js (already written; do not change it)

```js
// The only way views build DOM. Strings always become text nodes, so Sheet text
// can never become markup. Links are anchors only for https:// URLs.
const SVG_NS = 'http://www.w3.org/2000/svg';

function build(node, props, children) {
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.setAttribute('class', Array.isArray(v) ? v.filter(Boolean).join(' ') : v);
    else if (k === 'text') node.append(String(v));
    else if (k === 'attrs') for (const [a, av] of Object.entries(v)) { if (av != null && av !== false) node.setAttribute(a, av === true ? '' : String(av)); }
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
    else if (k === 'style') Object.assign(node.style, v);
    else node[k] = v;
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === true) continue;
    node.append(typeof c === 'object' ? c : String(c));
  }
  return node;
}

/** h('div', {class, text, attrs, on, style, ...props}, ...children) */
export function h(tag, props, ...children) {
  return build(document.createElement(tag), props, children);
}

/** SVG element: s('circle', {attrs: {r: 10}}) */
export function s(tag, props, ...children) {
  return build(document.createElementNS(SVG_NS, tag), props, children);
}

export function safeUrl(url) {
  if (typeof url !== 'string') return null;
  const u = url.trim();
  return /^https:\/\/[^\s/]/i.test(u) && u.slice(0, 8).toLowerCase() === 'https://' ? u : null;
}

/** A new-tab anchor for https:// URLs; plain text otherwise. */
export function link(text, url, props = {}) {
  const href = safeUrl(url);
  if (!href) return h('span', props, text);
  return h('a', { ...props, attrs: { ...(props.attrs ?? {}), href, target: '_blank', rel: 'noopener noreferrer' } }, text);
}

/** Host name of an https URL for display, or ''. */
export function domainOf(url) {
  const href = safeUrl(url);
  if (!href) return '';
  return href.slice(8).split(/[/?#]/)[0].replace(/^www\./, '');
}

export function clear(el) {
  el.replaceChildren();
  return el;
}
```


## Tests your file must pass (test/ui/views.test.mjs, the part for this view)

The tests use a fake DOM (test/ui/fakeDom.mjs): `textContent`, `classList.contains`, `getAttribute`, `.checked`, `.disabled`, `.value`, `.hidden`; `dispatch(type)` fires listeners with `{target, preventDefault}`.

```js
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, el, find, findAll, byTag, byClass } from './fakeDom.mjs';

before(installFakeDom);

const noop = { onToggle() {}, onAddShift() {} };
const load = (name) => import(`../../src/ui/${name}.js`);

const day = (date, dayName, blocks = []) => ({ date, dayName, isTuesday: dayName === 'Tue', blocks });
const weekVm = (over = {}) => ({
  today: '2026-12-14',
  empty: false,
  lastReplan: '2026-12-11',
  days: [
    day('2026-12-14', 'Mon', [
      { start: '10:00', end: '11:30', kind: 'study', title: 'Two Sum', taskId: 't1', status: 'Done', bonus: false },
      { start: '14:00', end: '18:00', kind: 'class', title: 'MSc class' },
    ]),
    day('2026-12-15', 'Tue', [{ start: '09:00', end: '13:00', kind: 'study', title: 'Bonus <b>', taskId: 't3', status: 'To do', bonus: true }]),
    day('2026-12-16', 'Wed'), day('2026-12-17', 'Thu'), day('2026-12-18', 'Fri'),
    day('2026-12-19', 'Sat', [{ start: '18:00', end: '22:00', kind: 'shift', title: 'Tesco' }]),
    day('2026-12-20', 'Sun'),
  ],
  ...over,
});

test('week renders 7 day cards; Tuesday has is-tuesday, today has is-today', async () => {
  const { render } = await load('week');
  const root = el();
  render(root, weekVm(), noop);
  const cards = findAll(root, byClass('day'));
  assert.equal(cards.length, 7);
  assert.ok(cards[1].classList.contains('is-tuesday'));
  assert.ok(!cards[0].classList.contains('is-tuesday'));
  assert.ok(cards[0].classList.contains('is-today'));
});

test('week blocks carry block--<kind>, done and bonus classes, titles as text', async () => {
  const { render } = await load('week');
  const root = el();
  render(root, weekVm(), noop);
  const blocks = findAll(root, byClass('block'));
  assert.equal(blocks.length, 4);
  assert.ok(blocks[0].classList.contains('block--study') && blocks[0].classList.contains('is-done'));
  assert.ok(blocks[1].classList.contains('block--class'));
  assert.ok(blocks[2].classList.contains('is-bonus'));
  assert.ok(blocks[3].classList.contains('block--shift'));
  assert.ok(root.textContent.includes('Bonus <b>'));
  assert.ok(root.textContent.includes('14:00'));
});

test('an empty week still shows the days and says "No plan for this week yet" with the last replan (RF5)', async () => {
  const { render } = await load('week');
  const root = el();
  render(root, weekVm({ empty: true }), noop);
  assert.ok(root.textContent.includes('No plan for this week yet'));
  assert.ok(root.textContent.includes('2026-12-11'));
  assert.equal(findAll(root, byClass('day')).length, 7);
});
```

Return the whole file `src/ui/week.js` in one code block.
