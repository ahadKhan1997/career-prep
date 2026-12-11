import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { escapeHtml } from '../../src/ui/escape.js';
import { h, link, safeUrl } from '../../src/ui/dom.js';
import { installFakeDom, findAll, byTag } from './fakeDom.mjs';

before(installFakeDom);

test('escapeHtml escapes the five HTML-special characters', () => {
  assert.equal(escapeHtml('<b>&"\''), '&lt;b&gt;&amp;&quot;&#39;');
  assert.equal(escapeHtml(42), '42');
  assert.equal(escapeHtml(null), '');
});

test('no view builds HTML from strings (innerHTML/outerHTML/insertAdjacentHTML/document.write)', () => {
  const dir = new URL('../../src/ui/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  const offenders = [];
  for (const f of [...files.map((x) => new URL(x, dir)), new URL('../../src/app.js', import.meta.url)]) {
    let src;
    try { src = readFileSync(f, 'utf8'); } catch { continue; }
    src.split('\n').forEach((line, i) => {
      if (/\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/.test(line)) offenders.push(`${f.pathname.split('/').pop()}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});

test('safeUrl accepts only https:// URLs', () => {
  assert.equal(safeUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(safeUrl(' https://example.com '), 'https://example.com');
  for (const bad of ['http://example.com', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', '//evil.com', 'data:text/html,x', '', null, undefined]) {
    assert.equal(safeUrl(bad), null, String(bad));
  }
});

test('link renders an anchor only for https:// and opens it in a new tab', () => {
  const good = link('Read', 'https://example.com');
  assert.equal(good.tagName, 'a');
  assert.equal(good.getAttribute('href'), 'https://example.com');
  assert.equal(good.getAttribute('target'), '_blank');
  assert.equal(good.getAttribute('rel'), 'noopener noreferrer');
  const bad = link('Read', 'javascript:alert(1)');
  assert.notEqual(bad.tagName, 'a');
  assert.equal(bad.getAttribute('href'), null);
  assert.equal(bad.textContent, 'Read');
});

test('h keeps string children as raw text, never markup', () => {
  const node = h('p', { class: 'x' }, '<img src=x onerror=alert(1)>', null, false, ['a', 'b']);
  assert.equal(node.className, 'x');
  assert.equal(node.textContent, '<img src=x onerror=alert(1)>ab');
  assert.deepEqual(findAll(node, byTag('img')), []);
});

test('h wires attrs, listeners and properties', () => {
  let clicked = 0;
  const node = h('input', { attrs: { name: 'date', 'aria-label': 'Date' }, on: { click: () => clicked++ }, type: 'date', value: '2026-12-14', disabled: true });
  assert.equal(node.getAttribute('name'), 'date');
  assert.equal(node.value, '2026-12-14');
  assert.equal(node.disabled, true);
  node.dispatch('click');
  assert.equal(clicked, 1);
});
