// The "Ask Claude" chat panel. Unlike the other views it is mounted once and
// keeps its own state (the chat), redrawing itself from that state.
// Claude's answers are untrusted text: they only ever reach the DOM as strings given to h().
import { h, clear } from './dom.js';
import { errorInfo, loadHistory, saveHistory } from '../ai/claudeChat.js';

const EFFORTS = ['low', 'medium', 'high'];

export function mount(el, { available, modes, models, ask, storage }) {
  let turns = loadHistory(storage);
  let running = false;
  let controller = null;
  let status = '';
  let off = !available;
  let draft = null;
  let modeId = modes[0]?.id ?? 'general';
  let model = '';
  let effort = 'medium';
  let box = null;

  const picker = (label, value, options, onPick) => {
    const select = h('select', { attrs: { 'aria-label': label }, on: { change: (e) => onPick(e.target.value) } },
      options.map(([v, text]) => h('option', { value: v, attrs: { value: v }, selected: v === value }, text)));
    select.value = value;
    return h('label', { class: 'picker' }, h('span', { class: 'picker__label' }, label), select);
  };

  const copyButton = (text) => h('button', {
    type: 'button',
    class: 'msg__copy',
    on: { click: async () => { try { await navigator.clipboard?.writeText(text); } catch { /* clipboard may be blocked */ } } },
  }, 'Copy');

  const turnItem = (t) => (t.role === 'user'
    ? h('li', { class: 'msg msg--user' }, h('div', { class: 'msg__text' }, t.content))
    : h('li', { class: 'msg msg--assistant' },
      h('div', { class: 'msg__text' }, t.content),
      h('div', { class: 'msg__meta' }, h('span', { class: 'msg__model' }, `answered by ${t.model || 'Claude'}`), copyButton(t.content))));

  function draw() {
    clear(el);
    el.append(h('h2', { class: 'assistant__title' }, 'Ask Claude'));
    if (off) {
      el.append(h('p', { class: 'assistant__off' }, "Claude isn't available here"));
      return;
    }

    el.append(h('div', { class: 'assistant__pickers' },
      picker('Mode', modeId, modes.map((m) => [m.id, m.title]), (v) => { modeId = v; }),
      picker('Model', model, models.map((m) => [m.id, m.label]), (v) => { model = v; }),
      picker('Thinking', effort, EFFORTS.map((e) => [e, e]), (v) => { effort = v; })));

    el.append(h('ol', { class: 'assistant__log', attrs: { 'aria-live': 'polite' } },
      turns.map(turnItem),
      running ? h('li', { class: 'msg msg--assistant is-streaming' }, h('div', { class: 'msg__text' }, draft || 'Thinking…')) : null));

    if (status) el.append(h('p', { class: 'assistant__status', attrs: { role: 'status' } }, status));

    const previous = box?.value ?? '';
    box = h('textarea', {
      name: 'q',
      rows: 3,
      placeholder: 'Ask about a problem, paste your code, or ask about a concept… (Ctrl+Enter to send)',
      attrs: { 'aria-label': 'Your question' },
      // Plain Enter keeps a newline (pasted code); Ctrl/Cmd+Enter sends.
      on: { keydown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(box.value); } } },
    });
    box.value = previous;

    el.append(h('form', { class: 'assistant__form', on: { submit: (e) => { e.preventDefault(); send(box.value); } } },
      box,
      h('div', { class: 'assistant__actions' },
        running
          ? h('button', { type: 'button', class: 'btn', on: { click: () => controller?.abort() } }, 'Stop')
          : h('button', { type: 'submit', class: 'btn btn--primary' }, 'Send'),
        h('button', {
          type: 'button',
          class: 'btn btn--ghost',
          on: { click: () => { turns = []; status = ''; saveHistory(storage, turns); draw(); } },
        }, 'Clear chat'))));
  }

  async function send(question) {
    const q = String(question ?? '').trim();
    if (!q || running) return;
    const history = turns.map(({ role, content }) => ({ role, content }));
    turns = [...turns, { role: 'user', content: q }];
    box.value = '';
    status = '';
    draft = null;
    running = true;
    controller = new AbortController();
    saveHistory(storage, turns);
    draw();
    try {
      const res = await ask({ question: q, modeId, model, effort, history, onText: (t) => { draft = t; draw(); }, signal: controller.signal });
      turns = [...turns, { role: 'assistant', content: res.text, model: res.modelApplied || '' }];
    } catch (err) {
      // Never retried: the viewer decides whether to ask again.
      const info = errorInfo(err?.code);
      const partial = typeof err?.text === 'string' && err.text ? err.text : draft;
      if (partial && info.kind !== 'hide') turns = [...turns, { role: 'assistant', content: partial, model: '' }];
      if (info.kind === 'hide') off = true;
      status = info.text;
    } finally {
      running = false;
      controller = null;
      draft = null;
      saveHistory(storage, turns);
      draw();
    }
  }

  draw();
  return {
    focus() { box?.focus?.(); },
    // Puts a ready-made question in the box (e.g. from a task's detail card); he edits or sends it.
    prefill({ modeId: wanted, text }) {
      if (off) return;
      if (modes.some((m) => m.id === wanted)) modeId = wanted;
      draw();
      box.value = String(text ?? '');
      box.focus?.();
    },
    destroy() { controller?.abort(); clear(el); },
  };
}
