import { topics, getTopic } from '../../data/topics.js?v=__V__';
import { Narrator, speakable } from './narrator.js?v=__V__';
import { lessons as PLAN_LESSONS } from '../../data/plan.js?v=__V__';
import { getTodayPlan, completeItem, addOneMore, isDue, todayStr, markWeak } from './plan.js?v=__V__';
import { getSchedule, recordLearned, setStart, setTarget, fmtDate, daysBetween } from './schedule.js?v=__V__';
import { buildQuiz, quizHistory, saveResult, streak } from './quiz.js?v=__V__';
import { renderPracticals, renderPractical, suggestPractical, pracCard, practicalsFor, pracState } from './practicals.js?v=__V__';
import { mountAngle, mountHomeCard, renderResumePage, withPack } from './resume.js?v=__V__';
import { practicals as PRACS } from '../../data/practicals/index.js?v=__V__';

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

// ---------- home: today's plan + syllabus progress ----------
const META = Object.fromEntries(topics.flatMap((t) => t.subtopics.map((s) => [`${t.id}/${s.id}`, { t, s }])));
const KIND = {
  review: { label: 'Quick review', icon: '🔁', how: 'Read the card, replay one scenario, then answer 2–3 interview questions aloud before opening them.' },
  new: { label: 'Learn', icon: '📘', how: 'Read the card, play every scenario, answer each interview question aloud before peeking, then say the 30-second answer. Tick “Revised” when done.' },
  quiz: { label: 'Daily quiz', icon: '🏁', how: '' },
  drill: { label: 'Interview drill', icon: '🎤', how: 'Say the 30-second answer aloud (time it), then answer every interview question as if the interviewer just asked. No reading.' },
};
const BUDGETS = [[60, '1 h'], [90, '1.5 h'], [120, '2 h'], [180, '3 h'], [240, '4 h']];
const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const planLink = (i) => { if (i.kind === 'quiz') return 'quiz.html'; const [t, sid] = i.key.split('/'); return `learn.html?t=${t}&s=${sid}&plan=${i.kind}`; };

function markLearned(key, on) {
  const d = store.get();
  on ? d.add(key) : d.delete(key);
  store.set(d);
  recordLearned(key, on);
}

function scheduleCard(sc) {
  const ahead = sc.vsTarget, rel = (n) => `${Math.abs(n)} day${Math.abs(n) === 1 ? '' : 's'}`;
  const status = sc.done ? '<span class="sc-tag ok">🎉 Finished</span>'
    : ahead > 0 ? `<span class="sc-tag ok">${rel(ahead)} ahead of target</span>` : ahead < 0 ? `<span class="sc-tag bad">${rel(ahead)} behind target</span>` : '<span class="sc-tag ok">on target</span>';
  const moved = sc.moved > 0 ? `<span class="sc-move up">⬆ ${rel(sc.moved)} earlier than yesterday</span>` : sc.moved < 0 ? `<span class="sc-move down">⬇ ${rel(sc.moved)} later than yesterday</span>` : '';
  const max = Math.max(30, ...sc.days.map((d) => d.min));
  return `<div class="sched">
    <div class="sc-h"><b>📅 Schedule</b><span class="muted">Day ${sc.dayN}</span></div>
    <div class="sc-grid">
      <label><span>Started</span><input type="date" id="scStart" value="${sc.start}" max="${sc.today}"></label>
      <label><span>Target finish${sc.customTarget ? '' : ' <i>(at your daily budget)</i>'}</span><input type="date" id="scTarget" value="${sc.target}" min="${sc.start}"></label>
      <div class="sc-eta"><span>Expected finish</span><b>${fmtDate(sc.eta)}</b>${status}${moved}</div>
    </div>
    <p class="sc-note">${sc.done ? 'Every lesson is learned. Keep the daily reviews, drills and quiz going.' : `${sc.usingActual ? `Your pace: <b>~${Math.round(sc.pace)} min</b> of new lessons a day over ${sc.dayN} days` : `Planned pace: <b>~${Math.round(sc.plannedPace)} min</b> of new lessons a day (your real pace takes over from day 3)`}. ${Math.round(sc.leftMin / 60)} h of lessons left.${sc.needPace ? ` To finish by ${fmtDate(sc.target)}: <b>~${sc.needPace} min/day</b>.` : sc.leftMin ? ' The target date has passed: pick a new one.' : ''} The expected date moves each time you mark lessons done.`}</p>
    ${sc.days.length > 1 ? `<div class="sc-bars" aria-label="Minutes of new lessons learned per day">${sc.days.map((d) => `<div class="${d.d === sc.today ? 'cur' : ''}" title="${fmtDate(d.d)}: ${d.min} min"><i style="height:${Math.max(3, (d.min / max) * 100)}%" class="${d.min ? '' : 'zero'}"></i><span>${d.d.slice(8)}</span></div>`).join('')}</div>` : ''}
    ${sc.customTarget ? '<button class="td-more sc-reset" id="scReset">Reset target to my daily budget</button>' : ''}
  </div>`;
}

function renderHome(opts = {}) {
  const done = store.get();
  const st = getTodayPlan(PLAN_LESSONS, done, opts);
  const items = st.plan.items;
  const planned = items.reduce((a, i) => a + i.min, 0), finished = items.filter((i) => i.done).reduce((a, i) => a + i.min, 0);
  const pct = planned ? Math.round((finished / planned) * 100) : 100;
  const total = PLAN_LESSONS.length, learned = PLAN_LESSONS.filter((l) => done.has(l.key)).length;
  const core = PLAN_LESSONS.filter((l) => l.w === 3), coreDone = core.filter((l) => done.has(l.key)).length;
  const leftMin = PLAN_LESSONS.filter((l) => !done.has(l.key)).reduce((a, l) => a + l.min, 0);
  const sc = getSchedule(PLAN_LESSONS, done, st.budget);
  const tomorrow = todayStr(new Date(Date.now() + 864e5));
  const dueTomorrow = PLAN_LESSONS.filter((l) => done.has(l.key) && isDue(st.reviews[l.key], tomorrow)).length;
  const row = (i) => {
    const m = META[i.key]; if (!m) return '';
    return `<div class="td-item k-${i.kind}${i.done ? ' done' : ''}">
      <a href="${planLink(i)}"><img src="${ICON(m.s.icon)}" alt=""><div><b>${esc(m.s.title)}</b>
      <span>${esc(m.t.title)} · ${KIND[i.kind].label} · ~${i.min} min</span></div></a>
      <button class="td-check" data-key="${i.key}" data-kind="${i.kind}" aria-pressed="${i.done}" aria-label="${i.done ? 'Done' : 'Mark done'}: ${esc(m.s.title)}">${i.done ? '✓' : ''}</button></div>`;
  };
  const qh = quizHistory(), qToday = qh[todayStr()], qStreak = streak(qh, todayStr());
  const quizRow = () => {
    const i = items.find((x) => x.kind === 'quiz'); if (!i) return '';
    const rest = items.filter((x) => x.kind !== 'quiz' && !x.done).length;
    const sub = qToday ? `Score ${qToday.pct}%${qToday.attempts > 1 ? ` · best ${qToday.best}%` : ''} · retake any time`
      : rest ? `~${i.min} min · unlocks after the other ${rest} item${rest === 1 ? '' : 's'} · or take it now` : `~${i.min} min · ready! ~16 questions on today's lessons`;
    return `<div class="td-group"><div class="td-gh">🏁 Finish: daily quiz <span>check it stuck${qStreak ? ` · 🔥 ${qStreak}-day streak` : ''}</span></div>
      <div class="td-item k-quiz${i.done ? ' done' : ''}${!rest && !i.done ? ' ready' : ''}"><a href="quiz.html"><span class="td-qi">${qToday ? `${qToday.pct}%` : '?'}</span><div><b>Today's quiz</b>
      <span>${sub}</span></div></a><span class="td-check" aria-hidden="true">${i.done ? '✓' : ''}</span></div></div>`;
  };
  const group = (kind, title, sub) => { const g = items.filter((i) => i.kind === kind); return g.length ? `<div class="td-group"><div class="td-gh">${KIND[kind].icon} ${title} <span>${sub}</span></div>${g.map(row).join('')}</div>` : ''; };
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });

  $('#main').innerHTML = `
    <h1>Dev Interview Prep</h1>
    <p class="lead">Backend and full-stack: Node.js, TypeScript, AWS, databases, system design and AI. Every concept: a picture to remember, an interactive visual, then the interview answer.</p>
    <section class="today">
      <div class="td-head"><div><h2>Today's plan</h2><div class="muted">${date} · a mix from different topics, fixed for today</div></div>
        <label class="td-budget">Time today <select id="budget">${BUDGETS.map(([v, l]) => `<option value="${v}"${v === st.budget ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="td-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i><span>${pct}%</span></div>
      <div class="td-stats">${fmtMin(finished)} of ${fmtMin(planned)} · ${items.filter((i) => i.done).length} of ${items.length} done</div>
      ${pct === 100 && items.length ? '<div class="td-win">🎉 Done for today. Tomorrow\'s plan brings back what\'s due and adds new topics.</div>' : ''}
      ${group('review', 'Warm-up: quick reviews', 'spaced repetition, due today')}
      ${group('new', 'Learn', 'new lessons from different topics')}
      ${group('drill', 'Speak it', 'interview drill, out loud')}
      ${quizRow()}
      ${items.length ? '' : '<p class="muted">Nothing planned. Pick any topic below.</p>'}
      <button class="td-more" id="addMore">+ Add one more lesson</button>
    </section>
    <section class="overall">
      <div class="ov-row"><b>Syllabus covered</b><span>${learned} / ${total} lessons · ${Math.round((learned / total) * 100)}%</span></div>
      <div class="td-bar slim"><i style="width:${(learned / total) * 100}%"></i></div>
      <div class="ov-row"><b>Interview-critical lessons</b><span>${coreDone} / ${core.length}</span></div>
      <div class="td-bar slim core"><i style="width:${(coreDone / core.length) * 100}%"></i></div>
      <div class="ov-notes">${learned < total ? '' : '✅ Everything covered. Daily plans now keep it fresh with reviews and drills · '}${dueTomorrow} review${dueTomorrow === 1 ? '' : 's'} due tomorrow</div>
      ${scheduleCard(sc)}
    </section>
    <section class="home-prac" id="resumeCard"></section>
    ${(() => {
      const ps = pracState(), pDone = PRACS.filter((x) => ps[x.id]?.status === 'done').length, nx = suggestPractical();
      return `<section class="home-prac"><div class="ov-row"><h2>🧪 Practicals</h2><a href="practicals.html">All ${PRACS.length} ›</a></div>
        <p class="muted">Hands-on, the way the job is: fix bugs against failing tests, implement building blocks, design and self-score, build &amp; deploy, debug incidents. ${pDone} / ${PRACS.length} done.</p>
        ${nx ? `<div class="pr-grid one">${pracCard(nx, ' · suggested next')}</div>` : '<p>✅ All practicals done. Redo the designs from memory to keep them sharp.</p>'}</section>`;
    })()}
    <h2 class="all-h">All topics</h2>
    <div class="grid">${topics.map((t) => {
      const n = t.subtopics.length, d = t.subtopics.filter((s) => done.has(`${t.id}/${s.id}`)).length;
      const inner = `<div class="row"><img class="ic" src="${ICON(t.icon)}" alt=""><div>
        <div class="t">${esc(t.title)}</div><div class="s">${esc(t.blurb)}</div></div></div>
        ${t.soon ? '<div style="margin-top:8px"><span class="pill">Coming soon</span></div>'
          : `<div class="progress"><i style="width:${n ? (d / n) * 100 : 0}%"></i></div><div class="s" style="margin-top:4px">${d} / ${n} done</div>`}`;
      return t.soon ? `<div class="card soon">${inner}</div>` : `<a class="card" href="topic.html?t=${t.id}">${inner}</a>`;
    }).join('')}</div>`;

  mountHomeCard($('#resumeCard'));
  $('#budget').onchange = (e) => renderHome({ budget: +e.target.value });
  $('#addMore').onclick = () => { addOneMore(PLAN_LESSONS, store.get()); renderHome(); };
  const scS = $('#scStart'), scT = $('#scTarget');
  if (scS) scS.onchange = () => { if (scS.value && scS.value <= todayStr()) { setStart(scS.value); renderHome(); } };
  if (scT) scT.onchange = () => { setTarget(scT.value); renderHome(); };
  $('#scReset')?.addEventListener('click', () => { setTarget(null); renderHome(); });
  document.querySelectorAll('button.td-check').forEach((b) => {
    b.onclick = () => {
      const { key, kind } = b.dataset;
      if (kind === 'new') markLearned(key, !store.get().has(key));
      else if (b.getAttribute('aria-pressed') !== 'true') completeItem(key, kind, store.get());
      renderHome();
    };
  });
}

// banner on a lesson page that is part of today's plan
function planBanner(key) {
  const st = getTodayPlan(PLAN_LESSONS, store.get());
  const items = st.plan.items;
  const idx = items.findIndex((i) => i.key === key && (params.get('plan') ? i.kind === params.get('plan') : true));
  if (idx < 0) return '';
  const it = items[idx];
  const next = items.find((i, j) => j !== idx && !i.done);
  const m = next && (next.kind === 'quiz' ? { s: { title: "Today's quiz 🏁" } } : META[next.key]);
  return `<div class="planbar k-${it.kind}${it.done ? ' done' : ''}" id="planbar">
    <div class="pb-top"><span class="pb-tag">${KIND[it.kind].icon} Today's plan · ${idx + 1} of ${items.length} · ${KIND[it.kind].label} · ~${it.min} min</span>
      <a href="index.html" class="pb-home">Plan ›</a></div>
    <div class="pb-how">${KIND[it.kind].how}</div>
    <div class="pb-actions"><button class="pb-done" id="pbDone" data-kind="${it.kind}" ${it.done ? 'disabled' : ''}>${it.done ? '✓ Done' : it.kind === 'new' ? '✓ Mark learned' : '✓ Mark done'}</button>
      ${m ? `<a class="pb-next" href="${planLink(next)}">Next: ${esc(m.s.title)} ›</a>` : '<span class="pb-fin">Last item. 🎉</span>'}</div></div>`;
}
function wirePlanBanner(key) {
  const b = $('#pbDone'); if (!b) return;
  b.onclick = () => {
    if (b.dataset.kind === 'new') { markLearned(key, true); const cb = $('#done'); if (cb) cb.checked = true; }
    else completeItem(key, b.dataset.kind, store.get());
    $('#planbar').outerHTML = planBanner(key); wirePlanBanner(key);
  };
}

function renderTopic() {
  const t = getTopic(params.get('t'));
  if (!t) return (location.href = 'index.html');
  document.title = `${t.title} · Dev Interview Prep`;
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
  const tp = practicalsFor((x) => x.topic === t.id || x.related.some((k) => k.startsWith(t.id + '/')));
  if (tp.length) $('#main').insertAdjacentHTML('beforeend', `<div class="group-title">🧪 Practicals for this topic</div><div class="pr-grid">${tp.map((x) => pracCard(x)).join('')}</div>`);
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
  document.title = `${meta.title} · Dev Interview Prep`;
  crumbs(`<a href="index.html">Home</a> › <a href="topic.html?t=${t.id}">${esc(t.title)}</a>`);

  let { default: c } = await import(`../../data/${t.id}/${meta.id}.js?v=__V__`);
  // the lesson's own visual (data/<topic>/visual/<id>.js); lessons without scenarios there use their architecture scene
  let vis = null;
  try { vis = (await import(`../../data/${t.id}/visual/${meta.id}.js?v=__V__`)).default; } catch (e) { /* none */ }
  ({ c, vis } = withPack(key, c, vis));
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
  const practice = practicalsFor((x) => x.related.includes(`${t.id}/${sid}`));
  const done = store.get();
  const prev = t.subtopics[idx - 1], next = t.subtopics[idx + 1];
  const DIR = { in: 'sends to', out: 'called by', both: 'both ways' };
  const DIRT = { in: `→ ${meta.title}`, out: `${meta.title} →`, both: '⇄' };

  const panels = {
    qa: `${t.id === 'behavioral' ? '<div class="resume" id="angle"></div>' : ''}<div class="pitch"><b>Your 30-second answer</b>${c.pitch}</div>
      ${c.qa.map((x) => `<details class="qa"><summary>${x.q}</summary><div class="a">${x.a}</div></details>`).join('')}
      ${t.id === 'behavioral' ? '' : '<div class="resume" id="angle"></div>'}`,
    how: `<div class="concepts">${c.concepts.map((x) => `<div class="card concept"><h3>${x.h}</h3>${x.html}</div>`).join('')}</div>
      <div class="two"><div class="card use"><h3>Use it when</h3><ul>${c.use.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <div class="card avoid"><h3>Think twice when</h3><ul>${c.avoid.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>`,
    fail: `<div class="fails">${c.failures.map((f) => `<div class="card fail"><div class="w">${f.w}</div><p>${f.why}</p><p class="fix"><b>Fix:</b> ${f.fix}</p></div>`).join('')}</div>`,
    nums: `<table class="limits">${c.limits.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`,
    conn: `${conn.length ? `<div class="conns">${conn.map((k) => `<div class="conn"><img src="${ICON(k.icon)}" alt="">
        <div><div class="ct">${k.link ? `<a href="${k.link}">${esc(k.name)}</a>` : esc(k.name)} <span class="dir d-${k.dir}" title="${DIR[k.dir] || ''}">${esc(DIRT[k.dir] || '')}</span></div>
        <div class="how">${esc(k.how)}</div><div class="why">${k.why}</div></div></div>`).join('')}</div>` : ''}
      ${related.length ? `<div class="chips">${related.map(({ s, rt }) => `<a href="learn.html?t=${rt}&s=${s.id}"><img src="${ICON(s.icon)}" alt="">${esc(s.title)}</a>`).join('')}</div>` : ''}
      ${practice.length ? `<h3 class="pr-h3">🧪 Practice it</h3><div class="pr-grid">${practice.map((x) => pracCard(x)).join('')}</div>` : ''}`,
  };
  const avail = PANELS.filter(([id]) => id !== 'conn' || conn.length || related.length || practice.length);
  if (!avail.some(([id]) => id === lastPanel)) lastPanel = 'qa';

  $('#main').innerHTML = `
    <div class="sub-head"><img src="${ICON(meta.icon)}" alt=""><div><h1>${esc(c.title || meta.title)}</h1>
      <div class="muted">${esc(meta.tagline)}</div></div></div>
    <div class="actions">
      <button class="btn-audio" id="listenOne">🎧 Listen</button>
      ${next ? `<button class="btn-audio ghost" id="listenRest" title="Listen from here to the end of ${esc(t.title)}">🎧 Play the rest of the topic</button>` : ''}
      <label class="done-toggle"><input type="checkbox" id="done" ${done.has(key) ? 'checked' : ''}> Revised</label>
    </div>
    ${planBanner(key)}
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
  mountAngle($('#angle'), key, meta);
  $('#done').onchange = (e) => {
    markLearned(key, e.target.checked);
    const pb = $('#planbar'); if (pb) { pb.outerHTML = planBanner(key); wirePlanBanner(key); }
  };
  wirePlanBanner(key);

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


// ---------- daily quiz ----------
const QZ_MSG = [[90, '🏆 Interview-ready on today\'s lessons.'], [75, '💪 Strong. A couple of gaps, and they\'re back for review tomorrow.'], [55, '👍 Good start. The red lessons come back tomorrow, and the second pass sticks better.'], [0, '🌱 Normal for day one of a topic. Re-read the cards for the red lessons, then retake.']];
async function renderQuiz() {
  crumbs('<a href="index.html">Home</a> › Today\'s quiz');
  const today = todayStr();
  const st = getTodayPlan(PLAN_LESSONS, store.get());
  const rank = { new: 0, drill: 1, review: 2 };
  let keys = st.plan.items.filter((i) => i.kind !== 'quiz').sort((a, b) => (b.done - a.done) || rank[a.kind] - rank[b.kind]).map((i) => i.key);
  if (keys.length < 3) keys = [...new Set([...keys, ...[...store.get()].reverse()])].slice(0, 8);
  const main = $('#main');
  if (keys.length < 2) { main.innerHTML = '<h1>Today\'s quiz</h1><p class="lead">Learn a couple of lessons first. The quiz is built from them.</p><a class="btn" href="index.html">Back to today\'s plan</a>'; return; }
  const attempt = (quizHistory()[today]?.attempts || 0);
  const unfinished = st.plan.items.filter((i) => i.kind !== 'quiz' && !i.done).length;
  main.innerHTML = '<div class="qz"><p class="muted">Building your quiz…</p></div>';
  const qs = await buildQuiz(keys, `${today}#${attempt}`);
  let i = 0, score = 0, run = 0, bestRun = 0;
  const t0 = Date.now(), log = [];
  const box = main.querySelector('.qz');

  const intro = () => {
    const lessons = [...new Set(qs.map((q) => q.title))];
    box.innerHTML = `<h1>Today's quiz 🏁</h1>
      <p class="lead">${qs.length} questions · ~15 min · on ${lessons.length} lessons from today's plan.</p>
      ${unfinished ? `<div class="qz-warn">${unfinished} plan item${unfinished === 1 ? ' is' : 's are'} still open. You can take the quiz now and retake it later.</div>` : ''}
      <ul class="qz-rules"><li><b>Tap an answer</b>: you'll see right away if it's correct, and why.</li>
      <li><b>🎤 Say it</b> questions: answer <i>out loud</i> as in an interview, then reveal the model answer and rate yourself honestly.</li>
      <li>Lessons you miss come back as reviews <b>tomorrow</b>.</li></ul>
      <div class="qz-chips">${lessons.map((l) => `<span class="pill">${esc(l)}</span>`).join('')}</div>
      <button class="btn qz-go" id="qzGo">Start quiz ›</button>`;
    $('#qzGo').onclick = show;
  };
  const head = (q) => `<div class="qz-top"><span>Question ${i + 1} / ${qs.length}</span><span>${run >= 3 ? `🔥 ${run} in a row · ` : ''}Score ${fmtPts(score)}</span></div>
    <div class="td-bar slim"><i style="width:${(i / qs.length) * 100}%"></i></div>
    <div class="qz-tag"><span class="pill">${q.kind === 'recall' ? '🎤 ' : ''}${esc(q.type)}</span> <span class="muted">${esc(q.title)} · ${esc(q.topic)}</span></div>`;
  const fmtPts = (n) => (Number.isInteger(n) ? n : n.toFixed(1));
  const record = (q, pts) => { score += pts; log.push({ q, pts }); if (pts === 1) { run++; bestRun = Math.max(bestRun, run); } else run = 0; };
  const nextBtn = () => `<button class="btn qz-next" id="qzNext">${i + 1 < qs.length ? 'Next ›' : 'See my score ›'}</button>`;
  const wireNext = () => { const b = $('#qzNext'); b.focus({ preventScroll: true }); b.onclick = () => { i++; i < qs.length ? show() : finish(); }; };

  function show() {
    const q = qs[i];
    window.scrollTo({ top: 0 });
    if (q.kind === 'mcq') {
      box.innerHTML = `${head(q)}<div class="qz-q">${q.prompt}</div>
        <div class="qz-opts">${q.options.map((o, j) => `<button class="qz-opt" data-j="${j}"><span class="qz-l">${'ABCD'[j]}</span><span>${o}</span></button>`).join('')}</div><div id="qzFb"></div>`;
      box.querySelectorAll('.qz-opt').forEach((b) => (b.onclick = () => {
        const j = +b.dataset.j, ok = j === q.answer;
        box.querySelectorAll('.qz-opt').forEach((x) => { x.disabled = true; if (+x.dataset.j === q.answer) x.classList.add('ok'); });
        if (!ok) b.classList.add('bad');
        record(q, ok ? 1 : 0);
        $('#qzFb').innerHTML = `<div class="qz-fb ${ok ? 'ok' : 'bad'}"><b>${ok ? ['Correct! ✅', 'Nailed it ✅', 'Yes ✅'][i % 3] : 'Not quite ❌'}</b> ${q.explain}
          <a href="learn.html?t=${q.key.replace('/', '&s=')}" target="_blank" rel="noopener">Open lesson ↗</a></div>${nextBtn()}`;
        wireNext();
      }));
    } else {
      box.innerHTML = `${head(q)}<div class="qz-q">🎤 <b>${esc(q.prompt)}</b></div>
        <p class="muted">Answer out loud in 30–60 seconds, like the interviewer just asked. Then reveal.</p>
        <button class="btn" id="qzReveal">Reveal the model answer</button><div id="qzFb"></div>`;
      $('#qzReveal').onclick = () => {
        $('#qzReveal').remove();
        $('#qzFb').innerHTML = `<div class="qz-ans">${q.answer}</div><p class="qz-rate-h">How close was yours?</p>
          <div class="qz-rate"><button data-p="1">✅ Got it</button><button data-p="0.5">🤏 Partly</button><button data-p="0">❌ Missed it</button></div>`;
        box.querySelectorAll('.qz-rate button').forEach((b) => (b.onclick = () => {
          record(q, +b.dataset.p);
          box.querySelectorAll('.qz-rate button').forEach((x) => { x.disabled = true; x.classList.toggle('on', x === b); });
          $('#qzFb').insertAdjacentHTML('beforeend', nextBtn()); wireNext();
        }));
      };
    }
  }

  function finish() {
    const pct = Math.round((score / qs.length) * 100);
    const by = {};
    for (const { q, pts } of log) { const b = (by[q.key] ||= { title: q.title, topic: q.topic, got: 0, n: 0 }); b.got += pts; b.n++; }
    const weak = Object.keys(by).filter((k) => by[k].got / by[k].n < 0.6);
    const prevBest = quizHistory()[today]?.best ?? null;
    const h = saveResult(today, pct, weak);
    markWeak(weak);
    completeItem('quiz', 'quiz', store.get());
    const days = streak(h, today), mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    const past = Object.entries(h).filter(([d]) => d < today).sort().slice(-6);
    const msg = QZ_MSG.find(([m]) => pct >= m)[1];
    const C = 2 * Math.PI * 52;
    box.innerHTML = `<h1>Your score</h1>
      <div class="qz-score">
        <svg viewBox="0 0 120 120" class="qz-ring"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg ${pct >= 75 ? 'hi' : pct >= 55 ? 'mid' : 'lo'}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/>
          <text x="60" y="58" text-anchor="middle" class="pct">${pct}%</text><text x="60" y="80" text-anchor="middle" class="sub">${fmtPts(score)} / ${qs.length}</text></svg>
        <div><p class="qz-msg">${msg}</p>
          <div class="qz-stats"><span>🔥 <b>${days}</b>-day streak</span><span>⚡ Best run <b>${bestRun}</b></span><span>⏱ <b>${mins}</b> min</span>
          ${prevBest !== null ? `<span>${pct > prevBest ? `📈 New best (was ${prevBest}%)` : `Best today <b>${Math.max(prevBest, pct)}%</b>`}</span>` : ''}</div></div></div>
      ${past.length ? `<div class="qz-hist"><b>Last quizzes</b>${[...past, [today, { pct }]].map(([d, r]) => `<div class="qz-hb" title="${d}"><i style="height:${Math.max(4, r.pct)}%"></i><span>${d.slice(8)}</span></div>`).join('')}</div>` : ''}
      <h2>By lesson</h2>
      <div class="qz-by">${Object.entries(by).sort((a, b) => a[1].got / a[1].n - b[1].got / b[1].n).map(([k, b]) => {
        const r = b.got / b.n;
        return `<a class="qz-bl ${r >= 0.8 ? 'ok' : r >= 0.6 ? 'mid' : 'bad'}" href="learn.html?t=${k.replace('/', '&s=')}"><span>${r >= 0.8 ? '✅' : r >= 0.6 ? '🟡' : '🔁'}</span><div><b>${esc(b.title)}</b><span>${esc(b.topic)} · ${fmtPts(b.got)}/${b.n}${r < 0.6 ? ' · back for review tomorrow' : ''}</span></div></a>`;
      }).join('')}</div>
      <div class="qz-end"><a class="btn" href="index.html">Back to today's plan</a>
        ${log.some((x) => x.pts < 1) ? '<button class="btn ghost" id="qzMiss">Review my mistakes</button>' : ''}
        <button class="btn ghost" id="qzAgain">Retake with new questions</button></div>
      <div id="qzMissBox"></div>`;
    $('#qzAgain').onclick = () => renderQuiz();
    const mb = $('#qzMiss');
    if (mb) mb.onclick = () => {
      mb.remove();
      $('#qzMissBox').innerHTML = `<h2>Mistakes</h2>${log.filter((x) => x.pts < 1).map(({ q }) => `<div class="qz-mis"><div class="muted">${esc(q.title)} · ${esc(q.type)}</div>
        <div class="qz-q">${q.kind === 'mcq' ? q.prompt : esc(q.prompt)}</div><div class="qz-fb ok">${q.kind === 'mcq' ? `<b>Answer:</b> ${q.options[q.answer]}` : q.answer}</div></div>`).join('')}`;
    };
    window.scrollTo({ top: 0 });
  }
  intro();
}

const page = document.body.dataset.page;
({ home: renderHome, topic: renderTopic, learn: renderLearn, quiz: renderQuiz, practicals: renderPracticals, practical: renderPractical, resume: renderResumePage })[page]?.();

// coming back with the Back button shows a cached page: refresh the plan so ticks made on a lesson appear
window.addEventListener('pageshow', (e) => { if (e.persisted && page === 'home') renderHome(); });
