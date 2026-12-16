// Distributed tracing: one trace id, a waterfall of spans, and sampling that keeps what matters.
export default {
  engine: 'lanes',
  card: {
    emoji: '📦',
    hook: 'A parcel\'s tracking history: one tracking number (trace id) follows it through every hub, and each hub records when it arrived and left (a span).',
    facts: [
      '<b>OpenTelemetry</b>: auto-instrument HTTP, DB, AWS SDK; spans have parent ids; the <b>waterfall</b> shows where time went.',
      '<b>Context propagation</b> (W3C <code>traceparent</code>) across HTTP and through queues (message attributes) keeps one trace.',
      '<b>Sampling</b>: head sampling is cheap; tail sampling keeps all errors and slow traces plus a small % of the rest.',
    ],
    trap: 'Losing context at async boundaries (SQS, EventBridge): the worker starts a new, disconnected trace.',
  },
  scenarios: [
    {
      name: 'Waterfall',
      cfg: { max: 900, tick: 150, lanes: [{ id: 'gw', label: 'API Gateway', tone: 'grey' }, { id: 'api', label: 'orders-api', tone: 'blue' }, { id: 'db', label: '└ postgres', tone: 'purple' }, { id: 'pay', label: '└ payments', tone: 'red' }, { id: 'q', label: '└ SQS send', tone: 'amber' }, { id: 'w', label: 'worker (same trace)', tone: 'green' }] },
      steps: [
        { text: 'A request enters through API Gateway with trace id <code>a7f3</code>. The API\'s span takes <b>840 ms</b>.', bars: [{ lane: 'gw', from: 0, to: 860, t: 'trace a7f3', tone: 'grey' }, { lane: 'api', from: 10, to: 850, t: 'POST /orders · 840 ms' }] },
        { text: 'Child spans show the breakdown: the DB is fast…', '+bars': [{ lane: 'db', from: 30, to: 70, t: '40 ms', tone: 'purple' }] },
        { text: '…the <b>payments call took 720 ms</b> of the 840. Now you know exactly what to fix.', '+bars': [{ lane: 'pay', from: 80, to: 800, t: 'payments · 720 ms', tone: 'red' }] },
        { text: 'The trace context travels in the SQS message, so the <b>worker joins the same trace</b>.', '+bars': [{ lane: 'q', from: 805, to: 820, t: '', tone: 'amber' }, { lane: 'w', from: 830, to: 900, t: 'worker', tone: 'green' }], note: '+One trace id from the browser to the last worker.' },
      ],
    },
    {
      name: 'Sampling',
      engine: 'table',
      cfg: { tables: [{ id: 's', name: 'tail sampling at the collector', cols: ['trace type', 'share of traffic', 'kept'], tone: 'purple' }] },
      steps: [
        { text: 'Keeping every trace is expensive. Tail sampling decides <b>after</b> the trace completes.', rows: { s: [{ c: ['normal, fast', '97%', '5%'], id: 'a' }] } },
        { text: 'Keep <b>all errors and slow traces</b>, and a small sample of normal ones.', '+rows': { s: [{ c: ['errors', '1%', '100%'], id: 'b', tone: 'red' }, { c: ['slow (> 1 s)', '2%', '100%'], id: 'c', tone: 'amber' }] }, ttag: { s: '+~8% stored, 100% of the interesting ones' } },
      ],
    },
  ],
};
