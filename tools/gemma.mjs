#!/usr/bin/env node
// Delegates a code-writing task to a local Gemma model via Ollama.
// Usage: node tools/gemma.mjs --task <spec.md> --out <file> [--model <tag>]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const OLLAMA_URL = 'http://localhost:11434/api/chat';
export const DEFAULT_MODEL = process.env.GEMMA_MODEL || 'gemma4:latest';

export function buildRequest({ model, systemPrompt, taskSpec }) {
  return {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: taskSpec },
    ],
    stream: false,
    // Gemma 4 "thinking" makes a 2k-token file take >5 min on CPU; we only want the code.
    think: false,
    // Spec + whole-file answer runs past Ollama's 4096-token default.
    options: { num_ctx: 8192 },
  };
}

export function extractCode(responseText) {
  const match = /```[^\n`]*\n([\s\S]*?)```/.exec(responseText);
  if (match) return match[1].trim();
  // An opening fence with no close: keep the code, drop the fence line.
  return responseText.replace(/^\s*```[^\n`]*\n/, '').trim();
}

// Ollama sets done_reason 'length' when the answer ran out of context: never save half a file.
export function assertComplete(data) {
  if (data?.done_reason === 'length') {
    throw new Error('Gemma hit the token limit (num_ctx); the answer is truncated. Split the task or raise num_ctx.');
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || argv[i + 1] === undefined) {
      throw new Error(`Bad argument: ${argv[i]}`);
    }
    args[argv[i].slice(2)] = argv[i + 1];
  }
  if (!args.task || !args.out) {
    throw new Error('Usage: node tools/gemma.mjs --task <spec.md> --out <file> [--model <tag>]');
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const here = dirname(fileURLToPath(import.meta.url));
  const systemPrompt = await readFile(resolve(here, 'gemma-system.md'), 'utf8');
  const taskSpec = await readFile(args.task, 'utf8');
  const body = buildRequest({ model: args.model || DEFAULT_MODEL, systemPrompt, taskSpec });

  const res = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Ollama returned ${res.status}: ${await res.text()}`);
  const data = await res.json();
  assertComplete(data);
  const code = extractCode(data?.message?.content ?? '');
  if (!code) throw new Error('Gemma returned no code');

  await mkdir(dirname(resolve(args.out)), { recursive: true });
  await writeFile(args.out, code + '\n', 'utf8');
  console.log(`Wrote ${args.out} (${code.split('\n').length} lines, model ${body.model})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
