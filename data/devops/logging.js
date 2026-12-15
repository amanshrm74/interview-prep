export default {
  title: 'Structured logging',
  brain: `Logs are a <b>ship's logbook</b>. A useful entry is not "something went wrong at some point". It's a <b>structured entry</b>: time, ship, voyage number, event, position, who was on watch. In software that means <b>JSON logs</b> with a level, message, service, <b>request/trace id</b>, user or tenant, and the relevant fields. You can then search "all entries for voyage abc-123" across every service in seconds, without grepping prose.`,
  resume: `You've used Splunk, Datadog and CloudWatch Logs to debug production. Expect "what makes a good log line?", "how do you trace one request across services in logs?", "what shouldn't you log?" and "logs are costing too much, what do you do?"`,
  scene: {
    nodes: [
      { id: 'api', icon: 'lambda', label: 'API (requestId abc-123)', pos: [-6, 0], mpos: [0, -8.4] },
      { id: 'worker', icon: 'lambda', label: 'Worker (same traceId)', pos: [-2.6, 2.4], mpos: [2.2, -6.2] },
      { id: 'pino', text: '{"level":"error","msg":"payment failed",\n"traceId":"abc-123","orderId":"42",\n"tenant":"t7","err":{…}}', tone: 'amber', w: 3, pos: [-2.6, -1.8], size: 1, mpos: [-0.4, -3.2] },
      { id: 'cw', icon: 'r-amazoncloudwatchlogs', label: 'CloudWatch Logs / Datadog / Splunk', pos: [1.8, 0], mpos: [0, -0.4] },
      { id: 'q', text: 'query: traceId = "abc-123"\n→ full story across services', tone: 'green', w: 2.5, pos: [5.4, -1.8], size: 0.95, mpos: [-0.8, 2.6] },
      { id: 'mf', icon: 'cloudwatch', label: 'Metric filter → alarm', pos: [5.4, 2.2], mpos: [1.8, 4.8] },
    ],
    links: [['api', 'pino'], ['worker', 'cw'], ['pino', 'cw'], ['cw', 'q'], ['cw', 'mf']],
    scenarios: [
      {
        name: 'Find one request',
        steps: [
          { text: 'Middleware assigns/propagates a <b>trace id</b>; AsyncLocalStorage makes it available to every log call in that request.', flows: [{ from: 'api', to: 'pino', kind: 'log' }] },
          { text: 'Each log line is <b>JSON</b> with consistent fields (level, msg, service, traceId, orderId, tenant, error with stack). The worker processing the queued message logs the same traceId.', flows: [{ from: 'pino', to: 'cw', kind: 'log' }, { from: 'worker', to: 'cw', kind: 'log', at: 0.5 }] },
          { text: 'Support reports "order 42 failed". One query by traceId/orderId shows the full story across API and worker in seconds.', flows: [{ from: 'cw', to: 'q', kind: 'res' }] },
          { text: 'A metric filter counts <code>level=error</code> by service and feeds an alarm — logs and metrics work together.', flows: [{ from: 'cw', to: 'mf', kind: 'log' }] },
        ],
      },
      {
        name: 'Bad logging',
        steps: [
          { text: '<code>console.log("error!!", obj)</code> — unstructured, no context, prints a full card-holder name and token.', flows: [{ from: 'api', to: 'cw', kind: 'fail', label: 'prose + PII' }], badges: { cw: '!PII + noise' } },
          { text: 'Debug logs left on in production: 500 GB/day of noise, a huge bill, and the real error is impossible to find.', badges: { cw: '!₹₹₹' }, focus: ['cw'] },
          { text: 'Fix: structured logger (pino), redaction of sensitive keys, info level in prod with sampling of noisy debug logs, and retention policies per log group.', flows: [{ from: 'pino', to: 'cw', kind: 'res', label: 'structured, redacted' }] },
        ],
      },
    ],
  },
  limits: [
    ['Levels', 'error (action needed) · warn (unexpected, handled) · info (business events) · debug (dev detail, off in prod)'],
    ['Node loggers', 'pino (fast JSON), winston; Lambda Powertools for TypeScript logger'],
    ['Correlation', 'Trace/request id propagated via headers and message attributes; AsyncLocalStorage in Node'],
    ['Querying', 'CloudWatch Logs Insights, Datadog, Splunk, OpenSearch'],
    ['OpenTelemetry', 'Logs signal now stable in the OTel JS SDK 3.0 alongside traces and metrics'],
  ],
  concepts: [
    { h: 'Structured, not prose', html: `<pre><code>import pino from 'pino'
const log = pino({ redact: ['req.headers.authorization', '*.password', '*.token'] })
log.error({ traceId, orderId, tenant, err }, 'payment failed')</code></pre>` },
    { h: 'Context everywhere', html: '<p>Bind request-scoped context once (traceId, userId, tenant) with child loggers / AsyncLocalStorage so every line carries it, including in workers that process related messages.</p>' },
    { h: 'What not to log', html: '<p>Passwords, tokens, full card numbers, government IDs, raw documents, full LLM prompts with PII. Redact by default; log identifiers, not content.</p>' },
    { h: 'Cost & retention', html: '<p>Set retention per log group, sample high-volume debug/info logs, avoid logging inside hot loops, and use metrics for counts rather than log scanning.</p>' },
    { h: 'Logs vs metrics vs traces', html: '<p>Logs: detailed events for investigation. Metrics: cheap aggregated numbers for dashboards and alerts. Traces: request path and timing across services. Link them with the same trace id.</p>' },
  ],
  use: [
    'JSON logs with a shared schema across services',
    'Trace ids in every log line and message',
    'Redaction and retention policies by default',
  ],
  avoid: [
    'console.log of whole objects in production',
    'Logging secrets or personal data',
    'Alerting by grepping logs when a metric would do',
  ],
  failures: [
    { w: 'Can\'t follow a request', why: 'No correlation id.', fix: 'Propagate traceId; bind to logger.' },
    { w: 'PII in logs (compliance issue)', why: 'Logging whole payloads.', fix: 'Redaction, log ids not content.' },
    { w: 'Huge log bill', why: 'Debug level in prod, no retention.', fix: 'Levels, sampling, retention, metrics for counts.' },
    { w: 'Logs lost on crash', why: 'Async transport not flushed.', fix: 'Flush on shutdown; stdout in containers.' },
  ],
  qa: [
    { q: 'What makes a good log line?', a: '<p>Structured JSON with timestamp, level, service, environment, a clear message, correlation/trace id, relevant business ids (orderId, tenant), and error details with stack — without secrets or personal data. Consistent field names across services.</p>' },
    { q: 'How do you trace a request across microservices using logs?', a: '<p>Generate or accept a trace id at the edge, propagate it in HTTP headers (W3C traceparent) and message attributes, bind it to the logger via AsyncLocalStorage, and query all services\' logs by that id — ideally linked to the distributed trace.</p>' },
    { q: 'Logs are too expensive — what do you do?', a: '<p>Drop debug logs in production, sample noisy info logs, remove logs from hot paths, move counts to metrics, shorten retention or tier to cheaper storage, and review top log producers.</p>' },
  ],
  pitch: `Every service logs structured JSON with pino or Lambda Powertools, using the same fields everywhere: level, message, service, trace id, business ids like orderId and tenant, and errors with stacks. The trace id is bound once per request with AsyncLocalStorage and propagated through HTTP headers and queue message attributes, so one query in CloudWatch Logs Insights, Datadog or Splunk shows a request's whole journey. Sensitive fields are redacted by default, and debug logs stay off in production. I use metrics rather than log scans for counting, and retention policies keep the bill sane.`,
  related: ['metrics', 'tracing', 'config', 'node/express'],
  connects: [
    { s: 'tracing', dir: 'both', how: 'Same trace id in logs and spans', why: 'Jump from trace to logs.' },
    { s: 'metrics', dir: 'out', how: 'Metric filters / EMF', why: 'Counts and alarms.' },
    { s: 'node/express', dir: 'in', how: 'Request-id middleware + AsyncLocalStorage', why: 'Context per request.' },
    { s: 'aws/cloudwatch', dir: 'out', how: 'Logs, Logs Insights, retention', why: 'AWS-native log store.' },
    { s: 'ai/guardrails', dir: 'in', how: 'Don\'t log raw prompts with PII', why: 'Privacy in AI features.' },
  ],
  viz: [
    { nodes: [['p', null, '"error!! [object Object]"', 0, 0.8, { tone: 'red' }], ['j', null, '{ level, msg, traceId,\n orderId, err }', 3.4, 0.8, { tone: 'green' }]], edges: [['p', 'j', 'res']] },
    { nodes: [['m', null, 'middleware: traceId', 0, 0.8, { tone: 'purple' }], ['a', null, 'AsyncLocalStorage', 2.8, 0.8, { tone: 'blue' }], ['l', null, 'every log line', 5.4, 0.8, { tone: 'green' }]], edges: [['m', 'a', 'data'], ['a', 'l', 'data']] },
    { nodes: [['x', null, 'password · token · PAN', 0, 0.8, { tone: 'red' }], ['r', null, '[REDACTED]', 3.2, 0.8, { tone: 'green' }]], edges: [['x', 'r', 'res']] },
    { nodes: [['d', null, 'debug off in prod', 0, 0, { tone: 'green' }], ['s', null, 'sample noisy info', 0, 1, { tone: 'green' }], ['r', null, 'retention 14–30 d', 0, 2, { tone: 'green' }]] },
    { nodes: [['l', null, 'logs: detail', 0, 0, { tone: 'amber' }], ['m', null, 'metrics: numbers', 2.4, 0, { tone: 'blue' }], ['t', null, 'traces: path', 4.8, 0, { tone: 'purple' }]], notes: [[2.4, 1.3, 'linked by trace id']] },
  ],
};
