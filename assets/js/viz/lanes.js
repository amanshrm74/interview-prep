// Timeline lanes: who is busy when. Great for "sequential vs parallel", retries, worker threads, migrations.
// cfg:   { lanes: [{ id, label, tone? }], max: 500, unit: 'ms', tick: 100 }
// state: { lanes?, bars: [{ lane, from, to, t?, tone?, id? }], now?, total?, marks: [{ at, t, tone? }], note }
import { esc, noteHtml, keyOf, item } from './util.js?v=__V__';

export function mount(el, cfg = {}) {
  return {
    render(s, prev) {
      const lanes = s.lanes || cfg.lanes || [];
      const max = s.max || cfg.max || 100, unit = s.unit ?? cfg.unit ?? 'ms', tick = s.tick || cfg.tick || max / 5;
      const pct = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
      const old = new Set(((prev && prev.bars) || []).map((b) => b.id || `${b.lane}:${b.from}:${b.t}`));
      const bars = s.bars || [];
      const ticks = [];
      for (let v = 0; v <= max + 1e-9; v += tick) ticks.push(v);
      const rows = lanes.map((ln) => {
        const L = item(ln.label ? { ...ln, t: ln.label } : ln);
        const mine = bars.filter((b) => b.lane === ln.id).map((b) => {
          const id = b.id || `${b.lane}:${b.from}:${b.t}`;
          const it = item(b.t ?? '');
          const tone = b.tone || it.tone || ln.tone || 'blue';
          return `<div class="lb t-${tone}${prev && !old.has(id) ? ' grow' : ''}${b.dash ? ' dash' : ''}" style="left:${pct(b.from)};width:calc(${pct(b.to - b.from)} - 2px)" title="${esc(it.t)}"><span>${it.t}</span></div>`;
        }).join('');
        const dim = s.focus && !s.focus.includes(ln.id) ? ' dim' : '';
        return `<div class="lrow${dim}"><div class="lname t-${ln.tone || L.tone}">${ln.label ?? ln.id}</div><div class="ltrack">${mine}</div></div>`;
      }).join('');
      const marks = (s.marks || []).map((m) => { const it = item(m.t || ''); return `<div class="lmark t-${m.tone || it.tone}${m.at / max > 0.75 ? ' end' : ''}" style="left:${pct(m.at)}"><span>${it.t}</span></div>`; }).join('');
      el.innerHTML = `<div class="lanes">
        <div class="lgrid">${rows}
          <div class="laxis"><div class="lname"></div><div class="ltrack">${ticks.map((v) => `<span style="left:${pct(v)}">${+v.toFixed(2)}${unit}</span>`).join('')}</div></div>
          <div class="loverlay"><div class="lname"></div><div class="ltrack">${marks}${s.now != null ? `<div class="lnow" style="left:${pct(s.now)}"></div>` : ''}</div></div>
        </div>
        ${s.total ? `<div class="ltotal">${item(s.total).tone !== 'blue' ? `<span class="vtag ${item(s.total).tone === 'red' ? 'bad' : item(s.total).tone === 'green' ? 'ok' : ''}">${item(s.total).t}</span>` : `<span class="vtag info">${item(s.total).t}</span>`}</div>` : ''}
        ${noteHtml(s.note)}</div>`;
    },
  };
}
