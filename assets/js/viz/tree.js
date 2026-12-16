// React component tree: which components re-render, which are skipped, what reaches the DOM.
// cfg/state: nodes: [{ id, label, parent?, sub?, tone? }]
// state: render: [ids] (flash), skip: [ids] (memoized/bailed out), on: [ids], err: [ids], badges: { id: 'text' }, side?: { title, items: [...] }, note
import { esc, noteHtml, item, chips } from './util.js?v=__V__';

function layout(nodes) {
  const kids = {}; let root = null;
  nodes.forEach((n) => { if (n.parent) (kids[n.parent] ||= []).push(n.id); else root ||= n.id; });
  const pos = {}; let leaf = 0, depth = 0;
  const walk = (id, d) => {
    depth = Math.max(depth, d);
    const ch = kids[id] || [];
    if (!ch.length) pos[id] = { x: leaf++, d };
    else { ch.forEach((c) => walk(c, d + 1)); pos[id] = { x: (pos[ch[0]].x + pos[ch[ch.length - 1]].x) / 2, d }; }
  };
  if (root) walk(root, 0);
  return { pos, leaves: Math.max(leaf, 1), depth };
}

export function mount(el, cfg = {}) {
  return {
    render(s, prev) {
      const nodes = s.nodes || cfg.nodes || [];
      const { pos, leaves, depth } = layout(nodes);
      const CW = el.clientWidth < 520 ? 104 : 128, RH = 82, W = Math.max(leaves * CW, 300), H = (depth + 1) * RH + 6;
      const X = (id) => pos[id].x * CW + CW / 2, Y = (id) => pos[id].d * RH + 8;
      const S = (k) => new Set(s[k] || []);
      const render = S('render'), skip = S('skip'), on = S('on'), err = S('err');
      const prevR = new Set((prev && prev.render) || []);
      let svg = '';
      nodes.forEach((n) => { if (n.parent && pos[n.parent] && pos[n.id]) svg += `<path d="M${X(n.parent)},${Y(n.parent) + 40} C${X(n.parent)},${Y(n.id) - 14} ${X(n.id)},${Y(n.parent) + 54} ${X(n.id)},${Y(n.id)}" class="te${render.has(n.id) ? ' on' : ''}"/>`; });
      nodes.forEach((n) => {
        if (!pos[n.id]) return;
        const cls = render.has(n.id) ? ' r' : skip.has(n.id) ? ' sk' : '';
        const b = (s.badges || {})[n.id];
        const bi = b ? item(b) : null;
        const w = CW - 14;
        svg += `<g class="tn t-${n.tone || 'blue'}${cls}${on.has(n.id) ? ' on' : ''}${err.has(n.id) ? ' err' : ''}${render.has(n.id) && !prevR.has(n.id) ? ' flash' : ''}">
          <rect x="${X(n.id) - w / 2}" y="${Y(n.id)}" width="${w}" height="40" rx="10"/>
          <text x="${X(n.id)}" y="${Y(n.id) + (n.sub ? 17 : 24)}" text-anchor="middle" class="tl">${esc(n.label)}</text>
          ${n.sub ? `<text x="${X(n.id)}" y="${Y(n.id) + 31}" text-anchor="middle" class="ts">${esc(n.sub)}</text>` : ''}
          ${render.has(n.id) ? `<text x="${X(n.id) + w / 2 - 4}" y="${Y(n.id) - 3}" text-anchor="end" class="tr">↻ render</text>` : skip.has(n.id) ? `<text x="${X(n.id) + w / 2 - 4}" y="${Y(n.id) - 3}" text-anchor="end" class="tk">skipped</text>` : ''}
          ${bi ? `<text x="${X(n.id)}" y="${Y(n.id) + 53}" text-anchor="middle" class="tb ${bi.tone}">${esc(bi.t)}</text>` : ''}</g>`;
      });
      const side = s.side;
      el.innerHTML = `<div class="tree${side ? ' has-side' : ''}"><div class="tree-svg"><svg viewBox="0 0 ${W} ${H + 12}" style="max-width:${Math.round(W * 1.1)}px" role="img" aria-label="component tree">${svg}</svg></div>
        ${side ? `<div class="vbox tside"><div class="vh">${esc(side.title)}</div><div class="vrow col">${chips(side.items, prev && { items: prev.side?.items }, 'items')}</div></div>` : ''}</div>${noteHtml(s.note)}`;
    },
  };
}
