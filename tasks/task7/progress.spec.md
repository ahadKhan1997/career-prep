# Task 7: src/ui/progress.js

`render(el, vm)` where
`vm = {tracks: [{tab, done, total, pct}], dsa: {byCategory: [{category, done, total}], byDifficulty: {Easy:{done,total}, Medium:{done,total}, Hard:{done,total}}}, stats: {hoursDone, dsaSolved, streak, planPct}}`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'Your statistics'`.
- `div.stats`:
  - `div.ring` containing an SVG ring built with `s`: `s('svg', {attrs: {viewBox: '0 0 120 120', class: 'ring__svg', 'aria-hidden': 'true'}}, s('circle', {attrs: {class: 'ring__track', cx: 60, cy: 60, r: 52}}), s('circle', {attrs: {class: 'ring__value', cx: 60, cy: 60, r: 52, 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - planPct / 100)}}))` with `C = 2 * Math.PI * 52`; then `div.ring__label` → `b.ring__num` `String(stats.hoursDone)` + `span.ring__unit` `'hours studied'`.
  - `ul.badges` with three `li.badge`, each `b.badge__num` + `span.badge__label`: (`String(dsaSolved)`, `'DSA solved'`), (`String(streak)`, `'day streak'`), (`planPct + '%'`, `'of plan done'`).
- `ul.track-list`: one `li.track` per track: `span.track__thumb` (attrs `{'data-track': tab}`), `span.track__name` (tab), `span.track__pct` (`pct + '%'`), and a bar `div.bar` with `attrs: {role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': tab + ' progress'}` containing `span.bar__fill` with `style: {width: pct + '%'}`.
- `div.dsa`: `h3.subhead` `'DSA by pattern'`, then `ul.dsa-cats` with one `li.dsa-cat` per category: `span.dsa-cat__name` (category) and `span.dsa-cat__count` (`done + '/' + total`). Then `h3.subhead` `'By difficulty'` and `ul.dsa-diff` with `li` for Easy, Medium, Hard (classes `diff` and `'diff--' + name.toLowerCase()`), each with text `name + ' ' + done + '/' + total`.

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

test('progress shows each track with pct, DSA by category and difficulty, and stats', async () => {
  const { render } = await load('progress');
  const root = el();
  render(root, {
    tracks: [{ tab: 'DSA', done: 1, total: 3, pct: 33 }, { tab: 'Cloud', done: 0, total: 15, pct: 0 }],
    dsa: { byCategory: [{ category: 'Two Pointers', done: 1, total: 2 }], byDifficulty: { Easy: { done: 1, total: 1 }, Medium: { done: 0, total: 1 }, Hard: { done: 0, total: 0 } } },
    stats: { hoursDone: 12.5, dsaSolved: 1, streak: 4, planPct: 40 },
  }, noop);
  const t = root.textContent;
  for (const s of ['DSA', '33%', 'Cloud', '0%', 'Two Pointers', '1/2', 'Easy', 'Medium', 'Hard', '12.5', '40%']) assert.ok(t.includes(s), s);
  const bars = findAll(root, (n) => n.tagName === 'progress' || n.getAttribute?.('role') === 'progressbar');
  assert.ok(bars.length >= 2, 'tracks have progress bars');
});
```

Return the whole file `src/ui/progress.js` in one code block.
