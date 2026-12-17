export default {
  ticket: 'PERF-260 · Incident follow-up',
  brief: `At 10:00 the cached homepage config expired and <b>800 requests</b> hit Postgres for it at the same moment (a cache stampede). DB CPU went to 100%. Build a cache-aside helper where concurrent misses share one load.`,
  requirements: ['Fresh hit → return without calling the loader', 'Concurrent misses for a key → loader called <b>once</b>; everyone gets the result', 'Loader failure → all waiters reject and nothing is cached', '<code>ttlMs</code> expiry; <code>invalidate(key)</code>'],
  hints: ['Keep two maps: cached values, and in-flight promises.', 'On a miss, if a promise is already in flight for the key, return that same promise.', 'Remove the in-flight entry in <code>finally</code>, so failures aren\'t cached.'],
  explain: `"Single flight" (request coalescing) collapses a stampede into one load per instance. Across a fleet you add a short distributed lock or serve stale while one worker refreshes (stale-while-revalidate), and add TTL jitter so hot keys don't expire together.`,
  followups: [
    { q: 'Other stampede defences?', a: 'TTL jitter, stale-while-revalidate, early probabilistic refresh, a distributed lock on rebuild, and pre-warming hot keys.' },
    { q: 'Cache-aside vs write-through?', a: 'Cache-aside loads on miss and invalidates on write (simple, may be briefly stale); write-through updates the cache on every write (fresher, more write cost).' },
    { q: 'Delete or update the cache on write?', a: 'Delete (invalidate) after commit. Updating risks racing writers leaving an older value in the cache.' },
  ],
};
