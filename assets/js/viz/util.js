// Shared helpers for the topic-specific visual engines (assets/js/viz/*.js).
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Tone prefixes for quick authoring: '!' red, '+' green, '~' amber, '*' purple, '^' blue, '_' grey, '%' pink
const PREFIX = { '!': 'red', '+': 'green', '~': 'amber', '*': 'purple', '^': 'blue', '_': 'grey', '%': 'pink' };
export const TONES = ['blue', 'green', 'amber', 'red', 'purple', 'pink', 'grey'];

// item: 'text' | '!text' | { t, tone?, id?, sub? }  ->  { t, tone, id, sub }
export function item(x) {
  if (x == null) return null;
  if (typeof x === 'object') return { tone: x.tone || 'blue', id: x.id ?? x.t, ...x };
  const s = String(x);
  const tone = PREFIX[s[0]];
  const t = tone ? s.slice(1) : s;
  return { t, tone: tone || 'blue', id: t };
}
export const keyOf = (x) => (x == null ? '' : typeof x === 'object' ? String(x.id ?? x.t ?? JSON.stringify(x)) : item(x).id);

// set of keys of a list in the previous state, so new items can "pop" in
export function prevKeys(prev, k) { return new Set(((prev && prev[k]) || []).map(keyOf)); }

export function chip(x, isNew, extra = '') {
  const it = item(x);
  if (!it) return '';
  return `<span class="vchip t-${it.tone}${isNew ? ' pop' : ''}${it.dim ? ' dim' : ''}${extra}">${it.t}${it.sub ? `<small>${it.sub}</small>` : ''}</span>`;
}
export function chips(list = [], prev, k) {
  const old = prevKeys(prev, k);
  return (list || []).map((x) => chip(x, prev && !old.has(keyOf(x)))).join('');
}

export const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };

// '!note' style notes rendered under an engine
export function noteHtml(note) {
  if (!note) return '';
  const it = item(note);
  return `<div class="vnote t-${it.tone}">${it.t}</div>`;
}
