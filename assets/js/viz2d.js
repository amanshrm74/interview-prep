// Lightweight animated SVG diagrams: concept visuals + service connection hub.
// Animations use SMIL (animateMotion) so dozens can run on a phone without a JS frame loop.
const ICON = (n) => new URL(`../icons/${n}.svg`, import.meta.url).href;
export const KIND = { req: '#4da3ff', res: '#3ddc84', data: '#ffb347', event: '#ff5fa2', msg: '#c77dff', fail: '#ff4d4d', log: '#9aa4b2' };
const TONE = {
  blue: ['#16274d', '#4da3ff'], green: ['#12352a', '#3ddc84'], red: ['#3f171b', '#ff6b6b'], amber: ['#3d2e17', '#ffb347'],
  purple: ['#2d1d47', '#c77dff'], pink: ['#3e1734', '#ff5fa2'], grey: ['#1f2638', '#9aa4b2'],
};
const U = 62;
const ICO = 40;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let uid = 0;

function textW(s, size) { return [...String(s)].length * size * 0.58; }

function nodeGeom(n) {
  const [id, icon, label, x, y, o = {}] = n;
  const cx = x * U, cy = y * U;
  if (icon) return { id, icon, label, cx, cy, hw: ICO / 2 + 3, hh: ICO / 2 + 3, o };
  const lines = String(label).split('\n');
  const w = o.w ? o.w * U : Math.max(...lines.map((l) => textW(l, 12))) + 22;
  const h = 18 + lines.length * 15;
  return { id, icon: null, label, lines, cx, cy, hw: w / 2, hh: h / 2, o };
}

function trim(a, b) {
  // point on a's rectangle boundary in direction of b
  const dx = b.cx - a.cx, dy = b.cy - a.cy;
  const t = Math.min(dx ? a.hw / Math.abs(dx) : Infinity, dy ? a.hh / Math.abs(dy) : Infinity, 1);
  return [a.cx + dx * t, a.cy + dy * t];
}

function edgePath(A, B, curve = 0) {
  const [x1, y1] = trim(A, B), [x2, y2] = trim(B, A);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const cx = mx + nx * curve * U, cy = my + ny * curve * U;
  const d = curve ? `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`
    : `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`;
  const rev = curve ? `M${x2.toFixed(1)},${y2.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`
    : `M${x2.toFixed(1)},${y2.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)}`;
  // midpoint of quadratic at t=.5
  const lx = curve ? 0.25 * x1 + 0.5 * cx + 0.25 * x2 : mx;
  const ly = curve ? 0.25 * y1 + 0.5 * cy + 0.25 * y2 : my;
  return { d, rev, lx, ly };
}

function dot(path, color, start, travel, cycle, fail) {
  cycle = Math.max(cycle, start + travel + 0.3);
  const a = (start / cycle).toFixed(3), b = ((start + travel) / cycle).toFixed(3);
  const stop = fail ? 0.5 : 1;
  const kp = `0;0;${stop};${stop}`;
  const kt = `0;${a};${b};1`;
  const op = fail ? `0;1;1;0` : `0;1;1;0`;
  const okt = fail ? `0;${a};${b};1` : `0;${a};${b};${Math.min(1, +b + 0.02).toFixed(3)}`;
  return `<circle r="5" fill="${color}" opacity="0"><animateMotion dur="${cycle}s" repeatCount="indefinite" path="${path}" keyPoints="${kp}" keyTimes="${kt}" calcMode="linear"/>`
    + `<animate attributeName="opacity" dur="${cycle}s" repeatCount="indefinite" values="${op}" keyTimes="${okt}" calcMode="linear"/></circle>`
    + `<circle r="10" fill="${color}" opacity="0"><animateMotion dur="${cycle}s" repeatCount="indefinite" path="${path}" keyPoints="${kp}" keyTimes="${kt}" calcMode="linear"/>`
    + `<animate attributeName="opacity" dur="${cycle}s" repeatCount="indefinite" values="0;.25;.25;0" keyTimes="${okt}" calcMode="linear"/></circle>`;
}

function nodeSvg(g) {
  const lab = g.label ? String(g.label).split('\n') : [];
  if (g.icon) {
    const big = g.o.big ? 1.25 : 1;
    const s = ICO * big;
    const tone = g.o.tone && TONE[g.o.tone];
    return `<g>${tone ? `<rect x="${g.cx - s / 2 - 5}" y="${g.cy - s / 2 - 5}" width="${s + 10}" height="${s + 10}" rx="10" fill="none" stroke="${tone[1]}" stroke-width="2"/>` : ''}`
      + `<rect x="${g.cx - s / 2}" y="${g.cy - s / 2}" width="${s}" height="${s}" rx="8" fill="#fff"/>`
      + `<image href="${ICON(g.icon)}" x="${g.cx - s / 2 + (g.icon.startsWith('r-') ? 5 : 0)}" y="${g.cy - s / 2 + (g.icon.startsWith('r-') ? 5 : 0)}" width="${g.icon.startsWith('r-') ? s - 10 : s}" height="${g.icon.startsWith('r-') ? s - 10 : s}"/>`
      + lab.map((l, i) => `<text x="${g.cx}" y="${g.cy + s / 2 + 15 + i * 13}" class="vl">${esc(l)}</text>`).join('') + '</g>';
  }
  const [bg, fg] = TONE[g.o.tone || 'grey'];
  const x = g.cx - g.hw, y = g.cy - g.hh;
  return `<g><rect x="${x}" y="${y}" width="${g.hw * 2}" height="${g.hh * 2}" rx="8" fill="${bg}" stroke="${fg}" stroke-width="1.4"${g.o.dash ? ' stroke-dasharray="5 4"' : ''}/>`
    + g.lines.map((l, i) => `<text x="${g.cx}" y="${y + 22 + i * 15}" class="vb" fill="${fg === '#9aa4b2' ? '#dfe6ff' : fg}">${esc(l)}</text>`).join('') + '</g>';
}

export function renderViz(spec) {
  const id = ++uid;
  const nodes = spec.nodes.map(nodeGeom);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges = (spec.edges || []).map(([from, to, kind = 'req', label, o = {}]) => ({ A: byId[from], B: byId[to], kind, label, o }));
  edges.forEach((e) => { if (!e.A || !e.B) throw new Error(`viz edge ${e.A?.id}->${e.B?.id}`); });

  // extents
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  nodes.forEach((n) => {
    const labH = n.icon && n.label ? String(n.label).split('\n').length * 13 + 8 : 0;
    const labW = n.icon && n.label ? Math.max(...String(n.label).split('\n').map((l) => textW(l, 11))) / 2 : 0;
    x0 = Math.min(x0, n.cx - Math.max(n.hw, labW)); x1 = Math.max(x1, n.cx + Math.max(n.hw, labW));
    y0 = Math.min(y0, n.cy - n.hh); y1 = Math.max(y1, n.cy + n.hh + labH);
  });
  (spec.notes || []).forEach(([x, y, t]) => {
    const w = textW(t, 11) / 2;
    x0 = Math.min(x0, x * U - w); x1 = Math.max(x1, x * U + w); y0 = Math.min(y0, y * U - 12); y1 = Math.max(y1, y * U + 6);
  });
  const pad = 14;
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;

  const travel = spec.travel || 1.2, step = spec.step || 0.9;
  const cycle = spec.seq ? edges.length * step + travel + 1 : travel + 1.2;
  let defs = '', lines = '', dots = '', labels = '';
  const used = new Set();
  edges.forEach((e, i) => {
    const color = KIND[e.kind] || KIND.req;
    const mk = `a${id}${e.kind}`;
    if (!used.has(mk)) {
      used.add(mk);
      defs += `<marker id="${mk}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="${color}"/></marker>`;
    }
    const p = edgePath(e.A, e.B, e.o.curve || 0);
    const both = e.o.both;
    lines += `<path d="${p.d}" fill="none" stroke="${color}" stroke-opacity=".55" stroke-width="2"${e.o.dash || e.kind === 'fail' ? ' stroke-dasharray="6 5"' : ''} marker-end="url(#${mk})"${both ? ` marker-start="url(#${mk})"` : ''}/>`;
    const start = spec.seq ? i * step : (i % 4) * 0.25;
    dots += dot(p.d, color, start, travel, cycle, e.kind === 'fail');
    if (both) dots += dot(p.rev, color, start + travel * 0.5, travel, cycle + travel * 0.5, false);
    if (e.kind === 'fail') {
      const [fx, fy] = [p.lx, p.ly];
      labels += `<text x="${fx}" y="${fy + 5}" class="vx">✕</text>`;
    }
    if (e.label) {
      const w = textW(e.label, 10.5) + 10;
      const ly = p.ly - (e.kind === 'fail' ? 14 : 0) + (e.o.ly || 0) * U;
      labels += `<rect x="${p.lx - w / 2}" y="${ly - 9}" width="${w}" height="16" rx="4" fill="#0b1020" stroke="${color}" stroke-opacity=".6"/>`
        + `<text x="${p.lx}" y="${ly + 3}" class="ve" fill="${color}">${esc(e.label)}</text>`;
    }
  });
  const notes = (spec.notes || []).map(([x, y, t, tone]) =>
    `<text x="${x * U}" y="${y * U}" class="vn" fill="${tone ? TONE[tone][1] : '#8d99c2'}">${esc(t)}</text>`).join('');
  const groups = (spec.groups || []).map(([gx0, gy0, gx1, gy1, label, tone = 'grey']) => {
    const c = TONE[tone][1];
    return `<rect x="${gx0 * U}" y="${gy0 * U}" width="${(gx1 - gx0) * U}" height="${(gy1 - gy0) * U}" rx="10" fill="${c}" fill-opacity=".07" stroke="${c}" stroke-opacity=".6" stroke-dasharray="6 5"/>`
      + `<text x="${gx0 * U + 8}" y="${gy0 * U + 15}" class="vg" fill="${c}">${esc(label)}</text>`;
  }).join('');
  (spec.groups || []).forEach(([gx0, gy0, gx1, gy1]) => {
    x0 = Math.min(x0, gx0 * U - 6); y0 = Math.min(y0, gy0 * U - 6); x1 = Math.max(x1, gx1 * U + 6); y1 = Math.max(y1, gy1 * U + 6);
  });

  return `<svg class="viz" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="img" aria-label="diagram"><defs>${defs}</defs>`
    + groups + lines + nodes.map(nodeSvg).join('') + dots + labels + notes + '</svg>';
}

// ---------- connection hub ----------
const DIR = {
  in: { c: '#4da3ff', t: '← sends to it' },
  out: { c: '#ffb347', t: '→ it calls / sends to' },
  both: { c: '#c77dff', t: '⇄ both ways' },
};
export { DIR };

export function renderHub(container, center, items, onSelect) {
  const N = items.length;
  const R = N > 8 ? 168 : 150;
  const C = { cx: 0, cy: 0, hw: 36, hh: 36 };
  let svg = '', dots = '', sats = '';
  const geo = items.map((it, i) => {
    const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
    return { cx: Math.cos(ang) * R, cy: Math.sin(ang) * R, hw: 23, hh: 23, it, i };
  });
  geo.forEach((g) => {
    const d = DIR[g.it.dir];
    const p = edgePath(C, g, 0);
    const cyc = 2.4;
    svg += `<path class="hub-edge" data-i="${g.i}" d="${p.d}" stroke="${d.c}" stroke-width="2.2" stroke-opacity=".5" fill="none"/>`;
    const inner = [];
    if (g.it.dir !== 'in') inner.push(dot(p.d, d.c, (g.i % 5) * 0.35, 1.2, cyc, false));
    if (g.it.dir !== 'out') inner.push(dot(p.rev, d.c, (g.i % 5) * 0.35 + (g.it.dir === 'both' ? 1.1 : 0), 1.2, cyc + (g.it.dir === 'both' ? 1.1 : 0), false));
    dots += `<g class="hub-dots" data-i="${g.i}">${inner.join('')}</g>`;
    const words = g.it.name.split(' ');
    const l1 = [], l2 = [];
    words.forEach((w) => ((l1.join(' ') + ' ' + w).trim().length <= 13 && !l2.length ? l1 : l2).push(w));
    const below = g.cy >= -10;
    const ty = below ? g.cy + 37 : g.cy - 31 - (l2.length ? 13 : 0);
    const r = g.it.icon.startsWith('r-');
    sats += `<g class="hub-sat" data-i="${g.i}" tabindex="0" role="button" aria-label="${esc(g.it.name)}">`
      + `<circle cx="${g.cx}" cy="${g.cy}" r="31" class="hub-ring" stroke="${DIR[g.it.dir].c}"/>`
      + `<rect x="${g.cx - 21}" y="${g.cy - 21}" width="42" height="42" rx="8" fill="#fff"/>`
      + `<image href="${ICON(g.it.icon)}" x="${g.cx - (r ? 16 : 21)}" y="${g.cy - (r ? 16 : 21)}" width="${r ? 32 : 42}" height="${r ? 32 : 42}"/>`
      + `<text x="${g.cx}" y="${ty}" class="vl">${esc(l1.join(' '))}</text>`
      + (l2.length ? `<text x="${g.cx}" y="${ty + 13}" class="vl">${esc(l2.join(' '))}</text>` : '')
      + '</g>';
  });
  const cr = center.icon.startsWith('r-');
  const ctr = `<circle cx="0" cy="0" r="50" fill="#141c38" stroke="#2f6fed" stroke-width="2"/>`
    + `<rect x="-30" y="-30" width="60" height="60" rx="10" fill="#fff"/><image href="${ICON(center.icon)}" x="${cr ? -24 : -30}" y="${cr ? -24 : -30}" width="${cr ? 48 : 60}" height="${cr ? 48 : 60}"/>`;
  const ext = R + 72;
  container.innerHTML = `<svg class="hub" viewBox="${-ext} ${-ext + 8} ${ext * 2} ${ext * 2 - 4}">${svg}${dots}${ctr}${sats}</svg>`;

  const root = container.querySelector('svg');
  let active = -1, auto = true, timer;
  const select = (i, user) => {
    if (user) { auto = false; clearInterval(timer); }
    active = i;
    root.classList.toggle('has-active', i >= 0);
    root.querySelectorAll('[data-i]').forEach((el) => el.classList.toggle('on', +el.dataset.i === i));
    onSelect(i);
  };
  root.querySelectorAll('.hub-sat').forEach((el) => {
    el.addEventListener('click', () => select(+el.dataset.i === active && !auto ? -1 : +el.dataset.i, true));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(+el.dataset.i, true); } });
  });
  // auto-tour until the user taps something
  let k = 0;
  select(0, false);
  timer = setInterval(() => { if (!auto) return; k = (k + 1) % N; select(k, false); }, 4200);
  return { select: (i) => select(i, true), stop: () => clearInterval(timer) };
}
