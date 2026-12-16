export default {
  title: 'Distributed rate limiter',
  brain: `A rate limiter is a <b>turnstile at a stadium</b>: everyone gets in, but only at a safe pace, and the count must be the same at every gate. So all gates share <b>one counter board</b> (Redis), each gate updates it in a single atomic move (a Lua script), and the rules (who gets how many per minute) live in one rulebook. If the board goes down, you decide in advance whether gates let people in (fail open) or stop them (fail closed).`,
  resume: `You built a Redis token-bucket limiter at EPAM. This is the system-design version of it: where it runs, how rules are configured, what happens at scale and when Redis fails.`,
  limits: [
    ['Algorithms', 'Token bucket, leaky bucket, fixed window, sliding log, sliding window counter'],
    ['Where', 'Edge (WAF/CDN) · API gateway · service middleware · per downstream dependency'],
    ['Response', '429 + <code>Retry-After</code> + <code>RateLimit-*</code> headers'],
    ['Redis budget', '~1 round trip per request (Lua script), sub-millisecond'],
  ],
  concepts: [
    { h: 'Requirements', html: '<p>Limit per user / API key / IP / tenant and per endpoint; low added latency (&lt; 1–2 ms); accurate enough across many instances; configurable rules; clear 429s; survive Redis failure.</p>' },
    { h: 'Algorithm choice', html: '<p><b>Token bucket</b>: allows bursts up to capacity, then a steady rate; one hash per key. <b>Sliding window counter</b>: smooth, cheap approximation of a true sliding log. Fixed windows allow 2× bursts at the boundary.</p>' },
    { h: 'Architecture', html: '<p>Middleware (or gateway plugin) → Redis Cluster with a Lua script per check (refill + take atomically); rules from a config service cached locally; keys sharded by user; TTL on keys so idle users cost nothing.</p>' },
    { h: 'Scale & failure', html: '<p>Local in-memory pre-check to shed obvious abuse; Redis Cluster for throughput; on Redis failure, fail open for normal APIs (with local limits) and fail closed for sensitive ones (login, OTP).</p>' },
  ],
  use: ['Public APIs, login/OTP endpoints, expensive operations (LLM calls, exports)', 'Protecting downstream dependencies with their own quotas', 'Multi-tenant fairness'],
  avoid: ['Per-instance in-memory limits as the only control (limits multiply with instances)', 'Read-then-write counters (race conditions)', 'Fixed windows where boundary bursts matter'],
  failures: [
    { w: 'Limit is 10× too loose', why: 'In-memory counters per instance with 10 instances.', fix: 'Shared Redis state, or divide the limit by instance count as a fallback.' },
    { w: 'Users get 429s during a Redis blip', why: 'Fail-closed on all endpoints.', fix: 'Fail open with local limits for normal APIs; closed only for sensitive ones.' },
    { w: 'Hot key on one Redis shard', why: 'One giant tenant\'s key on one node.', fix: 'Split the key (sub-buckets), local pre-checks, or a dedicated limit tier.' },
  ],
  qa: [
    { q: 'Design a rate limiter for a public API with 50 instances.', a: '<p>Middleware calls a Redis Lua script implementing a token bucket per (client, endpoint) key: refill by elapsed time, take one token, return remaining and reset time, all atomic in one round trip. Rules come from config cached locally. Responses include RateLimit headers; 429 with Retry-After. Redis Cluster for scale; on failure fail open with conservative local limits, except auth endpoints which fail closed.</p>' },
    { q: 'Token bucket vs sliding window?', a: '<p>Token bucket allows controlled bursts and is cheap (two fields per key). Sliding window counter gives smoother limits without bursts, using the current and previous window counts weighted by time. Fixed window is simplest but allows double bursts at the boundary.</p>' },
  ],
  pitch: `I'd put the limiter in middleware or the gateway, backed by Redis. A Lua script implements a token bucket per client and endpoint, so each check is one atomic round trip under a millisecond. Rules come from a config service cached locally, and responses carry RateLimit headers and Retry-After. Redis Cluster provides scale and TTLs clean up idle keys. On Redis failure, normal APIs fail open with local limits and sensitive ones fail closed.`,
  related: ['reliability/ratelimit', 'realtime/apisecurity', 'data/redis'],
};
