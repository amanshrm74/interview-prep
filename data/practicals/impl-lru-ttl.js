export default {
  ticket: 'PERF-233 · Feature',
  brief: `The pricing service calls the currency-rate API on every request. Add an in-process cache: max <b>10,000</b> entries, <b>60 s</b> TTL, least-recently-used eviction, O(1) operations.`,
  requirements: ['<code>get</code> returns the value or undefined, and marks the key as most recently used', '<code>set</code> inserts/updates and evicts the LRU entry when over <code>max</code>', 'Entries older than <code>ttlMs</code> are misses (and removed)', '<code>has</code> does not change recency; <code>delete</code>, <code>size</code>', 'O(1) per operation (100k operations under 1.5 s)'],
  hints: ['A JS <code>Map</code> iterates in insertion order.', 'To "touch" a key: delete it and set it again. It moves to the end.', 'The least recently used key is <code>map.keys().next().value</code>.'],
  explain: `Map's insertion order gives you a doubly-linked-list LRU for free. In other languages you'd use a hash map plus a doubly linked list. TTL is checked lazily on read. An in-process cache is per instance: invalidation across instances needs pub/sub or a short TTL.`,
  followups: [
    { q: 'In-process cache vs Redis?', a: 'In-process: nanoseconds, no network, but duplicated per instance and inconsistent after writes. Redis: shared and invalidatable, ~0.5 ms per call. Often both (L1 + L2).' },
    { q: 'LRU vs LFU?', a: 'LRU suits recency-driven access; LFU protects popular items from one-off scans. Redis offers allkeys-lru and allkeys-lfu.' },
    { q: 'What goes wrong with a memory cache in Node?', a: 'Unbounded size → OOM; large objects → GC pauses; stale data after deploys or writes in other instances.' },
  ],
};
