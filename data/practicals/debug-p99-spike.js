export default {
  ticket: 'INC-2231 · SEV-2 · 14:05 IST',
  brief: `After Tuesday's release, <b>every</b> endpoint of the Node orders API (even <code>/health</code>) has p99 jumping from 80 ms to 4 s every few minutes. CPU looks fine on average. The DB team says Postgres is idle.`,
  evidence: [
    { label: 'p99 latency, all routes (ms, 1-min buckets)', kind: 'metric', unit: 'ms', series: [82, 79, 85, 81, 3900, 84, 80, 83, 4100, 79, 86, 82, 3800, 81] },
    { label: 'Event loop delay p99 (ms)', kind: 'metric', unit: 'ms', series: [3, 4, 3, 3, 3650, 4, 3, 3, 3920, 3, 4, 3, 3540, 3] },
    { label: 'Logs around 14:05:12', kind: 'log', body: `14:05:08.114 INFO  POST /reports/export user=u_88 rows=412000 started
14:05:12.031 WARN  GET  /health took 3874ms
14:05:12.033 WARN  GET  /orders/o_19 took 3866ms
14:05:12.040 INFO  POST /reports/export user=u_88 finished bytes=96MB
14:05:12.041 WARN  pg pool: 0 waiting, 2 idle` },
    { label: 'Diff from Tuesday\'s release (reports.ts)', kind: 'code', body: `router.post('/reports/export', async (req, res) => {
  const rows = await db.query(sql, params);        // 412k rows
- res.type('csv'); streamCsv(rows.cursor(), res);
+ const csv = rows.map(toCsvLine).join('\\n');      // build the whole file in memory
+ const signed = crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
+ res.set('X-Checksum', signed).send(csv);
});` },
  ],
  question: {
    q: 'What is the root cause?',
    options: ['Postgres is slow to return the export query', 'The export builds a 96 MB CSV + JSON.stringify + hash synchronously, blocking the event loop for ~4 s, so every other request waits', 'The pg pool is exhausted', 'Garbage collection from a memory leak in /health'],
    answer: 1,
    explain: 'Every route is slow at the same moments as event-loop delay spikes, while the DB pool is idle. Node runs JS on one thread: the synchronous map/join, JSON.stringify of 412k rows and hashing block it, so nothing else (even /health) can run.',
  },
  fix: `<ol><li>Restore streaming: a query cursor → CSV transform stream → response (constant memory, the work is interleaved with other requests).</li><li>Compute the checksum incrementally on the stream (hash.update per chunk), or drop it.</li><li>Large exports become async jobs: enqueue → worker (or worker_threads) writes to S3 → email a presigned link.</li><li>Alert on event-loop delay (perf_hooks.monitorEventLoopDelay) and add a lint rule/review checklist for sync work on large data.</li></ol>`,
  followups: [
    { q: 'How do you find event loop blocking in production?', a: 'Event-loop delay metric, clinic.js / 0x flame graphs, --cpu-prof on a canary, and logs of the long tasks.' },
    { q: 'worker_threads vs child_process vs a queue?', a: 'worker_threads: CPU work in-process with shared memory. A queue plus separate workers: isolation, retries and scaling, which is best for user-triggered heavy jobs.' },
  ],
};
