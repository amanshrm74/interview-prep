export default {
  title: 'Performance & profiling',
  brain: `Performance work is <b>being a doctor, not a mechanic who swaps parts</b>. First take the vitals: p95/p99 latency, throughput, event-loop delay, CPU, memory. Then find <b>where the time goes</b>: a trace shows which hop is slow, a flame graph shows which function is hot. Fix the biggest bar first. In most Node APIs the patient isn't JavaScript at all. It's waiting: <b>N+1 queries</b>, missing indexes, serial calls, no cache, or a cold start.`,
  limits: [
    ['Measure first', 'Percentiles (p50/p95/p99), not averages; load-test with k6/autocannon'],
    ['Event-loop signals', '<code>monitorEventLoopDelay()</code>, <code>performance.eventLoopUtilization()</code>'],
    ['CPU profiling', '<code>node --cpu-prof</code>, <code>--inspect</code> + DevTools, clinic.js (doctor/flame/bubbleprof), 0x, APM profilers'],
    ['HTTP keep-alive', 'Reuse connections to dependencies (undici/fetch pools; AWS SDK v3 keeps alive by default)'],
    ['Lambda', 'Cold start: init outside handler, small bundles, lazy imports, provisioned concurrency / SnapStart where supported'],
  ],
  concepts: [
    { h: 'Method', html: '<ol><li>Define the target (p99 &lt; 300 ms)</li><li>Measure under realistic load</li><li>Locate with traces (where) and profiles (what)</li><li>Fix the biggest contributor</li><li>Verify, add a regression alert</li></ol>' },
    { h: 'Waiting problems (most common)', html: '<p>N+1 queries, missing indexes, serial awaits, no caching, chatty APIs, small connection pools, no keep-alive, large payloads.</p>' },
    { h: 'Computing problems', html: '<p>JSON on huge objects, sync crypto/compression, regex backtracking, heavy logging (pretty-print, sync transports), unnecessary deep clones.</p>' },
    { h: 'Caching layers', html: '<p>HTTP caching / CDN, Redis cache-aside with TTL, in-process LRU for tiny hot data, memoization of startup computation.</p>' },
    { h: 'Payload & I/O', html: '<p>Pagination, field selection, compression (at the LB/CDN), streaming large responses, batch writes.</p>' },
  ],
  use: [
    'APM traces (Datadog / X-Ray / OpenTelemetry) for every request path',
    'Load tests before big launches',
    'Flame graphs when CPU is high',
  ],
  avoid: [
    'Micro-optimising code before checking queries and network',
    'Judging by average latency',
    'Caching without an invalidation/TTL plan',
  ],
  failures: [
    { w: 'Slow but low CPU', why: 'Waiting on I/O: N+1, missing index, serial calls.', fix: 'Trace, batch, index, parallelise, cache.' },
    { w: 'Slow and high CPU', why: 'Hot code on the event loop.', fix: 'Flame graph → optimise or offload.' },
    { w: 'Latency grows with traffic', why: 'Pool saturation / queueing.', fix: 'Pool metrics; right-size; add replicas.' },
    { w: 'Lambda first request slow', why: 'Cold start, big bundle, init work.', fix: 'Bundle/tree-shake, init outside handler, provisioned concurrency.' },
  ],
  qa: [
    { q: 'An API endpoint is slow. How do you investigate?', a: '<p>Check percentiles and whether it\'s CPU-bound (CPU, loop delay) or waiting. Look at a trace to see which span dominates. For waiting: query plans, N+1, serial calls, pool waits, external APIs. For CPU: profile and read the flame graph. Fix the largest contributor and verify with a load test.</p>' },
    { q: 'What is the N+1 problem and how do you fix it?', a: '<p>Loading a list with 1 query and then 1 query per item. Fix with a JOIN, an IN/ANY query, eager loading in the ORM, or DataLoader-style batching per request.</p>' },
    { q: 'How do you reduce Lambda cold starts in Node?', a: '<p>Smaller bundles (esbuild, tree-shaking, only needed SDK v3 clients), initialise clients outside the handler, avoid heavy top-level work, more memory (more CPU), and provisioned concurrency for latency-critical paths.</p>' },
  ],
  pitch: `I work like a doctor: measure, locate, fix, verify. First the percentiles under realistic load, and whether the service is computing or waiting. Waiting is the usual cause in Node APIs, so traces show the slow span: N+1 queries, missing indexes, serial awaits, uncached external calls. When CPU or event-loop delay is high, a CPU profile and flame graph show the hot function. I fix the largest contributor, re-run the load test to prove the improvement, and add an alert so it doesn't regress.`,
  related: ['eventloop', 'memory', 'data/indexing', 'data/caching'],
  connects: [
    { s: 'eventloop', dir: 'in', how: 'Loop delay = CPU on main thread', why: 'Tells computing from waiting.' },
    { s: 'data/indexing', dir: 'out', how: 'EXPLAIN ANALYZE slow queries', why: 'Most latency hides in the database.' },
    { s: 'data/caching', dir: 'out', how: 'Cache-aside with TTL', why: 'Skip repeated slow work.' },
    { s: 'aws/xray', dir: 'out', how: 'Distributed traces', why: 'Shows where each millisecond goes.' },
    { s: 'aws/cloudfront', dir: 'out', how: 'Edge caching & compression', why: 'Fastest request is the one that never hits Node.' },
    { s: 'workers', dir: 'out', how: 'Offload CPU-heavy work', why: 'Keep latency low for everyone else.' },
  ],
};
