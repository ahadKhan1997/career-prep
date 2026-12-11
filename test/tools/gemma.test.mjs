import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest, extractCode, assertComplete } from '../../tools/gemma.mjs';

test('extractCode returns the body of a ```js block', () => {
  const text = 'Here you go:\n```js\nexport const add = (a, b) => a + b;\n```\nDone.';
  assert.equal(extractCode(text), 'export const add = (a, b) => a + b;');
});

test('extractCode returns only the first fenced block', () => {
  const text = '```js\nconst a = 1;\n```\n\n```js\nconst b = 2;\n```';
  assert.equal(extractCode(text), 'const a = 1;');
});

test('extractCode returns the trimmed text when there is no fence', () => {
  assert.equal(extractCode('  \nexport const x = 1;\n\n'), 'export const x = 1;');
});

test('buildRequest puts the system prompt first, the task spec second, stream false', () => {
  const req = buildRequest({ model: 'gemma4:latest', systemPrompt: 'SYS', taskSpec: 'TASK' });
  assert.equal(req.model, 'gemma4:latest');
  assert.equal(req.stream, false);
  assert.equal(req.think, false);
  assert.equal(req.options.num_ctx, 8192); // server default (4096) truncates the larger specs
  assert.deepEqual(req.messages, [
    { role: 'system', content: 'SYS' },
    { role: 'user', content: 'TASK' },
  ]);
});

test('extractCode drops an opening fence that is never closed', () => {
  assert.equal(extractCode('```css\nbody { color: red; }\n'), 'body { color: red; }');
});

test('assertComplete refuses a reply that hit the token limit, so no truncated file is written', () => {
  assert.throws(() => assertComplete({ done: true, done_reason: 'length', message: { content: '```css\na {' } }), /token limit/);
  assert.doesNotThrow(() => assertComplete({ done: true, done_reason: 'stop', message: { content: 'x' } }));
});
