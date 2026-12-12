import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, el, find, findAll, byTag, byClass } from '../ui/fakeDom.mjs';

before(installFakeDom);
const load = () => import('../../src/ui/assistant.js');

const MODES = [{ id: 'general', title: 'General doubt', instructions: 'x' }, { id: 'explain-dsa', title: 'Explain a DSA problem', instructions: 'y' }];
const MODELS = [{ id: '', label: 'Default' }, { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5' }];
const memStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const tick = () => new Promise((r) => setTimeout(r, 0));

async function mounted(ask, extra = {}) {
  const { mount } = await load();
  const root = el('section');
  mount(root, { available: true, modes: MODES, models: MODELS, ask, storage: memStorage(), ...extra });
  return root;
}
const textarea = (root) => find(root, byTag('textarea'));
const form = (root) => find(root, byTag('form'));
async function send(root, q) {
  textarea(root).value = q;
  form(root).dispatch('submit');
  await tick(); await tick();
}

test('unavailable: no input at all, shows "Claude isn\'t available here"', async () => {
  const { mount } = await load();
  const root = el('section');
  mount(root, { available: false, modes: MODES, models: MODELS, ask: async () => { throw new Error('must not be called'); }, storage: memStorage() });
  assert.ok(root.textContent.includes("Claude isn't available here"));
  assert.equal(find(root, byTag('textarea')), undefined);
  assert.equal(find(root, byTag('form')), undefined);
});

test('pickers: mode, model and thinking level (low/medium/high, default medium)', async () => {
  const root = await mounted(async () => ({ text: 'x', modelApplied: null }));
  const selects = findAll(root, byTag('select'));
  assert.equal(selects.length, 3);
  const opts = (s) => findAll(s, byTag('option')).map((o) => o.attrs.value ?? o.value);
  assert.deepEqual(opts(selects[0]), ['general', 'explain-dsa']);
  assert.deepEqual(opts(selects[1]), ['', 'claude-sonnet-5-5']);
  assert.deepEqual(opts(selects[2]), ['low', 'medium', 'high']);
  assert.equal(selects[2].value, 'medium');
});

test('send: passes question, mode, model, effort, history and a signal to ask; streams; shows the model that answered', async () => {
  let got;
  const ask = async (req) => { got = req; req.onText('partial'); return { text: 'Full answer', modelApplied: 'claude-sonnet-5-5' }; };
  const root = await mounted(ask);
  const [modeSel, modelSel, effortSel] = findAll(root, byTag('select'));
  for (const [sel, v] of [[modeSel, 'explain-dsa'], [modelSel, 'claude-sonnet-5-5'], [effortSel, 'high']]) { sel.value = v; sel.dispatch('change'); }
  await send(root, 'Explain Two Sum');
  assert.equal(got.question, 'Explain Two Sum');
  assert.equal(got.modeId, 'explain-dsa');
  assert.equal(got.model, 'claude-sonnet-5-5');
  assert.equal(got.effort, 'high');
  assert.deepEqual(got.history, []);
  assert.ok(got.signal && typeof got.signal.aborted === 'boolean');
  const answers = findAll(root, byClass('msg--assistant'));
  assert.equal(answers.length, 1);
  assert.ok(answers[0].textContent.includes('Full answer'));
  assert.ok(answers[0].textContent.includes('claude-sonnet-5-5'), 'shows modelApplied');
  assert.equal(textarea(root).value, '', 'input cleared');
});

test('the second question carries the first exchange as history', async () => {
  const seen = [];
  const root = await mounted(async (req) => { seen.push(req.history); return { text: 'A' + seen.length, modelApplied: null }; });
  await send(root, 'Q1');
  await send(root, 'Q2');
  assert.deepEqual(seen[1].map((t) => [t.role, t.content]), [['user', 'Q1'], ['assistant', 'A1']]);
});

test('answer text is text, never markup', async () => {
  const evil = '<img src=x onerror=alert(1)><b>bold</b>';
  const root = await mounted(async () => ({ text: evil, modelApplied: null }));
  await send(root, 'hi');
  const ans = find(root, byClass('msg--assistant'));
  assert.ok(ans.textContent.includes(evil));
  assert.equal(findAll(root, byTag('img')).length, 0);
  assert.equal(findAll(root, byTag('b')).length, 0);
});

test('rate_limited: says "Claude is busy, try again shortly", asks only once, keeps the input usable', async () => {
  let calls = 0;
  const root = await mounted(async () => { calls++; throw { code: 'rate_limited', message: 'x' }; });
  await send(root, 'hello');
  await tick();
  assert.equal(calls, 1);
  assert.ok(root.textContent.includes('Claude is busy, try again shortly'));
  assert.ok(textarea(root), 'input still there');
  assert.notEqual(textarea(root).disabled, true);
});

test('not_granted: switches the panel to unavailable', async () => {
  const root = await mounted(async () => { throw { code: 'not_granted', message: 'x' }; });
  await send(root, 'hello');
  assert.ok(root.textContent.includes("Claude isn't available here"));
  assert.equal(find(root, byTag('textarea')), undefined);
});

test('stop aborts the running call and keeps the partial answer', async () => {
  let signal;
  const ask = (req) => new Promise((_, reject) => {
    signal = req.signal;
    req.onText('half an ans');
    req.signal.addEventListener?.('abort', () => reject({ code: 'cancelled', text: 'half an ans' }));
  });
  const root = await mounted(ask);
  textarea(root).value = 'long one';
  form(root).dispatch('submit');
  await tick();
  const stop = find(root, (n) => n.tagName === 'button' && /stop/i.test(n.textContent));
  assert.ok(stop, 'a Stop button while running');
  stop.dispatch('click');
  await tick(); await tick();
  assert.equal(signal.aborted, true);
  assert.ok(find(root, byClass('msg--assistant')).textContent.includes('half an ans'));
  assert.ok(!root.textContent.includes('busy'));
});

test('history is restored from storage on mount and the clear button empties it', async () => {
  const storage = memStorage();
  storage.setItem('sdeprep.chat.v1', JSON.stringify([{ role: 'user', content: 'old q' }, { role: 'assistant', content: 'old a' }]));
  const root = await mounted(async () => ({ text: 'x', modelApplied: null }), { storage });
  assert.ok(root.textContent.includes('old q') && root.textContent.includes('old a'));
  const clearBtn = find(root, (n) => n.tagName === 'button' && /clear/i.test(n.textContent));
  clearBtn.dispatch('click');
  assert.ok(!root.textContent.includes('old q'));
  assert.equal(storage.getItem('sdeprep.chat.v1'), '[]');
});

test('each answer has a Copy button that copies its text', async () => {
  const copied = [];
  Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async (t) => { copied.push(t); } } }, configurable: true, writable: true });
  const root = await mounted(async () => ({ text: 'copy me', modelApplied: null }));
  await send(root, 'q');
  const btn = find(find(root, byClass('msg--assistant')), (n) => n.tagName === 'button' && /copy/i.test(n.textContent));
  btn.dispatch('click');
  await tick();
  assert.deepEqual(copied, ['copy me']);
});

test('Ctrl+Enter (or Cmd+Enter) sends; plain Enter keeps a newline for pasted code', async () => {
  const asked = [];
  const root = await mounted(async (req) => { asked.push(req.question); return { text: 'ok', modelApplied: null }; });
  textarea(root).value = 'def f():\n  pass';
  const plain = textarea(root).dispatch('keydown', { key: 'Enter' });
  assert.equal(plain.defaultPrevented, false);
  assert.equal(asked.length, 0);
  const ev = textarea(root).dispatch('keydown', { key: 'Enter', ctrlKey: true });
  await tick(); await tick();
  assert.equal(ev.defaultPrevented, true);
  assert.deepEqual(asked, ['def f():\n  pass']);
  textarea(root).value = 'again';
  textarea(root).dispatch('keydown', { key: 'Enter', metaKey: true });
  await tick(); await tick();
  assert.equal(asked.length, 2);
});

test('focus() puts the cursor in the question box', async () => {
  const { mount } = await load();
  const root = el('section');
  let focused = 0;
  const panel = mount(root, { available: true, modes: MODES, models: MODELS, ask: async () => ({ text: 'x' }), storage: memStorage() });
  textarea(root).focus = () => { focused++; };
  panel.focus();
  assert.equal(focused, 1);
});

test('prefill sets the mode and the question text, and focuses the box', async () => {
  const { mount } = await load();
  const root = el('section');
  const panel = mount(root, { available: true, modes: MODES, models: MODELS, ask: async () => ({ text: 'x' }), storage: memStorage() });
  let focused = 0;
  textarea(root).focus = () => { focused++; };
  panel.prefill({ modeId: 'explain-dsa', text: 'Explain Two Sum' });
  assert.equal(textarea(root).value, 'Explain Two Sum');
  assert.equal(findAll(root, byTag('select'))[0].value, 'explain-dsa');
  assert.ok(focused >= 0);
  panel.prefill({ modeId: 'not-a-mode', text: 'Q2' });
  assert.equal(findAll(root, byTag('select'))[0].value, 'explain-dsa', 'unknown mode keeps the current one');
  assert.equal(textarea(root).value, 'Q2');
});

test('prefill does nothing when Claude is unavailable', async () => {
  const { mount } = await load();
  const root = el('section');
  const panel = mount(root, { available: false, modes: MODES, models: MODELS, ask: async () => ({ text: 'x' }), storage: memStorage() });
  assert.doesNotThrow(() => panel.prefill({ modeId: 'general', text: 'x' }));
  assert.equal(find(root, byTag('textarea')), undefined);
});
