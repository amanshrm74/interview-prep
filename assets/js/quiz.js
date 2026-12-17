// Daily quiz: ~15–20 minutes on the lessons from today's plan, generated from the lessons' own content.
//  · "What's the fix?"      a failure case → pick its fix (distractors: other fixes from the same topic)
//  · "Key number"           a limits row → pick its value
//  · "Good fit?"            pick the real use case among "think twice" cases
//  · "Which lesson?"        a memory hook → pick the lesson
//  · "Say it"               a real interview question answered aloud, then self-rated (1 / ½ / 0)
import { topics } from '../../data/topics.js?v=__V__';

export const QUIZ_MIN = 15;
const MCQ_TARGET = 12, RECALL_TARGET = 4;

const hashStr = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function rng(seed) { let a = hashStr(seed); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = (h) => String(h ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const meta = (key) => { const [t, s] = key.split('/'); const T = topics.find((x) => x.id === t); return { t: T, s: T?.subtopics.find((x) => x.id === s) }; };

async function loadLesson(key) {
  const [t, s] = key.split('/');
  const c = (await import(`../../data/${t}/${s}.js?v=__V__`)).default;
  let card = null;
  try { card = (await import(`../../data/${t}/visual/${s}.js?v=__V__`)).default.card; } catch {}
  return { key, c, card, ...meta(key) };
}

// mcq: { type, key, prompt, options: [html], answer: index, explain }
function makeMcq(prompt, correct, wrongs, r, extra) {
  const uniq = [...new Set(wrongs.filter((w) => w && plain(w) !== plain(correct)))];
  if (uniq.length < 3) return null;
  const opts = shuffle([correct, ...shuffle(uniq, r).slice(0, 3)], r);
  return { kind: 'mcq', prompt, options: opts, answer: opts.indexOf(correct), ...extra };
}

function generators(L, pool, r) {
  const sameTopic = pool.filter((p) => p.t.id === L.t.id && p.key !== L.key);
  const others = pool.filter((p) => p.key !== L.key);
  const gens = [];
  // what's the fix?
  (L.c.failures || []).forEach((f) => gens.push({ type: 'Fix it', fn: () => makeMcq(
    `<b>${plain(f.w)}</b>. ${f.why} <br>What's the best fix?`, f.fix,
    [...(L.c.failures || []).filter((x) => x !== f).map((x) => x.fix), ...sameTopic.flatMap((p) => (p.c.failures || []).map((x) => x.fix)), ...others.flatMap((p) => (p.c.failures || []).map((x) => x.fix))],
    r, { type: 'Fix it', key: L.key, explain: `<b>Fix:</b> ${f.fix}` }) }));
  // key number
  (L.c.limits || []).filter(([k, v]) => plain(v).length < 140 && !/^\[[^\]]*\]$/.test(plain(v).trim()) && !plain(v).startsWith("[")).forEach(([k, v]) => gens.push({ type: 'Key number', fn: () => makeMcq(
    `<b>${k}</b>: which is right?`, v,
    [...(L.c.limits || []).filter((x) => x[0] !== k).map((x) => x[1]), ...sameTopic.flatMap((p) => (p.c.limits || []).map((x) => x[1]))].filter((x) => plain(x).length < 140),
    r, { type: 'Key number', key: L.key, explain: `<b>${k}:</b> ${v}` }) }));
  // good fit vs think twice
  (L.c.use || []).forEach((u) => gens.push({ type: 'Good fit?', fn: () => makeMcq(
    `Which one is a <b>good fit</b> for <b>${L.s.title}</b>?`, u,
    [...(L.c.avoid || []), ...sameTopic.flatMap((p) => p.c.avoid || [])],
    r, { type: 'Good fit?', key: L.key, explain: `Good fit: ${u}. The others are listed under "Think twice when".` }) }));
  // which lesson does this picture belong to?
  if (L.card?.hook) gens.push({ type: 'Which lesson?', fn: () => makeMcq(
    `Which lesson is this mental picture for?<blockquote>${L.card.hook}</blockquote>`, L.s.title,
    shuffle(others, r).map((p) => p.s.title), r, { type: 'Which lesson?', key: L.key, explain: `It's <b>${L.s.title}</b> (${L.t.title}).` }) });
  return shuffle(gens, r);
}

// keys: today's lesson keys (most important first). Returns ordered questions.
export async function buildQuiz(keys, seed) {
  const r = rng(seed);
  const lessons = await Promise.all(keys.map(loadLesson));
  // distractor pool: today's lessons + up to 4 neighbours from each topic involved
  const extraKeys = [...new Set(lessons.flatMap((L) => L.t.subtopics.map((s) => `${L.t.id}/${s.id}`)))].filter((k) => !keys.includes(k));
  const nearby = shuffle(extraKeys, r).slice(0, Math.max(8, 4 * new Set(lessons.map((L) => L.t.id)).size));
  const pool = [...lessons, ...(await Promise.all(nearby.map(loadLesson)))];

  const gens = Object.fromEntries(lessons.map((L) => [L.key, generators(L, pool, r)]));
  const mcqs = [];
  for (let round = 0; mcqs.length < MCQ_TARGET && round < 6; round++) {
    for (const L of lessons) {
      if (mcqs.length >= MCQ_TARGET) break;
      // prefer the question type used least so far, so every quiz has a mix
      const g = gens[L.key];
      const used = (t) => mcqs.filter((q) => q.type === t).length;
      g.sort((a, b) => used(a.type) - used(b.type));
      while (g.length) { const q = g.shift().fn(); if (q) { mcqs.push(q); break; } }
    }
  }
  // spoken recall: real interview questions from the lessons learned / drilled today
  const recall = [];
  for (const L of shuffle(lessons, r)) {
    if (recall.length >= RECALL_TARGET) break;
    const qa = L.c.qa || [];
    if (qa.length) { const x = qa[Math.floor(r() * qa.length)]; recall.push({ kind: 'recall', type: 'Say it', key: L.key, prompt: x.q, answer: x.a }); }
  }
  // mix: start easy (picture/fit), recall questions spread through the quiz
  const order = { 'Which lesson?': 0, 'Good fit?': 1, 'Key number': 2, 'Fix it': 3 };
  const sorted = mcqs.sort((a, b) => order[a.type] - order[b.type] || r() - 0.5);
  const out = [];
  sorted.forEach((q, i) => { out.push(q); if ((i + 1) % 3 === 0 && recall.length) out.push(recall.shift()); });
  out.push(...recall);
  return out.map((q) => ({ ...q, title: meta(q.key).s.title, topic: meta(q.key).t.title }));
}

// ---------- results ----------
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
export const quizHistory = () => LS.get('ip-quiz', {});
export function saveResult(date, pct, weak) {
  const h = quizHistory();
  const prev = h[date];
  h[date] = { pct, best: Math.max(pct, prev?.best ?? 0), attempts: (prev?.attempts ?? 0) + 1, weak };
  const keys = Object.keys(h).sort();
  for (const k of keys.slice(0, -60)) delete h[k];
  LS.set('ip-quiz', h);
  return h;
}
export function streak(h, today) {
  let n = 0;
  const d = new Date(`${today}T12:00:00`);
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!h[k]) break;
    n++; d.setDate(d.getDate() - 1);
  }
  return n;
}
