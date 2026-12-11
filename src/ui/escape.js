// For the rare place a string must join HTML. Views don't need it: they build
// nodes with ./dom.js, where text is always text.
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => MAP[c]);
}
