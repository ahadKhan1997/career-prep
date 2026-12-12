// Dashboard wiring. Boots only in a browser; importing it in Node just exposes
// the pure pieces for tests.

/**
 * Owns the "saving…" state of ticks. A task shows as done only after the Sheet
 * confirms the write; any failure reverts it and reports why (Review Focus 4).
 */
export function toggleController({ client, today, onState }) {
  const pending = new Set();
  return {
    isSaving: (taskId) => pending.has(taskId),
    async toggle(taskId, status, prevStatus) {
      if (pending.has(taskId)) return { ok: false, reason: 'busy' };
      pending.add(taskId);
      onState({ taskId, phase: 'saving', status });
      let res;
      try {
        res = await client.setTaskStatus(taskId, status, today());
      } catch {
        res = { ok: false, reason: 'error' };
      }
      if (!res || typeof res.ok !== 'boolean') res = { ok: false, reason: 'error' };
      pending.delete(taskId);
      if (res.ok) onState({ taskId, phase: 'saved', status });
      else onState({ taskId, phase: 'failed', status: prevStatus, reason: res.reason });
      return res;
    },
  };
}

// ---------------------------------------------------------------- browser boot
import { createSheetsClient, createMockClient } from './data/sheetsClient.js';
import { todayIso } from './data/rows.js';
import { buildViewModels } from './viewModels.js';
import * as header from './ui/header.js';
import * as banner from './ui/banner.js';
import * as todayView from './ui/today.js';
import * as week from './ui/week.js';
import * as progress from './ui/progress.js';
import * as deadlines from './ui/deadlines.js';
import * as news from './ui/news.js';
import * as shiftForm from './ui/shiftForm.js';
import * as jobs from './ui/jobs.js';
import { screenFromHash, pinnedDate } from './screens.js';
import * as assistant from './ui/assistant.js';
import * as chatDock from './ui/chatDock.js';
import * as taskDetailView from './ui/taskDetail.js';
import { loadModes, fetchMode, buildPrompt } from './ai/modes.js';
import { claudeChat } from './ai/claudeChat.js';
import { sheetTools } from './ai/tools.js';
import { contextText } from './ai/context.js';

const CACHE_KEY = 'sde-prep:last-workbook';
// The assistant's model picker. '' = the default tier; a named model falls back to it if unusable.
const MODELS = [
  { id: '', label: 'Default' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5' },
  { id: 'claude-opus-5-5', label: 'Opus 5.5' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5' },
];
// view-model key -> [view module, element id]
const PANELS = {
  header: [header, 'header'],
  banner: [banner, 'banner'],
  focus: [todayView, 'focus'],
  tasks: [todayView, 'tasks'],
  week: [week, 'week'],
  progress: [progress, 'progress'],
  deadlines: [deadlines, 'deadlines'],
  news: [news, 'news'],
  shiftForm: [shiftForm, 'shift'],
  jobs: [jobs, 'jobs'],
  detail: [taskDetailView, 'detail'],
};

// Shows one screen (tab) at a time, driven by the URL hash.
function showScreen() {
  const id = screenFromHash(location.hash);
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.dataset.screen !== id;
  for (const a of document.querySelectorAll('.rail__icon, .rail__assistant')) {
    const on = a.dataset.screen === id;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; }
}
function writeCache(all) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(all)); } catch { /* storage may be blocked */ }
}

async function boot() {
  const params = new URLSearchParams(location.search);
  const useMock = location.protocol === 'file:' || params.get('mock') === '1';
  // A pinned "today" for testing a given day: #tasks-2026-12-14 (live and mock), or ?date= in mock.
  const queryDate = useMock && /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date') : null;
  const now = () => {
    const pinned = pinnedDate(location.hash) ?? queryDate;
    return pinned ? new Date(`${pinned}T12:00:00Z`) : new Date();
  };
  const state = { all: null, source: useMock ? 'mock' : 'live', readOnly: false, reason: null, saving: new Set(), shiftStatus: null, weekOffset: 0, openTask: null };

  let client = null;
  if (useMock) {
    const data = await fetch(new URL('../mock/sheet.json', import.meta.url)).then((r) => r.json());
    client = createMockClient(data);
  } else {
    const mcp = (await window.claude?.use?.('mcp')) ?? null;
    if (mcp) client = createSheetsClient({ mcp, spreadsheetId: window.SHEET_ID });
  }

  const render = () => {
    const vms = buildViewModels(state.all, { now: now(), ...state });
    for (const [name, [view, id]] of Object.entries(PANELS)) {
      const el = document.getElementById(id);
      if (el) view.render(el, vms[name], actions);
    }
  };

  // A failed read keeps the last data loaded, read-only (Review Focus 4).
  const goOffline = (reason) => {
    state.reason = reason;
    state.readOnly = true;
    state.source = 'offline';
    if (!state.all) state.all = readCache();
  };

  const load = async () => {
    if (!client) return goOffline('unavailable');
    try {
      state.all = await client.readAll();
      if (!useMock) writeCache(state.all);
      state.readOnly = false;
      state.source = useMock ? 'mock' : 'live';
      if (state.reason === 'unavailable' || state.reason === 'read' || state.reason === 'error') state.reason = null;
    } catch (e) {
      // A failed read is not a failed save: say the data is read-only.
      goOffline(e?.reason === 'unavailable' ? 'unavailable' : 'read');
    }
  };

  const findPlanRow = (taskId) => state.all?.['Weekly Plan']?.rows.find((r) => r.task_id === taskId);

  const toggles = toggleController({
    client: client ?? { setTaskStatus: async () => ({ ok: false, reason: 'unavailable' }) },
    today: () => todayIso(now()),
    onState: ({ taskId, phase, status, reason }) => {
      if (phase === 'saving') state.saving.add(taskId);
      else state.saving.delete(taskId);
      if (phase === 'saved') {
        const row = findPlanRow(taskId);
        if (row) row.status = status; // confirmed by the Sheet; the re-read below fills in the rest
      }
      if (phase === 'failed') {
        state.reason = reason;
        if (reason === 'unavailable') goOffline('unavailable');
      }
      render();
      // Re-read after any settled write: picks up the topic row update and any replan.
      if (phase === 'saved' || reason === 'missing') load().then(render);
    },
  });

  // The chat panel, once mounted: lets a task's detail card hand a question to Claude.
  const chatApi = { openWith() {} };
  const actions = {
    onOpenTask(taskId) {
      state.openTask = taskId;
      render();
    },
    onCloseTask() {
      state.openTask = null;
      render();
    },
    onAskAbout(vm) {
      state.openTask = null;
      render();
      chatApi.openWith(taskDetailView.askPrompt(vm));
    },
    onWeekOffset(n) {
      state.weekOffset = n === 1 ? 1 : 0;
      render();
    },
    onToggle(taskId, status) {
      const row = findPlanRow(taskId);
      if (state.readOnly || !row) return render();
      toggles.toggle(taskId, status, row.status);
    },
    async onAddShift(shift) {
      if (state.readOnly || !client) return;
      state.shiftStatus = 'saving';
      render();
      const res = await client.addShift(shift);
      state.shiftStatus = res.ok ? 'saved' : 'error';
      if (!res.ok) state.reason = res.reason === 'unavailable' ? 'unavailable' : 'error';
      if (res.ok) await load();
      render();
    },
  };

  showScreen();
  window.addEventListener('hashchange', () => { state.openTask = null; showScreen(); render(); });
  mountAssistant({ client, getAll: () => state.all, today: () => todayIso(now()), onChanged: () => load().then(render), chatApi });
  render();
  await load();
  render();
  // Refresh when the tab comes back, so a Sunday replan shows up without a reload.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.saving.size === 0) load().then(render);
  });
}

// The "Ask Claude" chat. There is ONE chat panel: it sits in the full Ask tab when that
// tab is open, and in the floating chat window (bottom-right) on every other tab, so the
// conversation follows you while you work. It says "Claude isn't available here" when the
// page can't use Claude (served outside a Claude viewer, or the viewer said no).
async function mountAssistant({ client, getAll, today, onChanged, chatApi = {} }) {
  const section = document.getElementById('assistant');
  if (!section) return;
  const chat = Object.assign(document.createElement('div'), { className: 'assistant' });
  let panel = null;

  const dockRoot = document.createElement('div');
  document.body.append(dockRoot);
  const dock = chatDock.mountDock(dockRoot, {
    onExpand: () => { location.hash = '#ask'; },
    onOpen: () => { dock.body.append(chat); panel?.focus(); },
  });
  const place = () => {
    const onAsk = screenFromHash(location.hash) === 'ask';
    dock.setAvailable(!onAsk);
    (onAsk ? section : dock.body).append(chat);
  };
  place();
  window.addEventListener('hashchange', place);
  // From a task's detail card: open the chat (the floating window, or the Ask tab if that's
  // where he is) with the question typed in, ready to edit or send.
  chatApi.openWith = (prompt) => {
    if (screenFromHash(location.hash) !== 'ask') dock.open();
    panel?.prefill(prompt);
  };

  let storage = null;
  try { storage = window.localStorage; } catch { /* blocked */ }
  const mountWith = (available, modes = [], ask = null) => (panel = assistant.mount(chat, { available, modes, models: MODELS, ask, storage }));

  if (!window.claude?.use) { mountWith(false); return; }
  chat.replaceChildren(Object.assign(document.createElement('p'), { className: 'assistant__off', textContent: 'Connecting to Claude…' }));
  const [sample, modes] = await Promise.all([window.claude.use('sample').catch(() => null), loadModes(fetchMode)]);
  if (!sample || !modes.length) { mountWith(false); return; }
  const limits = await sample.limits().catch(() => null);
  const tools = limits?.tools && client ? sheetTools({ client, getAll, today, onChanged }) : [];

  const ask = ({ question, modeId, model, effort, history, onText, signal }) => {
    const mode = modes.find((m) => m.id === modeId) ?? modes[0];
    const messages = buildPrompt({ mode, contextText: contextText(getAll(), today()), history, question });
    return claudeChat({ sample, model, effort, messages, tools, onText, signal });
  };
  mountWith(true, modes, ask);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !globalThis.__SDE_NO_BOOT__) boot();
