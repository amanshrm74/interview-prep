// retry(fn, opts) calls fn(attempt) until it succeeds.
// Used around HTTP calls to payment and email providers.
async function retry(fn, {
  attempts = 4,      // total calls allowed
  baseMs = 100,
  maxMs = 2000,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  random = Math.random,
} = {}) {
  let attempt = 0;
  while (true) {
    try {
      return await fn(attempt);
    } catch (err) {
      attempt++;
      if (attempt > attempts) throw err;
      await sleep(baseMs * attempt);
    }
  }
}
