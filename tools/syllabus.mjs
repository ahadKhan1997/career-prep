// Generates project/knowledge/syllabus.md from the seed CSVs: node tools/syllabus.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parseCsv } from './csv-to-rows.mjs';

export const TOPIC_FILES = {
  DSA: 'dsa.csv',
  'System Design': 'system-design.csv',
  'OOP & LLD': 'oop-lld.csv',
  'Computer Networks': 'computer-networks.csv',
  Cloud: 'cloud.csv',
  'Cyber Security': 'cyber-security.csv',
  'GenAI & Trends': 'genai-trends.csv',
  SQL: 'sql.csv',
};

const root = new URL('../', import.meta.url);
const read = (f) => {
  const [h, ...rows] = parseCsv(readFileSync(new URL(`seed/${f}`, root), 'utf8'));
  return rows.filter((r) => r.some((c) => c !== '')).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])));
};
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function buildSyllabus() {
  const out = [];
  let total = 0;
  const sections = Object.entries(TOPIC_FILES).map(([tab, f]) => {
    const rows = read(f);
    total += rows.length;
    const lines = [`## ${tab} (${rows.length})`, '', `Sheet tab: \`${tab}\`. Track status there, not here.`, ''];
    let cat = null;
    for (const r of rows) {
      if (r.category !== cat) { cat = r.category; lines.push('', `### ${cell(cat)}`, '', '| id | title | difficulty | resource |', '|---|---|---|---|'); }
      lines.push(`| \`${r.id}\` | ${cell(r.title)} | ${cell(r.difficulty)} | ${r.link} |`);
    }
    return lines.join('\n');
  });
  out.push('# SDE Prep 2027: syllabus', '', `Generated from the seed lists by \`tools/syllabus.mjs\`: ${total} items. The live status of each item is in the Google Sheet; this file is the reference list (ids, titles, one free resource each).`, '');
  out.push(...sections.map((s) => s + '\n'));
  const companies = read('companies.csv');
  out.push(`## Target companies (${companies.length})`, '', '| company | interview format | focus |', '|---|---|---|');
  for (const c of companies) out.push(`| ${cell(c.company)} | ${cell(c.interview_format)} | ${cell(c.focus)} |`);
  return out.join('\n') + '\n';
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/syllabus.mjs')) {
  mkdirSync(new URL('project/knowledge/', root), { recursive: true });
  writeFileSync(new URL('project/knowledge/syllabus.md', root), buildSyllabus());
  console.log('wrote project/knowledge/syllabus.md');
}
