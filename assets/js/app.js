import { topics, getTopic } from '../../data/topics.js?v=__V__';
import { Narrator, speakable } from './narrator.js?v=__V__';

const ICON = (n) => `assets/icons/${n}.svg`;
const params = new URLSearchParams(location.search);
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
    <p class="lead">Senior Backend / Full-stack · Node.js · TypeScript · AWS · AI integration. Every concept: a picture to remember, an interactive visual, then the interview answer.</p>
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

let active = { scene: null };

// ---------- lesson page ----------
// Layout: header → "Remember it" card → interactive visual → one tabbed panel for everything else.
// Nothing is shown twice: the analogy lives inside the card, the details live in tabs.
const PANELS = [
  ['qa', 'Interview'], ['how', 'How it works'], ['fail', 'What breaks'], ['nums', 'Numbers'], ['conn', 'Connects to'],
];
let lastPanel = 'qa';
function openPanel(id) {
  if (!document.querySelector(`.dpanel[data-p="${id}"]`)) return;
  lastPanel = id;
  document.querySelectorAll('.dtabs button').forEach((b) => b.classList.toggle('active', b.dataset.p === id));
  document.querySelectorAll('.dpanel').forEach((p) => { p.hidden = p.dataset.p !== id; });
}

function memoryCard(m, brain) {
  if (!m) return `<div class="memcard"><div class="mc-label">Picture it</div><div class="mc-brain">${brain}</div></div>`;
  return `<div class="memcard"><div class="mc-top"><span class="mc-emoji" aria-hidden="true">${m.emoji || '🧠'}</span>
    <div><div class="mc-label">Remember it as</div><div class="mc-hook">${m.hook}</div></div></div>
    <ol class="mc-facts">${m.facts.map((f) => `<li>${f}</li>`).join('')}</ol>
    ${m.trap ? `<div class="mc-trap"><b>Interview trap</b> ${m.trap}</div>` : ''}
    ${brain ? `<details class="mc-more"><summary>The full analogy</summary><div>${brain}</div></details>` : ''}</div>`;
}

async function renderLearn(tid = params.get('t'), sid = params.get('s')) {
  const t = getTopic(tid);
  const idx = t ? t.subtopics.findIndex((s) => s.id === sid) : -1;
  try { liveScene()?.dispose(); } catch {}
  active = { scene: null };
  if (idx < 0) return (location.href = 'index.html');
  const meta = t.subtopics[idx];
  const key = `${t.id}/${meta.id}`;
  document.title = `${meta.title} · Interview Prep`;
  crumbs(`<a href="index.html">Home</a> › <a href="topic.html?t=${t.id}">${esc(t.title)}</a>`);

  const { default: c } = await import(`../../data/${t.id}/${meta.id}.js?v=__V__`);
  // the lesson's own visual (data/<topic>/visual/<id>.js); lessons without scenarios there use their architecture scene
  let vis = null;
  try { vis = (await import(`../../data/${t.id}/visual/${meta.id}.js?v=__V__`)).default; } catch (e) { /* none */ }
  let connects = c.connects;
  if (!connects && t.id === 'aws') { try { connects = (await import(`../../data/${t.id}/extra/${meta.id}.js?v=__V__`)).default.connects; } catch (e) { /* none */ } }
  const { fromScene } = await import('./viz/arch.js?v=__V__');
  const visual = vis?.scenarios ? vis : c.scene ? fromScene(c.scene) : null;
  ctxVisual = visual;
  const card = vis?.card;

  const conn = (connects || []).map((k) => {
    const [ctid, csid] = k.s && k.s.includes('/') ? k.s.split('/') : [t.id, k.s];
    const s = k.s ? getTopic(ctid)?.subtopics.find((q) => q.id === csid) : null;
    return { ...k, name: k.name || s?.title || k.s, icon: k.icon || s?.icon, link: s ? `learn.html?t=${ctid}&s=${s.id}` : null };
  });
  const related = (c.related || []).map((r) => { const [rt, rs] = r.includes('/') ? r.split('/') : [t.id, r]; const s = getTopic(rt)?.subtopics.find((q) => q.id === rs); return s ? { s, rt } : null; }).filter(Boolean);
  const done = store.get();
  const prev = t.subtopics[idx - 1], next = t.subtopics[idx + 1];
  const DIR = { in: 'sends to', out: 'called by', both: 'both ways' };
  const DIRT = { in: `→ ${meta.title}`, out: `${meta.title} →`, both: '⇄' };

  const panels = {
    qa: `<div class="pitch"><b>Your 30-second answer</b>${c.pitch}</div>
      ${c.qa.map((x) => `<details class="qa"><summary>${x.q}</summary><div class="a">${x.a}</div></details>`).join('')}
      ${c.resume ? `<div class="resume"><b>Your resume angle</b>${c.resume}</div>` : ''}`,
    how: `<div class="concepts">${c.concepts.map((x) => `<div class="card concept"><h3>${x.h}</h3>${x.html}</div>`).join('')}</div>
      <div class="two"><div class="card use"><h3>Use it when</h3><ul>${c.use.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <div class="card avoid"><h3>Think twice when</h3><ul>${c.avoid.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>`,
    fail: `<div class="fails">${c.failures.map((f) => `<div class="card fail"><div class="w">${f.w}</div><p>${f.why}</p><p class="fix"><b>Fix:</b> ${f.fix}</p></div>`).join('')}</div>`,
    nums: `<table class="limits">${c.limits.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`,
    conn: `${conn.length ? `<div class="conns">${conn.map((k) => `<div class="conn"><img src="${ICON(k.icon)}" alt="">
        <div><div class="ct">${k.link ? `<a href="${k.link}">${esc(k.name)}</a>` : esc(k.name)} <span class="dir d-${k.dir}" title="${DIR[k.dir] || ''}">${esc(DIRT[k.dir] || '')}</span></div>
        <div class="how">${esc(k.how)}</div><div class="why">${k.why}</div></div></div>`).join('')}</div>` : ''}
      ${related.length ? `<div class="chips">${related.map(({ s, rt }) => `<a href="learn.html?t=${rt}&s=${s.id}"><img src="${ICON(s.icon)}" alt="">${esc(s.title)}</a>`).join('')}</div>` : ''}`,
  };
  const avail = PANELS.filter(([id]) => id !== 'conn' || conn.length || related.length);
  if (!avail.some(([id]) => id === lastPanel)) lastPanel = 'qa';

  $('#main').innerHTML = `
    <div class="sub-head"><img src="${ICON(meta.icon)}" alt=""><div><h1>${esc(c.title || meta.title)}</h1>
      <div class="muted">${esc(meta.tagline)}</div></div></div>
    <div class="actions">
      <button class="btn-audio" id="listenOne">🎧 Listen</button>
      ${next ? `<button class="btn-audio ghost" id="listenRest" title="Listen from here to the end of ${esc(t.title)}">🎧 Play the rest of the topic</button>` : ''}
      <label class="done-toggle"><input type="checkbox" id="done" ${done.has(key) ? 'checked' : ''}> Revised</label>
    </div>
    ${memoryCard(card, c.brain)}
    ${visual ? `<div class="viewer v2viewer">
      <div class="tabs" id="tabs"></div>
      <div class="stage" id="stage"></div>
      <div class="controls">
        <button id="prev" aria-label="Previous step">◀</button>
        <button id="play" aria-label="Pause">❚❚</button>
        <button id="next" aria-label="Next step">▶</button>
        <button id="reset" aria-label="Restart scenario">⟲</button>
        <span class="counter" id="counter"></span>
      </div>
      <div class="caption" id="caption"></div>
    </div>` : ''}
    <div class="dtabs" role="tablist">${avail.map(([id, label]) => `<button role="tab" data-p="${id}">${label}</button>`).join('')}</div>
    ${avail.map(([id]) => `<div class="dpanel" data-p="${id}" role="tabpanel">${panels[id]}</div>`).join('')}

    <nav class="pager">
      ${prev ? `<a href="learn.html?t=${t.id}&s=${prev.id}">‹ Previous<b>${esc(prev.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="next" href="learn.html?t=${t.id}&s=${next.id}">Next ›<b>${esc(next.title)}</b></a>` : '<span></span>'}
    </nav>`;

  document.querySelectorAll('.dtabs button').forEach((b) => { b.onclick = () => openPanel(b.dataset.p); });
  openPanel(lastPanel);
  $('#done').onchange = (e) => {
    const s = store.get();
    e.target.checked ? s.add(key) : s.delete(key);
    store.set(s);
  };

  if (visual) {
    try {
      const { mountVisual } = await import('./viz/stepper.js?v=__V__');
      active.scene = await mountVisual($('#stage'), visual, {
        tabs: $('#tabs'), caption: $('#caption'), counter: $('#counter'),
        playBtn: $('#play'), prevBtn: $('#prev'), nextBtn: $('#next'), resetBtn: $('#reset'),
      });
      window.__goto = (i, j) => liveScene()?.goto(i, j); // handy for testing a step from the console
    } catch (err) {
      console.error(err);
      $('#stage').innerHTML = '<p style="color:#ccd;padding:16px">This visual could not load.</p>';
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
const inPanel = (p, el, extra = {}) => ({ el, block: 'start', ...extra, onStart: () => { openPanel(p); extra.onStart?.(); } });

function buildDetailedScript({ meta, c, conn }, intro = '') {
  const sp = speakable;
  const name = meta.title;
  const S = [];
  S.push({ section: 'Introduction', el: q('.sub-head'), block: 'start', text: `${intro} ${sp(c.title || meta.title)}. ${sp(meta.tagline)}.` });
  S.push({ section: 'Remember it', el: q('.memcard'), text: `How to picture it. ${sp(c.brain)}` });
  const scs = ctxVisual?.scenarios || [];
  if (scs.length) S.push({ section: 'See it work', el: q('.viewer'), block: 'start', text: `Now let's watch it work. There ${scs.length === 1 ? 'is one scenario' : `are ${scs.length} scenarios`}.`, onStart: () => liveScene()?.goto(0, 0) });
  scs.forEach((sc, si) => sc.steps.forEach((st, sj) => S.push({
    section: `See it work · ${sc.name} · step ${sj + 1}/${sc.steps.length}`, el: q('.viewer'), block: 'start',
    text: `${sj === 0 ? `Scenario ${si + 1}: ${sp(sc.name)}. ` : ''}${sp(st.text)}`,
    onStart: () => liveScene()?.goto(si, sj),
  })));
  const cards = qa('.card.concept');
  c.concepts.forEach((x, i) => S.push({ section: `How it works · ${i + 1}/${c.concepts.length}`, text: `${i === 0 ? 'How it works. ' : ''}${sp(x.h)}. ${sp(x.html)}`, ...inPanel('how', cards[i]) }));
  S.push({ section: 'When to use', text: `When to use it. ${c.use.map(sp).join('. ')}. And think twice when: ${c.avoid.map(sp).join('. ')}.`, ...inPanel('how', q('.two')) });
  const fails = qa('.card.fail');
  c.failures.forEach((f, i) => S.push({ section: `What breaks · ${i + 1}/${c.failures.length}`, text: `${i === 0 ? 'What breaks. ' : ''}${sp(f.w)}. Why it happens: ${sp(f.why)} The fix: ${sp(f.fix)}`, ...inPanel('fail', fails[i]) }));
  const rows = qa('table.limits tr');
  c.limits.forEach(([k, v], i) => S.push({ section: 'Numbers', text: `${i === 0 ? 'Key numbers to remember. ' : ''}${sp(k)}: ${sp(v)}.`, ...inPanel('nums', rows[i]) }));
  if (conn.length) {
    const dir = (k) => (k.dir === 'in' ? `${k.name} sends to ${name}` : k.dir === 'out' ? `${name} calls or sends to ${k.name}` : 'they work in both directions');
    const items = qa('.conn');
    conn.forEach((k, i) => S.push({ section: `Connects to · ${i + 1}/${conn.length}`, text: `${i === 0 ? `How ${name} connects to other services. ` : ''}${sp(k.name)}: ${sp(dir(k))}, through ${sp(k.how)}. ${sp(k.why)}`, ...inPanel('conn', items[i]) }));
  }
  const dets = qa('details.qa');
  c.qa.forEach((x, i) => S.push({
    section: `Interview · ${i + 1}/${c.qa.length}`,
    text: `${i === 0 ? 'Interview questions. ' : ''}Question ${i + 1}. ${sp(x.q)} Here's a strong answer. ${sp(x.a)}`,
    ...inPanel('qa', dets[i], { onStart: () => { dets.forEach((d) => (d.open = false)); if (dets[i]) dets[i].open = true; } }),
  }));
  S.push({ section: '30-second answer', text: `Finally, your 30-second answer. ${sp(c.pitch)}`, ...inPanel('qa', q('.pitch')) });
  S.push({ section: 'Done', el: q('.pitch'), text: `That's the end of ${sp(name)}.` });
  return S;
}

const audioCache = {};
async function loadAudio(tid) {
  if (!(tid in audioCache)) { try { audioCache[tid] = (await import(`../../data/${tid}/audio.js?v=__V__`)).default; } catch { audioCache[tid] = null; } }
  return audioCache[tid];
}

// which part of the page each narrated paragraph scrolls to (and which tab it opens)
const SHOW = {
  intro: () => ({ el: q('.sub-head'), block: 'start' }),
  brain: () => ({ el: q('.memcard'), block: 'start' }),
  concepts: () => inPanel('how', q('.dpanel[data-p="how"]')),
  flow: () => ({ el: q('.viewer'), block: 'start', onStart: () => liveScene()?.tour() }),
  hub: () => inPanel('conn', q('.dpanel[data-p="conn"]')),
  failures: () => inPanel('fail', q('.dpanel[data-p="fail"]')),
  qa: () => inPanel('qa', q('details.qa')),
  pitch: () => inPanel('qa', q('.pitch')),
  limits: () => inPanel('nums', q('table.limits')),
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
