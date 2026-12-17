// A DataLoader: fixes the N+1 problem in GraphQL resolvers / list endpoints.
//   const users = createLoader(batchFn, { maxBatch })
//   users.load(id) → Promise of that user
// - every load() made in the same tick is collected and sent as ONE batchFn(keys) call
// - duplicate keys in a batch are sent once
// - batchFn returns an array aligned with keys; an Error at position i rejects only load(keys[i])
// - if batchFn itself throws/rejects, every load in that batch rejects
// - results are cached per loader: a later load(id) does not call batchFn again
// - batches are at most maxBatch keys (split into several calls)
function createLoader(batchFn, { maxBatch = 100 } = {}) {
  // TODO
  return {
    load(key) { return Promise.reject(new Error('Not implemented')); },
  };
}
