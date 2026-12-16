// Metrics: RED for every service, percentiles not averages, and alerts that page on user pain.
export default {
  engine: 'lanes',
  card: {
    emoji: '🚗',
    hook: 'A car dashboard: a few gauges you read at a glance, and warning lights that only come on when you must act.',
    facts: [
      '<b>RED</b> for request-driven services: Rate, Errors, Duration. <b>USE</b> for resources: Utilisation, Saturation, Errors.',
      'Latency in <b>percentiles</b> (p50, p95, p99), never just the average. Watch cardinality (labels like userId explode cost).',
      'Alerts must be <b>actionable</b> and user-facing (symptoms, SLO burn), each with a runbook. Dashboards carry deploy markers.',
    ],
    trap: 'The average hides the pain: 120 ms average while 1% of users wait 4 seconds.',
  },
  scenarios: [
    {
      name: 'Measure & alert',
      cfg: { max: 30, unit: ' min', tick: 5, lanes: [{ id: 'p99', label: 'p99 latency', tone: 'blue' }, { id: 'al', label: 'alert', tone: 'amber' }, { id: 'pd', label: 'PagerDuty', tone: 'red' }] },
      steps: [
        { text: 'The orders API emits RED metrics. Dashboards show them with <b>deploy markers</b>.', bars: [{ lane: 'p99', from: 0, to: 12, t: '~300 ms', tone: 'green' }], marks: [{ at: 12, t: '~deploy v42' }] },
        { text: 'After the deploy, p99 rises above <b>800 ms</b>.', '+bars': [{ lane: 'p99', from: 12, to: 30, t: '> 800 ms', tone: 'red' }] },
        { text: 'It stays above the threshold for <b>5 minutes</b> (not one spike), so the alert fires and pages on-call with a <b>runbook</b> link.', '+bars': [{ lane: 'al', from: 12, to: 17, t: 'pending 5 min', tone: 'amber' }, { lane: 'pd', from: 17, to: 30, t: 'page + runbook', tone: 'red' }] },
      ],
    },
    {
      name: 'Average hides pain',
      engine: 'table',
      cfg: { tables: [{ id: 'm', name: 'GET /orders · last hour', cols: ['statistic', 'value', 'what it means'], tone: 'blue' }] },
      steps: [
        { text: 'The average looks healthy at <b>120 ms</b>.', rows: { m: [{ c: ['average', '120 ms', 'looks fine'], id: 'a', tone: 'green' }] } },
        { text: 'But p99 is <b>4.2 seconds</b>: one in a hundred requests (often your biggest customers) is painfully slow.', '+rows': { m: [{ c: ['p50', '80 ms', 'typical user'], id: 'b' }, { c: ['p99', '4,200 ms', '1 in 100 waits 4 s'], id: 'c', tone: 'red', tag: '!hidden' }] }, note: '+Alert on percentiles; the average lies.' },
      ],
    },
  ],
};
