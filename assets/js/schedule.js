// Start date, target finish and an expected finish that moves with what you actually mark done.
//   ip-start   'YYYY-MM-DD'          when the prep started (editable)
//   ip-target  'YYYY-MM-DD' | null   your own target finish (editable; default = start + total at planned pace)
//   ip-learned { key: 'YYYY-MM-DD' } the day each lesson was marked learned
//   ip-eta     { date: eta }         expected finish as computed each day (to show how it moved)
import { todayStr } from './plan.js?v=__V__';

const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const D = (s) => new Date(`${s}T12:00:00`);
export const addDays = (s, n) => todayStr(new Date(D(s).getTime() + n * 864e5));
export const daysBetween = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const fmtDate = (s) => D(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function recordLearned(key, on) {
  const m = LS.get('ip-learned', {});
  if (on) m[key] ??= todayStr(); else delete m[key];
  LS.set('ip-learned', m);
}

function startDate(done) {
  let s = LS.get('ip-start', null);
  if (!s) {
    const seen = [...Object.keys(LS.get('ip-history', {})), ...Object.values(LS.get('ip-learned', {})), LS.get('ip-plan', null)?.date].filter(Boolean).sort();
    s = seen[0] || todayStr();
    if (s > todayStr()) s = todayStr();
    LS.set('ip-start', s);
  }
  // lessons learned before dates were recorded count on the start day
  const m = LS.get('ip-learned', {});
  let changed = false;
  for (const k of done) if (!m[k]) { m[k] = s; changed = true; }
  for (const k of Object.keys(m)) if (!done.has(k)) { delete m[k]; changed = true; }
  if (changed) LS.set('ip-learned', m);
  return s;
}

export function getSchedule(lessons, done, budget) {
  const today = todayStr();
  const start = startDate(done);
  const learnedAt = LS.get('ip-learned', {});
  const minOf = Object.fromEntries(lessons.map((l) => [l.key, l.min]));
  const totalMin = lessons.reduce((a, l) => a + l.min, 0);
  const leftMin = lessons.filter((l) => !done.has(l.key)).reduce((a, l) => a + l.min, 0);
  const plannedPace = Math.max(30, budget * 0.65);              // minutes of NEW lessons a day at your budget
  const dayN = Math.max(1, daysBetween(start, today) + 1);
  const learnedMin = Object.entries(learnedAt).filter(([, d]) => d >= start).reduce((a, [k]) => a + (minOf[k] || 0), 0);
  const actualPace = learnedMin / dayN;
  const usingActual = dayN >= 3 && actualPace > 0;              // need a few days before your own pace means anything
  const pace = usingActual ? actualPace : plannedPace;
  const defaultTarget = addDays(start, Math.ceil(totalMin / plannedPace) - 1);
  const target = LS.get('ip-target', null) || defaultTarget;
  const eta = leftMin ? addDays(today, Math.ceil(leftMin / pace) - 1) : today;   // today counts as a study day
  const vsTarget = daysBetween(eta, target);                    // > 0: ahead of target
  const daysToTarget = daysBetween(today, target) + 1;
  const needPace = leftMin && daysToTarget > 0 ? Math.ceil(leftMin / daysToTarget) : null;

  // how the expected finish moved since the last day it was computed
  const log = LS.get('ip-eta', {});
  const prevDay = Object.keys(log).filter((d) => d < today).sort().pop();
  const moved = prevDay ? daysBetween(eta, log[prevDay]) : 0;   // > 0: moved earlier
  log[today] = eta;
  for (const d of Object.keys(log).sort().slice(0, -30)) delete log[d];
  LS.set('ip-eta', log);

  // learned minutes per day, last 14 days
  const per = {};
  for (const [k, d] of Object.entries(learnedAt)) per[d] = (per[d] || 0) + (minOf[k] || 0);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).filter((d) => d >= start).map((d) => ({ d, min: per[d] || 0 }));

  return { start, today, dayN, target, defaultTarget, customTarget: !!LS.get('ip-target', null), eta, vsTarget, moved, pace, usingActual, plannedPace, needPace, leftMin, days, done: !leftMin };
}

export const setStart = (s) => { LS.set('ip-start', s); LS.set('ip-eta', {}); };
export const setTarget = (s) => LS.set('ip-target', s || null);
