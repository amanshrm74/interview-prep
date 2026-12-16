// V8 heap: GC roots → young generation → old generation, with a heap-usage chart underneath.
// state: { roots:[], young:[], old:[], series:[0..1], gc?: 'scavenge'|'major', oom?: bool, refs?: 'text', note }
import { chips, noteHtml } from './util.js?v=__V__';

function chart(series = [], oom) {
  const W = 600, H = 110, n = Math.max(series.length - 1, 1);
  const top = 18, y = (v) => H - 4 - Math.min(1.02, v) * (H - 4 - top);
  const pts = series.map((v, i) => `${(i / n) * W},${y(v)}`).join(' ');
  const lim = top, hot = Math.max(0, ...series) > 0.75;
  return `<svg class="hchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="heap used over time">
    <line x1="0" x2="${W}" y1="${lim}" y2="${lim}" class="lim"/><text x="${W - 4}" y="${lim - 5}" text-anchor="end" class="limt">heap limit (--max-old-space-size)</text>
    ${series.length ? `<polyline points="${pts}" class="${oom ? 'bad' : hot ? 'hot' : ''}" vector-effect="non-scaling-stroke"/>` : ''}</svg>`;
}

export function mount(el) {
  return {
    render(s, prev) {
      const box = (k, title, sub, extra = '') => `<div class="vbox h-${k}${s.gc === (k === 'young' ? 'scavenge' : k === 'old' ? 'major' : '') ? ' on' : ''}${extra}">
        <div class="vh">${title}<span class="hsub">${sub}</span></div><div class="vrow">${(s[k] || []).length ? chips(s[k], prev, k) : '<span class="vempty">empty</span>'}</div></div>`;
      el.innerHTML = `<div class="heap">
        ${box('roots', 'GC roots', 'globals · stack · module scope · listeners')}
        <div class="harrow">→</div>
        ${box('young', 'Young generation', 'scavenge: small, fast, frequent', s.gc === 'scavenge' ? ' sweep' : '')}
        <div class="harrow">→</div>
        ${box('old', 'Old generation', 'mark-sweep-compact: big, slower, rarer', s.oom ? ' bad' : '')}
      </div>
      ${s.refs ? `<div class="hrefs">${s.refs}</div>` : ''}
      <div class="vbox hchartbox"><div class="vh">Heap used over time ${s.gc ? `<span class="vtag ${s.gc === 'major' ? '' : 'info'}">${s.gc === 'major' ? 'major GC' : 'scavenge'}</span>` : ''}${s.oom ? '<span class="vtag bad">FATAL: heap out of memory</span>' : ''}</div>${chart(s.series, s.oom)}</div>
      ${noteHtml(s.note)}`;
    },
  };
}
