// Embedding space in 2D: similar meanings sit close together; a query finds its nearest neighbours.
// cfg/state: points: [{ id, label, x, y, tone? }]  (x, y in -1..1)
// state: query?: { label, x, y }, near: [ids], hl: [ids], dim: [ids], groups: [{ label, x, y, r, tone }], note
import { esc, noteHtml } from './util.js?v=__V__';

export function mount(el, cfg = {}) {
  return {
    render(s) {
      const pts = s.points || cfg.points || [];
      const W = 600, H = 330, X = (x) => 30 + ((x + 1) / 2) * (W - 60), Y = (y) => 20 + ((1 - y) / 2) * (H - 40);
      const near = new Set(s.near || []), hl = new Set(s.hl || []), dim = new Set(s.dim || []);
      const q = s.query;
      let g = (s.groups || []).map((c) => `<ellipse cx="${X(c.x)}" cy="${Y(c.y)}" rx="${c.r * (W - 60) / 2}" ry="${c.r * (H - 40) / 2.2}" class="vg t-${c.tone || 'grey'}"/><text x="${X(c.x)}" y="${Y(c.y) - c.r * (H - 40) / 2.2 - 5}" text-anchor="middle" class="vgl t-${c.tone || 'grey'}">${esc(c.label)}</text>`).join('');
      if (q) pts.filter((p) => near.has(p.id)).forEach((p) => { g += `<line x1="${X(q.x)}" y1="${Y(q.y)}" x2="${X(p.x)}" y2="${Y(p.y)}" class="vln"/>`; });
      g += pts.map((p) => `<g class="vp t-${p.tone || 'blue'}${near.has(p.id) ? ' near' : ''}${hl.has(p.id) ? ' hl' : ''}${dim.has(p.id) ? ' dim' : ''}"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${near.has(p.id) ? 7 : 5}"/><text x="${X(p.x) + 9}" y="${Y(p.y) + 4}">${esc(p.label)}</text></g>`).join('');
      if (q) g += `<g class="vq"><circle cx="${X(q.x)}" cy="${Y(q.y)}" r="8"/><text x="${X(q.x)}" y="${Y(q.y) - 13}" text-anchor="middle">${esc(q.label)}</text></g>`;
      el.innerHTML = `<svg class="vspace" viewBox="0 0 ${W} ${H}" role="img" aria-label="embedding space"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" class="vbg"/>${g}</svg>${noteHtml(s.note)}`;
    },
  };
}
