// In-process cache with a size limit (least-recently-used eviction) and a TTL.
//   new LRUCache({ max, ttlMs, now })
//   get(key)        value or undefined; a hit makes the key most-recently-used; expired = miss (and removed)
//   set(key, value) insert/update (becomes most-recent); evicts the LRU entry when over `max`
//   has(key)        like get but does not change recency
//   delete(key)     → true if it existed
//   size            number of entries currently stored
// All operations should be O(1).
class LRUCache {
  constructor({ max, ttlMs = Infinity, now = () => Date.now() }) {
    // TODO
  }
  get(key) { throw new Error('Not implemented'); }
  set(key, value) { throw new Error('Not implemented'); }
  has(key) { throw new Error('Not implemented'); }
  delete(key) { throw new Error('Not implemented'); }
  get size() { return 0; }
}
