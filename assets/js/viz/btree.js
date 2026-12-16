// B-tree index + table heap pages. Watch a lookup descend the tree, or a sequential scan read every page.
// cfg:   { tree: { k: ['M'], c: [ { k: [...], c: [...] } | { k: ['Agra→p3'] } ] }, pages: [{ id, rows: [...] }] }
//        node ids are paths: 'r', 'r0', 'r01' …
// state: { path: [nodeIds], hit: { nodeId: keyIndex | [keyIndexes] }, pages: { pageId: 'read'|'scan'|'skip'|'hit' },
//          heapSkipped?: bool, label?: 'Index Scan' , cost?: 'text', note }
import { esc, noteHtml, item } from './util.js?v=__V__';

function layout(tree) {
  const levels = [];
  const walk = (n, id, d) => {
    (levels[d] ||= []).push({ n, id });
    (n.c || []).forEach((ch, i) => walk(ch, id + i, d + 1));
  };
  walk(tree, 'r', 0);
  const leaves = levels[levels.length - 1];
  const cellW = (k) => Math.max(42, ...k.map((x) => String(x).length * 6.6 + 12));
  const pos = {};
  // leaves spread evenly, parents centred over their children; the canvas grows to fit wide leaves
  const lw = leaves.map(({ n }) => n.k.reduce((s, k) => s + cellW([k]), 0));
  const sum = lw.reduce((a, b) => a + b, 0);
  const W = Math.max(640, sum + (leaves.length + 1) * 10 + 30);
  const gap = (W - 30 - sum) / (leaves.length + 1);
  let x = 30 + gap;
  leaves.forEach(({ id }, i) => { pos[id] = { x: x + lw[i] / 2, w: lw[i] }; x += lw[i] + gap; });
  for (let d = levels.length - 2; d >= 0; d--) levels[d].forEach(({ n, id }) => {
    const kids = (n.c || []).map((_, i) => pos[id + i]);
    const w = n.k.reduce((s, k) => s + cellW([k]), 0);
    pos[id] = { x: kids.length ? (kids[0].x + kids[kids.length - 1].x) / 2 : W / 2, w };
  });
  return { levels, pos, W, cellW, H: levels.length * 70 + 10 };
}

export function mount(el, cfg = {}) {
  const L = layout(cfg.tree);
  return {
    render(s) {
      const path = new Set(s.path || []);
      const hit = s.hit || {};
      const y = (d) => 12 + d * 70;
      let svg = '';
      L.levels.forEach((lvl, d) => lvl.forEach(({ n, id }) => (n.c || []).forEach((_, i) => {
        const a = L.pos[id], b = L.pos[id + i];
        const on = path.has(id) && path.has(id + i);
        svg += `<line x1="${a.x}" y1="${y(d) + 28}" x2="${b.x}" y2="${y(d + 1)}" class="be${on ? ' on' : ''}"/>`;
      })));
      L.levels.forEach((lvl, d) => lvl.forEach(({ n, id }) => {
        const p = L.pos[id];
        let x = p.x - p.w / 2;
        const leaf = !n.c;
        const hits = [].concat(hit[id] ?? []);
        svg += `<g class="bn${path.has(id) ? ' on' : ''}${leaf ? ' leaf' : ''}">`;
        n.k.forEach((k, i) => {
          const w = L.cellW([k]);
          svg += `<rect x="${x}" y="${y(d)}" width="${w}" height="28" rx="5" class="${hits.includes(i) ? 'hit' : ''}"/><text x="${x + w / 2}" y="${y(d) + 18}" text-anchor="middle">${esc(k)}</text>`;
          x += w;
        });
        svg += '</g>';
      }));
      const lvlNames = L.levels.map((_, d) => `<text x="4" y="${y(d) + 18}" class="lvl">${d === 0 ? 'root' : d === L.levels.length - 1 ? 'leaf' : 'inner'}</text>`).join('');
      const pg = s.pages || {};
      const lbl = s.label ? item(s.label) : null;
      el.innerHTML = `<div class="bt">
        <div class="bt-top"><span class="vh">B-tree index ${esc(cfg.indexName || '')}</span>${lbl ? `<span class="vtag ${lbl.tone === 'red' ? 'bad' : lbl.tone === 'green' ? 'ok' : 'info'}">${lbl.t}</span>` : ''}${s.cost ? `<span class="bt-cost">${s.cost}</span>` : ''}</div>
        <svg viewBox="0 0 ${L.W} ${L.H}" class="bt-svg" role="img" aria-label="B-tree">${lvlNames}${svg}</svg>
        <div class="vh bt-hh">Table heap · 8 kB pages ${s.heapSkipped ? '<span class="vtag ok">heap not touched</span>' : ''}</div>
        <div class="bt-pages${s.heapSkipped ? ' skipped' : ''}">${(cfg.pages || []).map((p) => `<div class="pg ${pg[p.id] || ''}"><b>${esc(p.id)}</b>${p.rows.map((r) => `<span>${esc(r)}</span>`).join('')}</div>`).join('')}</div>
        ${noteHtml(s.note)}</div>`;
    },
  };
}
