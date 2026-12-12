import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, el, find, byClass } from './fakeDom.mjs';

before(installFakeDom);
const load = () => import('../../src/ui/chatDock.js');

async function setup() {
  const { mountDock } = await load();
  const root = el();
  const expanded = [];
  const opened = [];
  const dock = mountDock(root, { onExpand: () => expanded.push(1), onOpen: () => opened.push(1) });
  return { root, dock, expanded, opened, fab: find(root, byClass('chat-fab')), panel: find(root, byClass('chat-dock')) };
}

test('starts closed: a floating button, the dock hidden, and a body to hold the chat', async () => {
  const { dock, fab, panel } = await setup();
  assert.ok(fab && panel);
  assert.equal(panel.hidden, true);
  assert.equal(fab.getAttribute('aria-expanded'), 'false');
  assert.ok(dock.body && dock.body.classList.contains('chat-dock__body'));
  assert.equal(dock.isOpen(), false);
});

test('the button opens and closes the dock and tells the page it opened', async () => {
  const { dock, fab, panel, opened } = await setup();
  fab.dispatch('click');
  assert.equal(panel.hidden, false);
  assert.equal(fab.getAttribute('aria-expanded'), 'true');
  assert.equal(dock.isOpen(), true);
  assert.equal(opened.length, 1);
  fab.dispatch('click');
  assert.equal(panel.hidden, true);
});

test('close button and Escape close it', async () => {
  const { dock, panel } = await setup();
  dock.open();
  find(panel, (n) => n.tagName === 'button' && n.getAttribute('aria-label') === 'Close chat').dispatch('click');
  assert.equal(panel.hidden, true);
  dock.open();
  panel.dispatch('keydown', { key: 'Escape' });
  assert.equal(panel.hidden, true);
});

test('expand closes the dock and goes to the full Ask tab', async () => {
  const { dock, panel, expanded } = await setup();
  dock.open();
  find(panel, (n) => n.tagName === 'button' && n.getAttribute('aria-label') === 'Open full screen').dispatch('click');
  assert.equal(panel.hidden, true);
  assert.equal(expanded.length, 1);
});

test('setAvailable(false) hides the button and the dock (on the Ask tab itself)', async () => {
  const { dock, fab, panel } = await setup();
  dock.open();
  dock.setAvailable(false);
  assert.equal(fab.hidden, true);
  assert.equal(panel.hidden, true);
  dock.setAvailable(true);
  assert.equal(fab.hidden, false);
  assert.equal(panel.hidden, true, 'stays closed until clicked');
});
