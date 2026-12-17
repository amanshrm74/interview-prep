// A Map keeps insertion order, so delete + set moves a key to the "most recent" end,
// and map.keys().next() is the least recently used. Every operation is O(1).
class LRUCache {
  constructor({ max, ttlMs = Infinity, now = () => Date.now() }) {
    if (!(max > 0)) throw new Error('max must be > 0');
    this.max = max; this.ttlMs = ttlMs; this.now = now;
    this.map = new Map(); // key → { value, expires }
  }
  #live(key) {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (e.expires <= this.now()) { this.map.delete(key); return undefined; }
    return e;
  }
  get(key) {
    const e = this.#live(key);
    if (!e) return undefined;
    this.map.delete(key); this.map.set(key, e); // touch
    return e.value;
  }
  set(key, value) {
    this.map.delete(key);
    this.map.set(key, { value, expires: this.now() + this.ttlMs });
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
    return this;
  }
  has(key) { return this.#live(key) !== undefined; }
  delete(key) { return this.map.delete(key); }
  get size() { return this.map.size; }
}
