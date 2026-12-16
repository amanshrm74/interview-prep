// Load testing & chaos: find the limit, fix the bottleneck, then break things on purpose.
export default {
  engine: 'lanes',
  card: {
    emoji: '🔥',
    hook: 'Load testing is a fire drill with a crowd. Chaos engineering is pulling the fire alarm on purpose, in a controlled way, to check the generators really kick in.',
    facts: [
      '<b>Load test</b> (k6, Artillery, Locust): ramp realistic traffic, watch p99 and errors, find the <b>first</b> bottleneck (often DB connections or a downstream limit).',
      '<b>Chaos</b> (AWS FIS): a hypothesis, a small blast radius, stop conditions, then inject latency, errors or instance loss.',
      'Run them regularly (game days) and turn findings into fixes and alerts.',
    ],
    trap: 'Load testing with unrealistic traffic (one endpoint, no think time, warm cache): you prove the wrong thing.',
  },
  scenarios: [
    {
      name: 'Find the limit',
      cfg: { max: 4000, unit: ' rps', tick: 1000, lanes: [{ id: 'p99', label: 'p99 latency', tone: 'blue' }, { id: 'db', label: 'DB connections', tone: 'amber' }] },
      steps: [
        { text: 'k6 ramps traffic against API Gateway + Lambda. Up to ~2,000 rps, p99 stays flat.', bars: [{ lane: 'p99', from: 0, to: 2400, t: 'p99 ~120 ms', tone: 'green' }, { lane: 'db', from: 0, to: 2400, t: 'growing', tone: 'amber' }] },
        { text: 'At about <b>2,400 rps</b>, latency jumps and errors start: database connections are saturated.', '+bars': [{ lane: 'p99', from: 2400, to: 3000, t: 'p99 3 s · 5xx', tone: 'red' }, { lane: 'db', from: 2400, to: 3000, t: 'max_connections', tone: 'red' }], marks: [{ at: 2400, t: '!knee' }] },
        { text: 'Add <b>RDS Proxy</b> and cache the hot reads, then re-run: the knee moves past 4,000 rps.', bars: [{ lane: 'p99', from: 0, to: 4000, t: 'p99 ~130 ms', tone: 'green' }, { lane: 'db', from: 0, to: 4000, t: 'pooled · 60 conns', tone: 'green' }], marks: [], total: '+limit 2.4k → 4k+ rps' },
      ],
    },
    {
      name: 'Chaos experiment',
      cfg: { max: 10, unit: ' min', tick: 2, lanes: [{ id: 'pay', label: 'payment API', tone: 'purple' }, { id: 'cb', label: 'breaker', tone: 'pink' }, { id: 'al', label: 'alerting', tone: 'amber' }] },
      steps: [
        { text: 'Hypothesis: "If payments slow down, checkout degrades but stays up." AWS FIS injects <b>3 s latency</b> into the payment API for 5 minutes.', bars: [{ lane: 'pay', from: 2, to: 7, t: '+3 s latency injected', tone: 'red' }], marks: [{ at: 2, t: '~start' }] },
        { text: 'Timeouts and the circuit breaker work as designed: checkout returns "payment pending" quickly.', '+bars': [{ lane: 'cb', from: 2.5, to: 7, t: 'OPEN → fallback', tone: 'green' }] },
        { text: 'But <b>no alert fired</b>. That\'s the finding: add an alert on breaker state. The experiment stops automatically at 7 min.', '+bars': [{ lane: 'al', from: 2, to: 7, t: 'silent ✕', tone: 'red', dash: true }], marks: [{ at: 2, t: '~start' }, { at: 7, t: '+stopped' }], note: '+Chaos found a monitoring gap, not an outage.' },
      ],
    },
  ],
};
