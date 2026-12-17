// Tiny test harness shared by the in-browser runner (Web Worker) and tools/check_practicals.mjs.
// The user's code and the tests run in one function scope, so tests can call what the code declares.
const fmt = (v) => {
  if (typeof v === 'string') return JSON.stringify(v);
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
  try { const s = JSON.stringify(v, (k, x) => (x === Infinity ? 'Infinity' : x instanceof Map ? Object.fromEntries(x) : x)); return s === undefined ? String(v) : s; } catch { return String(v); }
};
const deepEq = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => deepEq(a[k], b[k]));
};
class AssertionError extends Error { constructor(m) { super(m); this.name = 'AssertionError'; } }
const fail = (msg, extra) => { throw new AssertionError(msg ? `${msg}${extra ? ` (${extra})` : ''}` : extra); };
const matches = (e, m) => !m || (m instanceof RegExp ? m.test(e?.message ?? String(e)) : typeof m === 'function' ? e instanceof m : (e?.message ?? '').includes(m));

export const assert = {
  ok: (v, msg) => { if (!v) fail(msg, `expected a truthy value, got ${fmt(v)}`); },
  equal: (a, b, msg) => { if (!Object.is(a, b)) fail(msg, `expected ${fmt(b)}, got ${fmt(a)}`); },
  notEqual: (a, b, msg) => { if (Object.is(a, b)) fail(msg, `did not expect ${fmt(b)}`); },
  deepEqual: (a, b, msg) => { if (!deepEq(a, b)) fail(msg, `expected ${fmt(b)}, got ${fmt(a)}`); },
  approx: (a, b, eps = 1e-9, msg) => { if (typeof a !== 'number' || Math.abs(a - b) > eps) fail(msg, `expected ≈${b}, got ${fmt(a)}`); },
  between: (a, lo, hi, msg) => { if (!(a >= lo && a <= hi)) fail(msg, `expected between ${lo} and ${hi}, got ${fmt(a)}`); },
  throws: (fn, m, msg) => { try { fn(); } catch (e) { if (!matches(e, m)) fail(msg, `threw the wrong error: ${fmt(e)}`); return e; } fail(msg, 'expected it to throw'); },
  rejects: async (p, m, msg) => { try { await (typeof p === 'function' ? p() : p); } catch (e) { if (!matches(e, m)) fail(msg, `rejected with the wrong error: ${fmt(e)}`); return e; } fail(msg, 'expected it to reject'); },
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function lineOf(e, offset) {
  const m = String(e?.stack || '').match(/<anonymous>:(\d+):(\d+)/);
  if (!m) return null;
  const n = +m[1] - offset;
  return n > 0 ? n : null;
}

export async function runSuite(code, tests, { perTestMs = 3000 } = {}) {
  const registered = [], logs = [];
  const test = (name, fn) => registered.push({ name, fn });
  const out = (kind) => (...a) => { if (logs.length < 200) logs.push({ kind, text: a.map((x) => (typeof x === 'string' ? x : fmt(x))).join(' ') }); };
  const cons = { log: out('log'), info: out('log'), warn: out('warn'), error: out('error'), debug: out('log'), table: out('log') };
  const HEADER = 3; // "function anonymous(...) {", "\n", "use strict" line
  const codeLines = code.split('\n').length;
  try {
    new Function('test', 'assert', 'console', 'sleep', `"use strict";\n${code}\n;\n${tests}`)(test, assert, cons, sleep);
  } catch (e) {
    const ln = lineOf(e, HEADER);
    return { error: `${e.name}: ${e.message}${ln && ln <= codeLines ? ` (line ${ln})` : ''}`, results: [], logs };
  }
  const results = [];
  for (const t of registered) {
    const t0 = Date.now();
    let timer;
    try {
      await Promise.race([
        Promise.resolve().then(() => t.fn()),
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`Timed out after ${perTestMs} ms (a promise that never resolves?)`)), perTestMs); }),
      ]);
      results.push({ name: t.name, ok: true, ms: Date.now() - t0 });
    } catch (e) {
      const ln = lineOf(e, HEADER);
      results.push({ name: t.name, ok: false, ms: Date.now() - t0, msg: e instanceof AssertionError ? e.message : `${e?.name || 'Error'}: ${e?.message ?? e}${ln && ln <= codeLines ? ` (your code, line ${ln})` : ''}` });
    } finally { clearTimeout(timer); }
  }
  return { results, logs };
}
