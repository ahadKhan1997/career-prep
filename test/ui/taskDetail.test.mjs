import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, el, find, findAll, byTag, byClass } from './fakeDom.mjs';

before(installFakeDom);
const load = () => import('../../src/ui/taskDetail.js');

const vm = (over = {}) => ({
  taskId: 'w-1', title: 'Contains Duplicate', track: 'DSA', date: '2026-12-15', block: '09:30-10:30', estMin: 60, status: 'To do',
  itemTab: 'DSA', category: 'Arrays & Hashing', difficulty: 'Easy', link: 'https://leetcode.com/problems/contains-duplicate/', companies: 'Amazon; Google', notes: 'use a set',
  ...over,
});
const spy = () => { const calls = []; return { calls, actions: { onCloseTask: () => calls.push(['close']), onAskAbout: (v) => calls.push(['ask', v.taskId]) } }; };
const button = (root, label) => find(root, (n) => n.tagName === 'button' && (n.textContent.includes(label) || n.getAttribute('aria-label') === label));

test('no open task: the panel is hidden and empty', async () => {
  const { render } = await load();
  const root = el();
  render(root, null, spy().actions);
  assert.equal(root.hidden, true);
  assert.equal(root.children.length, 0);
});

test('shows title, track, difficulty, category, time, companies and notes, plus the link', async () => {
  const { render } = await load();
  const root = el();
  render(root, vm(), spy().actions);
  assert.equal(root.hidden, false);
  const t = root.textContent;
  for (const s of ['Contains Duplicate', 'DSA', 'Easy', 'Arrays & Hashing', '09:30-10:30', 'Amazon; Google', 'use a set', '60 min']) assert.ok(t.includes(s), s);
  const a = find(root, byTag('a'));
  assert.equal(a.getAttribute('href'), 'https://leetcode.com/problems/contains-duplicate/');
  assert.equal(a.getAttribute('target'), '_blank');
  assert.match(a.textContent, /Open problem/);
  assert.equal(find(root, (n) => n.getAttribute?.('role') === 'dialog').getAttribute('aria-modal'), 'true');
});

test('non-DSA links read "Open reading"; a non-https link is not a link', async () => {
  const { render } = await load();
  const root = el();
  render(root, vm({ track: 'Computer Networks', itemTab: 'Computer Networks', link: 'https://www.cloudflare.com/learning/' }), spy().actions);
  assert.match(find(root, byTag('a')).textContent, /Open reading/);
  render(root, vm({ link: 'javascript:alert(1)' }), spy().actions);
  assert.equal(findAll(root, byTag('a')).length, 0);
});

test('a task with no topic item shows no empty rows and no link', async () => {
  const { render } = await load();
  const root = el();
  render(root, vm({ itemTab: '', category: '', difficulty: '', link: '', companies: '', notes: '' }), spy().actions);
  assert.equal(findAll(root, byTag('a')).length, 0);
  assert.ok(!root.textContent.includes('Asked at'));
  assert.ok(!root.textContent.includes('Your notes'));
});

test('Ask Claude, close button, Escape and the backdrop', async () => {
  const { render } = await load();
  const root = el();
  const { calls, actions } = spy();
  render(root, vm(), actions);
  button(root, 'Ask Claude about this').dispatch('click');
  button(root, 'Close').dispatch('click');
  find(root, (n) => n.getAttribute?.('role') === 'dialog').dispatch('keydown', { key: 'Escape' });
  const backdrop = find(root, byClass('detail__backdrop'));
  backdrop.dispatch('click', { target: backdrop });
  assert.deepEqual(calls, [['ask', 'w-1'], ['close'], ['close'], ['close']]);
});

test('askPrompt: DSA uses the DSA explainer; other tracks use general; the link and title go in', async () => {
  const { askPrompt } = await load();
  const dsa = askPrompt(vm());
  assert.equal(dsa.modeId, 'explain-dsa');
  assert.ok(dsa.text.includes('Contains Duplicate') && dsa.text.includes('https://leetcode.com/problems/contains-duplicate/'));
  const net = askPrompt(vm({ track: 'Computer Networks', itemTab: 'Computer Networks', title: 'OSI model', link: '', difficulty: '', category: '' }));
  assert.equal(net.modeId, 'general');
  assert.ok(net.text.includes('OSI model'));
  assert.ok(!net.text.includes('undefined') && !net.text.includes('()'));
});
