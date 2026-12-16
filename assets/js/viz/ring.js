// Consistent hashing ring: nodes and keys placed by hash; each key belongs to the next node clockwise.
// state: nodes: [{ id, label, a (degrees), tone? }], keys: [{ id, label, a }], moved: [keyIds], dead: [nodeIds], note
import { esc, noteHtml } from './util.js?v=__V__';

export function mount(el) {
  return {
    render(s) {
      const C = 160, R = 118, P = (a, r = R) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
      const dead = new Set(s.dead || []);
      const nodes = (s.nodes || []).filter((n) => !dead.has(n.id)).sort((a, b) => a.a - b.a);
      const owner = (a) => nodes.find((n) => n.a >= a) || nodes[0];
      const moved = new Set(s.moved || []);
      let g = `<circle cx="${C}" cy="${C}" r="${R}" class="rg"/>`;
      (s.keys || []).forEach((k) => {
        const o = owner(k.a);
        const [x, y] = P(k.a), [ox, oy] = P(o ? o.a : k.a);
        g += `<g class="rk2 t-${o?.tone || 'grey'}${moved.has(k.id) ? ' moved' : ''}"><path d="M${x},${y} A${R},${R} 0 0 1 ${ox},${oy}" class="arc"/><circle cx="${x}" cy="${y}" r="5"/><text x="${P(k.a, R - 20)[0]}" y="${P(k.a, R - 20)[1] + 4}" text-anchor="middle">${esc(k.label)}</text></g>`;
      });
      (s.nodes || []).forEach((n) => {
        const [x, y] = P(n.a), [lx, ly] = P(n.a, R + 26);
        g += `<g class="rn t-${n.tone || 'blue'}${dead.has(n.id) ? ' dead' : ''}"><rect x="${x - 11}" y="${y - 11}" width="22" height="22" rx="6"/><text x="${lx}" y="${ly + 4}" text-anchor="middle">${esc(n.label)}${dead.has(n.id) ? ' ✕' : ''}</text></g>`;
      });
      el.innerHTML = `<div class="ringw"><svg class="ring" viewBox="0 0 320 320" role="img" aria-label="hash ring">${g}</svg></div>${noteHtml(s.note)}`;
    },
  };
}
