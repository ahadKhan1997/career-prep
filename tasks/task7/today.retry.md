# Task 7: src/ui/today.js

This is the big "hero" card. `render(el, vm, actions)` where
`vm = {date, readOnly, empty, lastReplan, tasks: [{taskId, title, track, block, estMin, status, saving}]}` and `actions.onToggle(taskId, status)`.

Structure (class names exact):
- `p.hero__kicker` with text `"TODAY'S FOCUS"`.
- If `vm.empty`: `h2.hero__title` `'No plan for this week yet'` and `p.hero__sub` `'Last replan: ' + (vm.lastReplan || 'never') + '. The Sunday replan fills this in.'`. No list.
- Else if `vm.tasks.length === 0`: `h2.hero__title` `'Nothing planned today'` and `p.hero__sub` `'Enjoy the break, or pull a bonus item from the week.'`.
- Else: `h2.hero__title` with the first task's title, `p.hero__sub` with `tasks.length + ' tasks · ' + formatMinutes(total estMin)` where `formatMinutes(90)` is `'1h 30m'`, `formatMinutes(60)` is `'1h'`, `formatMinutes(45)` is `'45m'` (estMin may be a string: use `Number(x) || 0`). Then `ul.task-list` (`attrs: {'aria-live': 'polite'}`) with one `li.task` per task (add class `is-done` when status is `'Done'`, `is-saving` when saving):
  - `label.task__label` containing an `input` made with `h('input', {type: 'checkbox', checked: status === 'Done', disabled: saving || vm.readOnly, attrs: {'aria-label': 'Mark ' + title + ' done'}, on: {change: (e) => actions.onToggle(taskId, e.target.checked ? 'Done' : 'To do')}})`, then `span.task__title` with title.
  - `span.task__meta` with `track + ' · ' + block`.
  - when saving: `span.task__state` with text `'saving…'` (the single character …).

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

const todayVm = (over = {}) => ({
  date: '2026-12-14',
  readOnly: false,
  empty: false,
  lastReplan: '2026-12-11',
  tasks: [
    { taskId: 't1', title: 'Two Sum', track: 'DSA', block: '10:00-11:30', estMin: 90, status: 'To do', saving: false },
    { taskId: 't2', title: 'OSI <model>', track: 'Computer Networks', block: '19:00-20:00', estMin: 60, status: 'Done', saving: false },
  ],
  ...over,
});
const boxes = (root) => findAll(root, (n) => n.tagName === 'input' && n.type === 'checkbox');

test('today renders one checkbox per task, checked when Done, titles as text', async () => {
  const { render } = await load('today');
  const root = el();
  render(root, todayVm(), noop);
  const b = boxes(root);
  assert.equal(b.length, 2);
  assert.deepEqual(b.map((x) => !!x.checked), [false, true]);
  assert.ok(root.textContent.includes('OSI <model>'));
});

test('ticking a box calls onToggle with Done; unticking with To do', async () => {
  const { render } = await load('today');
  const root = el();
  const calls = [];
  render(root, todayVm(), { ...noop, onToggle: (...a) => calls.push(a) });
  const [b1, b2] = boxes(root);
  b1.checked = true;
  b1.dispatch('change');
  b2.checked = false;
  b2.dispatch('change');
  assert.deepEqual(calls, [['t1', 'Done'], ['t2', 'To do']]);
});

test('a saving task shows "saving…" and its box is disabled; readOnly disables all boxes', async () => {
  const { render } = await load('today');
  let root = el();
  render(root, todayVm({ tasks: [{ ...todayVm().tasks[0], saving: true }] }), noop);
  assert.ok(root.textContent.includes('saving…'));
  assert.equal(boxes(root)[0].disabled, true);
  root = el();
  render(root, todayVm({ readOnly: true }), noop);
  assert.ok(boxes(root).every((x) => x.disabled === true));
});

test('today with no plan says "No plan for this week yet" and shows the last replan date (RF5)', async () => {
  const { render } = await load('today');
  const root = el();
  render(root, todayVm({ tasks: [], empty: true }), noop);
  assert.ok(root.textContent.includes('No plan for this week yet'));
  assert.ok(root.textContent.includes('2026-12-11'));
  assert.equal(boxes(root).length, 0);
});

test('today with a plan but nothing today says so', async () => {
  const { render } = await load('today');
  const root = el();
  render(root, todayVm({ tasks: [] }), noop);
  assert.ok(root.textContent.includes('Nothing planned today'));
});
```

Return the whole file `src/ui/today.js` in one code block.

## Your previous answer failed a test; fix it and return the whole file

```js
import { h, clear } from './dom.js';

/**
 * Formats total estimated minutes into a human-readable string (e.g., '1h 30m').
 * @param {number} estMin - Total estimated minutes.
 * @returns {string} Formatted time string.
 */
function formatMinutes(estMin) {
  const totalMinutes = Number(estMin) || 0;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let parts = [];
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (minutes > 0 || hours === 0) {
    parts.push(`${minutes}m`);
  }
  
  // Special handling for 0 minutes if it somehow gets through, although task structure implies > 0
  if (parts.length === 0) return '0m'; 

  return parts.join(' ');
}

/**
 * Renders the Today's Focus hero card.
 * @param {HTMLElement} el - The DOM element to render into.
 * @param {object} vm - View model containing state (date, tasks, etc.).
 * @param {object} actions - Object containing action handlers (e.g., onToggle).
 */
export function render(el, vm, actions) {
  clear(el);

  const renderTaskItem = (task) => {
    const isDone = task.status === 'Done';
    const isSaving = task.saving;
    
    const inputCheckbox = h('input', {
      type: 'checkbox',
      checked: isDone,
      disabled: isSaving || vm.readOnly,
      attrs: {
        'aria-label': `Mark ${task.title} done`
      },
      on: {
        change: (e) => actions.onToggle(task.taskId, e.target.checked ? 'Done' : 'To do')
      }
    });

    const taskListItem = h('li', {
      class: ['task', isDone ? 'is-done' : '', isSaving ? 'is-saving' : ''],
      attrs: {}
    },
      h('label', {
        class: ['task__label'],
        attrs: {}
      },
        inputCheckbox,
        h('span', { class: 'task__title' }, task.title)
      ),
      h('span', { class: 'task__meta' }, `${task.track} · ${task.block}`),
      isSaving ? h('span', { class: 'task__state' }, '…') : null
    );

    return taskListItem;
  };

  if (vm.empty) {
    el.append(
      h('p', { class: 'hero__kicker' }, 'TODAY\'S FOCUS'),
      h('h2', { class: 'hero__title' }, 'No plan for this week yet'),
      h('p', { class: 'hero__sub' }, `Last replan: ${vm.lastReplan || 'never'}. The Sunday replan fills this in.`)
    );
    return;
  }

  if (vm.tasks.length === 0) {
    el.append(
      h('p', { class: 'hero__kicker' }, 'TODAY\'S FOCUS'),
      h('h2', { class: 'hero__title' }, 'Nothing planned today'),
      h('p', { class: 'hero__sub' }, 'Enjoy the break, or pull a bonus item from the week.')
    );
    return;
  }

  // Tasks exist
  const firstTask = vm.tasks[0];
  const totalEstMin = vm.tasks.reduce((sum, task) => sum + (Number(task.estMin) || 0), 0);
  const formattedTime = formatMinutes(totalEstMin);

  const taskListItems = vm.tasks.map(renderTaskItem);

  el.append(
    h('p', { class: 'hero__kicker' }, 'TODAY\'S FOCUS'),
    h('h2', { class: 'hero__title' }, firstTask.title),
    h('p', { class: 'hero__sub' }, `${vm.tasks.length} tasks · ${formattedTime}`),
    h('ul', { class: 'task-list', attrs: { 'aria-live': 'polite' } }, ...taskListItems)
  );
}
```

```
✖ failing tests:

test at test\ui\views.test.mjs:66:1
✖ a saving task shows "saving…" and its box is disabled; readOnly disables all boxes (13.6777ms)
  AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:
  
    assert.ok(root.textContent.includes('saving…'))
  
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }

test at test\ui\views.test.mjs:123:1
✖ week blocks carry block--<kind>, done and bonus classes, titles as text (1.3298ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  
  8 !== 4
  
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: 8,
    expected: 4,
    operator: 'strictEqual',
    diff: 'simple'
  }
```
