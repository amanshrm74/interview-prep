// V8 memory: watch objects move from roots → young → old, and the heap chart become a sawtooth (healthy) or a ramp (leak).
const saw = (n, base = 0.22, amp = 0.16) => Array.from({ length: n }, (_, i) => base + ((i % 4) / 3) * amp);
const ramp = (n, start, end) => Array.from({ length: n }, (_, i) => start + (end - start) * (i / (n - 1)) + ((i % 4) / 3) * 0.08);
export default {
  engine: 'heap',
  card: {
    emoji: '🗂️',
    hook: 'A desk with an inbox tray (young gen, cleaned constantly) and a filing cabinet (old gen, cleaned rarely). A leak is a paper someone keeps pointing at.',
    facts: [
      'Garbage = <b>unreachable</b> from roots. Anything still referenced (global Map, listener, closure, timer) is kept forever.',
      'Healthy memory is a <b>sawtooth</b> around a flat baseline. A leak is a baseline that rises after every major GC.',
      'Find it: heap snapshots (compare two), <code>--inspect</code>, <code>process.memoryUsage()</code>, and watch for "MaxListenersExceededWarning".',
    ],
    trap: 'Unbounded in-memory caches. Use an LRU with a max size and TTL, or Redis.',
  },
  scenarios: [
    {
      name: 'Healthy GC',
      code: `app.get('/orders', async (req, res) => {
  const rows = await db.query(sql);          // temporary objects
  const dto = rows.map(toDto);               // temporary array
  res.json(dto);                             // all unreachable after this
});
const pool = new Pool({ max: 10 });          // long-lived: survives`,
      steps: [
        { text: 'Every request allocates short-lived objects: rows, DTO arrays, strings. They\'re born in the small <b>young generation</b>.', line: '2-4', roots: ['^stack: handler', '^module: pool'], young: ['rows[]', 'dto[]', 'json string'], old: ['*pool (10 conns)'], series: [0.2, 0.26, 0.32, 0.38] },
        { text: 'The request ends, and nothing references those objects any more. A <b>scavenge</b> runs in about 1 ms and frees them.', line: 5, roots: ['^module: pool'], young: ['_rows[]', '_dto[]', '_json string'], gc: 'scavenge', series: [0.2, 0.26, 0.32, 0.38, 0.2] },
        { text: 'Objects that survive two scavenges (the pool, caches, config) are <b>promoted</b> to the old generation, which is collected less often.', line: 6, young: ['rows[]', 'dto[]'], series: [0.2, 0.26, 0.32, 0.38, 0.2, 0.27, 0.34, 0.39, 0.21, 0.28, 0.35, 0.39, 0.2] },
        { text: 'The healthy pattern: a <b>sawtooth</b> around a <b>flat baseline</b>. Memory goes up and down, but the floor doesn\'t move.', young: [], series: saw(24), note: '+A flat baseline after GC means no leak.' },
      ],
    },
    {
      name: 'A leak',
      code: `const seen = new Map();                        // module scope = a GC root

app.get('/price', (req, res) => {
  seen.set(req.id, { user: req.user, body: req.body });   // ❌ never deleted
  priceFeed.on('update', (p) => res.write(p));            // ❌ listener per request
  …
});`,
      steps: [
        { text: 'A module-level <code>Map</code> is a <b>GC root</b>, as is every listener registered on a long-lived emitter.', line: 1, roots: ['!module: seen (Map)', '!priceFeed listeners'], young: [], old: [], series: saw(6) },
        { text: 'Each request stores an entry and adds a listener, and nothing ever removes them. The objects stay <b>reachable</b>, so GC must keep them.', line: '4-5', young: ['!entry req#1', '!listener #1', '!entry req#2', '!listener #2'], series: [...saw(6), 0.3, 0.38, 0.42], refs: 'seen → entry → req.user, req.body · priceFeed → closure → res' },
        { text: 'They survive scavenges and are promoted to the old generation, which keeps growing: <b>the baseline rises after every GC</b>.', young: [], old: ['!10k entries', '!10k listeners', '!closures → res objects'], gc: 'major', series: ramp(20, 0.22, 0.7) },
        { text: 'GC runs more and more often and pauses longer, so p99 latency spikes and CPU climbs while the service does no extra work.', old: ['!250k entries', '!250k listeners', '!closures → res objects'], gc: 'major', series: ramp(30, 0.22, 0.93) },
        { text: '<b>FATAL: heap out of memory</b>, or the container is OOM-killed. The fix: delete entries / use an LRU with max size + TTL, and remove listeners (<code>once</code>, <code>off</code>, AbortSignal).', oom: true, gc: null, series: [...ramp(30, 0.22, 0.98), 1.02], note: '^Find it by comparing two heap snapshots: the object type whose count keeps growing is the leak.' },
      ],
    },
  ],
};
