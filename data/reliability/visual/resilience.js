// Resilience: a slow dependency cascading through a system, and the same failure contained.
const L = [{ id: 'rec', label: 'recommendations', tone: 'amber' }, { id: 'pool', label: 'shared worker pool', tone: 'blue' }, { id: 'chk', label: 'checkout', tone: 'green' }];
export default {
  engine: 'lanes',
  card: {
    emoji: '🏥',
    hook: 'A busy hospital: every test has a deadline (timeout), failed tests are retried a couple of times (backoff), broken machines are taken out of service (breaker), and wards are isolated (bulkheads).',
    facts: [
      '<b>Timeouts</b> on every call, shorter than the caller\'s own. <b>Retries</b>: few, with exponential backoff + jitter, only for idempotent calls.',
      '<b>Circuit breaker</b>: fail fast when a dependency is down. <b>Bulkheads</b>: separate pools/limits so one dependency can\'t exhaust everything.',
      '<b>Load shedding</b> and graceful degradation: drop optional work first (recommendations), protect the core (checkout).',
    ],
    trap: 'Retries at every layer: 3 × 3 × 3 = 27 calls per user request, a self-inflicted retry storm.',
  },
  scenarios: [
    {
      name: 'Cascading failure',
      cfg: { max: 10, unit: 's', tick: 2, lanes: L },
      steps: [
        { text: 'The recommendations service becomes slow, and there\'s <b>no timeout</b>.', bars: [{ lane: 'rec', from: 0, to: 10, t: 'responses take 8 s', tone: 'red' }] },
        { text: 'Requests waiting on it hold workers and connections. The <b>shared pool</b> fills up.', '+bars': [{ lane: 'pool', from: 1, to: 10, t: 'all workers busy waiting', tone: 'red' }] },
        { text: 'Now even <b>checkout</b> is slow, though it doesn\'t need recommendations. Client retries make it a storm.', '+bars': [{ lane: 'chk', from: 3, to: 10, t: 'timeouts + retries ×3', tone: 'red' }], total: '!checkout down because of an optional feature' },
      ],
    },
    {
      name: 'Contained',
      cfg: { max: 10, unit: 's', tick: 2, lanes: L },
      steps: [
        { text: 'A <b>300 ms timeout</b> and a small, separate concurrency limit (bulkhead) for recommendations.', bars: [{ lane: 'rec', from: 0, to: 2, t: 'timeouts at 300 ms', tone: 'amber' }] },
        { text: 'The <b>breaker opens</b>: calls fail fast, and the page renders <b>without</b> recommendations.', '+bars': [{ lane: 'rec', from: 2, to: 8, t: 'OPEN: skipped (fallback: none)', tone: 'grey', dash: true }, { lane: 'pool', from: 0, to: 10, t: 'healthy', tone: 'green' }] },
        { text: 'Checkout is untouched. After a cool-down, half-open probes find recommendations healthy again.', '+bars': [{ lane: 'chk', from: 0, to: 10, t: 'normal latency', tone: 'green' }, { lane: 'rec', from: 8, to: 10, t: 'recovered', tone: 'green' }], total: '+degraded gracefully' },
      ],
    },
  ],
};
