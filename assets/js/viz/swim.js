// Concurrent sessions side by side (time flows down) next to the shared table they touch.
// Transactions, isolation anomalies, row locks, deadlocks, lock queues during migrations.
// cfg:   { sessions: [{ id, label, tone? }], tables: [...] }
// state: { log: [[sessionId, 'SQL', status?, note?]], waits: [[waiter, holder]], rows/on/dimT/ttag (see table.js), note }
//        status: 'ok' | 'wait' | 'err' | 'done' | 'warn' | 'dim'
import { esc, noteHtml } from './util.js?v=__V__';
import { tablesHtml } from './table.js?v=__V__';

const MARK = { ok: ['green', '✓'], wait: ['amber', '⏳ waiting'], err: ['red', '✗'], done: ['green', '✓ committed'], warn: ['amber', '⚠'], dim: ['grey', ''] };

export function mount(el, cfg = {}) {
  return {
    render(s, prev) {
      const ses = s.sessions || cfg.sessions || [];
      const log = s.log || [];
      const prevLen = prev ? (prev.log || []).length : log.length;
      const waits = s.waits || [];
      const head = ses.map((x) => {
        const w = waits.find(([a]) => a === x.id);
        return `<div class="sw-h t-${x.tone || 'blue'}${w ? ' waiting' : ''}${(s.victim === x.id) ? ' victim' : ''}">${esc(x.label)}${w ? `<small>waits for ${esc(ses.find((y) => y.id === w[1])?.label || w[1])}</small>` : ''}${s.victim === x.id ? '<small>deadlock victim</small>' : ''}</div>`;
      }).join('');
      const rows = log.map(([sid, sql, st, note], i) => {
        const col = ses.findIndex((x) => x.id === sid);
        const [tone, sym] = MARK[st] || [];
        const cells = ses.map((_, c) => c === col
          ? `<div class="sw-c t-${ses[col].tone || 'blue'}${st ? ` st-${st}` : ''}${i >= prevLen ? ' new' : ''}${i === log.length - 1 ? ' last' : ''}"><code>${esc(sql)}</code>${sym ? `<span class="sw-st t-${tone}">${sym}</span>` : ''}${note ? `<div class="sw-n">${note}</div>` : ''}</div>`
          : '<div class="sw-e"></div>').join('');
        return `<div class="sw-t">t${i + 1}</div>${cells}`;
      }).join('');
      const cyc = s.cycle ? `<div class="sw-cycle">🔁 ${s.cycle}</div>` : '';
      el.innerHTML = `<div class="swim${(s.tables || cfg.tables) ? ' has-t' : ''}">
        <div class="sw-grid" style="grid-template-columns: 26px repeat(${ses.length}, minmax(0, 1fr))"><div></div>${head}${rows}</div>
        ${(s.tables || cfg.tables) ? `<div class="sw-db">${tablesHtml(s, prev, cfg)}</div>` : ''}</div>${cyc}${noteHtml(s.note)}`;
      const last = el.querySelector('.sw-c.last');
      if (last && prev) last.scrollIntoView({ block: 'nearest', behavior: 'smooth', inline: 'nearest' });
    },
  };
}
