# Task 7: src/ui/deadlines.js

`render(el, vm)` where `vm = {items: [{module, assessment, type, dueDate, daysLeft, weight}]}`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'MSc deadlines'`.
- If no items: `p.empty` `'No MSc deadlines in the next 3 weeks.'`.
- Else `ul.deadline-list` with one `li` per item, classes `deadline` plus `is-soon` when `daysLeft <= 7`:
  - `span.deadline__module` (module), `span.deadline__what` (`assessment + ' · ' + type + (weight ? ' · ' + weight : '')`),
  - `span.deadline__due` with `daysLeft === 0 ? 'today' : daysLeft === 1 ? 'tomorrow' : 'in ' + daysLeft + ' days'`, and `attrs: {title: dueDate}`,
  - a bar `div.bar` containing `span.bar__fill` with `style: {width: Math.max(4, Math.round((21 - Math.min(daysLeft, 21)) / 21 * 100)) + '%'}`.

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

test('deadlines lists items with days left; within 7 days gets is-soon; empty says so', async () => {
  const { render } = await load('deadlines');
  let root = el();
  render(root, { items: [
    { module: 'Cloud Computing', assessment: 'Project', type: 'CA', dueDate: '2026-12-18', daysLeft: 4, weight: '40%' },
    { module: 'ML', assessment: 'Exam', type: 'Exam', dueDate: '2027-01-02', daysLeft: 19, weight: '60%' },
  ] }, noop);
  const items = findAll(root, byClass('deadline'));
  assert.equal(items.length, 2);
  assert.ok(items[0].classList.contains('is-soon'));
  assert.ok(!items[1].classList.contains('is-soon'));
  assert.ok(root.textContent.includes('Cloud Computing') && root.textContent.includes('4'));
  root = el();
  render(root, { items: [] }, noop);
  assert.ok(root.textContent.includes('No MSc deadlines in the next 3 weeks'));
});
```

Return the whole file `src/ui/deadlines.js` in one code block.
