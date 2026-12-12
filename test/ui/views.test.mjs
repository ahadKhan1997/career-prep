import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, el, find, findAll, byTag, byClass } from './fakeDom.mjs';

before(installFakeDom);

const noop = { onToggle() {}, onAddShift() {} };
const load = (name) => import(`../../src/ui/${name}.js`);

// ---------- header ----------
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

// ---------- today ----------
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

// ---------- week ----------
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
  const blocks = findAll(root, (n) => byClass('block')(n) && !n.classList.contains('block--none'));
  assert.equal(blocks.length, 4);
  assert.equal(findAll(root, byClass('block--none')).length, 4); // Wed, Thu, Fri, Sun show 'Free'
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

test('week has a This week / Next week switch that calls onWeekOffset', async () => {
  const { render } = await load('week');
  const root = el();
  const picked = [];
  render(root, weekVm({ offset: 0 }), { ...noop, onWeekOffset: (n) => picked.push(n) });
  const btns = findAll(root, (n) => n.tagName === 'button' && byClass('week-switch__btn')(n));
  assert.deepEqual(btns.map((b) => b.textContent), ['This week', 'Next week']);
  assert.equal(btns[0].getAttribute('aria-pressed'), 'true');
  assert.equal(btns[1].getAttribute('aria-pressed'), 'false');
  btns[0].dispatch('click'); // already showing this week: nothing to do
  btns[1].dispatch('click');
  assert.deepEqual(picked, [1]);
  render(root, weekVm({ offset: 1 }), { ...noop, onWeekOffset: (n) => picked.push(n) });
  find(root, (n) => byClass('week-switch__btn')(n) && n.textContent === 'This week').dispatch('click');
  assert.deepEqual(picked, [1, 0]);
});

test('next week: titled "Next week"; with no rows yet it says the Sunday replan makes it', async () => {
  const { render } = await load('week');
  const root = el();
  render(root, weekVm({ offset: 1, empty: true }), noop);
  assert.equal(find(root, byClass('section-title')).textContent, 'Next week');
  assert.ok(root.textContent.includes('Sunday'), root.textContent);
  assert.ok(!root.textContent.includes('No plan for this week yet'));
  assert.equal(find(root, (n) => byClass('week-switch__btn')(n) && n.textContent === 'Next week').getAttribute('aria-pressed'), 'true');
});

// ---------- progress ----------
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
  const ringLabel = find(root, byClass('ring__label'));
  assert.equal(find(ringLabel, byClass('ring__num')).textContent, '12.5');
  assert.equal(find(ringLabel, byClass('ring__unit')).textContent, 'hours studied');
  const fills = findAll(root, byClass('bar__fill'));
  assert.deepEqual(fills.slice(0, 2).map((f) => f.style.width), ['33%', '0%']);
  assert.ok(fills.every((f) => f.children.every((c) => typeof c === 'object' && 'tagName' in c)), 'no plain objects appended as children');
});

// ---------- deadlines ----------
test('deadlines lists items with days left; within 7 days gets is-soon; empty says so', async () => {
  const { render } = await load('deadlines');
  let root = el();
  render(root, { items: [
    { module: 'Cloud Computing', assessment: 'Project', type: 'CA', dueDate: '2026-12-18', daysLeft: 4, weight: '40%' },
    { module: 'ML', assessment: 'Exam', type: 'Exam', dueDate: '2027-01-02', daysLeft: 19, weight: '60%' },
  ] }, noop);
  assert.equal(find(root, byClass('section-title'))?.textContent, 'MSc deadlines');
  const items = findAll(root, byClass('deadline'));
  assert.equal(items.length, 2);
  assert.ok(items[0].classList.contains('is-soon'));
  assert.ok(!items[1].classList.contains('is-soon'));
  assert.ok(root.textContent.includes('Cloud Computing') && root.textContent.includes('4'));
  root = el();
  render(root, { items: [] }, noop);
  assert.ok(root.textContent.includes('No MSc deadlines in the next 3 weeks'));
  assert.equal(find(root, byClass('section-title'))?.textContent, 'MSc deadlines');
});

// ---------- news ----------
test('news renders https links as new-tab anchors and never turns other URLs into links', async () => {
  const { render } = await load('news');
  const root = el();
  render(root, {
    news: [
      { date: '2026-12-09', title: 'Patch Tuesday <script>', org: 'Microsoft', attackType: 'Vulnerability', sourceUrl: 'https://thehackernews.com/x' },
      { date: '2026-12-08', title: 'Evil', org: 'X', attackType: 'Phishing', sourceUrl: 'javascript:alert(1)' },
    ],
    trends: [{ title: 'Transformers', link: 'http://insecure.example', status: 'To do' }],
  }, noop);
  const anchors = findAll(root, byTag('a'));
  assert.deepEqual(anchors.map((a) => a.getAttribute('href')), ['https://thehackernews.com/x']);
  assert.equal(anchors[0].getAttribute('target'), '_blank');
  assert.match(anchors[0].getAttribute('rel'), /noopener/);
  const t = root.textContent;
  for (const s of ['Patch Tuesday <script>', 'Evil', 'Transformers', 'Vulnerability', 'thehackernews.com']) assert.ok(t.includes(s), s);
});

// ---------- shift form ----------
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

// ---------- banner ----------
test('banner explains each failure reason and hides when there is none', async () => {
  const { render, bannerMessage } = await load('banner');
  assert.match(bannerMessage('unavailable'), /Can't reach your Google Sheet/);
  assert.match(bannerMessage('missing'), /This task changed, refresh/);
  assert.match(bannerMessage('error'), /Couldn't save/);
  const root = el();
  render(root, { reason: 'unavailable' }, noop);
  assert.ok(root.textContent.includes("Can't reach your Google Sheet"));
  assert.equal(root.getAttribute('role'), 'alert');
  assert.notEqual(root.hidden, true);
  render(root, { reason: null }, noop);
  assert.equal(root.hidden, true);
  assert.equal(root.textContent, '');
});

// ---------- today (compact focus card on Home) ----------
test('compact today shows the focus and a link to the tasks tab, without checkboxes', async () => {
  const { render } = await load('today');
  const root = el();
  render(root, todayVm({ compact: true }), noop);
  assert.ok(root.textContent.includes("TODAY'S FOCUS"));
  assert.ok(root.textContent.includes('Two Sum'));
  assert.ok(root.textContent.includes('2 tasks · 2h 30m'));
  assert.equal(boxes(root).length, 0);
  const go = find(root, byTag('a'));
  assert.equal(go.getAttribute('href'), '#tasks');
  assert.ok(go.textContent.includes("today's tasks"));
});

test('compact today keeps the empty-week message', async () => {
  const { render } = await load('today');
  const root = el();
  render(root, todayVm({ compact: true, tasks: [], empty: true }), noop);
  assert.ok(root.textContent.includes('No plan for this week yet'));
});

// ---------- jobs ----------
test('jobs shows a card that opens the job tracker in a new tab', async () => {
  const { render } = await load('jobs');
  const root = el();
  render(root, { title: 'Job applications', url: 'https://claude.ai/artifact/abc' }, noop);
  assert.equal(find(root, byClass('section-title')).textContent, 'Job applications');
  const a = find(root, byTag('a'));
  assert.equal(a.getAttribute('href'), 'https://claude.ai/artifact/abc');
  assert.equal(a.getAttribute('target'), '_blank');
});

test('jobs never links a non-https url', async () => {
  const { render } = await load('jobs');
  const root = el();
  render(root, { title: 'Job applications', url: 'javascript:alert(1)' }, noop);
  assert.deepEqual(findAll(root, byTag('a')), []);
});

test('banner: a failed read says the data is read-only, not that a save failed (review I5)', async () => {
  const { bannerMessage } = await load('banner');
  const msg = bannerMessage('read');
  assert.match(msg, /read-only/);
  assert.doesNotMatch(msg, /save/i);
});

test('today list: each task has a Details button that opens its card', async () => {
  const { render } = await load('today');
  const root = el();
  const opened = [];
  render(root, todayVm(), { ...noop, onOpenTask: (id) => opened.push(id) });
  const btns = findAll(root, byClass('task__more'));
  assert.equal(btns.length, todayVm().tasks.length);
  assert.equal(btns[0].tagName, 'button');
  assert.match(btns[0].getAttribute('aria-label'), /^Details for /);
  btns[0].dispatch('click');
  assert.deepEqual(opened, [todayVm().tasks[0].taskId]);
});

test('week: a study block title is a button that opens its card; classes are not', async () => {
  const { render } = await load('week');
  const root = el();
  const opened = [];
  render(root, weekVm(), { ...noop, onOpenTask: (id) => opened.push(id) });
  const btns = findAll(root, byClass('block__open'));
  assert.equal(btns.length, 2, 'the two study blocks');
  btns[0].dispatch('click');
  assert.deepEqual(opened, ['t1']);
});
