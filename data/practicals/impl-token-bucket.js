export default {
  ticket: 'API-610 · Feature',
  brief: `We're opening the public API. Each API key gets a <b>burst of 20</b> requests and a sustained <b>5 requests/s</b>. Implement the limiter the middleware will call; it must also return what goes in the <code>RateLimit-Remaining</code> and <code>Retry-After</code> headers.`,
  requirements: ['Independent bucket per key, starting full', 'Refill continuously at <code>refillPerSec</code> (fractions allowed), never above capacity', '<code>take(key, cost)</code> → <code>{ allowed, remaining, retryAfterMs }</code>', '<code>retryAfterMs</code>: exact time until enough tokens (rounded up); <code>Infinity</code> if cost &gt; capacity', 'No timers: compute the refill lazily from the clock'],
  hints: ['Store <code>{ tokens, at }</code> per key. On each call add <code>(now − at) / 1000 × rate</code>.', 'Keep tokens as a float internally; floor only for <code>remaining</code>.', 'Missing tokens ÷ rate = seconds to wait.'],
  explain: `Lazy refill makes a token bucket O(1) per request with no timers. It allows bursts up to capacity while enforcing the average rate. In production the state lives in Redis and the refill-and-take runs atomically in a Lua script, so every API server shares the same limits.`,
  followups: [
    { q: 'Token bucket vs fixed window vs sliding window?', a: 'A fixed window allows a 2× burst at the edges; a sliding log is exact but memory-heavy; a sliding window counter approximates it cheaply; a token bucket allows controlled bursts plus an average rate.' },
    { q: 'How do you make it distributed?', a: 'Redis hash per key + a Lua script for atomic read-refill-decrement, a TTL to evict idle keys; or a gateway feature (API Gateway usage plans).' },
    { q: 'What does the client get?', a: '429 with Retry-After plus RateLimit-Limit / RateLimit-Remaining / RateLimit-Reset headers.' },
  ],
};
