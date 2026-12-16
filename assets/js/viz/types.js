// TypeScript types as shape cards: unions as envelopes, narrowing as cards lighting up, utility types as transforms.
// state: { groups: [{ id, label }], cards: [{ id, name, props: ['kind: "circle"', 'radius?: number'], tone?, in?, via?, dim?, tag? }],
//          hl: { cardId: ['prop'] }, bad: { cardId: ['prop'] }, value?: 'text', tsc?: [items], note }
import { esc, noteHtml, chips, item } from './util.js?v=__V__';

const pname = (p) => (String(p).match(/^(?:readonly\s+)?(\[?[\w$]+)/) || [])[1];

function card(c, s) {
  const hl = new Set((s.hl || {})[c.id] || []), bad = new Set((s.bad || {})[c.id] || []);
  const props = (c.props || []).map((p) => { const n = pname(p); return `<li class="${hl.has(n) ? 'hl' : ''}${bad.has(n) ? ' bad' : ''}">${esc(p)}</li>`; }).join('');
  const body = `<div class="tcard t-${c.tone || 'blue'}${c.dim ? ' dim' : ''}${(s.on || []).includes(c.id) ? ' on' : ''}">
    <div class="tname">${esc(c.name)}${c.tag ? ` <span class="vtag ${item(c.tag).tone === 'red' ? 'bad' : item(c.tag).tone === 'green' ? 'ok' : 'info'}">${esc(item(c.tag).t)}</span>` : ''}</div>
    ${props ? `<ul>${props}</ul>` : ''}${c.body ? `<div class="tbody">${c.body}</div>` : ''}</div>`;
  // a transform arrow and its result card wrap together
  return c.via ? `<div class="tunit"><div class="tvia"><span>${esc(c.via)}</span></div>${body}</div>` : body;
}

export function mount(el, cfg = {}, sc = {}) {
  return {
    render(s, prev) {
      const cards = s.cards || [];
      const groups = s.groups || [];
      const loose = cards.filter((c) => !c.in || !groups.some((g) => g.id === c.in));
      const order = [];
      // keep document order: a group renders where its first card appears
      const seen = new Set();
      cards.forEach((c) => {
        const g = groups.find((x) => x.id === c.in);
        if (g && !seen.has(g.id)) { seen.add(g.id); order.push({ g }); } else if (!g) order.push({ c });
      });
      const html = order.map(({ g, c }) => g
        ? `<div class="tgroup${(s.on || []).includes(g.id) ? ' on' : ''}"><div class="tglabel">${g.label}</div><div class="tgcards">${cards.filter((x) => x.in === g.id).map((x) => card(x, s)).join('<span class="tor">|</span>')}</div></div>`
        : card(c, s)).join('');
      el.innerHTML = `${s.value ? `<div class="tval"><span>your value</span> <code>${esc(s.value)}</code></div>` : ''}
        <div class="tboard">${html}</div>
        ${s.tsc?.length ? `<div class="tsc"><div class="vh">${esc(s.outLabel || sc.outLabel || cfg.outLabel || 'tsc')}</div><div class="vrow">${chips(s.tsc, prev, 'tsc')}</div></div>` : ''}
        ${noteHtml(s.note)}`;
      void loose;
    },
  };
}
