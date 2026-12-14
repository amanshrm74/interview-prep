export default {
  connects: [
    { s: 'apigateway', dir: 'in', how: 'Stage tracing creates the root segment', why: 'Starts the trace and passes the trace header downstream.' },
    { s: 'lambda', dir: 'in', how: 'Active tracing / ADOT layer', why: 'Segments for each invocation plus subsegments for SDK/HTTP calls.' },
    { s: 'sqs', dir: 'both', how: 'AWSTraceHeader message attribute', why: 'Keeps one trace across async hops (API → queue → worker).' },
    { s: 'sns', dir: 'in', how: 'Active tracing on topics', why: 'Follow fan-out deliveries in the trace.' },
    { s: 'stepfunctions', dir: 'in', how: 'Tracing on state machines', why: 'See every step\'s latency and failures in one trace.' },
    { s: 'eventbridge', dir: 'in', how: 'Trace context propagated on events', why: 'Connect producers and consumers of events.' },
    { icon: 'ecs', name: 'ECS / EC2 apps', dir: 'in', how: 'OpenTelemetry SDK + ADOT collector', why: 'Trace container services the same way as Lambda.' },
    { s: 'cloudwatch', dir: 'both', how: 'Application Signals · ServiceLens · Transaction Search', why: 'Traces linked with metrics/logs; spans searchable in CloudWatch.' },
  ],
  viz: [
    { nodes: [['a', null, 'API Gateway · 1.40 s', 2.4, 0, { tone: 'blue', w: 4.8 }], ['b', null, 'Order Lambda · 1.35 s', 2.5, 0.75, { tone: 'amber', w: 4.6 }], ['c', null, 'DDB 12 ms', 0.85, 1.5, { tone: 'green', w: 1.4 }], ['d', null, 'Payment API · 1.10 s', 3.0, 2.25, { tone: 'red', w: 3.6 }]],
      notes: [[2.4, 3.05, 'trace = segments (services) ⊃ subsegments (calls)']] },
    { nodes: [['t', 'xray', 'Trace', 0, 1], ['an', null, 'annotation (indexed)\npaymentProvider = razorpay', 3, 0.1, { tone: 'green' }], ['md', null, 'metadata (not indexed)\n{ full response … }', 3, 1.9, { tone: 'grey' }]],
      edges: [['t', 'an', 'log'], ['t', 'md', 'log']], notes: [[3, 0.9, 'searchable ✓', 'green'], [3, 2.75, 'context only', 'grey']] },
    { nodes: [['m', 'cloudwatch', 'Metrics: p99 ↑\n(THAT)', 0, 0], ['t', 'xray', 'Traces: payment hop\n(WHERE)', 3, 0], ['l', 'r-amazoncloudwatchlogs', 'Logs by traceId\n(WHY)', 3, 2.3]],
      edges: [['m', 't', 'req'], ['t', 'l', 'req', 'traceId']], seq: true },
    { nodes: [['a', 'lambda', 'App + OTel SDK', 0, 1.1], ['c', null, 'ADOT / OTel\ncollector', 2.5, 1.1, { tone: 'purple' }], ['x', 'xray', 'X-Ray', 5, 0], ['cw', 'cloudwatch', 'App Signals', 5, 1.1], ['o', 'r-internet', 'DataDog / other', 5, 2.2]],
      edges: [['a', 'c', 'log', 'OTLP'], ['c', 'x', 'log'], ['c', 'cw', 'log'], ['c', 'o', 'log']], notes: [[2.5, 2.55, 'X-Ray SDKs: maintenance since Feb 2026', 'amber']] },
  ],
};
