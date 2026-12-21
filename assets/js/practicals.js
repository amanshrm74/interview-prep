// Practicals: hands-on exercises. Five kinds, one page each:
//   fix / build  → code editor + tests run in a Web Worker
//   design       → write your design per section, score it against a rubric, compare with a reference
//   lab          → milestones you build on your own machine / cloud account, with "done when" checks
//   debug        → incident evidence (metrics, logs, code), your diagnosis, root cause, fix plan
import { topics } from '../../data/topics.js?v=__V__';
import { practicals, TYPES } from '../../data/practicals/index.js?v=__V__';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = (n) => `assets/icons/${n}.svg`;
const params = new URLSearchParams(location.search);
const META = Object.fromEntries(topics.flatMap((t) => t.subtopics.map((s) => [`${t.id}/${s.id}`, { t, s }])));
const TOPIC = Object.fromEntries(topics.map((t) => [t.id, t]));
const fmtMin = (m) => (m >= 60 ? `~${Math.round((m / 60) * 2) / 2} h` : `~${m} min`);
const dots = (d) => `<span class="pr-diff" title="${['', 'Easy', 'Medium', 'Hard'][d]}">${'●'.repeat(d)}${'○'.repeat(3 - d)}</span>`;

// ---------- progress (localStorage) ----------
const KEY = 'ip-prac';
export const pracState = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };
const getP = (id) => pracState()[id] || {};
const setP = (id, patch) => { const all = pracState(); all[id] = { ...(all[id] || {}), ...patch, at: Date.now() }; save(all); return all[id]; };
const learned = () => { try { return new Set(JSON.parse(localStorage.getItem('ip-done')) || []); } catch { return new Set(); } };

// Next practical worth doing: resume a started one, else the one whose lessons you've learned most, easiest/shortest first.
export function suggestPractical() {
  const st = pracState(), done = learned();
  const cand = practicals.filter((p) => st[p.id]?.status !== 'done');
  if (!cand.length) return null;
  const score = (p) => (st[p.id]?.status === 'started' ? 100 : 0) + (p.related.filter((k) => done.has(k)).length / p.related.length) * 10 - p.diff * 1.5 - p.min / 60;
  return cand.sort((a, b) => score(b) - score(a))[0];
}
export const practicalsFor = (pred) => practicals.filter(pred);

const statusBadge = (id) => { const s = getP(id).status; return s === 'done' ? '<span class="pill done">✓ done</span>' : s === 'started' ? '<span class="pill started">in progress</span>' : ''; };
export function pracCard(p, extra = '') {
  const T = TYPES[p.type];
  return `<a class="pr-card t-${p.type}" href="practical.html?id=${p.id}"><div class="pr-ty">${T.icon} ${T.label}</div>
    <div class="pr-t">${esc(p.title)} ${statusBadge(p.id)}</div><div class="pr-b">${esc(p.blurb)}</div>
    <div class="pr-m">${dots(p.diff)} · ${fmtMin(p.min)} · ${esc(TOPIC[p.topic]?.title || '')}${extra}</div></a>`;
}

// ---------- list page ----------
export function renderPracticals() {
  document.title = 'Practicals · Dev Interview Prep';
  $('#crumbs').innerHTML = '<a href="index.html">Home</a> › Practicals';
  const st = pracState();
  const doneN = practicals.filter((p) => st[p.id]?.status === 'done').length;
  let type = params.get('type') || 'all', topic = params.get('topic') || 'all';
  const next = suggestPractical();
  $('#main').innerHTML = `
    <h1>Practicals</h1>
    <p class="lead">Do the job, don't just read about it: fix real bugs, implement core building blocks against tests, design systems and score yourself, build and deploy on your own machine or cloud, and debug incidents from evidence. Every solution is yours; references are there to compare with afterwards.</p>
    <div class="ov-row"><b>Practicals done</b><span>${doneN} / ${practicals.length}</span></div>
    <div class="td-bar slim"><i style="width:${(doneN / practicals.length) * 100}%"></i></div>
    <div class="pr-types">${Object.entries(TYPES).map(([k, t]) => `<div><b>${t.icon} ${t.label}</b><span>${t.how}</span></div>`).join('')}</div>
    ${next ? `<h2 class="all-h">Suggested next</h2><div class="pr-grid one">${pracCard(next, next.related.some((k) => learned().has(k)) ? ' · builds on lessons you\'ve covered' : ' · a short one to start with')}</div>` : ''}
    <div class="pr-filter" role="group" aria-label="Filter by type">
      <button data-type="all">All ${practicals.length}</button>
      ${Object.entries(TYPES).map(([k, t]) => `<button data-type="${k}">${t.icon} ${t.label} ${practicals.filter((p) => p.type === k).length}</button>`).join('')}
      <select id="prTopic" aria-label="Filter by topic"><option value="all">All topics</option>${topics.filter((t) => practicals.some((p) => p.topic === t.id || p.related.some((k) => k.startsWith(t.id + '/')))).map((t) => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select>
    </div>
    <div class="pr-grid" id="prList"></div>`;
  const draw = () => {
    const list = practicals.filter((p) => (type === 'all' || p.type === type) && (topic === 'all' || p.topic === topic || p.related.some((k) => k.startsWith(topic + '/'))));
    $('#prList').innerHTML = list.map((p) => pracCard(p)).join('') || '<p class="muted">Nothing matches these filters.</p>';
    $$('.pr-filter button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === type));
    $('#prTopic').value = topic;
    const u = new URL(location.href); u.searchParams.set('type', type); u.searchParams.set('topic', topic); history.replaceState(null, '', u);
  };
  $$('.pr-filter button').forEach((b) => (b.onclick = () => { type = b.dataset.type; draw(); }));
  $('#prTopic').onchange = (e) => { topic = e.target.value; draw(); };
  draw();
}

// ---------- detail page ----------
export async function renderPractical() {
  const idx = practicals.findIndex((p) => p.id === params.get('id'));
  if (idx < 0) return (location.href = 'practicals.html');
  const p = practicals[idx], T = TYPES[p.type];
  const c = (await import(`../../data/practicals/${p.id}.js?v=__V__`)).default;
  document.title = `${p.title} · Practicals`;
  $('#crumbs').innerHTML = '<a href="index.html">Home</a> › <a href="practicals.html">Practicals</a>';
  const prev = practicals[idx - 1], next = practicals[idx + 1];
  const reqs = c.requirements || c.constraints;
  $('#main').innerHTML = `
    <div class="pr-head"><span class="pr-ty t-${p.type}">${T.icon} ${T.label}</span> ${dots(p.diff)} <span class="muted">· ${fmtMin(p.min)} · ${esc(TOPIC[p.topic]?.title || '')}</span> <span id="prStatus">${statusBadge(p.id)}</span></div>
    <h1>${esc(p.title)}</h1>
    <div class="ticket"><div class="tk-id">${esc(c.ticket)}</div><p>${c.brief}</p>
      ${reqs ? `<b>${c.requirements ? 'Acceptance criteria' : 'Constraints'}</b><ul>${reqs.map((r) => `<li>${r}</li>`).join('')}</ul>` : ''}
      ${c.choices ? `<div class="pr-choices">${c.choices.map((ch, i) => `<div><b>${esc(ch.h)}:</b> ${ch.options.map((o) => `<button class="chip-btn" data-ch="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`).join('')}<div class="muted small">Your choice; there's no wrong stack. Pick the one you'd defend in an interview.</div></div>` : ''}
    </div>
    <div id="work"></div>
    ${c.hints?.length && p.type !== 'lab' ? `<section class="pr-sec"><h2>Hints</h2><div id="hints"></div><button class="btn ghost" id="hintBtn">Show hint 1 of ${c.hints.length}</button></section>` : ''}
    <section class="pr-sec"><h2>Interview follow-ups</h2><p class="muted">What an interviewer asks after you present this. Answer aloud first.</p>
      ${c.followups.map((x) => `<details class="qa"><summary>${x.q}</summary><div class="a">${x.a}</div></details>`).join('')}</section>
    <section class="pr-sec"><h2>Lessons behind it</h2><div class="chips">${p.related.map((k) => META[k] && `<a href="learn.html?t=${META[k].t.id}&s=${META[k].s.id}"><img src="${ICON(META[k].s.icon)}" alt="">${esc(META[k].s.title)}</a>`).filter(Boolean).join('')}</div></section>
    <div class="pr-nav">${prev ? `<a href="practical.html?id=${prev.id}">‹ ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="practical.html?id=${next.id}">${esc(next.title)} ›</a>` : ''}</div>`;

  // choices
  const chosen = getP(p.id).choices || {};
  $$('.chip-btn').forEach((b) => {
    b.setAttribute('aria-pressed', chosen[b.dataset.ch] === b.dataset.v);
    b.onclick = () => { chosen[b.dataset.ch] = b.dataset.v; setP(p.id, { choices: chosen, status: getP(p.id).status || 'started' }); $$(`.chip-btn[data-ch="${b.dataset.ch}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); refreshStatus(p.id); };
  });
  // hints
  const hb = $('#hintBtn');
  if (hb) {
    const show = (n) => { $('#hints').innerHTML = c.hints.slice(0, n).map((h, i) => `<div class="hint"><b>Hint ${i + 1}</b> ${h}</div>`).join(''); hb.textContent = n < c.hints.length ? `Show hint ${n + 1} of ${c.hints.length}` : 'All hints shown'; hb.disabled = n >= c.hints.length; };
    show(getP(p.id).hints || 0);
    hb.onclick = () => { const n = (getP(p.id).hints || 0) + 1; setP(p.id, { hints: n }); show(n); };
  }
  ({ fix: codeWork, build: codeWork, design: designWork, lab: labWork, debug: debugWork })[p.type](p, c, $('#work'));
}

function refreshStatus(id) { const el = $('#prStatus'); if (el) el.innerHTML = statusBadge(id); }
function markDone(id, extra = {}) { setP(id, { status: 'done', ...extra }); refreshStatus(id); }

// ---------- fix / build: editor + tests ----------
const fetchText = (id, f) => fetch(`data/practicals/code/${id}/${f}?v=__V__`).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.text(); });

function runInWorker(code, tests, ms = 12000) {
  return new Promise((resolve) => {
    const w = new Worker(new URL('./runner-worker.js?v=__V__', import.meta.url), { type: 'module' });
    const t = setTimeout(() => { w.terminate(); resolve({ error: `Stopped after ${ms / 1000} s: an infinite loop, or a promise that never settles?`, results: [], logs: [] }); }, ms);
    w.onmessage = (e) => { clearTimeout(t); w.terminate(); resolve(e.data); };
    w.onerror = (e) => { clearTimeout(t); w.terminate(); resolve({ error: e.message || 'Worker error', results: [], logs: [] }); e.preventDefault(); };
    w.postMessage({ code, tests });
  });
}

async function codeWork(p, c, el) {
  el.innerHTML = '<p class="muted">Loading the code…</p>';
  const [starter, tests] = await Promise.all([fetchText(p.id, 'starter.js'), fetchText(p.id, 'tests.js')]);
  const saved = getP(p.id);
  el.innerHTML = `
    <section class="pr-sec"><h2>${p.type === 'fix' ? 'Fix it' : 'Build it'} <span class="muted small">JavaScript · runs in your browser</span></h2>
      <div class="ed-bar"><button class="btn" id="run">▶ Run tests</button><span class="muted small kbd">Ctrl/⌘ + Enter</span>
        <span class="ed-sp"></span><button class="btn ghost small" id="reset">Reset to starter</button></div>
      <div class="editor"><pre class="ed-gut" aria-hidden="true"></pre><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code editor"></textarea></div>
      <div id="out" class="ed-out" aria-live="polite"><p class="muted">Run the tests to see where you stand.${p.type === 'fix' ? ' Most of them fail right now; that\'s the bug.' : ''}</p></div>
      <details class="ed-tests"><summary>See the test file</summary><pre>${esc(tests)}</pre></details>
      <div id="afterPass"></div>
      <details class="ed-sol" id="solBox"><summary>Show the reference solution</summary><div id="sol"><p class="muted">Try first: the learning is in the struggle. Your own solution only has to pass the tests.</p><button class="btn ghost small" id="solBtn">Yes, show it</button></div></details>
    </section>`;
  const ta = $('#code'), gut = $('.ed-gut');
  ta.value = saved.code ?? starter;
  const lines = () => { gut.textContent = Array.from({ length: ta.value.split('\n').length }, (_, i) => i + 1).join('\n'); gut.scrollTop = ta.scrollTop; };
  lines();
  let tmr;
  ta.addEventListener('input', () => { lines(); clearTimeout(tmr); tmr = setTimeout(() => setP(p.id, { code: ta.value, status: getP(p.id).status || 'started' }), 400); });
  ta.addEventListener('scroll', () => { gut.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { // keep indentation
      const before = ta.value.slice(0, ta.selectionStart), ind = before.slice(before.lastIndexOf('\n') + 1).match(/^\s*/)[0] + (/[{([]\s*$/.test(before) ? '  ' : '');
      e.preventDefault(); ta.setRangeText('\n' + ind, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input'));
    }
  });
  $('#reset').onclick = () => { if (confirm('Replace your code with the original starter?')) { ta.value = starter; ta.dispatchEvent(new Event('input')); } };
  $('#solBtn').onclick = async () => {
    const sol = await fetchText(p.id, 'solution.js');
    setP(p.id, { sawSolution: true });
    $('#sol').innerHTML = `<pre class="code">${esc(sol)}</pre><button class="btn ghost small" id="useSol">Load it into the editor</button>`;
    $('#useSol').onclick = () => { if (confirm('Replace your code with the reference solution?')) { ta.value = sol; ta.dispatchEvent(new Event('input')); } };
  };
  const out = $('#out');
  async function run() {
    setP(p.id, { code: ta.value, status: getP(p.id).status || 'started' });
    $('#run').disabled = true; out.innerHTML = '<p class="muted">Running…</p>';
    const r = await runInWorker(ta.value, tests);
    $('#run').disabled = false;
    const pass = r.results.filter((x) => x.ok).length, n = r.results.length, all = !r.error && n && pass === n;
    out.innerHTML = `
      ${r.error ? `<div class="ed-err"><b>Your code didn't run</b><pre>${esc(r.error)}</pre></div>` : `<div class="ed-sum ${all ? 'ok' : ''}"><b>${pass} / ${n} tests passing</b><div class="td-bar slim"><i style="width:${n ? (pass / n) * 100 : 0}%"></i></div></div>`}
      <ul class="ed-res">${r.results.map((x) => `<li class="${x.ok ? 'ok' : 'bad'}"><span>${x.ok ? '✓' : '✗'}</span><div><b>${esc(x.name)}</b>${x.ok ? '' : `<div class="msg">${esc(x.msg)}</div>`}</div></li>`).join('')}</ul>
      ${r.logs?.length ? `<details class="ed-logs" open><summary>console (${r.logs.length})</summary><pre>${r.logs.map((l) => `<span class="lg-${l.kind}">${esc(l.text)}</span>`).join('\n')}</pre></details>` : ''}`;
    const best = Math.max(getP(p.id).best || 0, n ? Math.round((pass / n) * 100) : 0);
    setP(p.id, { best });
    if (all) { markDone(p.id); showExplain(); }
  }
  function showExplain() {
    const s = getP(p.id);
    $('#afterPass').innerHTML = `<div class="pr-win">🎉 All tests pass${s.hints ? ` · ${s.hints} hint${s.hints > 1 ? 's' : ''} used` : ' · no hints'}${s.sawSolution ? ' · peeked at the solution' : ''}. Compare your approach with the reference below, then answer the follow-ups aloud.</div>
      <div class="card concept"><h3>What this teaches</h3>${c.explain}</div>`;
  }
  $('#run').onclick = run;
  if (saved.status === 'done') showExplain();
}

// ---------- design: write, self-score, compare ----------
function designWork(p, c, el) {
  const s = getP(p.id), ans = s.answers || {};
  el.innerHTML = `
    <section class="pr-sec"><h2>Your design</h2><p class="muted">Write it as you'd say it in the interview: short bullets are fine. Saved automatically in this browser. Aim for ${fmtMin(p.min)} including the review.</p>
      <div class="ds-secs">${c.sections.map((x, i) => `<div class="ds-sec"><label for="ds${i}"><b>${i + 1}. ${esc(x.h)}</b><span>${x.prompt}</span></label><textarea id="ds${i}" data-i="${i}" rows="4">${esc(ans[i] || '')}</textarea></div>`).join('')}</div>
      <div class="ed-bar"><button class="btn" id="score">Score my design ›</button><span class="muted small" id="wc"></span></div>
      <div id="rubric"></div></section>`;
  const wc = () => { const w = $$('.ds-sec textarea').reduce((a, t) => a + (t.value.trim() ? t.value.trim().split(/\s+/).length : 0), 0); $('#wc').textContent = `${w} words`; return w; };
  wc();
  $$('.ds-sec textarea').forEach((t) => t.addEventListener('input', () => { ans[t.dataset.i] = t.value; setP(p.id, { answers: ans, status: getP(p.id).status || 'started' }); wc(); }));
  const showRubric = () => {
    const ticks = new Set(getP(p.id).ticks || []);
    $('#rubric').innerHTML = `<h3>Self-review: tick only what your design actually covers</h3>
      <ul class="rb">${c.rubric.map((r, i) => `<li><label><input type="checkbox" data-i="${i}" ${ticks.has(i) ? 'checked' : ''}><span><b>${r.item}</b><em>${r.why}</em></span></label></li>`).join('')}</ul>
      <div class="rb-score" id="rbScore"></div>
      <details class="ed-sol" open><summary>Reference design</summary><div class="ref">${c.reference}</div></details>`;
    const upd = () => {
      const t = $$('.rb input').filter((x) => x.checked).map((x) => +x.dataset.i);
      const pct = Math.round((t.length / c.rubric.length) * 100);
      setP(p.id, { ticks: t, score: pct, status: 'done' }); refreshStatus(p.id);
      $('#rbScore').innerHTML = `<b>${pct}%</b> of the senior-level checklist · ${pct >= 80 ? '🏆 Strong, interview-ready' : pct >= 60 ? '💪 Solid; add the missing points to your notes' : '🌱 Study the gaps, then redo it from memory in a few days'}`;
    };
    $$('.rb input').forEach((x) => (x.onchange = upd));
    upd();
  };
  $('#score').onclick = () => { if (wc() < 30 && !confirm('Your design is very short. Score it anyway?')) return; showRubric(); $('#rubric').scrollIntoView({ behavior: 'smooth' }); };
  if (s.ticks) showRubric();
}

// ---------- lab: milestones ----------
function labWork(p, c, el) {
  const s = getP(p.id), ms = new Set(s.ms || []);
  el.innerHTML = `
    <section class="pr-sec"><h2>Milestones</h2><p class="muted">Build it on your machine${/aws|serverless|s3/i.test(p.id) ? ' and AWS account (free tier; destroy it after)' : ''}. Tick a milestone only when its check passes.</p>
      <div class="ov-row"><b>Progress</b><span id="msN"></span></div><div class="td-bar slim"><i id="msBar"></i></div>
      <ol class="ms">${c.milestones.map((m, i) => `<li class="ms-i" data-i="${i}"><label class="ms-h"><input type="checkbox" data-i="${i}" ${ms.has(i) ? 'checked' : ''}><b>${esc(m.h)}</b></label>
        <p>${m.goal}</p><div class="ms-check"><b>Done when:</b> ${m.check}</div>
        ${m.hints.length ? `<details><summary>Hints</summary><ul>${m.hints.map((h) => `<li>${h}</li>`).join('')}</ul></details>` : ''}</li>`).join('')}</ol>
      ${c.files?.length ? `<h3>Starter snippets</h3>${c.files.map((f, i) => `<div class="snip"><div class="snip-h"><b>${esc(f.name)}</b><button class="btn ghost small" data-copy="${i}">Copy</button></div><pre class="code">${esc(f.body)}</pre></div>`).join('')}` : ''}
      ${c.pitfalls?.length ? `<div class="card avoid"><h3>Pitfalls people hit</h3><ul>${c.pitfalls.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : ''}
      <h3>Your notes &amp; decisions</h3><p class="muted small">What you chose and why, the commands that worked, what broke. This is your interview story.</p>
      <textarea id="labNotes" class="notes" rows="5" placeholder="e.g. Chose CDK because… The health check failed until…">${esc(s.notes || '')}</textarea>
    </section>`;
  const upd = () => {
    const t = $$('.ms input').filter((x) => x.checked).map((x) => +x.dataset.i);
    $$('.ms-i').forEach((li) => li.classList.toggle('done', t.includes(+li.dataset.i)));
    $('#msN').textContent = `${t.length} / ${c.milestones.length}`; $('#msBar').style.width = `${(t.length / c.milestones.length) * 100}%`;
    return t;
  };
  upd();
  $$('.ms input').forEach((x) => (x.onchange = () => { const t = upd(); const need = c.milestones.filter((m) => !/^stretch/i.test(m.h)).length; t.length >= need ? markDone(p.id, { ms: t }) : (setP(p.id, { ms: t, status: 'started' }), refreshStatus(p.id)); }));
  $$('[data-copy]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(c.files[b.dataset.copy].body); b.textContent = 'Copied ✓'; } catch { b.textContent = 'Select & copy'; } setTimeout(() => (b.textContent = 'Copy'), 1500); }));
  let tmr;
  $('#labNotes').addEventListener('input', (e) => { clearTimeout(tmr); tmr = setTimeout(() => setP(p.id, { notes: e.target.value, status: getP(p.id).status || 'started' }), 400); });
}

// ---------- debug: evidence → diagnosis → root cause ----------
function spark(series, unit) {
  const W = 320, H = 70, max = Math.max(...series), min = Math.min(0, ...series);
  const x = (i) => 6 + (i * (W - 12)) / (series.length - 1), y = (v) => H - 8 - ((v - min) / (max - min || 1)) * (H - 22);
  const pts = series.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const hi = series.indexOf(max);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Values: ${series.join(', ')}"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/>
    ${series.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2.5"/>`).join('')}<text x="${Math.min(x(hi), W - 60)}" y="11">peak ${max}${unit ? ' ' + unit : ''}</text></svg>`;
}
function debugWork(p, c, el) {
  const s = getP(p.id);
  el.innerHTML = `
    <section class="pr-sec"><h2>Evidence</h2>
      <div class="ev">${c.evidence.map((e) => `<div class="ev-i k-${e.kind}"><div class="ev-l">${e.kind === 'metric' ? '📈' : e.kind === 'code' ? '📄' : '🧾'} ${esc(e.label)}</div>
        ${e.kind === 'metric' ? spark(e.series, e.unit) : `<pre class="code">${esc(e.body)}</pre>`}</div>`).join('')}</div>
      <h3>Your diagnosis</h3><p class="muted small">Write what you think happened and how you'd confirm it before you look at the options.</p>
      <textarea id="diag" class="notes" rows="4" placeholder="I think… because the evidence shows… I'd confirm it by…">${esc(s.notes || '')}</textarea>
      <h3>${esc(c.question.q)}</h3>
      <div class="qz-opts">${c.question.options.map((o, i) => `<button class="qz-opt" data-i="${i}"><span class="qz-l">${'ABCD'[i]}</span><span>${o}</span></button>`).join('')}</div>
      <div id="dbOut"></div></section>`;
  let tmr;
  $('#diag').addEventListener('input', (e) => { clearTimeout(tmr); tmr = setTimeout(() => setP(p.id, { notes: e.target.value, status: getP(p.id).status || 'started' }), 400); });
  const reveal = (pick) => {
    $$('.qz-opt').forEach((b) => { b.disabled = true; if (+b.dataset.i === c.question.answer) b.classList.add('ok'); if (+b.dataset.i === pick && pick !== c.question.answer) b.classList.add('bad'); });
    const ok = pick === c.question.answer;
    $('#dbOut').innerHTML = `<div class="qz-fb ${ok ? 'ok' : 'bad'}"><b>${ok ? 'Correct root cause ✅' : 'Not the root cause ❌'}</b> ${c.question.explain}</div>
      <div class="card concept"><h3>The fix plan</h3>${c.fix}</div>`;
  };
  $$('.qz-opt').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; markDone(p.id, { pick: i, correct: i === c.question.answer, notes: $('#diag').value }); reveal(i); }));
  if (s.pick != null) reveal(s.pick);
}
