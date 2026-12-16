export default {
  title: 'Distributed tracing (OpenTelemetry)',
  brain: `A distributed trace is a <b>courier parcel's tracking history</b>. One tracking number (the <b>trace id</b>) follows the parcel through every hub, and each hub records when it arrived and left (a <b>span</b>). Lined up as a timeline (the waterfall), you instantly see where it sat for two days. <b>OpenTelemetry</b> is the universal barcode standard. Every service, library and vendor reads and writes the same labels, so you can switch tracking companies without re-labelling everything.`,
  resume: `Debugging slow requests across API Gateway → Lambda → SQS → worker → DB, using X-Ray and Datadog APM. Expect "what is distributed tracing?", "how does context propagate across services and queues?", "head vs tail sampling?" and "what is OpenTelemetry?"`,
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
};
