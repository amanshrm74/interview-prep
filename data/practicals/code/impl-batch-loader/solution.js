function createLoader(batchFn, { maxBatch = 100 } = {}) {
  const cache = new Map();   // key → Promise
  let queue = [];            // [{ key, resolve, reject }] waiting for this tick's batch

  async function dispatch(jobs) {
    const keys = jobs.map((j) => j.key);
    try {
      const values = await batchFn(keys);
      if (!Array.isArray(values) || values.length !== keys.length) throw new Error('batchFn must return one result per key');
      jobs.forEach((j, i) => (values[i] instanceof Error ? j.reject(values[i]) : j.resolve(values[i])));
    } catch (e) {
      jobs.forEach((j) => j.reject(e));
    }
  }

  return {
    load(key) {
      if (cache.has(key)) return cache.get(key);   // dedupe + cache in one step
      const p = new Promise((resolve, reject) => {
        if (!queue.length) queueMicrotask(() => {  // flush after the current tick's loads are collected
          const jobs = queue; queue = [];
          for (let i = 0; i < jobs.length; i += maxBatch) dispatch(jobs.slice(i, i + maxBatch));
        });
        queue.push({ key, resolve, reject });
      });
      cache.set(key, p);
      p.catch(() => cache.delete(key));            // failures are not cached
      return p;
    },
  };
}
