# Task 7: src/ui/header.js

`render(el, vm)` where `vm = {greeting, name, phase: {number, name, daysToTarget}, streak, source}`; `source` is `'live' | 'mock' | 'offline'`.

Structure (class names exact):
- `div.topbar` containing:
  - `div.greeting` → `span.greeting__hello` with text `greeting + ', '`, then `strong.greeting__name` with `name`.
  - `div.topbar__meta` containing:
    - `span.phase-pill` with text `'● Phase ' + phase.number + ' · ' + phase.name`
    - `span.countdown` → `b.countdown__num` with `String(phase.daysToTarget)`, then the text `' days to 22 Aug'`
    - `span.streak-chip` with text `'🔥 ' + streak + ' day streak'`
    - `span` with classes `source-dot` and `'source-dot--' + source`, `attrs: {title: ..., 'aria-label': ...}` where the label is `'Live Google Sheet'` for live, `'Sample data'` for mock, `"Offline: showing last loaded data"` for offline.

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

test('header shows greeting, name, phase, countdown and streak', async () => {
  const { render } = await load('header');
  const root = el();
  render(root, { greeting: 'Good evening', name: 'AHAD', phase: { number: 1, name: 'Foundations', daysToTarget: 251 }, streak: 4, source: 'live' }, noop);
  const t = root.textContent;
  for (const s of ['Good evening', 'AHAD', 'Phase 1', 'Foundations', '251', '4']) assert.ok(t.includes(s), s);
});

test('header re-render replaces content instead of appending', async () => {
  const { render } = await load('header');
  const root = el();
  const vm = { greeting: 'Hi', name: 'AHAD', phase: { number: 2, name: 'Core', daysToTarget: 100 }, streak: 0, source: 'mock' };
  render(root, vm, noop);
  const first = root.textContent;
  render(root, vm, noop);
  assert.equal(root.textContent, first);
});
```

Return the whole file `src/ui/header.js` in one code block.
