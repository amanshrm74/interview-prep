export default {
  ticket: 'INC-2271 · SEV-2 · Pods restarting',
  brief: `The pricing service pods are <b>OOMKilled every ~6 hours</b> (limit 1 GB). Memory grows linearly with traffic and never comes back down, even at night. Restarting "fixes" it.`,
  evidence: [
    { label: 'Pod memory (MB), 1-h buckets', kind: 'metric', unit: 'MB', series: [180, 310, 450, 590, 720, 860, 1000, 175, 300, 440] },
    { label: 'Heap snapshot comparison (after 1 h of traffic)', kind: 'log', body: `Constructor        # New     Size Delta
(closure)          +412,880  +98 MB
Object             +410,112  +71 MB   retained by: Map @ quoteCache
Timeout            +206,440  +19 MB
EventEmitter listeners on "priceUpdated": 206,512` },
    { label: 'pricing.ts', kind: 'code', body: `const quoteCache = new Map();                 // key: \`\${userId}:\${productId}:\${Date.now()}\`

app.get('/quote/:productId', async (req, res) => {
  const key = \`\${req.user.id}:\${req.params.productId}:\${Date.now()}\`;
  const quote = await computeQuote(req.user, req.params.productId);
  quoteCache.set(key, quote);
  prices.on('priceUpdated', () => quoteCache.delete(key));   // invalidate on change
  setTimeout(() => res.locals.audit?.flush(), 60_000);
  res.json(quote);
});` },
  ],
  question: {
    q: 'What is leaking?',
    options: ['computeQuote allocates too much per request', 'Per-request entries that are never evicted: a cache keyed with Date.now() (unbounded, never hit), plus a new "priceUpdated" listener per request that keeps closures (and keys) alive', 'Express itself leaks on keep-alive connections', 'The 60-second timeouts block GC'],
    answer: 1,
    explain: 'Map entries and listener closures grow by one per request (206k listeners ≈ 206k requests). The key contains Date.now(), so entries are unique, never reused and never removed unless prices change. The listeners are never removed either. Classic unbounded growth: a reference chain from a long-lived object (module-level Map / emitter) keeps everything alive.',
  },
  fix: `<ol><li>Bound the cache: LRU with max size + TTL, keyed by <code>productId</code> (+ price-relevant attributes), not by time or user.</li><li>Register ONE <code>priceUpdated</code> listener at startup that invalidates by productId; never add listeners per request.</li><li>Remove the 60 s timer per request (move audit flushing to a batched background job).</li><li>Watch heap used + listener count metrics; set <code>--max-old-space-size</code> below the container limit so you get a heap OOM with diagnostics instead of a silent kill.</li></ol>`,
  followups: [
    { q: 'How do you find a leak in production Node?', a: 'Take heap snapshots minutes apart (--heapsnapshot-signal, or inspector), compare retained sizes and retainer paths; clinic heapprofiler; watch for MaxListenersExceededWarning.' },
    { q: 'Common Node leak sources?', a: 'Unbounded caches/Maps, per-request listeners, timers and intervals never cleared, closures capturing big objects, global arrays used as queues.' },
  ],
};
