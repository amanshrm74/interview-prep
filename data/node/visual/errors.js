// Error handling & resilience as timelines: retries, circuit breakers and graceful shutdown.
export default {
  engine: 'lanes',
  card: {
    emoji: '🧯',
    hook: 'Two kinds of trouble: expected trouble (plan for it) and the kitchen on fire (crash and restart cleanly).',
    facts: [
      '<b>Operational</b> errors (timeouts, 503s, bad input) → handle: timeout, retry with backoff + jitter, fallback. <b>Programmer</b> errors (bugs) → log, crash, restart.',
      'Retry only <b>idempotent</b> or idempotency-keyed calls. A <b>circuit breaker</b> fails fast when a dependency is down.',
      'Graceful shutdown on <b>SIGTERM</b>: stop accepting work, finish in-flight requests, close pools, exit before the kill timeout.',
    ],
    trap: 'Retrying without jitter (synchronised retry storms) or without a cap; catching <code>uncaughtException</code> and carrying on.',
  },
  scenarios: [
    {
      name: 'Transient failure',
      cfg: { max: 1000, tick: 200, lanes: [{ id: 'a', label: 'attempts', tone: 'blue' }, { id: 'w', label: 'backoff wait', tone: 'grey' }] },
      code: `await retry(() => payments.charge(order, { idempotencyKey: order.id }), {
  retries: 3,
  minTimeout: 100, factor: 2,   // 100 → 200 → 400 ms
  randomize: true,               // jitter
  shouldRetry: (e) => e.status >= 500 || e.code === 'ETIMEDOUT',
});`,
      steps: [
        { text: 'The first attempt to charge the card returns <b>503</b>. That\'s transient, so it\'s worth retrying.', line: 1, bars: [{ lane: 'a', from: 0, to: 80, t: '503', tone: 'red' }] },
        { text: 'Wait about 100 ms (plus <b>random jitter</b>, so thousands of clients don\'t retry at the same instant).', line: '3-4', '+bars': [{ lane: 'w', from: 80, to: 200, t: '~100', tone: 'grey', dash: true }, { lane: 'a', from: 200, to: 290, t: '503', tone: 'red' }] },
        { text: 'Back off again, now about 200 ms. Exponential backoff gives the dependency room to recover.', '+bars': [{ lane: 'w', from: 290, to: 520, t: '~200', tone: 'grey', dash: true }, { lane: 'a', from: 520, to: 600, t: '200 OK', tone: 'green' }], total: '+charged once' },
        { text: 'It succeeds. Retrying a payment is only safe because of the <b>idempotency key</b>: if attempt 1 actually charged, the provider returns the same result instead of charging twice.', line: 1, note: '~Only retry 5xx/timeouts, never 400s, and cap the total time.' },
      ],
    },
    {
      name: 'Dependency down',
      cfg: { max: 60, unit: 's', tick: 10, lanes: [{ id: 'req', label: 'requests', tone: 'blue' }, { id: 'cb', label: 'breaker state', tone: 'pink' }] },
      code: `const breaker = new CircuitBreaker(callPayments, {
  timeout: 2000,                 // count slow calls as failures
  errorThresholdPercentage: 50,  // open at 50% errors
  resetTimeout: 30000,           // then try half-open
});
breaker.fallback(() => ({ status: 'PAYMENT_PENDING' }));`,
      steps: [
        { text: 'The payments API goes completely down. Every request waits 2 s for its timeout, then retries, so latency explodes and work piles up.', line: 2, bars: [{ lane: 'req', from: 0, to: 12, t: '2 s timeouts…', tone: 'red' }, { lane: 'cb', from: 0, to: 12, t: 'CLOSED', tone: 'green' }] },
        { text: 'Errors pass 50%, so the <b>circuit opens</b>. Calls now <b>fail fast</b> in 1 ms without touching the API.', line: 3, '+bars': [{ lane: 'cb', from: 12, to: 42, t: 'OPEN · fail fast', tone: 'red' }, { lane: 'req', from: 12, to: 42, t: 'fallback: PAYMENT_PENDING', tone: 'amber' }] },
        { text: 'Users get a <b>fallback</b> ("payment pending", cached data, or a queued job) instead of a spinner. The struggling API gets breathing room.', line: 6 },
        { text: 'After the cool-down it goes <b>half-open</b>, and one test request goes through. It succeeds, so the breaker closes.', line: 4, '+bars': [{ lane: 'cb', from: 42, to: 46, t: 'HALF', tone: 'amber' }, { lane: 'cb', from: 46, to: 60, t: 'CLOSED', tone: 'green' }, { lane: 'req', from: 42, to: 60, t: 'normal', tone: 'green' }], total: '+recovered automatically' },
      ],
    },
    {
      name: 'Graceful shutdown',
      cfg: { max: 30, unit: 's', tick: 5, lanes: [{ id: 'lb', label: 'load balancer', tone: 'grey' }, { id: 'http', label: 'HTTP server', tone: 'blue' }, { id: 'jobs', label: 'queue consumer', tone: 'purple' }, { id: 'db', label: 'DB / Redis pools', tone: 'amber' }] },
      code: `process.on('SIGTERM', async () => {
  ready = false;                     // readiness check fails → LB stops routing
  server.close();                    // stop accepting, finish in-flight
  await consumer.stop();             // finish current message, don't take more
  await Promise.all([db.end(), redis.quit()]);
  process.exit(0);                   // well before the 30 s SIGKILL
});`,
      steps: [
        { text: 'A deploy replaces the task. ECS sends <b>SIGTERM</b>, and will send SIGKILL after 30 s.', line: 1, bars: [{ lane: 'http', from: 0, to: 4, t: 'serving', tone: 'green' }, { lane: 'jobs', from: 0, to: 4, t: 'consuming', tone: 'green' }, { lane: 'db', from: 0, to: 4, t: 'open', tone: 'green' }, { lane: 'lb', from: 0, to: 4, t: 'routing', tone: 'green' }], marks: [{ at: 4, t: '~SIGTERM', tone: 'amber' }, { at: 30, t: '!SIGKILL', tone: 'red' }] },
        { text: 'Readiness flips to false, and the load balancer stops sending <b>new</b> requests.', line: 2, '+bars': [{ lane: 'lb', from: 4, to: 9, t: 'draining', tone: 'amber' }] },
        { text: '<code>server.close()</code> lets <b>in-flight</b> requests finish, and the consumer completes its current message.', line: '3-4', '+bars': [{ lane: 'http', from: 4, to: 9, t: 'finish in-flight', tone: 'amber' }, { lane: 'jobs', from: 4, to: 7, t: 'finish msg', tone: 'amber' }] },
        { text: 'Pools close cleanly and the process exits 0 at about 10 s. No dropped requests, no half-processed messages, no leaked connections.', line: '5-6', '+bars': [{ lane: 'db', from: 4, to: 10, t: 'close', tone: 'amber' }], marks: [{ at: 4, t: '~SIGTERM', tone: 'amber' }, { at: 10, t: '+exit 0', tone: 'green' }, { at: 30, t: '!SIGKILL', tone: 'red' }], total: '+zero dropped requests' },
      ],
    },
  ],
};
