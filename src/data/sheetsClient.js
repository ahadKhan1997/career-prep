// Google Sheets access for the dashboard. All calls go through the page's `mcp`
// capability (the viewer's Google Sheets connector). Columns are found by header
// name, never by position, so hand-edited tabs keep working.
import { rowsToObjects, cellRange } from './rows.js';
import { TABS } from '../schema.js';

const SERVER = 'Google Sheets';

/** A read that could not complete. `reason` is 'unavailable' (no connector) or 'error'. */
export class SheetsError extends Error {
  constructor(reason, cause) {
    super(reason === 'unavailable' ? "Can't reach your Google Sheet" : `Google Sheet call failed: ${cause?.message ?? cause}`);
    this.reason = reason;
    this.cause = cause;
  }
}

const quoteTab = (tab) => `'${tab.replace(/'/g, "''")}'`;

export function createSheetsClient({ mcp, spreadsheetId }) {
  async function call(tool, input) {
    if (!mcp) throw new SheetsError('unavailable');
    let result;
    try {
      result = await mcp.callTool(SERVER, tool, { spreadsheetId, ...input });
    } catch (e) {
      throw new SheetsError('error', e);
    }
    return result?.payload ?? {};
  }

  async function readTab(name) {
    const { values = [] } = await call('get_values', { range: quoteTab(name) });
    const headers = (values[0] ?? []).map(String);
    return { headers, rows: rowsToObjects(values) };
  }

  const write = (tab, headers, field, rowNumber, value) =>
    call('update_values', { range: cellRange(tab, headers, field, rowNumber), values: [[value]] });

  // Turns any failure into the {ok:false, reason} shape writes promise; never throws.
  async function guarded(fn) {
    try {
      return await fn();
    } catch (e) {
      return { ok: false, reason: e instanceof SheetsError ? e.reason : 'error' };
    }
  }

  return {
    readTab,

    async readAll() {
      const entries = await Promise.all(TABS.map(async (t) => [t.name, await readTab(t.name)]));
      return Object.fromEntries(entries);
    },

    // Re-reads the plan so the write lands where the id is *now* (the Sunday replan may
    // have rewritten the tab since the dashboard loaded it).
    setTaskStatus(taskId, status, today) {
      return guarded(async () => {
        const plan = await readTab('Weekly Plan');
        const row = plan.rows.find((r) => r.task_id === taskId);
        if (!row) return { ok: false, reason: 'missing' };
        await write('Weekly Plan', plan.headers, 'status', row.rowNumber, status);
        // The topic item follows its first-time task: Done sets it done today, unticking
        // ("To do") undoes that. A "Revisit:" row never touches it, so the original solve
        // date (which drives the +7/+21 revisits) is kept.
        const linked = row.item_tab && row.item_id && !/^revisit:/i.test(String(row.title).trim());
        if (linked && (status === 'Done' || status === 'To do')) {
          const topic = await readTab(row.item_tab);
          const item = topic.rows.find((r) => r.id === row.item_id);
          if (item) {
            await write(row.item_tab, topic.headers, 'status', item.rowNumber, status);
            await write(row.item_tab, topic.headers, 'date_done', item.rowNumber, status === 'Done' ? today : '');
          }
        }
        return { ok: true };
      });
    },

    addShift(shift) {
      return guarded(async () => {
        const { headers } = await readTab('Part-time');
        const values = [headers.map((h) => shift[h] ?? '')];
        await call('append_values', { range: `${quoteTab('Part-time')}!A1`, values });
        return { ok: true };
      });
    },
  };
}

// In-memory stand-in for the connector: `data` is {tabName: string[][]} (header row
// first, as in mock/sheet.json) and is read and written in place.
function memoryMcp(data) {
  const parse = (range) => {
    const m = /^'((?:[^']|'')*)'(?:!([A-Z]+)(\d+))?$/.exec(range);
    if (!m) throw new Error(`mock: unsupported range ${range}`);
    const tab = m[1].replace(/''/g, "'");
    if (!data[tab]) throw new Error(`mock: no tab ${tab}`);
    const col = m[2] ? [...m[2]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : null;
    return { tab, col, row: m[3] ? Number(m[3]) : null };
  };
  return {
    async callTool(server, tool, input) {
      const { tab, col, row } = parse(input.range);
      if (tool === 'get_values') return { payload: { range: input.range, values: data[tab].map((r) => [...r]) } };
      if (tool === 'update_values') {
        while (data[tab].length < row) data[tab].push([]);
        const r = data[tab][row - 1];
        while (r.length < col) r.push('');
        r[col] = input.values[0][0];
        return { payload: { updatedCells: 1 } };
      }
      if (tool === 'append_values') {
        data[tab].push(...input.values.map((v) => [...v]));
        return { payload: {} };
      }
      throw new Error(`mock: unknown tool ${tool}`);
    },
  };
}

export function createMockClient(data) {
  return createSheetsClient({ mcp: memoryMcp(data), spreadsheetId: 'mock' });
}
