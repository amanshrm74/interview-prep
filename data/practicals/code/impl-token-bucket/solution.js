function createRateLimiter({ capacity, refillPerSec, now = () => Date.now() }) {
  const buckets = new Map(); // key → { tokens, at }
  return {
    take(key, cost = 1) {
      const t = now();
      const b = buckets.get(key) ?? { tokens: capacity, at: t };
      // lazy refill: no timers, just compute what accrued since the last call
      b.tokens = Math.min(capacity, b.tokens + ((t - b.at) / 1000) * refillPerSec);
      b.at = t;
      buckets.set(key, b);
      if (cost > capacity) return { allowed: false, remaining: Math.floor(b.tokens), retryAfterMs: Infinity };
      if (b.tokens >= cost) {
        b.tokens -= cost;
        return { allowed: true, remaining: Math.floor(b.tokens), retryAfterMs: 0 };
      }
      return { allowed: false, remaining: Math.floor(b.tokens), retryAfterMs: Math.ceil(((cost - b.tokens) / refillPerSec) * 1000) };
    },
  };
}
// In Redis the same logic runs as one Lua script per key, so check-and-decrement is atomic across servers.
