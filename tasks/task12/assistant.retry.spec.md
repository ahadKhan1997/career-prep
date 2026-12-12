# Task 12: src/ui/assistant.js

The "Ask Claude" chat panel of the dashboard. Unlike the other views, this one is **mounted once and keeps its own state** (the chat), so it exports `mount(el, opts)`, not `render`.

## Rules

- ES module. Build DOM **only** with `h` and `clear` from `./dom.js` (API below). Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.*` or template strings for markup. Claude's answers are untrusted text: they go in only as strings passed to `h` (text nodes) — never as markup.
- Import from `../ai/claudeChat.js`: `errorInfo`, `loadHistory`, `saveHistory` (API below). Nothing else.
- No timers, no network, no `localStorage` directly: use the `storage` passed in.

## `export function mount(el, { available, modes, models, ask, storage })`

- `available` (boolean): false when Claude can't be used on this page.
- `modes`: `[{id, title}]`. `models`: `[{id, label}]` (id `''` means "Default").
- `ask(req)` returns a Promise of `{text, modelApplied}` (modelApplied is a model id string or null). It **rejects** with a plain object `{code, message, text?}`. `req` is `{question, modeId, model, effort, history, onText, signal}` where `history` is the list of earlier turns `[{role:'user'|'assistant', content}]` (only role and content), `onText(text)` is called with the WHOLE answer so far while it streams, and `signal` is the `signal` of a NEW `AbortController` you create for this call.
- `storage`: has `getItem/setItem`; pass it to `loadHistory/saveHistory`.

State inside mount: `turns` (array of `{role, content, model?}`, starting as `loadHistory(storage)`), `running` (bool), `controller` (AbortController or null), `status` (string), `off` (bool, starts as `!available`), plus `draft` (the partial answer text while streaming, or null).

Write one inner function `draw()` that does `clear(el)` and appends everything again from state. Call it after every state change.

### What draw() builds (class names exact)

1. `h2.assistant__title` text `'Ask Claude'`.
2. If `off`: `p.assistant__off` text `"Claude isn't available here"`. **Nothing else** (no form, no selects). Return.
3. `div.assistant__pickers` with three labelled selects, in this order:
   - `label.picker` containing text `'Mode'` and a `select` (`attrs: {'aria-label': 'Mode'}`) with one `option` per mode: `h('option', {value: m.id, attrs: {value: m.id}, selected: m.id === modeId}, m.title)`.
   - `'Model'`: one option per model the same way (value `m.id`, text `m.label`).
   - `'Thinking'`: options `low`, `medium`, `high` (text the same as the value).
   - Keep the chosen values in state variables `modeId` (start `modes[0]?.id ?? 'general'`), `model` (start `''`), `effort` (start `'medium'`), and update them on each select's `change` event from `e.target.value` (no redraw needed). Set each select's `value` property to the state value after creating it.
4. `ol.assistant__log` (`attrs: {'aria-live': 'polite'}`) with one `li` per turn:
   - user turn: `li.msg.msg--user` > `div.msg__text` with the content.
   - assistant turn: `li.msg.msg--assistant` > `div.msg__text` with the content, then `div.msg__meta` containing `span.msg__model` with text `'answered by ' + (turn.model || 'Claude')` and a `button.msg__copy` (`type: 'button'`) text `'Copy'` whose click calls `navigator.clipboard?.writeText(turn.content)` (wrap in try/catch, ignore failures).
   - while `running`, one extra `li.msg.msg--assistant.is-streaming` > `div.msg__text` with `draft || 'Thinking…'`.
5. If `status`: `p.assistant__status` (`attrs: {role: 'status'}`) with the status text.
6. `form.assistant__form` with:
   - a `textarea` (`name: 'q'`, `rows: 3`, `placeholder: 'Ask about a problem, a design, or your plan…'`, `attrs: {'aria-label': 'Your question'}`). Keep the typed text across redraws: keep a reference to the textarea in a variable `box`; when creating a new one, copy the old `box.value` into it.
   - while `running`: a `button` (`type: 'button'`, class `btn`) text `'Stop'` whose click calls `controller?.abort()`.
   - otherwise: a `button` (`type: 'submit'`, class `btn btn--primary`) text `'Send'`.
   - a `button` (`type: 'button'`, class `btn btn--ghost`) text `'Clear chat'` whose click sets `turns = []`, `status = ''`, calls `saveHistory(storage, turns)` and `draw()`.
   - on `submit`: `e.preventDefault()`, then `send(box.value)`.

### send(question)

```
const q = String(question ?? '').trim();
if (!q || running) return;
const history = turns.map(({ role, content }) => ({ role, content }));
turns = [...turns, { role: 'user', content: q }];
box.value = ''; status = ''; draft = null; running = true;
controller = new AbortController();
saveHistory(storage, turns); draw();
try {
  const res = await ask({ question: q, modeId, model, effort, history, onText: (t) => { draft = t; draw(); }, signal: controller.signal });
  turns = [...turns, { role: 'assistant', content: res.text, model: res.modelApplied || '' }];
} catch (err) {
  const info = errorInfo(err?.code);
  const partial = typeof err?.text === 'string' && err.text ? err.text : draft;
  if (partial && info.kind !== 'hide') turns = [...turns, { role: 'assistant', content: partial, model: '' }];
  if (info.kind === 'hide') off = true;
  status = info.text;
} finally {
  running = false; controller = null; draft = null;
  saveHistory(storage, turns); draw();
}
```

Make `send` an `async` function. Note: when the call fails it is **never retried**.

Finally, `mount` calls `draw()` once and returns `{ destroy() { controller?.abort(); clear(el); } }`.

## APIs you can use

`./dom.js`:
```js
export function h(tag, props, ...children)  // props: {class, text, attrs:{...}, on:{event: fn}, style:{...}, anyOtherProp}; children: strings or nodes (strings become text nodes)
export function clear(el)                    // removes all children, returns el
```

`../ai/claudeChat.js`:
```js
export function errorInfo(code)   // -> {kind: 'hide'|'tell'|'quiet', text}
export function loadHistory(storage)          // -> [{role, content, model?}]
export function saveHistory(storage, turns)   // never throws
```

Reply with the complete file in one ```js code block and nothing else.

## Your previous attempt failed. Fix these:

1. In `draw()`, the `off` branch did `return h('p', ...)` without appending anything, and without the title. It must append the `h2.assistant__title` first, then `el.append(h('p', {class: 'assistant__off'}, "Claude isn't available here"))`, then return.
2. It called `el.querySelector(...)` to find the textarea. **Never** use `querySelector` or any DOM lookup: keep references in variables. Create the textarea with `h('textarea', {...})`, copy the previous `box?.value ?? ''` into its `value`, then assign it to `box`.
3. Don't put a status message in `status` on mount; `status` starts as `''` (the off paragraph already says it).
4. The Thinking select needs `attrs: {'aria-label': 'Thinking'}` too.
