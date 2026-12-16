// Tables & rows: MVCC row versions, locks, partitions, index entries, normalised vs denormalised data.
// cfg/state: tables: [{ id, name, cols: [...], tone? }]
// state: rows: { tableId: [ [cells] | { c: [cells], tone?, tag?, dead?, lock?, hl?, dim?, id? } ] },
//        on: [tableId], dimT: [tableId], ttag: { tableId: 'text' }, note
import { esc, noteHtml, item } from './util.js?v=__V__';

const norm = (r) => (Array.isArray(r) ? { c: r } : r);
const rkey = (r) => String(r.id ?? r.c.join('|'));

export function tablesHtml(s, prev, cfg = {}) {
  const tables = s.tables || cfg.tables || [];
  return `<div class="tbls">${tables.map((t) => {
    const rows = ((s.rows || {})[t.id] || []).map(norm);
    const old = new Set((((prev && prev.rows) || {})[t.id] || []).map((r) => rkey(norm(r))));
    const tag = (s.ttag || {})[t.id];
    const tg = tag ? item(tag) : null;
    const cls = `${(s.on || []).includes(t.id) ? ' on' : ''}${(s.dimT || []).includes(t.id) ? ' dim' : ''}`;
    return `<div class="vbox tbl t-${t.tone || 'blue'}${cls}${t.wrap ? ' wrap' : ''}">
      <div class="vh"><span class="tblname">${esc(t.name)}</span>${tg ? `<span class="vtag ${tg.tone === 'red' ? 'bad' : tg.tone === 'green' ? 'ok' : tg.tone === 'blue' ? 'info' : ''}">${tg.t}</span>` : ''}</div>
      <table><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}<th class="meta"></th></tr></thead>
      <tbody>${rows.length ? rows.map((r) => {
        const isNew = prev && !old.has(rkey(r));
        const rc = `${r.tone ? ` r-${r.tone}` : ''}${r.dead ? ' dead' : ''}${r.hl ? ' hl' : ''}${r.dim ? ' dimr' : ''}${isNew ? ' rnew' : ''}`;
        const meta = [r.lock ? `<span class="lock">🔒 ${esc(r.lock)}</span>` : '', r.tag ? `<span class="rtag t-${item(r.tag).tone}">${item(r.tag).t}</span>` : ''].join('');
        return `<tr class="${rc}">${r.c.map((v) => `<td>${v}</td>`).join('')}<td class="meta">${meta}</td></tr>`;
      }).join('') : `<tr><td colspan="${t.cols.length + 1}" class="vempty">no rows</td></tr>`}</tbody></table></div>`;
  }).join('')}</div>`;
}

export function mount(el, cfg = {}) {
  return { render(s, prev) { el.innerHTML = tablesHtml(s, prev, cfg) + noteHtml(s.note); } };
}
