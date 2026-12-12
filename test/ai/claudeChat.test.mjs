import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claudeChat, errorInfo, loadHistory, saveHistory, HISTORY_KEY } from '../../src/ai/claudeChat.js';

const msgs = [{ role: 'user', content: 'hi' }];

test('claudeChat passes model, effort, tools, onText and signal, never caches, and reports modelApplied', async () => {
  let seen;
  const sample = async (input, opts) => { seen = { input, opts }; opts.onText({ text: 'Hel', delta: 'Hel' }); return { text: 'Hello', truncated: false, modelTierApplied: 'default', modelApplied: 'claude-sonnet-5-5' }; };
  const tools = [{ name: 't', description: 'd', execute() {} }];
  const ctl = new AbortController();
  const streamed = [];
  const res = await claudeChat({ sample, model: 'claude-sonnet-5-5', effort: 'high', messages: msgs, tools, onText: (t) => streamed.push(t), signal: ctl.signal });
  assert.equal(seen.input, msgs);
  assert.equal(seen.opts.model, 'claude-sonnet-5-5');
  assert.equal(seen.opts.modelTier, 'default');
  assert.equal(seen.opts.effort, 'high');
  assert.equal(seen.opts.tools, tools);
  assert.equal(seen.opts.signal, ctl.signal);
  assert.equal(seen.opts.cache, false);
  assert.deepEqual(streamed, ['Hel']);
  assert.deepEqual(res, { text: 'Hello', truncated: false, modelApplied: 'claude-sonnet-5-5', modelTierApplied: 'default' });
});

test('claudeChat with the default model sends no model name and no tools key when there are none', async () => {
  let opts;
  const sample = async (_i, o) => { opts = o; return { text: 'ok', truncated: false, modelTierApplied: 'default' }; };
  const res = await claudeChat({ sample, model: '', effort: 'medium', messages: msgs, tools: [] });
  assert.ok(!('model' in opts));
  assert.ok(!('tools' in opts));
  assert.equal(res.modelApplied, null);
});

test('a named model that could not answer reports modelApplied null (the tier answered)', async () => {
  const sample = async () => ({ text: 'ok', truncated: false, modelTierApplied: 'default' });
  const res = await claudeChat({ sample, model: 'claude-opus-5-5', effort: 'low', messages: msgs });
  assert.equal(res.modelApplied, null);
});

test('rejections pass through unchanged, and sample is called exactly once (no retry loop)', async () => {
  let calls = 0;
  const sample = async () => { calls++; throw { code: 'rate_limited', message: 'slow down' }; };
  await assert.rejects(claudeChat({ sample, model: '', effort: 'medium', messages: msgs }), (e) => e.code === 'rate_limited');
  assert.equal(calls, 1);
});

test('errorInfo maps codes to what the panel does and says', () => {
  assert.deepEqual(errorInfo('rate_limited'), { kind: 'tell', text: 'Claude is busy, try again shortly' });
  for (const c of ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'tools_unavailable']) assert.equal(errorInfo(c).kind, 'hide', c);
  assert.equal(errorInfo('not_granted').text, "Claude isn't available here");
  assert.equal(errorInfo('cancelled').kind, 'quiet');
  assert.equal(errorInfo('session_expired').kind, 'tell');
  assert.equal(errorInfo('something_new').kind, 'tell', 'unknown codes are treated as upstream errors');
  assert.ok(errorInfo(undefined).text.length > 0);
});

test('history round-trips through storage under sdeprep.chat.v1 and survives broken storage', () => {
  assert.equal(HISTORY_KEY, 'sdeprep.chat.v1');
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const turns = [{ role: 'user', content: 'q' }, { role: 'assistant', content: 'a', model: 'claude-sonnet-5-5' }];
  saveHistory(storage, turns);
  assert.deepEqual(loadHistory(storage), turns);
  mem.set(HISTORY_KEY, '{not json');
  assert.deepEqual(loadHistory(storage), []);
  const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadHistory(throwing), []);
  assert.doesNotThrow(() => saveHistory(throwing, turns));
  assert.deepEqual(loadHistory(null), []);
});

test('saved history keeps only the last 40 turns', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const turns = Array.from({ length: 50 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: String(i) }));
  saveHistory(storage, turns);
  const back = loadHistory(storage);
  assert.equal(back.length, 40);
  assert.equal(back.at(-1).content, '49');
});
