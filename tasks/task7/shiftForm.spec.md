# Task 7: src/ui/shiftForm.js

`render(el, vm, actions)` where `vm = {readOnly, status}`; `status` is `null | 'saving' | 'saved' | 'error'`; `actions.onAddShift({date, start, end, notes})`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'Add a part-time shift'`.
- `form.shift-form`. Create the four inputs first and keep references:
  - `h('input', {type: 'date', required: true, attrs: {name: 'date', 'aria-label': 'Shift date'}})`
  - `h('input', {type: 'time', required: true, attrs: {name: 'start', 'aria-label': 'Start time'}})`
  - `h('input', {type: 'time', required: true, attrs: {name: 'end', 'aria-label': 'End time'}})`
  - `h('input', {type: 'text', attrs: {name: 'notes', placeholder: 'Where / notes', 'aria-label': 'Notes'}})`
  - wrap each in `label.field` with a `span.field__label` ('Date', 'Start', 'End', 'Notes') before the input.
  - `h('button', {type: 'submit', class: 'btn btn--primary', disabled: vm.readOnly || vm.status === 'saving'}, 'Add shift')`.
  - the form's `on: {submit: (e) => { e.preventDefault(); actions.onAddShift({date: dateInput.value, start: startInput.value, end: endInput.value, notes: notesInput.value}); }}`.
- `p.shift-form__status` with `attrs: {'aria-live': 'polite'}` and text: `'Saving…'` for saving, `'Shift added'` for saved, `"Couldn't add the shift. Check the banner above."` for error, `''` otherwise.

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

test('shift form submits the entered shift and prevents navigation', async () => {
  const { render } = await load('shiftForm');
  const root = el();
  const calls = [];
  render(root, { readOnly: false, status: null }, { ...noop, onAddShift: (s) => calls.push(s) });
  const form = find(root, byTag('form'));
  const input = (name) => find(form, (n) => n.getAttribute?.('name') === name);
  input('date').value = '2026-12-19';
  input('start').value = '18:00';
  input('end').value = '22:00';
  input('notes').value = 'Tesco';
  const ev = form.dispatch('submit');
  assert.equal(ev.defaultPrevented, true);
  assert.deepEqual(calls, [{ date: '2026-12-19', start: '18:00', end: '22:00', notes: 'Tesco' }]);
});

test('shift form shows saving/saved/error status and is disabled when readOnly', async () => {
  const { render } = await load('shiftForm');
  for (const [status, text] of [['saving', 'Saving…'], ['saved', 'Shift added'], ['error', "Couldn't add the shift"]]) {
    const root = el();
    render(root, { readOnly: false, status }, noop);
    assert.ok(root.textContent.includes(text), status);
  }
  const root = el();
  render(root, { readOnly: true, status: null }, noop);
  const btn = find(root, (n) => n.tagName === 'button');
  assert.equal(btn.disabled, true);
});
```

Return the whole file `src/ui/shiftForm.js` in one code block.
