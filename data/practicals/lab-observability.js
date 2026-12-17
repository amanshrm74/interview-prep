export default {
  ticket: 'Lab · local, ~2–3 h',
  brief: `Take a Node API that calls Postgres and a downstream HTTP service and make it <b>observable</b>: structured logs with correlation ids, RED metrics, distributed traces, and one useful dashboard plus SLO alert, all running locally.`,
  choices: [{ h: 'Backend', options: ['Grafana + Prometheus + Tempo + Loki (docker compose)', 'Jaeger + Prometheus', 'Honeycomb / Datadog free tier', 'AWS CloudWatch + X-Ray'] }],
  milestones: [
    { h: 'Structured logs', goal: 'JSON logs (pino) with level, msg, request id, route, status, duration; no PII; a request id taken from or set in a header.', hints: ['AsyncLocalStorage to carry the request id everywhere.', 'pino-http for access logs; redact authorization and password paths.'], check: 'One request\'s logs can be filtered by its id across all log lines.' },
    { h: 'Metrics (RED)', goal: 'Rate, errors and duration histograms per route, plus event loop delay and pool usage.', hints: ['prom-client: Histogram with sensible buckets; a /metrics endpoint.', 'Label by route template (/users/:id), never by raw URL (cardinality).'], check: 'Prometheus shows p95 latency per route.' },
    { h: 'Traces', goal: 'OpenTelemetry auto-instrumentation for http, express and pg; outgoing calls propagate traceparent.', hints: ['Start the SDK before importing anything else (--import ./otel.js).'], check: 'One trace shows API → DB query → downstream call with timings.' },
    { h: 'Correlate', goal: 'Logs include trace_id, so you can jump from a slow trace to its logs.', hints: ['pino mixin reading the active span context.'], check: 'Click from a trace to its log lines in Grafana.' },
    { h: 'Dashboard + SLO', goal: 'A dashboard: traffic, error rate, p50/p95/p99, saturation; an SLO (99.5% of requests < 300 ms and non-5xx) with a burn-rate alert.', hints: ['Multi-window burn rate: 1 h and 5 min windows at 14.4×.'], check: 'Injected latency (sleep in the downstream) fires the alert.' },
    { h: 'Break it', goal: 'Inject 3 faults (slow query, downstream 500s, CPU block) and find each from the telemetry alone.', hints: [], check: 'You can name the root cause of each in under 2 minutes.' },
  ],
  files: [],
  pitfalls: ['Logging request bodies (PII, secrets, cost).', 'Metrics labelled by user id or full URL: cardinality explosion.', 'Initialising OTel after the http/pg modules are loaded: no spans.', 'Alerting on causes (CPU 80%) instead of symptoms (SLO burn).'],
  followups: [
    { q: 'Logs vs metrics vs traces: when do you use each?', a: 'Metrics: is something wrong (cheap, aggregated)? Traces: where is it slow or failing? Logs: why (details)?' },
    { q: 'What is an error budget?', a: '1 − SLO over a window (99.9% → 43 min/month). When it is spent, prioritise reliability work over features.' },
    { q: 'How do you sample traces?', a: 'Head sampling (a % at the start) is cheap; tail sampling keeps all errors and slow traces. Always keep errors.' },
  ],
};
