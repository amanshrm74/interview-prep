import { topics, getTopic } from '../../data/topics.js';

const ICON = (n) => `assets/icons/${n}.svg`;
const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// progress is stored per browser (phone and laptop keep their own ticks)
const store = {
  get() { try { return new Set(JSON.parse(localStorage.getItem('ip-done') || '[]')); } catch { return new Set(); } },
  set(s) { try { localStorage.setItem('ip-done', JSON.stringify([...s])); } catch {} },
};

function crumbs(html) { $('#crumbs').innerHTML = html; }

function renderHome() {
  const done = store.get();
  const main = $('#main');
  main.innerHTML = `
    <h1>Interview Prep</h1>
    <p class="lead">Senior Backend / Full-stack · Node.js · TypeScript · AWS · AI integration. Every concept is shown as a live 3D flow first, then the interview answer.</p>
    <div class="grid">${topics.map((t) => {
      const n = t.subtopics.length, d = t.subtopics.filter((s) => done.has(`${t.id}/${s.id}`)).length;
      const inner = `<div class="row"><img class="ic" src="${ICON(t.icon)}" alt=""><div>
        <div class="t">${esc(t.title)}</div><div class="s">${esc(t.blurb)}</div></div></div>
        ${t.soon ? '<div style="margin-top:8px"><span class="pill">Coming soon</span></div>'
          : `<div class="progress"><i style="width:${n ? (d / n) * 100 : 0}%"></i></div><div class="s" style="margin-top:4px">${d} / ${n} done</div>`}`;
      return t.soon ? `<div class="card soon">${inner}</div>` : `<a class="card" href="topic.html?t=${t.id}">${inner}</a>`;
    }).join('')}</div>`;
}

function renderTopic() {
  const t = getTopic(params.get('t'));
  if (!t) return (location.href = 'index.html');
  document.title = `${t.title} · Interview Prep`;
  crumbs(`<a href="index.html">Home</a>`);
  const done = store.get();
  const groups = [...new Set(t.subtopics.map((s) => s.group))];
  $('#main').innerHTML = `
    <h1>${esc(t.title)}</h1><p class="lead">${esc(t.blurb)}</p>
    ${groups.map((g) => `<div class="group-title">${esc(g)}</div><div class="grid">${t.subtopics.filter((s) => s.group === g).map((s) => `
      <a class="card" href="learn.html?t=${t.id}&s=${s.id}"><div class="row"><img class="ic" src="${ICON(s.icon)}" alt="">
      <div><div class="t">${esc(s.title)} ${done.has(`${t.id}/${s.id}`) ? '<span class="pill done">✓ done</span>' : ''}</div>
      <div class="s">${esc(s.tagline)}</div></div></div></a>`).join('')}</div>`).join('')}`;
}

async function renderLearn() {
  const t = getTopic(params.get('t'));
  const idx = t ? t.subtopics.findIndex((s) => s.id === params.get('s')) : -1;
  if (idx < 0) return (location.href = 'index.html');
  const meta = t.subtopics[idx];
  const key = `${t.id}/${meta.id}`;
  document.title = `${meta.title} · Interview Prep`;
  crumbs(`<a href="index.html">Home</a> › <a href="topic.html?t=${t.id}">${esc(t.title)}</a>`);

  const { default: c } = await import(`../../data/${t.id}/${meta.id}.js`);
  let x = { connects: c.connects || [], viz: c.viz || [] };
  if (!c.connects) { try { x = { ...x, ...(await import(`../../data/${t.id}/extra/${meta.id}.js`)).default }; } catch (e) { /* no extras */ } }
  const viz = await import('./viz2d.js');
  const vizSvg = (i) => { try { return x.viz[i] ? `<div class="viz-wrap">${viz.renderViz(x.viz[i])}</div>` : ''; } catch (e) { console.error(e); return ''; } };
  const conn = x.connects.map((k) => {
    const [tid, sid] = k.s && k.s.includes('/') ? k.s.split('/') : [t.id, k.s];
    const s = k.s ? getTopic(tid)?.subtopics.find((q) => q.id === sid) : null;
    return { ...k, name: k.name || s?.title || k.s, icon: k.icon || s?.icon, link: s ? `learn.html?t=${tid}&s=${s.id}` : null };
  });
  const done = store.get();
  const prev = t.subtopics[idx - 1], next = t.subtopics[idx + 1];
  const sub = (id) => t.subtopics.find((s) => s.id === id);

  $('#main').innerHTML = `
    <div class="sub-head"><img src="${ICON(meta.icon)}" alt=""><div><h1>${esc(c.title || meta.title)}</h1>
      <div class="muted">${esc(meta.tagline)}</div></div></div>
    <label class="done-toggle"><input type="checkbox" id="done" ${done.has(key) ? 'checked' : ''}> Mark as revised</label>
    <div class="brain"><b>How to picture it</b>${c.brain}</div>

    <h2>See it flow</h2>
    <div class="viewer">
      <div class="tabs" id="tabs"></div>
      <div class="stage" id="stage"><div class="hint">drag to rotate · 2 fingers on phone</div></div>
      <div class="controls">
        <button id="prev" aria-label="Previous step">◀</button>
        <button id="play" aria-label="Pause">❚❚</button>
        <button id="next" aria-label="Next step">▶</button>
        <button id="reset" aria-label="Reset view" title="Reset view">⟲</button>
        <span class="counter" id="counter"></span>
      </div>
      <div class="caption" id="caption"></div>
      <div class="legend">
        <span style="--c:#4da3ff">request</span><span style="--c:#3ddc84">response / ok</span>
        <span style="--c:#ffb347">data</span><span style="--c:#c77dff">message</span>
        <span style="--c:#ff5fa2">event</span><span style="--c:#ff4d4d">failure</span><span style="--c:#9aa4b2">telemetry</span>
      </div>
    </div>

    ${c.resume ? `<div class="resume"><b>Your resume angle</b>${c.resume}</div>` : ''}

    <h2>Key numbers & limits</h2>
    <table class="limits">${c.limits.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>

    <h2>Core concepts</h2>
    <div class="concepts">${c.concepts.map((q, i) => `<div class="card concept">${vizSvg(i)}<h3>${q.h}</h3>${q.html}</div>`).join('')}</div>

    ${conn.length ? `<h2>Connects to other services</h2>
    <p class="muted" style="margin:0 0 8px;font-size:14px">Tap a service to see why they connect and how. <span class="dirkey"><i style="--c:#4da3ff"></i>sends to ${esc(meta.title)}</span> <span class="dirkey"><i style="--c:#ffb347"></i>${esc(meta.title)} sends/calls</span> <span class="dirkey"><i style="--c:#c77dff"></i>both</span></p>
    <div class="hub-box"><div id="hub"></div><div class="hub-detail" id="hubDetail"></div></div>
    <div class="conn-list">${conn.map((k, i) => `<div class="card conn" data-i="${i}"><div class="row"><img class="ic" src="${ICON(k.icon)}" alt="">
      <div><div class="t">${k.link ? `<a href="${k.link}">${esc(k.name)}</a>` : esc(k.name)} <span class="dir d-${k.dir}">${viz.DIR[k.dir].t.split(' ')[0]}</span></div>
      <div class="how">${esc(k.how)}</div></div></div><p>${k.why}</p></div>`).join('')}</div>` : ''}

    <h2>When to use / when not</h2>
    <div class="two"><div class="card use"><h3>Use it when</h3><ul>${c.use.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <div class="card avoid"><h3>Think twice when</h3><ul>${c.avoid.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>

    <h2>Failure scenarios</h2>
    <div class="concepts">${c.failures.map((f) => `<div class="card fail"><div class="w">${f.w}</div><p>${f.why}</p><p class="fix">Fix: ${f.fix}</p></div>`).join('')}</div>

    <h2>Interview questions</h2>
    ${c.qa.map((x) => `<details class="qa"><summary>${x.q}</summary><div class="a">${x.a}</div></details>`).join('')}

    <h2>30-second answer</h2>
    <div class="pitch">${c.pitch}</div>

    ${c.related?.length ? `<h2>Related topics</h2><div class="chips">${c.related.map((r) => { const [tid, sid] = r.includes('/') ? r.split('/') : [t.id, r]; const s = getTopic(tid)?.subtopics.find((q) => q.id === sid); return s ? { s, tid } : null; }).filter(Boolean).map(({ s, tid }) =>
      `<a href="learn.html?t=${tid}&s=${s.id}"><img src="${ICON(s.icon)}" alt="">${esc(s.title)}</a>`).join('')}</div>` : ''}

    <nav class="pager">
      ${prev ? `<a href="learn.html?t=${t.id}&s=${prev.id}">‹ Previous<b>${esc(prev.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="next" href="learn.html?t=${t.id}&s=${next.id}">Next ›<b>${esc(next.title)}</b></a>` : '<span></span>'}
    </nav>`;

  $('#done').onchange = (e) => {
    const s = store.get();
    e.target.checked ? s.add(key) : s.delete(key);
    store.set(s);
  };

  if (conn.length) {
    const det = $('#hubDetail');
    viz.renderHub($('#hub'), { icon: meta.icon }, conn, (i) => {
      document.querySelectorAll('.conn').forEach((el) => el.classList.toggle('on', +el.dataset.i === i));
      if (i < 0) { det.innerHTML = '<span class="muted">Tap a service around the hub.</span>'; return; }
      const k = conn[i];
      det.innerHTML = `<div class="row"><img class="ic" src="${ICON(k.icon)}" alt=""><div><div class="t">${esc(k.name)} <span class="dir d-${k.dir}">${viz.DIR[k.dir].t}</span></div>
        <div class="how">${esc(k.how)}</div></div></div><p>${k.why}</p>${k.link ? `<a href="${k.link}">Open ${esc(k.name)} ›</a>` : ''}`;
    });
  }

  try {
    const { FlowScene } = await import('./scene3d.js');
    new FlowScene($('#stage'), c.scene, {
      tabs: $('#tabs'), caption: $('#caption'), counter: $('#counter'),
      playBtn: $('#play'), prevBtn: $('#prev'), nextBtn: $('#next'), resetBtn: $('#reset'),
    });
  } catch (err) {
    console.error(err);
    $('#stage').innerHTML = '<p style="color:#ccd;padding:16px">3D view could not load on this device.</p>';
  }
}

const page = document.body.dataset.page;
({ home: renderHome, topic: renderTopic, learn: renderLearn })[page]?.();
