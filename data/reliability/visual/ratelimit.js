// Rate limiting: a token bucket shared in Redis across instances.
const bucket = (t, hl) => ({ k: 'bucket:user:7', type: 'hash', v: [['tokens', String(t)], ['refill', '10/s'], ['capacity', '20']], hl });
export default {
  engine: 'redis',
  card: {
    emoji: '🫙',
    hook: 'A jar of tokens by the door: each request takes one, tokens refill at a steady rate up to the jar\'s size. Quiet clients can burst; greedy ones wait.',
    facts: [
      'Algorithms: <b>token bucket</b> (bursts + average rate), fixed window (simple, edge bursts), <b>sliding window</b> (smoother, sorted sets).',
      'Distributed: keep state in <b>Redis</b> and update it atomically with a <b>Lua script</b> (refill + take in one step).',
      'Respond <b>429</b> with <code>Retry-After</code> and <code>RateLimit-*</code> headers; limit per user/key/tenant, and globally at the gateway.',
    ],
    trap: 'GET-then-SET from app code: two instances both read "1 token left" and both allow. The check and the decrement must be atomic.',
  },
  scenarios: [
    {
      name: 'Token bucket',
      steps: [
        { text: 'A request for user 7 reaches instance 1, which runs the <b>Lua script</b> in Redis: refill for the elapsed time, then take one token.', cmds: [['api-1', 'EVALSHA tokenBucket bucket:user:7 now', 'allowed · 19 left', 'green']], keys: [bucket(19, true)] },
        { text: 'The response carries rate-limit headers, so clients can pace themselves.', '+cmds': [['api-1', '→ RateLimit-Remaining: 19', '']] },
        { text: 'Instance 2 serves the same user and sees the <b>same bucket</b>: limits hold across all instances.', '+cmds': [['api-2', 'EVALSHA tokenBucket bucket:user:7 now', 'allowed · 18 left', 'green']], keys: [bucket(18, true)] },
      ],
    },
    {
      name: 'Burst & reject',
      steps: [
        { text: 'A script sends <b>50 requests in one second</b>. The first 20 drain the bucket (its burst capacity).', cmds: [['bot', 'EVALSHA … ×20', 'allowed', 'green']], keys: [bucket(0, true)] },
        { text: 'The rest get <b>429 Too Many Requests</b> with <code>Retry-After</code>; only ~10 per second get through as tokens refill.', '+cmds': [['bot', 'EVALSHA … ×30', '429 · Retry-After: 1', 'red']], keys: [bucket(0, true)], note: '+Fair to everyone: one client can\'t starve the rest.' },
      ],
    },
  ],
};
