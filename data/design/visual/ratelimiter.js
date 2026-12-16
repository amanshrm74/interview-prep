const scene = {
  nodes: [
    { id: 'c', icon: 'r-users', label: 'Clients', pos: [-6.2, 0] },
    { id: 'waf', icon: 'waf', label: 'WAF (IP limits)', pos: [-3.8, 0] },
    { id: 'gw', icon: 'apigw', label: 'Gateway + limiter', pos: [-1.2, 0] },
    { id: 'r', icon: 'elasticache', label: 'Redis Cluster', pos: [1.6, -2.2] },
    { id: 'cfg', text: 'rules\nfree: 60/min · pro: 600/min', tone: 'purple', pos: [1.6, 2.4], w: 1.6 },
    { id: 'svc', icon: 'ecs', label: 'API service', pos: [4.6, 0] },
  ],
  links: [['c', 'waf'], ['waf', 'gw'], ['gw', 'r'], ['gw', 'cfg', { dashed: true }], ['gw', 'svc']],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '🎡',
    hook: 'A stadium turnstile: everyone gets in at a safe pace, and every gate reads the same shared counter board.',
    facts: [
      'Shared state in <b>Redis</b>, updated atomically with a <b>Lua</b> token-bucket script: one round trip.',
      'Layers: WAF (IP) → gateway/middleware (user, key, endpoint) → per-dependency limits.',
      'Decide failure mode: <b>fail open</b> for normal APIs, <b>fail closed</b> for login/OTP.',
    ],
    trap: 'In-memory counters per instance: with 20 instances, your "100/min" limit is really 2,000/min.',
  },
  scenarios: [
    {
      name: 'Allowed',
      steps: [
        { text: 'The WAF drops obvious floods by IP before anything else.', flows: [{ from: 'c', to: 'waf', label: 'GET /orders' }, { from: 'waf', to: 'gw', at: 0.8 }] },
        { text: 'The limiter looks up the client\'s plan (cached rules) and runs the token-bucket script in Redis: <b>allowed, 41 left</b>.', flows: [{ from: 'gw', to: 'cfg', kind: 'msg', label: 'pro: 600/min' }, { from: 'gw', to: 'r', kind: 'data', label: 'EVALSHA bucket:key42', at: 0.6 }, { from: 'r', to: 'gw', kind: 'res', label: 'ok · 41 left', at: 1.4 }] },
        { text: 'The request continues with <code>RateLimit-Remaining</code> headers on the response.', flows: [{ from: 'gw', to: 'svc' }, { from: 'svc', to: 'c', kind: 'res', label: '200 + RateLimit headers', at: 1, bend: 1.4 }] },
      ],
    },
    {
      name: 'Limited & Redis down',
      steps: [
        { text: 'A client bursts past its bucket: <b>429</b> with <code>Retry-After</code>. The service never sees the request.', flows: [{ from: 'c', to: 'gw', count: 4, gap: 0.15 }, { from: 'gw', to: 'r', kind: 'data', at: 0.8 }, { from: 'gw', to: 'c', kind: 'fail', label: '429 Retry-After: 3', at: 1.5 }], badges: { r: '0 tokens' } },
        { text: 'Redis becomes unreachable. Normal endpoints <b>fail open</b> with a conservative local limit, so users aren\'t blocked by an infrastructure blip.', flows: [{ from: 'gw', to: 'r', kind: 'fail', label: 'timeout 5 ms' }, { from: 'gw', to: 'svc', kind: 'req', label: 'local limit', at: 0.8 }], badges: { r: '!down' } },
        { text: 'Sensitive endpoints (login, OTP) <b>fail closed</b>: better to reject than to allow brute force.', flows: [{ from: 'c', to: 'gw', label: 'POST /otp' }, { from: 'gw', to: 'c', kind: 'fail', label: '503 try later', at: 0.9 }], badges: { r: '!down' } },
      ],
    },
  ],
};
