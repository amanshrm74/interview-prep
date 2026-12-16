// Redis keyspace: each key drawn as its data structure, next to the commands clients send.
// state: { cmds: [[client, 'COMMAND', reply?, tone?]], keys: [{ k, type, v, ttl?, hl?, tone?, gone? }],
//          thread?: 'text' (main-thread status), mem?: { v, t, policy? }, note }
// types: string (v) · list ([..]) · hash ([[f, v]]) · set ([..]) · zset ([[m, score]]) ·
//        stream ({ entries: [[id, text, state?]], groups: [{ name, last, pending: [ids], who? }] }) · channel ({ subs: [..], msg? })
import { esc, noteHtml, item, chips } from './util.js?v=__V__';

function val(k) {
  const v = k.v;
  switch (k.type) {
    case 'string': return `<div class="rs-str">${esc(v)}</div>`;
    case 'list': return `<div class="rs-list">${(v || []).map((x) => `<span>${esc(x)}</span>`).join('') || '<i class="vempty">empty</i>'}</div>`;
    case 'hash': return `<table class="rs-hash">${(v || []).map(([f, x]) => `<tr><td>${esc(f)}</td><td>${esc(x)}</td></tr>`).join('')}</table>`;
    case 'set': return `<div class="vrow">${(v || []).map((x) => `<span class="rs-m">${esc(x)}</span>`).join('')}</div>`;
    case 'zset': {
      const arr = [...(v || [])].sort((a, b) => b[1] - a[1]);
      const max = Math.max(1, ...arr.map((x) => x[1]));
      return `<div class="rs-z">${arr.map(([m, sc], i) => `<div><b>${i + 1}</b><span>${esc(m)}</span><i style="width:${(sc / max) * 100}%"></i><em>${sc}</em></div>`).join('')}</div>`;
    }
    case 'stream': return `<div class="rs-stream">${(v.entries || []).map(([id, t, st]) => `<div class="e ${st || ''}"><b>${esc(id)}</b><span>${esc(t)}</span>${st === 'pending' ? '<em>pending</em>' : st === 'acked' ? '<em>acked</em>' : st === 'claimed' ? '<em>claimed</em>' : ''}</div>`).join('')}</div>
      ${(v.groups || []).map((g) => `<div class="rs-g">group <b>${esc(g.name)}</b> · last-delivered <code>${esc(g.last)}</code>${g.pending?.length ? ` · PEL: ${g.pending.map((p) => `<code>${esc(p)}</code>`).join(' ')}` : ''}${g.who ? ` · ${g.who}` : ''}</div>`).join('')}`;
    case 'channel': return `<div class="rs-ch">${v.msg ? `<div class="msg">📣 ${esc(v.msg)}</div>` : ''}<div class="vrow">${(v.subs || []).map((x) => { const it = item(x); return `<span class="vchip t-${it.tone}">${esc(it.t)}</span>`; }).join('') || '<i class="vempty">no subscribers</i>'}</div></div>`;
    default: return esc(JSON.stringify(v));
  }
}

export function mount(el) {
  return {
    render(s, prev) {
      const cmds = s.cmds || [];
      const pl = prev ? (prev.cmds || []).length : cmds.length;
      const term = cmds.map(([c, cmd, rep, tone], i) => `<div class="rc${i >= pl ? ' new' : ''}${tone ? ` t-${tone}` : ''}"><span class="who">${esc(c)}&gt;</span> <code>${esc(cmd)}</code>${rep != null ? `<div class="rep">→ ${esc(rep)}</div>` : ''}</div>`).join('');
      const pk = new Map(((prev && prev.keys) || []).map((k) => [k.k, JSON.stringify(k)]));
      const keys = (s.keys || []).map((k) => {
        const changed = prev && pk.get(k.k) !== JSON.stringify(k);
        return `<div class="vbox rk ty-${k.type} t-${k.tone || 'red'}${k.hl ? ' on' : ''}${k.gone ? ' gone' : ''}${changed ? ' chg' : ''}">
          <div class="vh"><code class="kn">${esc(k.k)}</code><span class="ty">${k.type}</span>${k.ttl ? `<span class="ttl">⏱ ${esc(k.ttl)}</span>` : ''}${k.gone ? `<span class="vtag bad">${esc(k.gone === true ? 'evicted' : k.gone)}</span>` : ''}</div>${val(k)}</div>`;
      }).join('');
      const m = s.mem;
      el.innerHTML = `<div class="rd">
        <div class="vbox rterm"><div class="vh">clients → Redis ${s.thread ? `<span class="vtag ${item(s.thread).tone === 'red' ? 'bad' : 'info'}">${esc(item(s.thread).t)}</span>` : ''}</div>${term || '<span class="vempty">—</span>'}</div>
        <div class="rkeys">${keys || '<span class="vempty">empty keyspace</span>'}
          ${m ? `<div class="pmem rmem"><span>memory${m.policy ? ` · <code>${esc(m.policy)}</code>` : ''}</span><div class="vgauge" style="--c:var(--${m.v >= 1 ? 'red' : m.v > 0.8 ? 'amber' : 'green'})"><i style="width:${Math.min(1, m.v) * 100}%"></i></div><b>${esc(m.t)}</b></div>` : ''}</div>
      </div>${noteHtml(s.note)}`;
      const t = el.querySelector('.rterm');
      if (t) t.scrollTop = t.scrollHeight;
    },
  };
}
