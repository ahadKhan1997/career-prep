import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSheetsClient, createMockClient } from '../../src/data/sheetsClient.js';
import { TABS } from '../../src/schema.js';

const PLAN = TABS.find((t) => t.name === 'Weekly Plan').headers;
const TOPIC = TABS.find((t) => t.name === 'DSA').headers;
const SHIFT = TABS.find((t) => t.name === 'Part-time').headers;

const planRow = (o) => PLAN.map((h) => o[h] ?? '');
const topicRow = (o) => TOPIC.map((h) => o[h] ?? '');

function makeStore() {
  return {
    ...Object.fromEntries(TABS.map((t) => [t.name, [t.headers]])),
    'Weekly Plan': [
      PLAN,
      planRow({ task_id: 't1', title: 'Two Sum', status: 'To do', item_tab: 'DSA', item_id: 'dsa-001' }),
      planRow({ task_id: 't2', title: 'OSI model', status: 'To do' }),
    ],
    DSA: [
      TOPIC,
      topicRow({ id: 'dsa-000', title: 'Warm-up', status: 'To do' }),
      topicRow({ id: 'dsa-001', title: 'Two Sum', status: 'To do' }),
    ],
    'Part-time': [SHIFT],
  };
}

// Independent fake of the Google Sheets connector, as reached through claude.use("mcp").
function fakeMcp(store, { fail = false } = {}) {
  const calls = [];
  const parse = (range) => {
    const m = /^'((?:[^']|'')*)'(?:!([A-Z]+)(\d+))?$/.exec(range);
    if (!m) throw new Error(`fake: bad range ${range}`);
    const tab = m[1].replace(/''/g, "'");
    if (!(tab in store)) throw new Error(`fake: no tab ${tab}`);
    let col = null;
    if (m[2]) col = [...m[2]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    return { tab, col, row: m[3] ? Number(m[3]) : null };
  };
  return {
    calls,
    async callTool(server, tool, input) {
      calls.push({ server, tool, input });
      if (fail) throw Object.assign(new Error('boom'), { code: 'tool_error' });
      assert.equal(server, 'Google Sheets');
      assert.equal(input.spreadsheetId, 'sheet-1');
      const { tab, col, row } = parse(input.range);
      if (tool === 'get_values') {
        return { payload: { range: input.range, values: store[tab].map((r) => [...r]) } };
      }
      if (tool === 'update_values') {
        const r = (store[tab][row - 1] ??= []);
        r[col] = input.values[0][0];
        return { payload: { updatedCells: 1 } };
      }
      if (tool === 'append_values') {
        store[tab].push(...input.values);
        return { payload: { updates: {} } };
      }
      throw new Error(`fake: unknown tool ${tool}`);
    },
  };
}

const cell = (store, tab, id, field) => {
  const [h, ...rows] = store[tab];
  const key = h[0];
  return rows.find((r) => r[h.indexOf(key)] === id)[h.indexOf(field)];
};

const backends = {
  live: (store) => createSheetsClient({ mcp: fakeMcp(store), spreadsheetId: 'sheet-1' }),
  mock: (store) => createMockClient(store),
};

for (const [name, make] of Object.entries(backends)) {
  test(`${name}: readTab maps rows by header`, async () => {
    const client = make(makeStore());
    const { headers, rows } = await client.readTab('Weekly Plan');
    assert.deepEqual(headers, PLAN);
    assert.deepEqual(rows.map((r) => [r.task_id, r.rowNumber]), [['t1', 2], ['t2', 3]]);
  });

  test(`${name}: readAll returns every tab by name`, async () => {
    const all = await make(makeStore()).readAll();
    assert.equal(all.DSA.rows[1].id, 'dsa-001');
    assert.deepEqual(all['Part-time'].rows, []);
  });

  test(`${name}: setTaskStatus writes the row where the id is now, after a reorder (RF3)`, async () => {
    const store = makeStore();
    const client = make(store);
    await client.readTab('Weekly Plan'); // dashboard loaded: t1 was row 2
    // The Sunday replan rewrites the tab while the dashboard is open.
    store['Weekly Plan'] = [PLAN, store['Weekly Plan'][2], store['Weekly Plan'][1]];
    const res = await client.setTaskStatus('t1', 'In progress', '2026-12-14');
    assert.deepEqual(res, { ok: true });
    assert.equal(store['Weekly Plan'][2][PLAN.indexOf('task_id')], 't1');
    assert.equal(store['Weekly Plan'][2][PLAN.indexOf('status')], 'In progress');
    assert.equal(store['Weekly Plan'][1][PLAN.indexOf('status')], 'To do');
  });

  test(`${name}: setTaskStatus on a missing id returns missing and writes nothing`, async () => {
    const store = makeStore();
    const before = JSON.stringify(store);
    const res = await make(store).setTaskStatus('gone', 'Done', '2026-12-14');
    assert.deepEqual(res, { ok: false, reason: 'missing' });
    assert.equal(JSON.stringify(store), before);
  });

  test(`${name}: Done on a linked task also marks the topic row done with today's date`, async () => {
    const store = makeStore();
    const res = await make(store).setTaskStatus('t1', 'Done', '2026-12-14');
    assert.deepEqual(res, { ok: true });
    assert.equal(cell(store, 'Weekly Plan', 't1', 'status'), 'Done');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'status'), 'Done');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'date_done'), '2026-12-14');
    assert.equal(cell(store, 'DSA', 'dsa-000', 'status'), 'To do');
  });

  test(`${name}: unticking a linked task puts its topic item back to To do (review I3)`, async () => {
    const store = makeStore();
    const client = make(store);
    await client.setTaskStatus('t1', 'Done', '2026-12-14');
    const res = await client.setTaskStatus('t1', 'To do', '2026-12-15');
    assert.deepEqual(res, { ok: true });
    assert.equal(cell(store, 'Weekly Plan', 't1', 'status'), 'To do');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'status'), 'To do');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'date_done'), '');
  });

  test(`${name}: ticking or unticking a Revisit row never touches the solved problem (review I4)`, async () => {
    const store = makeStore();
    store.DSA[2] = topicRow({ id: 'dsa-001', title: 'Two Sum', status: 'Done', date_done: '2026-12-01', confidence: '2' });
    store['Weekly Plan'].push(planRow({ task_id: 't3', title: 'Revisit: Two Sum', status: 'To do', item_tab: 'DSA', item_id: 'dsa-001' }));
    const client = make(store);
    assert.deepEqual(await client.setTaskStatus('t3', 'Done', '2026-12-08'), { ok: true });
    assert.equal(cell(store, 'Weekly Plan', 't3', 'status'), 'Done');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'date_done'), '2026-12-01');
    await client.setTaskStatus('t3', 'To do', '2026-12-08');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'status'), 'Done');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'date_done'), '2026-12-01');
  });

  test(`${name}: a non-Done status leaves the topic row alone`, async () => {
    const store = makeStore();
    await make(store).setTaskStatus('t1', 'In progress', '2026-12-14');
    assert.equal(cell(store, 'DSA', 'dsa-001', 'status'), 'To do');
  });

  test(`${name}: addShift appends a row in the tab's header order`, async () => {
    const store = makeStore();
    store['Part-time'][0] = ['notes', 'date', 'start', 'end']; // hand-reordered columns
    const res = await make(store).addShift({ date: '2026-12-19', start: '18:00', end: '22:00', notes: 'Tesco' });
    assert.deepEqual(res, { ok: true });
    assert.deepEqual(store['Part-time'][1], ['Tesco', '2026-12-19', '18:00', '22:00']);
  });
}

test('live: setTaskStatus targets the status cell by header, quoted tab range', async () => {
  const mcp = fakeMcp(makeStore());
  await createSheetsClient({ mcp, spreadsheetId: 'sheet-1' }).setTaskStatus('t2', 'Skipped', '2026-12-14');
  const writes = mcp.calls.filter((c) => c.tool === 'update_values');
  assert.deepEqual(writes.map((c) => [c.input.range, c.input.values]), [["'Weekly Plan'!K3", [['Skipped']]]]);
});

test('live: mcp === null makes writes return unavailable and reads reject with reason unavailable (RF4)', async () => {
  const client = createSheetsClient({ mcp: null, spreadsheetId: 'sheet-1' });
  assert.deepEqual(await client.setTaskStatus('t1', 'Done', '2026-12-14'), { ok: false, reason: 'unavailable' });
  assert.deepEqual(await client.addShift({ date: '2026-12-19', start: '18:00', end: '22:00' }), { ok: false, reason: 'unavailable' });
  await assert.rejects(client.readTab('DSA'), (e) => e.reason === 'unavailable');
});

test('live: a rejected callTool returns error, never ok (RF4)', async () => {
  const client = createSheetsClient({ mcp: fakeMcp(makeStore(), { fail: true }), spreadsheetId: 'sheet-1' });
  assert.deepEqual(await client.setTaskStatus('t1', 'Done', '2026-12-14'), { ok: false, reason: 'error' });
  assert.deepEqual(await client.addShift({ date: '2026-12-19', start: '18:00', end: '22:00' }), { ok: false, reason: 'error' });
  await assert.rejects(client.readTab('DSA'), (e) => e.reason === 'error');
});

test('mock/sheet.json has every tab with its schema headers as row 1', () => {
  const data = JSON.parse(readFileSync(new URL('../../mock/sheet.json', import.meta.url), 'utf8'));
  for (const t of TABS) assert.deepEqual(data[t.name][0], t.headers, t.name);
  assert.ok(data['Weekly Plan'].length > 1);
});
