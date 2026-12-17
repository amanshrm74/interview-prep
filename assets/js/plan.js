// Daily study planner: a fixed plan per day that fits a time budget (default 3 h).
//  · Quick reviews of learned lessons when they're due (spaced repetition: 1, 3, 7, 14, 30, 60 days)
//  · New lessons interleaved across topics: prerequisites first (syllabus order), interview-critical first,
//    lagging topics boosted, yesterday's topics de-prioritised so every day is a mix
//  · One spoken interview drill (system design or behavioral) once you have learned some
// Pure functions at the top (testable in Node); localStorage glue at the bottom.

export const INTERVALS = [1, 3, 7, 14, 30, 60];
export const DRILL_MIN = 15;
export const QUIZ_MIN = 15;   // the end-of-day quiz is part of the budget
const REVIEW_SHARE = 0.3;

export const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const days = (a, b) => Math.round((Date.UTC(...b.split('-').map((x, i) => (i === 1 ? x - 1 : +x))) - Date.UTC(...a.split('-').map((x, i) => (i === 1 ? x - 1 : +x)))) / 864e5);
export const reviewMin = (l) => Math.max(5, Math.round((l.min * 0.35) / 5) * 5);
const topicOf = (key) => key.split('/')[0];
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 1000 / 1000; };

export function isDue(r, today) {
  if (!r) return false;
  return days(r.last, today) >= INTERVALS[Math.min(r.n, INTERVALS.length - 1)];
}

// Candidates for new learning: the next unlearned lessons of each topic, in syllabus order.
export function newCandidates(lessons, done, exclude = new Set()) {
  const byTopic = {};
  for (const l of lessons) (byTopic[topicOf(l.key)] ||= []).push(l);
  const out = [];
  for (const [t, ls] of Object.entries(byTopic)) {
    const total = ls.length, learned = ls.filter((l) => done.has(l.key)).length;
    ls.filter((l) => !done.has(l.key) && !exclude.has(l.key)).slice(0, 3).forEach((l, rank) => out.push({ l, t, rank, pct: learned / total }));
  }
  return out;
}

export function buildPlan({ lessons, done, reviews = {}, drills = {}, today, budget = 180, recentTopics = [], alreadyToday = [] }) {
  const items = [];
  const inPlan = new Set();
  let used = 0;
  const add = (l, kind, min) => { items.push({ key: l.key, kind, min, done: false }); inPlan.add(l.key); used += min; };
  const learned = lessons.filter((l) => done.has(l.key));

  // 1) interview drill: say a design / story answer out loud (oldest drilled first)
  const drillPool = learned.filter((l) => /^(design|behavioral)\//.test(l.key));
  if (drillPool.length && budget >= 90) {
    drillPool.sort((a, b) => (drills[a.key] || '0').localeCompare(drills[b.key] || '0') || b.w - a.w);
    add(drillPool[0], 'drill', DRILL_MIN);
  }

  // 2) due reviews, most overdue and most important first, up to ~30% of the day
  const due = learned.filter((l) => !inPlan.has(l.key) && isDue(reviews[l.key], today))
    .map((l) => { const r = reviews[l.key]; return { l, over: days(r.last, today) / INTERVALS[Math.min(r.n, INTERVALS.length - 1)] }; })
    .sort((a, b) => b.over - a.over || b.l.w - a.l.w);
  const reviewCap = used + Math.round(budget * REVIEW_SHARE);
  const leftDue = [];
  for (const d of due) { const m = reviewMin(d.l); if (used + m <= reviewCap) add(d.l, 'review', m); else leftDue.push(d); }

  // 3) new lessons, interleaved across topics
  const recent = new Set(recentTopics);
  const score = (c) => c.l.w * 10 + (1 - c.pct) * 12 - c.rank * 7 - (recent.has(c.t) ? 6 : 0) + hash(today + c.l.key) * 3;
  const cands = newCandidates(lessons, done, inPlan).sort((a, b) => score(b) - score(a));
  const perTopic = {};
  for (const k of alreadyToday) perTopic[topicOf(k)] = (perTopic[topicOf(k)] || 0) + 1; // lessons finished earlier today
  for (const maxPerTopic of [1, 2]) {
    for (const c of cands) {
      if (inPlan.has(c.l.key) || (perTopic[c.t] || 0) >= maxPerTopic) continue;
      if (c.rank > 0 && !items.some((i) => i.key === lessons.find((l) => topicOf(l.key) === c.t && !done.has(l.key))?.key)) continue; // keep syllabus order
      if (used + c.l.min > budget + 5) continue;
      add(c.l, 'new', c.l.min); perTopic[c.t] = (perTopic[c.t] || 0) + 1;
    }
  }

  // 4) still time left: more due reviews, then (when everything is learned) the least recently reviewed lessons
  for (const d of leftDue) { const m = reviewMin(d.l); if (used + m <= budget) add(d.l, 'review', m); }
  if (budget - used >= 5) {
    const keep = learned.filter((l) => !inPlan.has(l.key)).sort((a, b) => (reviews[a.key]?.last || '0').localeCompare(reviews[b.key]?.last || '0') || b.w - a.w);
    for (const l of keep) { const m = reviewMin(l); if (used + m <= budget && newCandidates(lessons, done, inPlan).length === 0) add(l, 'review', m); }
  }

  const order = { review: 0, new: 1, drill: 2, quiz: 3 }; // warm up with reviews, learn, finish by speaking
  return items.sort((a, b) => order[a.kind] - order[b.kind]);
}

// When a planned item is completed, update spaced-repetition state.
export function applyCompletion(state, item, today) {
  if (item.kind === 'new') state.reviews[item.key] ||= { n: 0, last: today };
  if (item.kind === 'review') { const r = state.reviews[item.key] || { n: 0, last: today }; state.reviews[item.key] = { n: r.n + 1, last: today }; }
  if (item.kind === 'drill') { state.drills[item.key] = today; const r = state.reviews[item.key]; if (r) state.reviews[item.key] = { n: r.n, last: today }; }
}

// ---------------- browser glue ----------------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

export function loadState() {
  return { reviews: LS.get('ip-reviews', {}), drills: LS.get('ip-drills', {}), plan: LS.get('ip-plan', null), budget: LS.get('ip-budget', 180), history: LS.get('ip-history', {}) };
}
export function saveState(s) {
  LS.set('ip-reviews', s.reviews); LS.set('ip-drills', s.drills); LS.set('ip-plan', s.plan); LS.set('ip-budget', s.budget); LS.set('ip-history', s.history);
}

// Lessons ticked "Revised" before the planner existed (or outside the plan) join the review cycle.
export function syncLearned(state, done, today) {
  for (const k of done) if (!state.reviews[k]) state.reviews[k] = { n: 0, last: today };
  for (const k of Object.keys(state.reviews)) if (!done.has(k)) delete state.reviews[k];
}

// Today's plan: built once per day (or when the budget changes), then fixed.
export function getTodayPlan(lessons, done, opts = {}) {
  const today = todayStr();
  const s = loadState();
  syncLearned(s, done, today);
  if (opts.budget) s.budget = opts.budget;
  const stale = !s.plan || s.plan.date !== today || s.plan.budget !== s.budget || opts.rebuild;
  if (stale) {
    const keep = s.plan && s.plan.date === today ? s.plan.items.filter((i) => i.done) : [];
    const prevDates = Object.keys(s.history).filter((d) => d < today).sort();
    const recentTopics = prevDates.length ? s.history[prevDates[prevDates.length - 1]] : [];
    // lessons already learned today stay in the plan as done "new" items
    const doneNow = new Set(done);
    const quizMin = s.budget >= 60 ? QUIZ_MIN : 0;
    const keptMin = keep.filter((i) => i.kind !== 'quiz').reduce((m, i) => m + i.min, 0) + quizMin;   // time already spent today + the quiz
    const fresh = buildPlan({ lessons, done: doneNow, reviews: s.reviews, drills: s.drills, today, budget: Math.max(0, s.budget - keptMin), recentTopics, alreadyToday: keep.filter((i) => i.kind === 'new').map((i) => i.key) });
    const items = [...keep.filter((i) => i.kind !== 'quiz'), ...fresh.filter((f) => !keep.some((k) => k.key === f.key))];
    if (quizMin) items.push(keep.find((i) => i.kind === 'quiz') || { key: 'quiz', kind: 'quiz', min: QUIZ_MIN, done: false });
    s.plan = { date: today, budget: s.budget, items };
    s.history[today] = [...new Set(items.filter((i) => i.kind === 'new').map((i) => topicOf(i.key)))];
    for (const d of Object.keys(s.history).sort().slice(0, -14)) delete s.history[d];
  }
  // plans made before the quiz existed get one at the end
  if (s.plan.budget >= 60 && !s.plan.items.some((i) => i.kind === 'quiz')) s.plan.items.push({ key: 'quiz', kind: 'quiz', min: QUIZ_MIN, done: false });
  // a "new" item counts as done once the lesson is marked Revised
  for (const i of s.plan.items) if (i.kind === 'new') i.done = done.has(i.key);
  saveState(s);
  return s;
}

export function completeItem(key, kind, done) {
  const s = loadState();
  const today = todayStr();
  const it = s.plan?.items.find((i) => i.key === key && i.kind === kind);
  if (!it || it.done) return s;
  it.done = true;
  applyCompletion(s, it, today);
  saveState(s);
  return s;
}

// Lessons answered poorly in the quiz restart their review cycle (due again tomorrow).
export function markWeak(keys) {
  const s = loadState();
  const today = todayStr();
  for (const k of keys) if (s.reviews[k]) s.reviews[k] = { n: 0, last: today };
  saveState(s);
}

export function addOneMore(lessons, done) {
  const s = loadState();
  const today = todayStr();
  const inPlan = new Set(s.plan.items.map((i) => i.key));
  const c = newCandidates(lessons, done, inPlan).sort((a, b) => b.l.w - a.l.w || a.rank - b.rank)[0];
  const at = s.plan.items.findIndex((i) => i.kind === 'quiz');
  const push = (it) => (at >= 0 ? s.plan.items.splice(at, 0, it) : s.plan.items.push(it));
  if (c) push({ key: c.l.key, kind: 'new', min: c.l.min, done: false });
  else {
    const l = lessons.filter((x) => done.has(x.key) && !inPlan.has(x.key)).sort((a, b) => (s.reviews[a.key]?.last || '0').localeCompare(s.reviews[b.key]?.last || '0'))[0];
    if (l) push({ key: l.key, kind: 'review', min: reviewMin(l), done: false });
  }
  saveState(s);
  return s;
}
