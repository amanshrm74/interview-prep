// 2D architecture flow: services as icons or boxes, packets travelling between them.
// Reads the lesson's `scene` format: { nodes: [{ id, icon | text, label?, tone?, w?, pos: [x, z], mpos?, size? }],
//   zones: [{ label, rect: [x1, z1, x2, z2], mrect?, color }], links: [[a, b, { bend?, dashed? }]],
//   scenarios: [{ name, steps: [{ text, flows: [{ from, to, kind?, label?, at?, count?, gap?, dur?, bend? }], focus, badges }] }] }
// Phones get a portrait layout (mpos if given, otherwise x/z swapped).
import { esc } from './util.js?v=__V__';

const ICON = (n) => new URL(`../../icons/${n}.svg`, import.meta.url).href;
const KIND = { req: '#4da3ff', res: '#3ddc84', data: '#ffb347', event: '#ff5fa2', msg: '#c77dff', fail: '#ff5a5a', log: '#9aa4b2' };
const TONE = { blue: '#4da3ff', green: '#3ddc84', red: '#ff6b6b', amber: '#ffb347', purple: '#c77dff', pink: '#ff5fa2', grey: '#9aa4b2' };
const U = 54;

function geom(scene, portrait) {
  const map = (x, z) => (portrait ? [z, x * 1.1] : [x, z]);
  const nodes = {};
  for (const n of scene.nodes) {
    const [x, y] = portrait && n.mpos ? n.mpos : map(n.pos[0], n.pos[1]);
    const s = n.size || 1;
    let w, h;
    if (n.text) {
      const lines = String(n.text).split('\n');
      w = Math.max((n.w || 1) * 62, ...lines.map((l) => l.length * 6.6 + 18)) * Math.min(s, 1.1);
      h = 14 + lines.length * 14;
      nodes[n.id] = { n, x: x * U, y: y * U, w, h, lines, hw: w / 2, hh: h / 2 + (n.label ? 8 : 0) };
    } else {
      w = h = 40 * Math.min(Math.max(s, 0.85), 1.2);
      nodes[n.id] = { n, x: x * U, y: y * U, w, h, hw: w / 2 + 2, hh: h / 2 + 2 };
    }
  }
  const zones = (scene.zones || []).map((z) => {
    const r = portrait && z.mrect ? z.mrect : (() => { const [a, b] = map(z.rect[0], z.rect[1]); const [c, d] = map(z.rect[2], z.rect[3]); return [a, b, c, d]; })();
    return { z, x1: Math.min(r[0], r[2]) * U, y1: Math.min(r[1], r[3]) * U, x2: Math.max(r[0], r[2]) * U, y2: Math.max(r[1], r[3]) * U };
  });
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const g of Object.values(nodes)) {
    const lw = g.n.label ? String(g.n.label).length * 3.4 : 0;
    minX = Math.min(minX, g.x - Math.max(g.w / 2, lw)); maxX = Math.max(maxX, g.x + Math.max(g.w / 2, lw));
    minY = Math.min(minY, g.y - g.h / 2 - 22); maxY = Math.max(maxY, g.y + g.h / 2 + (g.n.label ? 20 : 6));
  }
  for (const z of zones) { minX = Math.min(minX, z.x1); minY = Math.min(minY, z.y1 - 4); maxX = Math.max(maxX, z.x2); maxY = Math.max(maxY, z.y2); }
  const pad = 12;
  return { nodes, zones, vb: [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad] };
}

function edge(a, b, bend = 0) {
  const clip = (p, q) => { // point on p's box towards q
    const dx = q.x - p.x, dy = q.y - p.y;
    const t = Math.min(dx ? p.hw / Math.abs(dx) : Infinity, dy ? p.hh / Math.abs(dy) : Infinity, 1);
    return [p.x + dx * t, p.y + dy * t];
  };
  const [x1, y1] = clip(a, b), [x2, y2] = clip(b, a);
  if (!bend) return `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * bend * U * 0.55, cy = (y1 + y2) / 2 + ((x2 - x1) / len) * bend * U * 0.55;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

function packets(G, flows = []) {
  const items = [];
  let end = 0;
  flows.forEach((f) => {
    const a = G.nodes[f.from], b = G.nodes[f.to];
    if (!a || !b) return;
    const n = f.count || 1, gap = f.gap ?? 0.3, dur = f.dur || 1.1, at = f.at || 0;
    for (let i = 0; i < n; i++) items.push({ f, d: edge(a, b, f.bend || 0), start: at + i * gap, dur, label: i === 0 ? f.label : null });
    end = Math.max(end, at + (n - 1) * gap + dur);
  });
  const cycle = end + 1.6;
  return items.map(({ f, d, start, dur, label }) => {
    const c = KIND[f.kind] || KIND.req, fail = f.kind === 'fail';
    const a = (start / cycle).toFixed(3), b = (Math.min(start + dur, cycle) / cycle).toFixed(3), hold = Math.min(1, (start + dur + 0.9) / cycle).toFixed(3);
    const stop = fail ? 0.55 : 1;
    const motion = `<animateMotion dur="${cycle}s" repeatCount="indefinite" path="${d}" keyPoints="0;0;${stop};${stop};${stop}" keyTimes="0;${a};${b};${hold};1" calcMode="linear"/>`;
    const fade = `<animate attributeName="opacity" dur="${cycle}s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;${a};${(+a + 0.001).toFixed(3)};${b};${hold};1" calcMode="discrete"/>`;
    const lbl = label ? `<g transform="translate(0,-14)"><rect x="${-label.length * 3.3 - 5}" y="-9" width="${label.length * 6.6 + 10}" height="17" rx="5" fill="${c}"/><text text-anchor="middle" y="3.5" class="pk-l${fail ? ' w' : ''}">${esc(label)}</text></g>` : '';
    return `<path d="${d}" class="ar-trail" stroke="${c}"/><g opacity="0">${motion}${fade}<circle r="6" fill="${c}" class="pk"/>${fail ? '<text class="pk-x" y="4" text-anchor="middle">✕</text>' : ''}${lbl}</g>`;
  }).join('');
}

export function mount(el, cfg = {}) {
  const scene = cfg.scene;
  let last = null, portrait = null, G = null;
  const draw = () => {
    if (!last) return;
    const p = el.clientWidth < 560;
    if (p !== portrait) { portrait = p; G = geom(scene, p); }
    const s = last.step;
    const focus = new Set(s.focus || []);
    const badges = s.badges || {};
    const zones = G.zones.map(({ z, x1, y1, x2, y2 }) => `<g class="ar-zone"><rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="12" stroke="${z.color || '#3a4a80'}" fill="${z.color || '#3a4a80'}"/><text x="${x1 + 8}" y="${y1 + 14}" fill="${z.color || '#8d99c2'}">${esc(z.label)}</text></g>`).join('');
    const links = (scene.links || []).map(([a, b, o = {}]) => (G.nodes[a] && G.nodes[b] ? `<path d="${edge(G.nodes[a], G.nodes[b], o.bend || 0)}" class="ar-link${o.dashed ? ' dash' : ''}"/>` : '')).join('');
    const nodes = Object.values(G.nodes).map((g) => {
      const n = g.n, dim = focus.size && !focus.has(n.id), on = focus.has(n.id);
      const b = badges[n.id];
      const bad = b && String(b)[0] === '!';
      const bt = b ? String(b).replace(/^!/, '') : '';
      const badge = b ? `<g transform="translate(${g.x},${g.y - g.h / 2 - 12})" class="ar-badge${bad ? ' bad' : ''}"><rect x="${-bt.length * 3.3 - 6}" y="-9" width="${bt.length * 6.6 + 12}" height="18" rx="6"/><text text-anchor="middle" y="4">${esc(bt)}</text></g>` : '';
      const label = n.label ? `<text x="${g.x}" y="${g.y + g.h / 2 + 14}" text-anchor="middle" class="ar-lab">${esc(n.label)}</text>` : '';
      const body = n.text
        ? `<rect x="${g.x - g.w / 2}" y="${g.y - g.h / 2}" width="${g.w}" height="${g.h}" rx="9" class="ar-box" stroke="${TONE[n.tone] || TONE.grey}" fill="${TONE[n.tone] || TONE.grey}"/>${g.lines.map((l, i) => `<text x="${g.x}" y="${g.y - g.h / 2 + 18 + i * 14}" text-anchor="middle" class="ar-txt">${esc(l)}</text>`).join('')}`
        : `<rect x="${g.x - g.w / 2 - 3}" y="${g.y - g.h / 2 - 3}" width="${g.w + 6}" height="${g.h + 6}" rx="10" class="ar-ic"/><image href="${ICON(n.icon)}" x="${g.x - g.w / 2}" y="${g.y - g.h / 2}" width="${g.w}" height="${g.h}"/>`;
      return `<g class="ar-n${dim ? ' dim' : ''}${on ? ' on' : ''}">${body}${label}${badge}</g>`;
    }).join('');
    const [x, y, w, h] = G.vb;
    el.innerHTML = `<svg class="arch${portrait ? ' portrait' : ''}" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="architecture flow">${zones}${links}${nodes}<g>${packets(G, s.flows)}</g></svg>`;
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(el);
  return {
    render(_s, _p, step) { last = { step }; draw(); },
    destroy() { ro.disconnect(); },
  };
}

// a scene from a lesson file becomes a visual definition for the stepper
export const fromScene = (scene) => ({ engine: 'arch', cfg: { scene }, scenarios: scene.scenarios.map((s) => ({ name: s.name, steps: s.steps })) });
