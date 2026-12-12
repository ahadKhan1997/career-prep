import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MODE_IDS, loadModes, buildPrompt } from '../../src/ai/modes.js';

const readMode = (id) => readFile(new URL(`../../src/ai/modes/${id}.md`, import.meta.url), 'utf8');

test('loadModes reads every mode file: id, title from its heading, and instructions', async () => {
  const modes = await loadModes(readMode);
  assert.deepEqual(modes.map((m) => m.id), MODE_IDS);
  assert.deepEqual(MODE_IDS, ['general', 'explain-dsa', 'mock-interviewer', 'system-design-reviewer', 'cyber-news-explainer']);
  for (const m of modes) {
    assert.ok(m.title && !m.title.startsWith('#'), m.id);
    assert.ok(m.instructions.length > 200, `${m.id} has real instructions`);
  }
});

test('loadModes skips a mode file that fails to load instead of failing all', async () => {
  const modes = await loadModes(async (id) => { if (id === 'mock-interviewer') throw new Error('404'); return readMode(id); });
  assert.equal(modes.length, MODE_IDS.length - 1);
  assert.ok(!modes.some((m) => m.id === 'mock-interviewer'));
});

const mode = { id: 'explain-dsa', title: 'Explain a DSA problem', instructions: 'MODE-INSTRUCTIONS-XYZ' };

test('buildPrompt: instructions and context lead, the question ends it on a user turn', () => {
  const msgs = buildPrompt({ mode, contextText: 'CONTEXT-ABC', history: [], question: 'How do I do Two Sum?' });
  assert.equal(msgs[0].role, 'user');
  assert.ok(msgs[0].content.includes('MODE-INSTRUCTIONS-XYZ'));
  assert.ok(msgs[0].content.includes('CONTEXT-ABC'));
  const last = msgs.at(-1);
  assert.equal(last.role, 'user');
  assert.equal(last.content, 'How do I do Two Sum?');
});

test('buildPrompt keeps recent history in order and drops the oldest when long', () => {
  const history = [];
  for (let i = 0; i < 60; i++) history.push({ role: i % 2 ? 'assistant' : 'user', content: `turn ${i} ` + 'x'.repeat(2000) });
  const msgs = buildPrompt({ mode, contextText: '', history, question: 'next?' });
  const middle = msgs.slice(1, -1);
  assert.ok(middle.length < history.length && middle.length > 0);
  assert.ok(middle.at(-1).content.startsWith('turn 59'));
  assert.equal(middle[0].role, 'user', 'kept history starts on a user turn');
  const bytes = msgs.reduce((n, m) => n + m.content.length, 0);
  assert.ok(bytes < 100_000, `${bytes}`);
  for (const m of msgs) assert.ok(m.content.trim().length > 0);
});

test('buildPrompt drops empty or malformed history turns', () => {
  const msgs = buildPrompt({ mode, contextText: '', history: [{ role: 'user', content: '' }, { role: 'system', content: 'x' }, { role: 'assistant', content: 'ok' }], question: 'q' });
  assert.ok(msgs.every((m) => m.role === 'user' || m.role === 'assistant'));
  assert.ok(msgs.every((m) => m.content.length > 0));
});
