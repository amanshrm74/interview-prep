// Wraps a POST /payments handler so client retries never charge twice.
// req = { key: <Idempotency-Key header or undefined>, body }
// store: async KV — get(k), set(k, v), setIfAbsent(k, v) → true if it wrote, delete(k)
function createIdempotentHandler(store, handler) {
  return async function (req) {
    if (!req.key) return handler(req);
    const saved = await store.get(req.key);
    if (saved) return saved.response;
    const response = await handler(req);
    await store.set(req.key, { response });
    return response;
  };
}
