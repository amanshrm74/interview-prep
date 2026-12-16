export default {
  title: 'URL shortener',
  brain: `A <b>cloakroom</b>: you hand in a long coat (URL) and get a short ticket (code). Later, anyone with the ticket gets the coat back instantly. The hard parts are printing <b>tickets that never repeat</b> (ID generation), handing coats back <b>very fast</b> to millions (caching, CDN), and counting how often each ticket is used without slowing the queue (async analytics).`,
  limits: [
    ['Read:write ratio', 'Often 100:1 or more'],
    ['Code length', 'Base62, 7 chars = 62⁷ ≈ 3.5 trillion codes'],
    ['Redirect status', '301 (cached by browsers, fewer hits, worse analytics) vs 302/307 (every click counted)'],
    ['Latency target', 'Redirect p99 < 50 ms, so serve from cache/edge'],
  ],
  concepts: [
    { h: 'ID generation', html: '<ul><li><b>Counter + base62</b>: unique and short; use a distributed counter or pre-allocated ranges per server (no coordination per request).</li><li><b>Hash of URL</b> (first 7 chars): collisions must be checked.</li><li><b>Random</b> + conditional insert (retry on collision).</li></ul>' },
    { h: 'Storage', html: '<p>Key-value access by code: DynamoDB (code as partition key) or Postgres with a unique index. ~5 TB over years is fine. TTL for expiring links.</p>' },
    { h: 'Read path', html: '<p>CDN/edge cache for hot links → Redis/DAX → DB. Cache-aside with long TTLs (links rarely change); negative caching for unknown codes.</p>' },
    { h: 'Analytics & abuse', html: '<p>Emit click events to a stream (Kinesis/SQS) and aggregate asynchronously, never in the redirect path. Rate-limit creation, scan URLs for malware/phishing, support takedowns.</p>' },
  ],
  use: ['Classic warm-up design question', 'Shows ID generation, caching and read-heavy scaling'],
  avoid: ['Synchronous analytics writes on every redirect', 'Single auto-increment DB as the bottleneck for IDs at scale', 'Predictable sequential codes if links should be private'],
  failures: [
    { w: 'Two links get the same code', why: 'Hash truncation collision or racing generators.', fix: 'Conditional put (attribute_not_exists) + retry, or range-allocated counters.' },
    { w: 'Viral link melts the database', why: 'Hot key, no cache.', fix: 'CDN + Redis cache; replicate hot keys.' },
    { w: 'Redirects slow down at peak', why: 'Click counting writes in the request path.', fix: 'Fire-and-forget events, aggregate in a stream.' },
  ],
  qa: [
    { q: 'How do you generate unique short codes?', a: '<p>Give each app server a range of a global counter (e.g. 1,000 ids at a time from a DynamoDB atomic counter or ZooKeeper-style allocator) and base62-encode them: unique, short, no per-request coordination. If codes must be unguessable, use random 7–8 char codes with a conditional insert and retry on collision.</p>' },
    { q: '301 or 302?', a: '<p>301 is cached by browsers, which reduces load but hides later clicks from analytics and makes changing the target hard. Most shorteners use 302/307 so every click hits the service (from the edge cache) and can be counted.</p>' },
  ],
  pitch: `A URL shortener is a read-heavy key-value system. Writes create a base62 code from range-allocated counters (or random codes with a conditional insert), stored in DynamoDB keyed by code. Redirects go through a CDN and Redis cache, so p99 stays under 50 ms even for viral links. Click analytics are emitted to a stream and aggregated asynchronously, and creation is rate-limited and scanned for abuse.`,
  related: ['framework', 'estimation', 'data/caching'],
};
