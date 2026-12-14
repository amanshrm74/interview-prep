export default {
  title: 'Amazon CloudWatch',
  brain: `Picture a <b>hospital monitoring room</b>. Every patient (service) is wired to monitors that stream vital signs (<b>metrics</b>: heart rate = requests, temperature = errors, BP = latency). Nurses write notes in each patient's file (<b>logs</b>). When a vital sign crosses a threshold for long enough, an alarm goes off at the nurses' station and the doctor on call gets paged (<b>alarm → SNS → on-call</b>). The wall screens show everyone's charts at a glance (<b>dashboards</b>).`,
  resume: `You've supported monitoring with <b>DataDog, Splunk and PagerDuty</b>. Map them to CloudWatch: DataDog metrics/dashboards ↔ CloudWatch metrics/dashboards, Splunk searches ↔ Logs Insights, PagerDuty paging ↔ alarm → SNS → PagerDuty. Interviewers like hearing that you know <b>what</b> to alert on (symptoms like error rate, latency and queue age), not only the tools.`,
  scene: {
    nodes: [
      { id: 'api', icon: 'apigw', label: 'API Gateway', pos: [-6, -2.4] },
      { id: 'fn', icon: 'lambda', label: 'Order Lambda', pos: [-6, 0] },
      { id: 'sqs', icon: 'sqs', label: 'SQS', pos: [-6, 2.4] },
      { id: 'cw', icon: 'cloudwatch', label: 'CloudWatch metrics', pos: [-2, 0] },
      { id: 'logs', icon: 'r-amazoncloudwatchlogs', label: 'Logs + Insights', pos: [-2, -2.9], size: 1.1 },
      { id: 'alarm', icon: 'r-amazoncloudwatchalarm', label: 'Alarm: 5XX > 1%', pos: [1.6, 0], size: 1.1 },
      { id: 'sns', icon: 'sns', label: 'SNS topic', pos: [4.8, 0] },
      { id: 'oncall', icon: 'r-user', label: 'On-call (PagerDuty)', pos: [4.8, -2.7], size: 1.1 },
      { id: 'dash', icon: 'r-genericapplication', label: 'Dashboard', pos: [1.6, 2.8], size: 1.1 },
    ],
    links: [['api', 'cw'], ['fn', 'cw'], ['sqs', 'cw'], ['fn', 'logs'], ['logs', 'cw'], ['cw', 'alarm'], ['alarm', 'sns'], ['sns', 'oncall'], ['cw', 'dash']],
    scenarios: [
      {
        name: 'Metrics flow in',
        steps: [
          { text: 'AWS services publish metrics <b>automatically</b>: API Gateway (Count, Latency, 5XXError), Lambda (Invocations, Errors, Duration, Throttles), SQS (ApproximateAgeOfOldestMessage)…', flows: [{ from: 'api', to: 'cw', kind: 'log', count: 3, gap: 0.3 }, { from: 'fn', to: 'cw', kind: 'log', count: 3, gap: 0.3 }, { from: 'sqs', to: 'cw', kind: 'log', count: 3, gap: 0.3 }] },
          { text: 'A metric = namespace + name + <b>dimensions</b> (e.g. FunctionName=order). Data points are aggregated into statistics: Sum, Average, p99…', focus: ['cw'], badges: { cw: 'AWS/Lambda Errors{fn=order}' } },
          { text: 'Dashboards chart them together. Use <b>percentiles (p95/p99)</b> for latency — averages hide the users having a bad time.', flows: [{ from: 'cw', to: 'dash', kind: 'log' }] },
        ],
      },
      {
        name: 'Logs → Insights',
        steps: [
          { text: 'Lambda writes stdout/stderr to a <b>log group</b> (<code>/aws/lambda/order</code>), one log stream per execution environment. Log <b>structured JSON</b> with a requestId/correlationId.', flows: [{ from: 'fn', to: 'logs', kind: 'log', label: '{"level":"error",…}', count: 3, gap: 0.3 }] },
          { text: '<b>Logs Insights</b> queries across streams: <code>filter level="error" | stats count() by bin(5m), errorCode</code>. Like Splunk, built in.', focus: ['logs'], badges: { logs: 'query: 4 s' } },
          { text: '<b>Embedded Metric Format (EMF)</b>: log a JSON line with <code>_aws</code> metadata and CloudWatch extracts custom metrics (e.g. <code>OrdersPlaced</code>) — no PutMetricData calls in the hot path.', flows: [{ from: 'logs', to: 'cw', kind: 'log', label: 'OrdersPlaced +1' }] },
        ],
      },
      {
        name: 'Alarm → page',
        steps: [
          { text: 'A bad deploy: the 5XX rate climbs.', flows: [{ from: 'api', to: 'cw', kind: 'fail', count: 4, gap: 0.25 }] },
          { text: 'The alarm evaluates the metric each period: <b>3 out of 5 datapoints</b> breaching → state <b>OK → ALARM</b>. "M of N" avoids paging on a single blip.', flows: [{ from: 'cw', to: 'alarm', kind: 'fail', label: '5XX 4.2%' }], badges: { alarm: '!ALARM' } },
          { text: 'The alarm action publishes to SNS, which reaches PagerDuty/Slack/email. Alarms can also trigger auto-scaling, a Lambda, or a <b>deployment rollback</b>.', flows: [{ from: 'alarm', to: 'sns', kind: 'event' }, { from: 'sns', to: 'oncall', kind: 'event', label: 'PAGE', at: 1.3 }] },
          { text: 'When the error rate recovers, the alarm returns to OK and sends a resolve notification. <b>Composite alarms</b> combine signals to cut noise.', flows: [{ from: 'cw', to: 'alarm', kind: 'res', label: 'OK' }] },
        ],
      },
    ],
  },
  limits: [
    ['Metric resolution', 'Standard 1 minute; high-resolution custom metrics down to 1 second'],
    ['Metric retention', '1-min data 15 days → 5-min 63 days → 1-hour 455 days (15 months)'],
    ['Log retention', 'Never expire by default — set retention per log group (1 day … 10 years)'],
    ['Alarm states', 'OK, ALARM, INSUFFICIENT_DATA; treat-missing-data setting matters'],
    ['Cost drivers', 'Log ingestion per GB, custom metrics (each unique dimension combination), Logs Insights GB scanned'],
  ],
  concepts: [
    { h: 'Golden signals', html: '<p>Alert on symptoms users feel: <b>latency</b> (p99), <b>errors</b> (5XX rate), <b>traffic</b>, <b>saturation</b> (throttles, queue age, concurrency). Use causes (CPU, memory) on dashboards for diagnosis.</p>' },
    { h: 'Structured logging', html: '<p>JSON logs with level, message, requestId/traceId, userId (non-PII), duration. Powertools for AWS Lambda (TypeScript) gives logger, metrics (EMF) and tracer out of the box.</p>' },
    { h: 'Alarms', html: '<p>Static thresholds, <b>anomaly detection</b> bands, metric math (error rate = errors / invocations), composite alarms. Actions: SNS, Auto Scaling, EC2 actions, Systems Manager.</p>' },
    { h: 'More features', html: '<ul><li>Metric filters (count patterns in logs)</li><li>Subscription filters (stream logs to Lambda/Firehose/OpenSearch)</li><li>Synthetics canaries (scripted user journeys)</li><li>Application Signals / ServiceLens with X-Ray</li><li>Contributor Insights (top-N talkers)</li></ul>' },
  ],
  use: [
    'Default monitoring for every AWS workload',
    'Alarms that drive paging, scaling and automated rollbacks',
    'Central log search with Logs Insights',
    'Business metrics from logs via EMF',
  ],
  avoid: [
    'Unbounded custom metric dimensions (userId as dimension = huge cost)',
    'Logging full payloads/PII at INFO level',
    'Alerting on every cause instead of user-facing symptoms (alert fatigue)',
  ],
  failures: [
    { w: 'Alert fatigue', why: 'Too many noisy alarms on single datapoints.', fix: 'M-of-N evaluation, symptom-based alarms, composite alarms, clear runbooks.' },
    { w: 'Missed outage', why: 'No traffic = no datapoints = INSUFFICIENT_DATA, not ALARM.', fix: 'Set "treat missing data as breaching" where silence is bad; synthetic canaries.' },
    { w: 'Log bill explosion', why: 'Debug logging in production, no retention policy.', fix: 'Log levels via env var, sampling debug logs, retention per log group.' },
    { w: 'Can\'t correlate a request', why: 'No correlation IDs across services.', fix: 'Propagate requestId/traceId and log it everywhere; use X-Ray.' },
  ],
  qa: [
    { q: 'What would you monitor for a Lambda + SQS pipeline?', a: '<p>SQS: ApproximateAgeOfOldestMessage (are we falling behind?), visible messages, DLQ depth > 0. Lambda: Errors and error rate, Throttles, Duration p99 vs timeout, ConcurrentExecutions. Business: messages processed per minute. Alarms on queue age, DLQ > 0 and error rate, routed to on-call via SNS.</p>' },
    { q: 'How do you create custom metrics efficiently from Lambda?', a: '<p>Embedded Metric Format: write a structured JSON log line with metric definitions; CloudWatch extracts metrics asynchronously. No synchronous PutMetricData calls in the request path. Keep dimensions low-cardinality.</p>' },
    { q: 'How do you avoid noisy alerts?', a: '<p>Alert on SLO-relevant symptoms, use M-of-N datapoints and sensible periods, anomaly detection for seasonal traffic, composite alarms to page once per incident, and send lower-severity signals to Slack instead of paging.</p>' },
  ],
  pitch: `CloudWatch is AWS's built-in observability service: metrics, logs, alarms and dashboards. AWS services emit metrics automatically, and I add business metrics cheaply through the Embedded Metric Format. Logs are structured JSON with correlation IDs, searched with Logs Insights, with retention set per log group. I alarm on <b>user-facing symptoms</b> like error rate, p99 latency and queue age, using M-of-N evaluation, and route alarms to on-call through SNS, much like I did with DataDog, Splunk and PagerDuty.`,
  related: ['xray', 'lambda', 'sns', 'sqs'],
};
