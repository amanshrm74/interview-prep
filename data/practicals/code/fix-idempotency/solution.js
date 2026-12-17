// Reserve the key atomically BEFORE doing the work, so a concurrent duplicate sees it.
// Store a fingerprint of the body so a reused key with a different payload is caught.
// Release the key when the handler fails, so the client can retry.
function createIdempotentHandler(store, handler) {
  return async function handle(req) {
    if (!req.key) return { status: 400, body: { error: 'Idempotency-Key required' } };
    const fp = JSON.stringify(req.body ?? null);
    const reserved = await store.setIfAbsent(req.key, { state: 'running', fp });
    if (!reserved) {
      const rec = await store.get(req.key);
      if (!rec) return handle(req); // the first attempt failed and released the key meanwhile
      if (rec.fp !== fp) return { status: 422, body: { error: 'Idempotency-Key reused with a different request' } };
      if (rec.state === 'running') return { status: 409, body: { error: 'A request with this key is in progress' } };
      return rec.response; // replay
    }
    try {
      const response = await handler(req);
      await store.set(req.key, { state: 'done', fp, response });
      return response;
    } catch (e) {
      await store.delete(req.key);
      throw e;
    }
  };
}
