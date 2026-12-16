// Node.js event-loop simulator: call stack, microtask queues, loop phases, libuv thread pool, OS, console.
// state: { stack, tick, micro, timers, poll, check, close, pool:[item|null], poolQ, os, out, clients, phase, blocked, lag, note }
import { chips, chip, noteHtml, prevKeys, keyOf } from './util.js?v=__V__';

const PHASES = [['timers', 'timers', 'setTimeout'], ['pending', 'pending', 'deferred I/O errs'], ['poll', 'poll', 'I/O callbacks'], ['check', 'check', 'setImmediate'], ['close', 'close', "'close' events"]];

function ring() {
  const R = 74, cx = 100, cy = 100;
  const seg = PHASES.map(([id, label, sub], i) => {
    const a = (i / PHASES.length) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    return `<g class="ph" data-p="${id}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><rect x="-34" y="-15" width="68" height="30" rx="9"/>
      <text y="-1" text-anchor="middle">${label}</text><text class="sub" y="10" text-anchor="middle">${sub}</text></g>`;
  }).join('');
  return `<svg class="vl-ring" viewBox="0 0 200 200" role="img" aria-label="event loop phases">
    <circle cx="100" cy="100" r="74" class="track"/>
    <g class="ptr"><path d="M100 26 l6 -8 h-12z"/></g>
    <g class="mid"><circle cx="100" cy="100" r="34"/><text x="100" y="94" text-anchor="middle">microtasks</text><text x="100" y="106" text-anchor="middle" class="sub">drained after</text><text x="100" y="116" text-anchor="middle" class="sub">every callback</text></g>
    ${seg}<text class="blk" x="100" y="196" text-anchor="middle"></text></svg>`;
}

export function mount(el, cfg = {}) {
  const pool = cfg.pool ?? 4;
  el.innerHTML = `<div class="vl">
    <div class="vbox vl-stack"><div class="vh">Call stack <span class="vm-js">· 1 JS thread</span></div><div class="vl-st"></div></div>
    <div class="vl-ringbox">${ring()}</div>
    <div class="vl-q">
      <div class="vbox q-tick"><div class="vh">process.nextTick</div><div class="vrow"></div></div>
      <div class="vbox q-micro"><div class="vh">Promise microtasks</div><div class="vrow"></div></div>
      <div class="vbox q-timers"><div class="vh">Timers queue</div><div class="vrow"></div></div>
      <div class="vbox q-poll"><div class="vh">Poll · I/O ready</div><div class="vrow"></div></div>
      <div class="vbox q-check"><div class="vh">Check · setImmediate</div><div class="vrow"></div></div>
    </div>
    <div class="vbox vl-pool"><div class="vh">libuv thread pool · ${pool} threads <span class="pq"></span></div><div class="vl-slots"></div></div>
    <div class="vbox vl-os"><div class="vh">OS kernel · epoll / kqueue</div><div class="vrow"></div></div>
    <div class="vbox vl-cl"><div class="vh">Other requests waiting</div><div class="vrow"></div></div>
    <div class="vbox vl-out"><div class="vh">Console / response</div><div class="vrow mono"></div></div>
    <div class="vl-note"></div></div>`;
  const $ = (s) => el.querySelector(s);
  const svg = $('.vl-ring');
  let angle = 0;

  return {
    render(s, prev) {
      // call stack grows bottom-up
      const st = s.stack || [];
      const old = prevKeys(prev, 'stack');
      $('.vl-st').innerHTML = st.length ? [...st].reverse().map((x) => chip(x, prev && !old.has(keyOf(x)))).join('') : '<span class="vempty">empty → loop can run</span>';
      $('.vl-stack').classList.toggle('bad', !!s.blocked);
      for (const k of ['tick', 'micro', 'timers', 'poll', 'check']) {
        const box = $(`.q-${k}`), list = s[k] || [];
        box.querySelector('.vrow').innerHTML = list.length ? chips(list, prev, k) : '<span class="vempty">—</span>';
        box.classList.toggle('on', (k === 'tick' || k === 'micro') ? s.phase === 'micro' && list.length > 0 : s.phase === k);
        box.classList.toggle('dim', !list.length && s.phase !== k);
      }
      // ring pointer + phase highlight
      const i = PHASES.findIndex(([id]) => id === s.phase);
      // the pointer always moves clockwise, like the real loop
      if (i >= 0) { const target = (i / PHASES.length) * 360; angle += (((target - angle) % 360) + 360) % 360; }
      svg.querySelector('.ptr').style.transform = `rotate(${angle}deg)`;
      svg.querySelector('.ptr').style.opacity = i >= 0 ? 1 : 0;
      svg.querySelectorAll('.ph').forEach((g) => g.classList.toggle('on', g.dataset.p === s.phase));
      svg.querySelector('.mid').classList.toggle('on', s.phase === 'micro');
      svg.classList.toggle('blocked', !!s.blocked);
      svg.querySelector('.blk').textContent = s.blocked ? `⛔ ${s.blocked}` : s.lag ? `loop lag ${s.lag}` : '';
      // thread pool slots
      const n = cfg.pool ?? 4, slots = s.pool || [];
      const pOld = prevKeys(prev, 'pool');
      $('.vl-slots').innerHTML = Array.from({ length: n }, (_, k) => `<div class="slot${slots[k] ? ' busy' : ''}"><span>T${k + 1}</span>${slots[k] ? chip(slots[k], prev && !pOld.has(keyOf(slots[k]))) : '<span class="vempty">idle</span>'}</div>`).join('');
      const q = s.poolQ || [];
      $('.vl-pool .pq').innerHTML = q.length ? `· waiting: ${chips(q, prev, 'poolQ')}` : '';
      $('.vl-pool').classList.toggle('bad', q.length > 0);
      $('.vl-pool').classList.toggle('dim', !slots.some(Boolean) && !q.length && !cfg.showPool);
      $('.vl-os .vrow').innerHTML = (s.os || []).length ? chips(s.os, prev, 'os') : '<span class="vempty">no sockets in flight</span>';
      $('.vl-os').classList.toggle('dim', !(s.os || []).length);
      const cl = s.clients || [];
      $('.vl-cl .vrow').innerHTML = cl.length ? chips(cl, prev, 'clients') : '<span class="vempty">none</span>';
      $('.vl-cl').classList.toggle('bad', !!s.blocked && cl.length > 0);
      $('.vl-cl').classList.toggle('dim', !cl.length);
      $('.vl-out .vrow').innerHTML = (s.out || []).length ? chips(s.out, prev, 'out') : '<span class="vempty">—</span>';
      $('.vl-note').innerHTML = noteHtml(s.note);
    },
  };
}
