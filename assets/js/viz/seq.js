// Sequence diagram: actors as lifelines, messages appear one by one (time flows down).
// cfg:   { actors: [{ id, label, tone? }] }
// state: { msgs: [[from, to, label, kind?]] | ['—', 'divider text'], down?: [actorIds], badges: { actorId: 'text' }, note }
//        kind: req (default) | res | data | fail | event | msg | log
import { esc, noteHtml, item } from './util.js?v=__V__';

const COL = { req: '#4da3ff', res: '#3ddc84', data: '#ffb347', fail: '#ff6b6b', event: '#ff5fa2', msg: '#c77dff', log: '#9aa4b2' };

export function mount(el, cfg = {}) {
  return {
    render(s, prev) {
      const actors = s.actors || cfg.actors || [];
      const n = actors.length;
      const W = Math.max(560, n * 150), colW = W / n, X = (id) => (actors.findIndex((a) => a.id === id) + 0.5) * colW;
      const msgs = s.msgs || [];
      const prevLen = prev ? (prev.msgs || []).length : msgs.length;
      const RH = 30, top = 46, H = top + msgs.length * RH + 16;
      const down = new Set(s.down || []);
      let body = actors.map((a) => {
        const x = X(a.id), b = (s.badges || {})[a.id];
        const bi = b ? item(b) : null;
        return `<g class="sq-a t-${a.tone || 'blue'}${down.has(a.id) ? ' down' : ''}">
          <line x1="${x}" y1="${top - 8}" x2="${x}" y2="${H - 6}" class="life"/>
          <rect x="${x - colW / 2 + 8}" y="2" width="${colW - 16}" height="30" rx="8"/>
          <text x="${x}" y="21" text-anchor="middle">${esc(a.label)}</text>
          ${bi ? `<text x="${x}" y="${top - 1}" text-anchor="middle" class="bdg ${bi.tone === 'red' ? 'bad' : bi.tone === 'green' ? 'ok' : ''}">${esc(bi.t)}</text>` : ''}</g>`;
      }).join('');
      msgs.forEach((m, i) => {
        const y = top + i * RH + 18;
        const isNew = i >= prevLen;
        if (m[0] === '—') { body += `<g class="sq-div"><line x1="6" x2="${W - 6}" y1="${y - 4}" y2="${y - 4}"/><text x="${W / 2}" y="${y}" text-anchor="middle">${esc(m[1])}</text></g>`; return; }
        const [from, to, label, kind = 'req'] = m;
        const c = COL[kind] || COL.req;
        const x1 = X(from), x2 = X(to);
        if (from === to) {
          const L = x1 > W * 0.6 ? -1 : 1; // loop to the left on the right-hand side so the label stays visible
          body += `<g class="sq-m${isNew ? ' new' : ''}"><path d="M${x1} ${y - 8} h${26 * L} v12 h${-24 * L}" stroke="${c}" fill="none" stroke-width="2" marker-end="url(#ah-${kind})"/>
            <text x="${x1 + 32 * L}" y="${y}" class="lbl" text-anchor="${L > 0 ? 'start' : 'end'}" fill="${c}">${esc(label)}</text></g>`;
          return;
        }
        const dir = x2 > x1 ? 1 : -1;
        const fail = kind === 'fail';
        body += `<g class="sq-m${isNew ? ' new' : ''}"><line x1="${x1}" y1="${y}" x2="${fail ? (x1 + x2) / 2 : x2 - dir * 4}" y2="${y}" stroke="${c}" stroke-width="2" ${kind === 'res' ? 'stroke-dasharray="6 4"' : ''} ${fail ? '' : `marker-end="url(#ah-${kind})"`}/>
          ${fail ? `<text x="${(x1 + x2) / 2}" y="${y + 5}" text-anchor="middle" class="x">✕</text>` : ''}
          <text x="${(x1 + x2) / 2}" y="${y - 5}" text-anchor="middle" class="lbl" fill="${c}">${esc(label)}</text></g>`;
      });
      const markers = Object.entries(COL).map(([k, c]) => `<marker id="ah-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('');
      el.innerHTML = `<div class="sq"><svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 520)}px" role="img" aria-label="sequence diagram"><defs>${markers}</defs>${body}</svg></div>${noteHtml(s.note)}`;
    },
  };
}
