import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toggleController } from '../../src/app.js';

function deferredClient() {
  const calls = [];
  let resolve, reject;
  return {
    calls,
    resolve: (v) => resolve(v),
    reject: (e) => reject(e),
    setTaskStatus(...args) {
      calls.push(args);
      return new Promise((res, rej) => { resolve = res; reject = rej; });
    },
  };
}

function setup() {
  const client = deferredClient();
  const events = [];
  const ctl = toggleController({ client, today: () => '2026-12-14', onState: (e) => events.push(e) });
  return { client, events, ctl };
}

test('a tick shows saving, then done only after {ok:true}', async () => {
  const { client, events, ctl } = setup();
  const p = ctl.toggle('t1', 'Done', 'To do');
  assert.deepEqual(events, [{ taskId: 't1', phase: 'saving', status: 'Done' }]);
  assert.equal(ctl.isSaving('t1'), true);
  assert.deepEqual(client.calls, [['t1', 'Done', '2026-12-14']]);
  client.resolve({ ok: true });
  assert.deepEqual(await p, { ok: true });
  assert.deepEqual(events.at(-1), { taskId: 't1', phase: 'saved', status: 'Done' });
  assert.equal(ctl.isSaving('t1'), false);
});

test('a failed write reverts to the previous status and reports the reason (RF4)', async () => {
  for (const reason of ['unavailable', 'missing', 'error']) {
    const { client, events, ctl } = setup();
    const p = ctl.toggle('t1', 'Done', 'To do');
    client.resolve({ ok: false, reason });
    await p;
    assert.deepEqual(events.at(-1), { taskId: 't1', phase: 'failed', status: 'To do', reason });
    assert.ok(!events.some((e) => e.phase === 'saved'));
  }
});

test('a client that throws is treated as an error, never as saved', async () => {
  const { client, events, ctl } = setup();
  const p = ctl.toggle('t1', 'Done', 'To do');
  client.reject(new Error('boom'));
  assert.deepEqual(await p, { ok: false, reason: 'error' });
  assert.deepEqual(events.at(-1), { taskId: 't1', phase: 'failed', status: 'To do', reason: 'error' });
});

test('a second tick on the same task while saving is ignored (no double write)', async () => {
  const { client, ctl } = setup();
  const p = ctl.toggle('t1', 'Done', 'To do');
  assert.deepEqual(await ctl.toggle('t1', 'To do', 'Done'), { ok: false, reason: 'busy' });
  assert.equal(client.calls.length, 1);
  client.resolve({ ok: true });
  await p;
});
