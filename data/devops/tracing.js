export default {
  title: 'Distributed tracing (OpenTelemetry)',
  brain: `A distributed trace is a <b>courier parcel's tracking history</b>. One tracking number (the <b>trace id</b>) follows the parcel through every hub, and each hub records when it arrived and left (a <b>span</b>). Lined up as a timeline (the waterfall), you instantly see where it sat for two days. <b>OpenTelemetry</b> is the universal barcode standard. Every service, library and vendor reads and writes the same labels, so you can switch tracking companies without re-labelling everything.`,
  resume: `Debugging slow requests across API Gateway → Lambda → SQS → worker → DB, using X-Ray and Datadog APM. Expect "what is distributed tracing?", "how does context propagate across services and queues?", "head vs tail sampling?" and "what is OpenTelemetry?"`,
  scene: {
    nodes: [
      { id: 'gw', icon: 'apigw', label: 'API Gateway', pos: [-6.2, 0], mpos: [0, -8.6] },
      { id: 'api', icon: 'lambda', label: 'orders-api span 840 ms', pos: [-3, 0], mpos: [0, -5.6] },
      { id: 'db', icon: 'r-postgres', label: 'SELECT span 40 ms', pos: [0.4, -3.6], mpos: [-2.4, -1.6] },
      { id: 'pay', icon: 'r-internet', label: 'payments span 720 ms', pos: [0.4, 0], mpos: [0, -2.4], size: 1.1 },
      { id: 'q', icon: 'sqs', label: 'SQS (traceparent attr)', pos: [0.4, 3.6], mpos: [2.4, -1.6] },
      { id: 'w', icon: 'lambda', label: 'worker span', pos: [3.8, 3.6], mpos: [2.4, 1.2] },
      { id: 'col', text: 'OTel SDK → Collector / ADOT\n→ X-Ray · Datadog · Grafana', tone: 'purple', w: 2.6, pos: [4.6, -1.4], size: 1, mpos: [-1, 3.6] },
    ],
    links: [['gw', 'api'], ['api', 'db'], ['api', 'pay'], ['api', 'q'], ['q', 'w'], ['api', 'col', { dashed: true }], ['w', 'col', { dashed: true }]],
    scenarios: [
      {
        name: 'Waterfall',
        steps: [
          { text: 'A request enters with a new trace id; the API Lambda starts a root span. Auto-instrumentation creates child spans for HTTP, DB and AWS SDK calls.', flows: [{ from: 'gw', to: 'api', label: 'traceparent' }] },
          { text: 'Child spans: the SQL query takes 40 ms; the payments call takes <b>720 ms</b> of the 840 ms total.', flows: [{ from: 'api', to: 'db', kind: 'data' }, { from: 'api', to: 'pay', kind: 'req', at: 0.4 }], badges: { pay: '!86% of time' } },
          { text: 'The context also travels in the SQS message attributes, so the worker\'s span joins the same trace — async hops included.', flows: [{ from: 'api', to: 'q', kind: 'msg' }, { from: 'q', to: 'w', kind: 'msg', at: 0.8 }] },
          { text: 'Spans are exported via the OTel SDK/Collector to the backend of choice; the waterfall pinpoints the slow hop immediately.', flows: [{ from: 'api', to: 'col', kind: 'log' }, { from: 'w', to: 'col', kind: 'log' }] },
        ],
      },
      {
        name: 'Sampling',
        steps: [
          { text: 'Tracing every request at 2,000 rps is expensive. <b>Head sampling</b> keeps e.g. 10% decided at the start — cheap, but may drop the rare error.', flows: [{ from: 'gw', to: 'api', count: 4, gap: 0.15 }] },
          { text: '<b>Tail sampling</b> in the Collector decides after the trace completes: keep all errors and slow traces, a few percent of the rest.', flows: [{ from: 'api', to: 'col', kind: 'log', count: 3, gap: 0.2 }], badges: { col: 'keep errors + slow' } },
        ],
      },
    ],
  },
  limits: [
    ['Concepts', 'Trace = tree of spans; span = operation with start/end, attributes, status, events'],
    ['Propagation', 'W3C Trace Context (traceparent/tracestate headers); message attributes for queues'],
    ['OpenTelemetry', 'Vendor-neutral APIs/SDKs + Collector + OTLP protocol; JS SDK 3.0 has traces, metrics and logs stable'],
    ['AWS', 'X-Ray SDKs/Daemon in maintenance mode since Feb 25, 2026 (end of support Feb 25, 2027) — use OpenTelemetry / ADOT'],
    ['Sampling', 'Head (probabilistic at start) vs tail (after completion in the Collector)'],
  ],
  concepts: [
    { h: 'Why traces', html: '<p>In distributed systems, logs show what one service saw; traces show the whole request path and where time went across services, queues and databases.</p>' },
    { h: 'Instrumentation in Node', html: `<pre><code>// instrumentation.ts — load before the app (node --import)
import { NodeSDK } from '@opentelemetry/sdk-node'
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'

new NodeSDK({
  serviceName: 'orders-api',
  traceExporter: new OTLPTraceExporter(),
  instrumentations: [getNodeAutoInstrumentations()],
}).start()</code></pre>` },
    { h: 'Custom spans & attributes', html: '<p>Wrap important business operations (extractDocument, chargeCard) in spans with attributes (orderId, model, tokens). Follow semantic conventions; avoid PII.</p>' },
    { h: 'Linking signals', html: '<p>Put trace ids in logs (logger integration) and use exemplars on metrics, so you can jump metric spike → trace → logs.</p>' },
    { h: 'Async boundaries', html: '<p>Inject context into SQS/SNS/EventBridge message attributes and extract on consume; for batches, use span links.</p>' },
  ],
  use: [
    'Every service in a distributed system',
    'Latency investigations and dependency maps',
    'LLM/agent pipelines (span per model/tool call)',
  ],
  avoid: [
    'Vendor-specific SDKs for new work (use OTel)',
    'Tracing 100% at high volume without a plan',
    'PII in span attributes',
  ],
  failures: [
    { w: 'Broken traces at the queue', why: 'Context not propagated in messages.', fix: 'Inject/extract traceparent attributes.' },
    { w: 'Missing the one failing request', why: 'Head sampling dropped it.', fix: 'Tail sampling keeps errors/slow.' },
    { w: 'Stuck on deprecated SDK', why: 'X-Ray SDK in maintenance.', fix: 'Migrate to OTel/ADOT.' },
    { w: 'Traces without context', why: 'Only auto spans.', fix: 'Add business spans & attributes.' },
  ],
  qa: [
    { q: 'What is distributed tracing?', a: '<p>Recording a request\'s journey through services as a trace — a tree of timed spans sharing a trace id propagated via headers and message attributes — so you can see the full path, where time is spent, and where errors occur.</p>' },
    { q: 'What is OpenTelemetry?', a: '<p>A CNCF standard for telemetry: vendor-neutral APIs and SDKs for traces, metrics and logs, auto-instrumentation libraries, the OTLP protocol and the Collector for processing and exporting to any backend (X-Ray, Datadog, Grafana, Honeycomb).</p>' },
    { q: 'Head vs tail sampling?', a: '<p>Head sampling decides at the start of a trace (cheap, but random — may drop rare errors). Tail sampling decides after the trace completes, typically in the Collector, so you can keep all errors and slow traces while sampling normal ones.</p>' },
  ],
  pitch: `Traces show where time goes across services. I instrument Node with OpenTelemetry, starting the SDK before the app with auto-instrumentation for HTTP, Postgres and the AWS SDK, then add business spans like chargeCard or extractDocument with safe attributes. Context propagates through W3C traceparent headers and SQS message attributes, so async workers join the same trace. A Collector with tail sampling keeps every error and slow trace and exports to X-Ray or Datadog. AWS put its X-Ray SDKs into maintenance mode this year, so OpenTelemetry is the default for new work, and trace ids in logs link everything together.`,
  related: ['logging', 'metrics', 'node/performance', 'aws/xray'],
  connects: [
    { s: 'aws/xray', dir: 'out', how: 'OTel/ADOT export to X-Ray', why: 'AWS trace backend.' },
    { s: 'logging', dir: 'both', how: 'Trace ids in every log line', why: 'Trace → logs.' },
    { s: 'node/performance', dir: 'out', how: 'Find the slow span first', why: 'Measure before fixing.' },
    { s: 'aws/sqs', dir: 'in', how: 'traceparent in message attributes', why: 'Async continuity.' },
    { s: 'ai/llmops', dir: 'out', how: 'Spans per model/tool call', why: 'LLM observability.' },
  ],
  viz: [
    { nodes: [['root', null, 'orders-api 840 ms', 0, 0, { tone: 'purple', w: 4 }], ['db', null, 'SELECT 40', 0, 1, { tone: 'blue' }], ['pay', null, 'payments 720 ms', 2, 2, { tone: 'red', w: 3 }]], notes: [[5, 2, 'slow hop', 'red']] },
    { nodes: [['a', null, 'service A', 0, 0.8, { tone: 'blue' }], ['b', null, 'service B', 3, 0.8, { tone: 'blue' }]], edges: [['a', 'b', 'req', 'traceparent: 00-abc…']] },
    { nodes: [['s', null, 'OTel SDK', 0, 0.8, { tone: 'purple' }], ['c', null, 'Collector', 2.6, 0.8, { tone: 'amber' }], ['x', 'xray', 'X-Ray', 5.2, 0, ], ['d', null, 'Datadog', 5.2, 1.6, { tone: 'grey' }]], edges: [['s', 'c', 'log', 'OTLP'], ['c', 'x', 'log'], ['c', 'd', 'log']] },
    { nodes: [['h', null, 'head: 10% random', 0, 0.3, { tone: 'amber' }], ['t', null, 'tail: all errors + slow', 0, 1.5, { tone: 'green' }]] },
    { nodes: [['m', 'cloudwatch', 'metric spike', 0, 0.8], ['t', 'xray', 'exemplar trace', 2.6, 0.8], ['l', 'r-amazoncloudwatchlogs', 'logs by traceId', 5.2, 0.8]], edges: [['m', 't', 'res'], ['t', 'l', 'res']], seq: true },
  ],
};
