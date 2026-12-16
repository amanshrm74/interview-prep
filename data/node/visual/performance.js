// Performance: a trace waterfall shows where the time goes (waiting); a flame graph shows hot code (computing).
const flame = (rows) => rows.map(([lane, from, to, t, tone]) => ({ lane, from, to, t, tone }));
export default {
  engine: 'lanes',
  card: {
    emoji: '🩺',
    hook: 'Be a doctor, not a mechanic: take vitals, find where the time goes, fix the biggest bar first.',
    facts: [
      'Vitals: <b>p95/p99 latency</b>, throughput, CPU, memory, <b>event-loop delay</b>.',
      'Low CPU + slow = <b>waiting</b> → trace it (N+1 queries, sequential awaits, slow dependency). High CPU = <b>computing</b> → flame graph.',
      'Typical fixes: batch/JOIN queries, parallelise, cache with TTL, add indexes, move CPU work off the loop.',
    ],
    trap: 'Optimising before measuring, or looking at averages instead of p99.',
  },
  scenarios: [
    {
      name: 'Find the N+1',
      cfg: { max: 2400, tick: 400, lanes: [{ id: 'req', label: 'GET /dashboard', tone: 'blue' }, { id: 'q1', label: 'SELECT orders', tone: 'purple' }, { id: 'qn', label: 'SELECT customer ×100', tone: 'red' }, { id: 'ext', label: 'pricing API', tone: 'amber' }] },
      code: `const orders = await db.query('SELECT * FROM orders LIMIT 100');
for (const o of orders) {                       // ❌ N+1: one query per order
  o.customer = await db.query('SELECT * FROM customers WHERE id = $1', [o.customer_id]);
}
const prices = await pricing.get();             // slow, rarely changes

// ✅ one query + cache + parallel
const [orders, prices] = await Promise.all([
  db.query(\`SELECT o.*, c.name FROM orders o JOIN customers c ON c.id = o.customer_id LIMIT 100\`),
  cache.wrap('prices', 300, () => pricing.get()),
]);`,
      steps: [
        { text: 'Dashboard p99 is <b>2.4 s</b>, yet CPU is only 15% and event-loop delay is fine. The service is <b>waiting</b>, not computing. Open a trace.', bars: [{ lane: 'req', from: 0, to: 2400, t: '2.4 s', tone: 'red' }] },
        { text: 'The trace shows 1 query for orders…', line: 1, '+bars': [{ lane: 'q1', from: 0, to: 60, t: '60' }] },
        { text: '…then <b>100 tiny sequential queries</b>, one per order. Each is fast (15 ms), but 100 round-trips add up: the <b>N+1</b> pattern.', line: '2-4', '+bars': Array.from({ length: 25 }, (_, k) => ({ lane: 'qn', from: 60 + k * 72, to: 60 + k * 72 + 52, t: '', tone: 'red', id: `n${k}` })) },
        { text: 'Then a slow external pricing call, which waits until all the queries are done.', line: 5, '+bars': [{ lane: 'ext', from: 1860, to: 2400, t: '540 ms', tone: 'amber' }] },
        { text: 'Fix: one JOIN (or <code>WHERE id = ANY($1)</code>, or DataLoader), cache pricing in Redis with a TTL, and run both <b>in parallel</b>.', line: '8-11', bars: [{ lane: 'req', from: 0, to: 180, t: '180 ms', tone: 'green' }, { lane: 'q1', from: 0, to: 160, t: 'JOIN · 160 ms', tone: 'green' }, { lane: 'ext', from: 0, to: 3, t: '', tone: 'green' }], total: '+p99 2.4 s → 180 ms' },
      ],
    },
    {
      name: 'Find hot code',
      cfg: { max: 100, unit: '%', tick: 25, lanes: [{ id: 'd0', label: 'depth 0' }, { id: 'd1', label: 'depth 1' }, { id: 'd2', label: 'depth 2' }, { id: 'd3', label: 'depth 3' }] },
      code: `node --cpu-prof server.js    # or clinic flame / Datadog profiler
# open the .cpuprofile → flame graph: width = time on CPU

// the culprit, on every request:
const body = JSON.stringify(bigConfig);      // re-serialised every call
for (const r of rows) if (/^(a+)+$/.test(r.code)) …   // regex in a loop`,
      steps: [
        { text: 'Another endpoint: CPU at <b>100%</b> on one core, event-loop delay p99 400 ms. This time it <b>is</b> computing. Record a CPU profile under load.', line: 1, bars: flame([['d0', 0, 100, 'handler (100%)', 'blue']]) },
        { text: 'A flame graph: each bar is a function, <b>width = share of CPU time</b>, and children sit under their caller. Look for the widest bars.', line: 2, '+bars': flame([['d1', 0, 22, 'db + render', 'blue'], ['d1', 22, 100, 'buildResponse (78%)', 'amber']]) },
        { text: 'Two culprits: <code>JSON.stringify</code> of a big config on <b>every request</b>, and a regex inside a loop.', line: '5-6', '+bars': flame([['d2', 22, 68, 'JSON.stringify (46%)', 'red'], ['d2', 68, 98, 'validateRows (30%)', 'red'], ['d3', 70, 97, 'RegExp exec', 'red']]) },
        { text: 'Compute the config once at startup and precompile (and fix) the regex. CPU drops to 20%, and loop delay is back to a few ms.', bars: flame([['d0', 0, 20, 'handler (20%)', 'green'], ['d1', 0, 16, 'db + render', 'green']]), total: '+CPU 100% → 20%', note: '!A nested-quantifier regex like (a+)+ can also be a ReDoS vulnerability.' },
      ],
    },
  ],
};
