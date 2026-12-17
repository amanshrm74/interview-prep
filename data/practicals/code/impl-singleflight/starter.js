// Cache-aside with stampede protection, for an expensive loader (DB query, API call).
//   const cache = createCache({ ttlMs, now })
//   await cache.getOrLoad(key, loader)
//     fresh cached value → return it without calling loader
//     miss → call loader(key) ONCE even if 100 requests ask at the same moment; all of them get the result
//     loader fails → every waiter gets the error and NOTHING is cached (next call tries again)
//   cache.invalidate(key)   drop it (e.g. after a write)
function createCache({ ttlMs = 60000, now = () => Date.now() } = {}) {
  // TODO
  return {
    async getOrLoad(key, loader) { throw new Error('Not implemented'); },
    invalidate(key) {},
  };
}
