export default {
  title: 'AWS X-Ray',
  brain: `Picture a <b>parcel with a tracking number</b>. Every hub it passes through (API Gateway, Lambda, DynamoDB, a payment API) scans the same number and notes when it arrived and left. Later you type in the tracking number and see the whole journey on one timeline, including <b>which hub sat on it for 900 ms</b>. That tracking number is the <b>trace ID</b>, and each hub's scan is a <b>segment</b>.`,
  resume: `In DataDog you'd use APM traces for the same thing. On AWS the current direction is <b>OpenTelemetry</b>: the X-Ray SDKs entered maintenance mode in Feb 2026 (end of support Feb 2027), so for new instrumentation say "OpenTelemetry/ADOT sending to X-Ray". That shows you're up to date.`,
  scene: {
    nodes: [
      { id: 'cli', icon: 'r-users', label: 'Client', pos: [-6.2, 0] },
      { id: 'gw', icon: 'apigw', label: 'API Gateway', pos: [-3.6, 0] },
      { id: 'fn', icon: 'lambda', label: 'Order Lambda', pos: [-0.8, 0] },
      { id: 'ddb', icon: 'dynamodb', label: 'DynamoDB', pos: [2.4, -2.4] },
      { id: 'pay', icon: 'r-internet', label: 'Payment API', pos: [2.4, 0.2], size: 1.1 },
      { id: 'sqs', icon: 'sqs', label: 'SQS', pos: [2.4, 2.7] },
      { id: 'wrk', icon: 'lambda', label: 'Notify worker', pos: [5.6, 2.7] },
      { id: 'xr', icon: 'xray', label: 'X-Ray traces', pos: [-2.2, -2.9] },
    ],
    links: [['cli', 'gw'], ['gw', 'fn'], ['fn', 'ddb'], ['fn', 'pay'], ['fn', 'sqs'], ['sqs', 'wrk'], ['gw', 'xr'], ['fn', 'xr']],
    scenarios: [
      {
        name: 'Trace propagation',
        steps: [
          { text: 'Tracing is enabled on API Gateway. The request gets a trace ID in the <code>X-Amzn-Trace-Id</code> header (W3C <code>traceparent</code> with OpenTelemetry).', flows: [{ from: 'cli', to: 'gw', label: 'POST /orders' }], badges: { gw: 'Root=1-6761…' } },
          { text: 'The ID is <b>propagated</b> to Lambda; the function records a segment, and instrumented SDK/HTTP calls become <b>subsegments</b>.', flows: [{ from: 'gw', to: 'fn', label: 'traceId' }, { from: 'fn', to: 'ddb', kind: 'data', at: 1.2 }, { from: 'fn', to: 'pay', at: 1.2 }] },
          { text: 'It even continues through SQS to the async worker, so one trace shows the whole order, sync and async.', flows: [{ from: 'fn', to: 'sqs', kind: 'msg', label: 'AWSTraceHeader' }, { from: 'sqs', to: 'wrk', kind: 'msg', at: 1.2 }] },
          { text: 'Each component sends its segments to X-Ray in the background (daemon/collector), not in the request path.', flows: [{ from: 'gw', to: 'xr', kind: 'log' }, { from: 'fn', to: 'xr', kind: 'log' }] },
        ],
      },
      {
        name: 'Find the slow hop',
        steps: [
          { text: 'Users complain that checkout is slow: p99 is 1.4 s. Open a slow trace.', flows: [{ from: 'cli', to: 'gw', label: '1.4 s' }], badges: { gw: 'total 1.4 s' } },
          { text: 'The timeline shows API Gateway 1.4 s ⊃ Lambda 1.35 s ⊃ DynamoDB 12 ms, Payment API <b>1.1 s</b>. The bottleneck is obvious.', flows: [{ from: 'fn', to: 'ddb', kind: 'res', label: '12 ms' }, { from: 'fn', to: 'pay', kind: 'fail', label: '1.1 s', at: 0.4 }], badges: { pay: '!1.1 s', ddb: '12 ms' } },
          { text: 'Add <b>annotations</b> (indexed, e.g. <code>paymentProvider=razorpay</code>) to filter traces: is it one provider, one region, one customer tier? Metadata = extra non-indexed detail.', focus: ['pay'] },
          { text: 'The <b>trace map</b> (service map) shows every node with latency and error rates, so you can spot the red one at a glance.', focus: ['xr'], badges: { xr: 'trace map' } },
        ],
      },
      {
        name: 'Sampling',
        steps: [
          { text: 'At 500 req/s you don\'t want to trace everything. The default rule records the <b>first request each second plus 5%</b> of the rest.', flows: [{ from: 'cli', to: 'gw', count: 8, gap: 0.15 }] },
          { text: 'Only sampled requests send segments — enough for statistics and debugging at a fraction of the cost. Add rules to sample more of specific paths (e.g. 100% of <code>/checkout</code> errors).', flows: [{ from: 'gw', to: 'xr', kind: 'log', count: 2, gap: 0.6 }] },
        ],
      },
    ],
  },
  limits: [
    ['Default sampling', 'First request each second (reservoir) + 5% of additional requests (fixed rate)'],
    ['Trace retention', '30 days'],
    ['Instrumentation', 'X-Ray SDKs/daemon in maintenance mode since Feb 25 2026, end of support Feb 25 2027 → use OpenTelemetry (ADOT / OTLP endpoint)'],
    ['Annotations', 'Indexed key-values for filter expressions (up to 50 per trace)'],
  ],
  concepts: [
    { h: 'Trace · segment · subsegment', html: '<p>A <b>trace</b> = one request end-to-end. A <b>segment</b> = work done by one service. <b>Subsegments</b> = downstream calls/blocks inside it (DynamoDB call, HTTP call, custom code block).</p>' },
    { h: 'Annotations vs metadata', html: '<p><b>Annotations</b>: indexed, searchable (<code>annotation.orderType = "COD"</code>). <b>Metadata</b>: any JSON for context, not searchable.</p>' },
    { h: 'Tracing vs logs vs metrics', html: '<p>Metrics tell you <i>that</i> something is wrong; traces show <i>where</i>; logs explain <i>why</i>. Link them by putting the trace ID in every log line.</p>' },
    { h: 'OpenTelemetry on AWS', html: '<p>Instrument with OTel SDKs (or ADOT, incl. the Lambda layer); export to X-Ray / CloudWatch Application Signals via OTLP. Vendor-neutral — same instrumentation can go to DataDog.</p>' },
  ],
  use: [
    'Debugging latency in multi-service/serverless request paths',
    'Finding which dependency causes errors or throttles',
    'Following async flows through SQS/SNS/EventBridge',
  ],
  avoid: [
    '100% sampling at high volume (cost) — sample smartly',
    'Treating traces as an audit log — they are sampled',
  ],
  failures: [
    { w: 'Broken traces', why: 'Trace context not propagated (custom HTTP client, message without trace header).', fix: 'Use instrumented clients; propagate traceparent/AWSTraceHeader across queues.' },
    { w: 'Missing downstream calls', why: 'AWS SDK client not instrumented.', fix: 'Wrap/instrument clients (OTel auto-instrumentation, Powertools tracer).' },
    { w: 'No traces at all from Lambda', why: 'Active tracing off or missing IAM permissions to send traces.', fix: 'Enable tracing; add xray:PutTraceSegments (managed policy).' },
  ],
  qa: [
    { q: 'How do you debug a slow request in a serverless system?', a: '<p>Start from metrics (p99 latency up, which route), pick slow traces in X-Ray filtered by annotation/route, read the timeline to find the slow subsegment (e.g. external payment API), then jump to logs for that trace ID for details. Fix: timeouts and retries with backoff, caching, async processing, or provider escalation.</p>' },
    { q: 'What is sampling and why does it matter?', a: '<p>Recording only a subset of requests to control cost and overhead while keeping statistically useful data. X-Ray\'s default is 1 request/second reservoir + 5%. Custom rules can sample more for important paths.</p>' },
    { q: 'X-Ray vs OpenTelemetry?', a: '<p>X-Ray is the AWS tracing backend and console (trace map, analytics). OpenTelemetry is the vendor-neutral instrumentation standard. AWS now recommends OTel for instrumentation (X-Ray SDKs are in maintenance mode), exporting traces to X-Ray — or to DataDog etc. without code changes.</p>' },
  ],
  pitch: `X-Ray is AWS's distributed tracing backend. A trace ID is propagated through API Gateway, Lambda, SDK calls and even SQS, and each service records segments and subsegments, so I can see one request's full timeline and the service map. That's how I find the slow or failing hop. I add annotations to filter traces, sample to control cost, and put the trace ID in every log line to tie traces, logs and metrics together. For new code I instrument with OpenTelemetry/ADOT, since the X-Ray SDKs are now in maintenance mode.`,
  related: ['cloudwatch', 'lambda', 'apigateway', 'sqs'],
};
