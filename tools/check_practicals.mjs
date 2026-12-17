// Verifies every code practical: the reference solution passes all tests, the starter does not.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { runSuite } from '../assets/js/harness.js';
const dir = new URL('../data/practicals/code/', import.meta.url);
const only = process.argv[2];
let bad = 0;
for (const id of readdirSync(dir).sort()) {
  if (only && !id.includes(only)) continue;
  const f = (n) => new URL(`${id}/${n}`, dir);
  if (!existsSync(f('tests.js'))) continue;
  const tests = readFileSync(f('tests.js'), 'utf8');
  const sol = await runSuite(readFileSync(f('solution.js'), 'utf8'), tests);
  const st = await runSuite(readFileSync(f('starter.js'), 'utf8'), tests);
  const solFail = sol.error ? [sol.error] : sol.results.filter((r) => !r.ok).map((r) => `${r.name}: ${r.msg}`);
  const stPass = st.error ? 0 : st.results.filter((r) => r.ok).length;
  const n = sol.results.length;
  const okv = !solFail.length && (st.error || stPass < n) && n >= 4;
  if (!okv) bad++;
  console.log(`${okv ? '✓' : '✗'} ${id.padEnd(26)} tests ${n}  starter passes ${st.error ? 'compile-error' : `${stPass}/${n}`}${solFail.length ? `\n    SOLUTION FAILS: ${solFail.join('\n    ')}` : ''}`);
}
process.exit(bad ? 1 : 0);
