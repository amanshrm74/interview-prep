// Pipeline of stages with buffers between them: streams & backpressure, Express middleware, validation boundaries.
// cfg:   { stages: [{ id, label, sub?, tone? }], hwm?: 0.6, vertical?: false }
// state: { status: { id: 'ok'|'busy'|'paused'|'err'|'stop'|'skip'|'slow'|'done' }, buf: { id: 0..1 }, flow: ['a>b'],
//          labels: { id: 'text' }, token?: id, mem?: { v: 0..1, t, tone? }, out?: [items], note }
import { esc, noteHtml, item, chips } from './util.js?v=__V__';

const ST = { ok: ['green', '✓'], busy: ['amber', 'working'], paused: ['amber', 'paused'], err: ['red', '✗ error'], stop: ['amber', '↩ responded'], skip: ['grey', 'skipped'], slow: ['red', 'slow'], done: ['green', '✓ done'], warn: ['amber', '⚠ flagged'], block: ['green', '⛔ blocked it'] };

export function mount(el, cfg = {}) {
  const hwm = cfg.hwm ?? 0.6;
  return {
    render(s, prev) {
      const stages = s.stages || cfg.stages || [];
      const status = s.status || {}, buf = s.buf || {}, labels = s.labels || {}, flow = new Set(s.flow || []);
      const parts = [];
      stages.forEach((g, i) => {
        if (i > 0) {
          const k = `${stages[i - 1].id}>${g.id}`;
          const b = buf[g.id];
          const fail = (s.failEdge || []).includes(k);
          parts.push(`<div class="pcon${flow.has(k) ? ' on' : ''}${fail ? ' fail' : ''}">${b != null ? `<div class="ptank${b > hwm ? ' over' : ''}" title="buffer"><i style="height:${Math.min(1, b) * 100}%"></i><b style="bottom:${hwm * 100}%"></b><span>${Math.round(b * 100)}%</span></div>` : ''}</div>`);
        }
        const st = status[g.id];
        const [tone, sym0] = ST[st] || [];
        const sym = st === 'ok' && cfg.okLabel ? cfg.okLabel : sym0;
        parts.push(`<div class="pst vbox t-${g.tone || 'blue'}${st ? ` s-${st}` : ''}${s.token === g.id ? ' tok' : ''}${(s.focus && !s.focus.includes(g.id)) ? ' dim' : ''}">
          <div class="pl">${g.label}</div>${g.sub ? `<div class="ps">${g.sub}</div>` : ''}
          ${sym && !(g.hide || []).includes(st) ? `<span class="vtag ${tone === 'red' ? 'bad' : tone === 'green' ? 'ok' : ''}">${sym}</span>` : ''}
          ${labels[g.id] ? `<div class="plab">${labels[g.id]}</div>` : ''}${s.token === g.id ? '<span class="ptok" aria-hidden="true">●</span>' : ''}</div>`);
      });
      const m = s.mem;
      const mt = m ? item(m.t || '') : null;
      el.innerHTML = `<div class="pipe${cfg.vertical ? ' vert' : ''}">${parts.join('')}</div>
        ${m ? `<div class="pmem"><span>${esc(m.label || 'Process memory')}</span><div class="vgauge" style="--c:var(--${m.tone || (m.v > 0.85 ? 'red' : m.v > 0.6 ? 'amber' : 'green')})"><i style="width:${Math.min(1, m.v) * 100}%"></i></div><b>${esc(mt.t)}</b></div>` : ''}
        ${s.out?.length ? `<div class="vrow pout">${chips(s.out, prev, 'out')}</div>` : ''}
        ${noteHtml(s.note)}`;
    },
  };
}
