export default {
  title: 'Structured logging',
  brain: `Logs are a <b>ship's logbook</b>. A useful entry is not "something went wrong at some point". It's a <b>structured entry</b>: time, ship, voyage number, event, position, who was on watch. In software that means <b>JSON logs</b> with a level, message, service, <b>request/trace id</b>, user or tenant, and the relevant fields. You can then search "all entries for voyage abc-123" across every service in seconds, without grepping prose.`,
  resume: `You've used Splunk, Datadog and CloudWatch Logs to debug production. Expect "what makes a good log line?", "how do you trace one request across services in logs?", "what shouldn't you log?" and "logs are costing too much, what do you do?"`,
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
};
