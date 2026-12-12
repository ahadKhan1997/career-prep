// One chat call to Claude through the page's `sample` capability, plus the
// error copy and the browser-only chat history.

export const HISTORY_KEY = 'sdeprep.chat.v1';
const MAX_SAVED_TURNS = 40;

/**
 * Asks Claude. A named model falls back to the default tier when it can't answer;
 * `modelApplied` says whether it did. Never cached (each chat turn is new), never retried.
 */
export async function claudeChat({ sample, model, effort, messages, tools, onText, signal }) {
  const opts = { modelTier: 'default', cache: false };
  if (model) opts.model = model;
  if (effort) opts.effort = effort;
  if (tools?.length) opts.tools = tools;
  if (onText) opts.onText = ({ text }) => onText(text);
  if (signal) opts.signal = signal;
  const res = await sample(messages, opts);
  return {
    text: res.text,
    truncated: Boolean(res.truncated),
    modelApplied: res.modelApplied ?? null,
    modelTierApplied: res.modelTierApplied ?? null,
  };
}

const HIDE = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'tools_unavailable']);
const TELL = {
  rate_limited: 'Claude is busy, try again shortly',
  session_expired: 'Sign in to Claude again, then retry',
  refused: "Claude won't answer that one; try rephrasing",
  empty_completion: 'Claude gave no answer; try asking differently',
  prompt_too_large: 'That chat got too long: clear it and ask again',
};

/** What the panel does about a failed call: hide the feature, tell the viewer, or stay quiet. */
export function errorInfo(code) {
  if (HIDE.has(code)) return { kind: 'hide', text: "Claude isn't available here" };
  if (code === 'cancelled') return { kind: 'quiet', text: '' };
  return { kind: 'tell', text: TELL[code] ?? 'Something went wrong talking to Claude; try again' };
}

export function loadHistory(storage) {
  try {
    const v = JSON.parse(storage?.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((t) => t && typeof t.content === 'string' && (t.role === 'user' || t.role === 'assistant')) : [];
  } catch {
    return [];
  }
}

export function saveHistory(storage, turns) {
  try {
    storage?.setItem(HISTORY_KEY, JSON.stringify(turns.slice(-MAX_SAVED_TURNS)));
  } catch { /* storage may be blocked or full: chat still works, it just isn't kept */ }
}
