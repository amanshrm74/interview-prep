export default {
  title: 'Metrics & alerting',
  brain: `Metrics are a car's <b>dashboard gauges</b>: speed, fuel, engine temperature. They're cheap to read at a glance and perfect for warning lights. For every service you want the same few gauges. <b>RED</b> covers requests: Rate, Errors, Duration. <b>USE</b> covers resources: Utilisation, Saturation, Errors. A good warning light comes on <b>only when you must act</b>, says what's wrong, and points to the runbook. A light that flashes all day gets ignored, and then the engine dies.`,
  resume: `Datadog dashboards and monitors, CloudWatch alarms and PagerDuty routing from your on-call work. Expect "what would you monitor for this service?", "why percentiles instead of averages?", "how do you avoid alert fatigue?" and "what's metric cardinality?"`,
  limits: [
    ['RED (services)', 'Rate, Errors, Duration — per endpoint/operation'],
    ['USE (resources)', 'Utilisation, Saturation, Errors — CPU, memory, pools, queues'],
    ['Four golden signals', 'Latency, traffic, errors, saturation (Google SRE)'],
    ['Percentiles', 'p50/p95/p99; don\'t average percentiles across hosts — use histograms'],
    ['Lambda/AWS', 'Built-in metrics (invocations, errors, duration, throttles, iterator age, SQS age of oldest message); EMF for custom metrics from logs'],
  ],
  concepts: [
    { h: 'What to measure', html: '<p>User-facing RED metrics, dependency latency/errors, saturation (pool waits, queue age, event-loop delay), and business metrics (orders/min, payment success rate) — the last often detects problems first.</p>' },
    { h: 'Actionable alerts', html: '<p>Alert on symptoms users feel (SLO burn, error rate, latency), with duration windows to avoid flapping, clear owner, severity and runbook link. Causes go to dashboards/tickets.</p>' },
    { h: 'Cardinality', html: '<p>Each unique label combination is a separate time series. Keep dimensions bounded (endpoint, status class, region); put user/order ids in logs and traces.</p>' },
    { h: 'Custom metrics in Node', html: `<pre><code>// Lambda Powertools (EMF → CloudWatch metrics from logs)
metrics.addMetric('OrderPlaced', MetricUnit.Count, 1)
metrics.addDimension('paymentMethod', 'upi')   // bounded values only</code></pre>` },
    { h: 'Dashboards', html: '<p>One overview per service (RED + saturation + deploy markers + dependencies), linked from alerts; avoid dashboards nobody reads.</p>' },
  ],
  use: [
    'RED + USE + business metrics for every service',
    'Percentile latency alarms with duration windows',
    'Queue age / iterator age alarms for async systems',
  ],
  avoid: [
    'Alerting on averages',
    'High-cardinality dimensions (user ids)',
    'Pages without runbooks or owners',
  ],
  failures: [
    { w: 'Users complain, dashboards green', why: 'Averages hide tail latency.', fix: 'Percentiles, SLO-based alerts.' },
    { w: 'On-call ignores pages', why: 'Noisy, non-actionable alarms.', fix: 'Symptom alerts, windows, prune.' },
    { w: 'Metrics bill explodes', why: 'Unbounded label cardinality.', fix: 'Bounded dimensions; detail in logs.' },
    { w: 'Silent async backlog', why: 'No queue-age alarm.', fix: 'Alarm on oldest message age / DLQ depth.' },
  ],
  qa: [
    { q: 'What would you monitor for a new API service?', a: '<p>RED per endpoint (request rate, error rate, p50/p95/p99 latency), dependency latency and errors, saturation (CPU/memory, DB pool, event-loop delay, queue depth/age), business KPIs, and deploy markers — with SLO-based alerts and a runbook.</p>' },
    { q: 'Why percentiles instead of averages?', a: '<p>Averages hide the slow tail that real users experience; a fine average can mask 1% of requests taking seconds. Percentiles (p95/p99) from histograms show tail latency, which is what SLOs and alerts should target.</p>' },
    { q: 'How do you avoid alert fatigue?', a: '<p>Page only on user-impacting symptoms (SLO burn), use evaluation windows, route by severity, require owner + runbook, review alerts after incidents, and delete or downgrade alerts that never lead to action.</p>' },
  ],
  pitch: `Every service gets RED metrics per endpoint, USE metrics for its resources, including DB pool waits, queue age and event-loop delay, plus a couple of business metrics, all on one dashboard with deploy markers. I alert on symptoms users feel, using percentiles rather than averages, with duration windows and SLO burn rates. Every page has an owner and a runbook, which is how I ran on-call with Datadog and PagerDuty. Metric dimensions stay bounded, and per-user detail belongs in logs and traces.`,
  related: ['logging', 'tracing', 'deploy', 'reliability/slo'],
  connects: [
    { s: 'reliability/slo', dir: 'out', how: 'SLIs and burn-rate alerts', why: 'What to page on.' },
    { s: 'deploy', dir: 'out', how: 'Alarms gate canaries', why: 'Automatic rollback.' },
    { s: 'logging', dir: 'in', how: 'EMF / metric filters', why: 'Metrics from logs.' },
    { s: 'aws/cloudwatch', dir: 'out', how: 'Metrics, alarms, dashboards', why: 'AWS-native monitoring.' },
    { s: 'node/eventloop', dir: 'in', how: 'Event-loop delay metric', why: 'Node saturation signal.' },
    { icon: 'r-gear', name: 'Datadog / PagerDuty', dir: 'out', how: 'Monitors and paging', why: 'Your production tooling.' },
  ],
};
