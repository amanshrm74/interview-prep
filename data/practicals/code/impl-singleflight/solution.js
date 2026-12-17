function createCache({ ttlMs = 60000, now = () => Date.now() } = {}) {
  const values = new Map();   // key → { value, expires }
  const inflight = new Map(); // key → Promise   ("single flight")
  return {
    async getOrLoad(key, loader) {
      const hit = values.get(key);
      if (hit && hit.expires > now()) return hit.value;
      if (inflight.has(key)) return inflight.get(key);
      const p = (async () => {
        try {
          const value = await loader(key);
          if (inflight.get(key) === p) values.set(key, { value, expires: now() + ttlMs }); // skip if invalidated meanwhile
          return value;
        } finally {
          if (inflight.get(key) === p) inflight.delete(key);
        }
      })();
      inflight.set(key, p);
      return p;
    },
    invalidate(key) { values.delete(key); inflight.delete(key); },
  };
}
// Across many servers the same idea needs a short Redis lock (SET key NX PX) or stale-while-revalidate.
