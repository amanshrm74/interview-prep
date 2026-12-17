// Token-bucket rate limiter, one bucket per key (user id, API key, IP…).
//   capacity      max burst
//   refillPerSec  tokens added per second (fractions allowed)
//   now           clock in ms (injected so it can be tested)
// take(key, cost = 1) → { allowed, remaining, retryAfterMs }
//   remaining     whole tokens left after this call
//   retryAfterMs  0 when allowed, else ms until `cost` tokens are available (Infinity if cost > capacity)
function createRateLimiter({ capacity, refillPerSec, now = () => Date.now() }) {
  // TODO
  return {
    take(key, cost = 1) {
      throw new Error('Not implemented');
    },
  };
}
