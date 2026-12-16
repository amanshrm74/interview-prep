import { topics, getTopic } from '../../data/topics.js?v=__V__';
import { Narrator, speakable } from './narrator.js?v=__V__';

const ICON = (n) => `assets/icons/${n}.svg`;
const params = new URLSearchParams(location.search);
// topics that have their own visual language (data/<topic>/visual/<id>.js)
const VISUAL_TOPICS = new Set(['node', 'data']);
let ctxVisual = null;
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
    <div class="listen-row"><button class="btn-audio big" id="listenAll">🎧 Listen to the whole topic</button>
      <span class="muted">${t.subtopics.length} lessons, one after another · or tap 🎧 on any card</span></div>
    ${groups.map((g) => `<div class="group-title">${esc(g)}</div><div class="grid">${t.subtopics.filter((s) => s.group === g).map((s) => `
      <div class="card-wrap"><a class="card" href="learn.html?t=${t.id}&s=${s.id}"><div class="row"><img class="ic" src="${ICON(s.icon)}" alt="">
      <div><div class="t">${esc(s.title)} ${done.has(`${t.id}/${s.id}`) ? '<span class="pill done">✓ done</span>' : ''}</div>
      <div class="s">${esc(s.tagline)}</div></div></div></a>
      <button class="card-audio" data-s="${s.id}" aria-label="Listen to ${esc(s.title)}">🎧</button></div>`).join('')}</div>`).join('')}`;
  $('#listenAll').onclick = () => startPlaylist(t, t.subtopics, 0);
  document.querySelectorAll('.card-audio').forEach((b) => {
    b.onclick = (e) => { e.preventDefault(); startPlaylist(t, [t.subtopics.find((q) => q.id === b.dataset.s)], 0); };
  });
}

let active = { scene: null, hub: null, arch: null };

const LEGEND = `<div class="legend">
        <span style="--c:#4da3ff">request</span><span style="--c:#3ddc84">response / ok</span>
        <span style="--c:#ffb347">data</span><span style="--c:#c77dff">message</span>
        <span style="--c:#ff5fa2">event</span><span style="--c:#ff4d4d">failure</span><span style="--c:#9aa4b2">telemetry</span>
      </div>`;

// one-screen revision card: the hook to remember + the 3 facts interviewers check
function memoryCard(m) {
  return `<div class="memcard"><div class="mc-top"><span class="mc-emoji" aria-hidden="true">${m.emoji || '🧠'}</span>
    <div><div class="mc-label">Remember it as</div><div class="mc-hook">${m.hook}</div></div></div>
    <ol class="mc-facts">${m.facts.map((f) => `<li>${f}</li>`).join('')}</ol>
    ${m.trap ? `<div class="mc-trap"><b>Interview trap</b> ${m.trap}</div>` : ''}</div>`;
}

async function renderLearn(tid = params.get('t'), sid = params.get('s')) {
  const t = getTopic(tid);
  const idx = t ? t.subtopics.findIndex((s) => s.id === sid) : -1;
  try { liveScene()?.dispose(); } catch {}
  try { active.hub?.stop(); } catch {}
  try { let a = active.arch; while (a?.replacedBy) a = a.replacedBy; a?.dispose(); } catch {}
  active = { scene: null, hub: null, arch: null };
  if (idx < 0) return (location.href = 'index.html');
  const meta = t.subtopics[idx];
  const key = `${t.id}/${meta.id}`;
  document.title = `${meta.title} · Interview Prep`;
  crumbs(`<a href="index.html">Home</a> › <a href="topic.html?t=${t.id}">${esc(t.title)}</a>`);

  const { default: c } = await import(`../../data/${t.id}/${meta.id}.js?v=__V__`);
  // topic-specific interactive visual (data/<topic>/visual/<id>.js), replaces the generic 3D flow when present
  let vis = null;
  if (VISUAL_TOPICS.has(t.id)) { try { vis = (await import(`../../data/${t.id}/visual/${meta.id}.js?v=__V__`)).default; } catch (e) { /* no visual yet */ } }
  ctxVisual = vis;
  let x = { connects: c.connects || [], viz: c.viz || [] };
  if (!c.connects) { try { x = { ...x, ...(await import(`../../data/${t.id}/extra/${meta.id}.js?v=__V__`)).default }; } catch (e) { /* no extras */ } }
  const viz = await import('./viz2d.js?v=__V__');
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
    <div class="listen-row"><button class="btn-audio" id="listenOne">🎧 Listen to this lesson</button>
      ${next ? `<button class="btn-audio ghost" id="listenRest">🎧 Listen from here to the end of ${esc(t.title)}</button>` : ''}</div>
    ${vis?.card ? memoryCard(vis.card) : ''}
    <div class="brain"><b>How to picture it</b>${c.brain}</div>

    <h2>${vis ? 'See it work' : 'See it flow'}</h2>
    <div class="viewer${vis ? ' v2viewer' : ''}">
      <div class="tabs" id="tabs"></div>
      <div class="stage" id="stage">${vis ? '' : '<div class="hint">drag to rotate · 2 fingers on phone</div>'}</div>
      <div class="controls">
        <button id="prev" aria-label="Previous step">◀</button>
        <button id="play" aria-label="Pause">❚❚</button>
        <button id="next" aria-label="Next step">▶</button>
        <button id="reset" aria-label="Reset view" title="Reset view">⟲</button>
        <span class="counter" id="counter"></span>
      </div>
      <div class="caption" id="caption"></div>
      ${vis ? '' : LEGEND}
    </div>
    ${vis && c.scene?.scenarios?.length ? `<details class="arch3d" id="arch3d"><summary>Show it in the architecture (3D flow)</summary>
      <div class="viewer"><div class="tabs"></div><div class="stage"><div class="hint">drag to rotate · 2 fingers on phone</div></div>
      <div class="controls"><button class="p" aria-label="Previous step">◀</button><button class="pl" aria-label="Pause">❚❚</button><button class="n" aria-label="Next step">▶</button><button class="r" aria-label="Reset view">⟲</button><span class="counter"></span></div>
      <div class="caption"></div>${LEGEND}</div></details>` : ''}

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
    active.hub = viz.renderHub($('#hub'), { icon: meta.icon }, conn, (i) => {
      document.querySelectorAll('.conn').forEach((el) => el.classList.toggle('on', +el.dataset.i === i));
      if (i < 0) { det.innerHTML = '<span class="muted">Tap a service around the hub.</span>'; return; }
      const k = conn[i];
      det.innerHTML = `<div class="row"><img class="ic" src="${ICON(k.icon)}" alt=""><div><div class="t">${esc(k.name)} <span class="dir d-${k.dir}">${viz.DIR[k.dir].t}</span></div>
        <div class="how">${esc(k.how)}</div></div></div><p>${k.why}</p>${k.link ? `<a href="${k.link}">Open ${esc(k.name)} ›</a>` : ''}`;
    });
  }

  const ui = {
    tabs: $('#tabs'), caption: $('#caption'), counter: $('#counter'),
    playBtn: $('#play'), prevBtn: $('#prev'), nextBtn: $('#next'), resetBtn: $('#reset'),
  };
  if (vis) {
    try {
      const { mountVisual } = await import('./viz/stepper.js?v=__V__');
      active.scene = await mountVisual($('#stage'), vis, ui);
      window.__goto = (i, j) => liveScene()?.goto(i, j); // handy for testing a step from the console
    } catch (err) {
      console.error(err);
      $('#stage').innerHTML = '<p style="color:#ccd;padding:16px">This visual could not load.</p>';
    }
    const d = $('#arch3d');
    if (d) d.addEventListener('toggle', async () => {
      if (!d.open || active.arch) return;
      const v = d.querySelector('.viewer');
      try {
        const { FlowScene } = await import('./scene3d.js?v=__V__');
        active.arch = new FlowScene(v.querySelector('.stage'), c.scene, {
          tabs: v.querySelector('.tabs'), caption: v.querySelector('.caption'), counter: v.querySelector('.counter'),
          playBtn: v.querySelector('.pl'), prevBtn: v.querySelector('.p'), nextBtn: v.querySelector('.n'), resetBtn: v.querySelector('.r'),
        });
      } catch (err) { console.error(err); v.querySelector('.stage').innerHTML = '<p style="color:#ccd;padding:16px">3D view could not load on this device.</p>'; }
    });
  } else {
    try {
      const { FlowScene } = await import('./scene3d.js?v=__V__');
      active.scene = new FlowScene($('#stage'), c.scene, ui);
    } catch (err) {
      console.error(err);
      $('#stage').innerHTML = '<p style="color:#ccd;padding:16px">3D view could not load on this device.</p>';
    }
  }

  const ctx = { t, idx, meta, c, conn };
  $('#listenOne').onclick = () => startPlaylist(t, [meta], 0, ctx);
  if (next) $('#listenRest').onclick = () => startPlaylist(t, t.subtopics.slice(idx), 0, ctx);
  return ctx;
}

// ---------------- audio teacher ----------------
function liveScene() { let s = active.scene; while (s && s.replacedBy) s = s.replacedBy; return s; }
let narrator = null;
const getNarrator = () => (narrator ||= (window.__narrator = new Narrator()));
const q = (sel) => document.querySelector(sel);
const qa = (sel) => [...document.querySelectorAll(sel)];

function buildDetailedScript({ meta, c, conn }, intro = '') {
  const sp = speakable;
  const name = meta.title;
  const S = [];
  S.push({ section: 'Introduction', el: q('.sub-head'), block: 'start', text: `${intro} ${sp(c.title || meta.title)}. ${sp(meta.tagline)}.` });
  S.push({ section: 'How to picture it', el: q('.brain'), text: `How to picture it. ${sp(c.brain)}` });
  const scs = (ctxVisual || c.scene).scenarios;
  S.push({ section: 'See it flow', el: q('.viewer'), block: 'start', text: `Now let's watch it flow. Follow the animation; there ${scs.length === 1 ? 'is one scenario' : `are ${scs.length} scenarios`}.`, onStart: () => liveScene()?.goto(0, 0) });
  scs.forEach((sc, si) => sc.steps.forEach((st, sj) => S.push({
    section: `Flow · ${sc.name} · step ${sj + 1}/${sc.steps.length}`, el: q('.viewer'), block: 'start',
    text: `${sj === 0 ? `Scenario ${si + 1}: ${sp(sc.name)}. ` : ''}${sp(st.text)}`,
    onStart: () => liveScene()?.goto(si, sj),
  })));
  if (c.resume) S.push({ section: 'Your resume angle', el: q('.resume'), text: `Your resume angle. ${sp(c.resume)}` });
  const rows = qa('table.limits tr');
  c.limits.forEach(([k, v], i) => S.push({ section: 'Key numbers & limits', el: rows[i], text: `${i === 0 ? 'Key numbers and limits to remember. ' : ''}${sp(k)}: ${sp(v)}.` }));
  const cards = qa('.card.concept');
  c.concepts.forEach((x, i) => S.push({ section: `Core concepts · ${i + 1}/${c.concepts.length}`, el: cards[i], text: `${i === 0 ? 'Core concepts. ' : ''}${sp(x.h)}. ${sp(x.html)}` }));
  if (conn.length) {
    const dir = (k) => (k.dir === 'in' ? `${k.name} sends to ${name}` : k.dir === 'out' ? `${name} calls or sends to ${k.name}` : 'they work in both directions');
    conn.forEach((k, i) => S.push({
      section: `Connections · ${i + 1}/${conn.length}`, el: q('.hub-box'),
      text: `${i === 0 ? `How ${name} connects to other services. ` : ''}${sp(k.name)}: ${sp(dir(k))}, through ${sp(k.how)}. ${sp(k.why)}`,
      onStart: () => active.hub?.select(i),
    }));
  }
  S.push({ section: 'When to use', el: q('.two .use'), text: `When to use it. ${c.use.map(sp).join('. ')}.` });
  S.push({ section: 'When not to', el: q('.two .avoid'), text: `And think twice when: ${c.avoid.map(sp).join('. ')}.` });
  const fails = qa('.card.fail');
  c.failures.forEach((f, i) => S.push({ section: `Failure scenarios · ${i + 1}/${c.failures.length}`, el: fails[i], text: `${i === 0 ? 'Failure scenarios. ' : ''}${sp(f.w)}. Why it happens: ${sp(f.why)} The fix: ${sp(f.fix)}` }));
  const dets = qa('details.qa');
  c.qa.forEach((x, i) => S.push({
    section: `Interview questions · ${i + 1}/${c.qa.length}`, el: dets[i], block: 'start',
    text: `${i === 0 ? 'Interview questions. ' : ''}Question ${i + 1}. ${sp(x.q)} Here's a strong answer. ${sp(x.a)}`,
    onStart: () => { dets.forEach((d) => (d.open = false)); if (dets[i]) dets[i].open = true; },
  }));
  S.push({ section: '30-second answer', el: q('.pitch'), text: `Finally, your 30-second answer. ${sp(c.pitch)}` });
  S.push({ section: 'Done', el: q('.pitch'), text: `That's the end of ${sp(name)}.` });
  return S;
}

const audioCache = {};
async function loadAudio(tid) {
  if (!(tid in audioCache)) { try { audioCache[tid] = (await import(`../../data/${tid}/audio.js?v=__V__`)).default; } catch { audioCache[tid] = null; } }
  return audioCache[tid];
}

const SHOW = {
  intro: () => ({ el: q('.sub-head'), block: 'start' }),
  brain: () => ({ el: q('.brain') }),
  concepts: () => ({ el: q('.card.concept')?.closest('.concepts'), block: 'start' }),
  flow: () => ({ el: q('.viewer'), block: 'start', onStart: () => liveScene()?.tour() }),
  hub: () => ({ el: q('.hub-box'), block: 'start' }),
  failures: () => ({ el: q('.card.fail')?.closest('.concepts'), block: 'start' }),
  qa: () => ({ el: q('details.qa'), block: 'start' }),
  pitch: () => ({ el: q('.pitch') }),
  limits: () => ({ el: q('table.limits'), block: 'start' }),
};
const LABEL = { intro: 'Introduction', brain: 'The mental picture', concepts: 'How it works', flow: 'Watch it flow', hub: 'What it connects to', failures: 'What goes wrong', qa: 'Interview angle', pitch: 'Your 30-second answer', limits: 'Key numbers' };

// a narrated lesson: written like a teacher, summarised from the page, with the page following along
function buildLesson(ctx, paras, { before = [], after = [] } = {}) {
  const mk = ([show, text], extra = {}) => ({ section: LABEL[show] || show, text: speakable(text), ...(SHOW[show] ? SHOW[show]() : {}), ...extra });
  return [...before.map((tx) => mk(['intro', tx], { pause: 900 })), ...paras.map((p) => mk(p)), ...after.map((tx) => mk(['pitch', tx]))];
}

// ---------- recorded (MP3) narration ----------
const timingsCache = {};
function loadTimings(tid) {
  return (timingsCache[tid] ||= fetch(`audio/${tid}/timings.json?v=__V__`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
}
function applyShow(show, follow) {
  const s = SHOW[show] ? SHOW[show]() : null;
  document.querySelectorAll('.speaking').forEach((e) => e.classList.remove('speaking'));
  if (!s || !s.el) return;
  s.el.classList.add('speaking');
  if (follow) s.el.scrollIntoView({ behavior: 'smooth', block: s.block || 'center' });
  try { s.onStart && s.onStart(); } catch (e) { console.error(e); }
}

function startRecorded(t, list, i, ctx) {
  const whole = list.length === t.subtopics.length && i === 0;
  const queue = [];
  if (whole) queue.push({ id: '_intro', title: `${t.title} · intro` });
  list.slice(i).forEach((s, k) => queue.push({ id: s.id, sub: s, title: list.length > 1 ? `${s.title} · ${i + k + 1}/${list.length}` : s.title }));
  if (whole) queue.push({ id: '_outro', title: `${t.title} · wrap-up` });
  playQueue(t, queue, 0, ctx);
}

async function playQueue(t, queue, k, ctx) {
  const n = getNarrator();
  const item = queue[k];
  const more = k + 1 < queue.length;
  n.labelFor = (show) => LABEL[show] || show;
  // start audio first (keeps the tap gesture on iPhone), then update the page
  n.playTrack(`audio/${t.id}/${item.id}.mp3?v=__V__`, { title: item.title, nextTopic: more, album: t.title });
  const next = () => playQueue(t, queue, k + 1, null);
  n.onFinish = more ? next : () => { document.querySelectorAll('.speaking').forEach((e) => e.classList.remove('speaking')); };
  n.onNextTopic = more ? next : null;
  if (item.sub && !ctx) {
    history.pushState({}, '', `learn.html?t=${t.id}&s=${item.sub.id}`);
    document.body.dataset.page = 'learn';
    await renderLearn(t.id, item.sub.id);
    window.scrollTo(0, 0);
  }
  const tm = (await loadTimings(t.id))[item.id];
  if (n.title === item.title) n.setMarks(item.sub ? tm?.marks : [], (show, follow) => applyShow(show, follow));
}

async function startPlaylist(t, list, i, ctx = null) {
  if (t.narrated) return startRecorded(t, list, i, ctx);
  const n = getNarrator();
  if (!n.supported) { alert('Sorry — this browser has no text-to-speech.'); return; }
  const sub = list[i];
  if (!ctx) {
    // must speak something inside the tap so iPhone allows audio; the lesson follows
    n.prime(list.length > 1 && i === 0 ? `${t.title}. ${list.length} lessons.` : sub.title);
    history.pushState({}, '', `learn.html?t=${t.id}&s=${sub.id}`);
    document.body.dataset.page = 'learn';
    ctx = await renderLearn(t.id, sub.id);
    window.scrollTo(0, 0);
  }
  const more = i + 1 < list.length;
  const audio = await loadAudio(t.id);
  const paras = audio?.lessons?.[sub.id];
  const wholeTopic = list.length === t.subtopics.length;
  let script;
  if (paras) {
    const before = [];
    if (wholeTopic && i === 0 && audio.intro) before.push(audio.intro);
    if (list.length > 1) before.push(`Lesson ${i + 1} of ${list.length}.`);
    const after = wholeTopic && !more && audio.outro ? [audio.outro] : [];
    script = buildLesson(ctx, paras, { before, after });
  } else {
    script = buildDetailedScript(ctx, list.length > 1 ? `Lesson ${i + 1} of ${list.length}.` : '');
  }
  n.load(script, { title: list.length > 1 ? `${sub.title} · ${i + 1}/${list.length}` : sub.title, nextTopic: more });
  const go = () => startPlaylist(t, list, i + 1);
  n.onNextTopic = more ? go : null;
  n.onFinish = more ? go : () => n.say('');
  n.start();
}

window.addEventListener('popstate', () => location.reload());

const page = document.body.dataset.page;
({ home: renderHome, topic: renderTopic, learn: renderLearn })[page]?.();
