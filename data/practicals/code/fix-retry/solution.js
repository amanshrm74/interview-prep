const RETRYABLE_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EAI_AGAIN']);
const isRetryable = (err) =>
  err?.status === 429 || (err?.status >= 500 && err?.status <= 599) || RETRYABLE_CODES.has(err?.code);

async function retry(fn, {
  attempts = 4,
  baseMs = 100,
  maxMs = 2000,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  random = Math.random,
} = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      // a 400/401/404 will fail the same way again: retrying only adds load and latency
      if (!isRetryable(err) || attempt + 1 >= attempts) throw err;
      const delay = err.retryAfterMs != null
        ? Math.min(maxMs, err.retryAfterMs)                       // the server told us when
        : random() * Math.min(maxMs, baseMs * 2 ** attempt);      // full jitter spreads clients out
      await sleep(delay);
    }
  }
}
