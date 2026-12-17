export default {
  ticket: 'GQL-88 · Performance',
  brief: `The GraphQL <code>orders { customer { name } }</code> query fires <b>one SELECT per order</b>: 500 orders, 501 queries. Build a per-request DataLoader so all customer lookups in a tick become one <code>WHERE id = ANY($1)</code>.`,
  requirements: ['All <code>load(key)</code> calls in the same tick → one <code>batchFn(keys)</code>', 'Duplicate keys sent once; results cached per loader', 'An <code>Error</code> in the results rejects only that key', 'batchFn throwing rejects the whole batch', 'Split into batches of at most <code>maxBatch</code>'],
  hints: ['Queue the requested keys and schedule ONE flush with <code>queueMicrotask</code> when the queue goes from empty to non-empty.', 'Cache the promise (not the value) per key: that gives dedupe and caching at once.', 'batchFn results are aligned by position with the keys you sent.'],
  explain: `Resolvers run independently, so the loader batches across them using the event loop: everything requested before the microtask flush becomes one query. Create a new loader per request so caching never leaks data between users.`,
  followups: [
    { q: 'Why per-request loaders?', a: 'The cache would otherwise serve stale data and, worse, data across users and tenants. Per request it is just deduplication.' },
    { q: 'What SQL does batchFn run, and what if rows are missing?', a: 'SELECT … WHERE id = ANY($1), then map rows back to key order and put null or an Error for missing keys.' },
    { q: 'Other N+1 fixes?', a: 'JOINs / includes in REST handlers, query planning (join-monster), or denormalised read models.' },
  ],
};
