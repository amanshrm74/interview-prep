export default {
  title: 'Amazon EventBridge',
  brain: `Picture a <b>smart post office sorting room</b>. Letters (events) arrive from many senders: your services, AWS itself, SaaS apps like Stripe. Sorting <b>rules</b> read what's <i>inside</i> each letter ("source = orders AND status = DELIVERED AND amount > 1000") and drop copies into the matching mailboxes (<b>targets</b>). Senders never know who receives their letters. There is also an alarm-clock desk that posts letters on a schedule (<b>Scheduler</b>).`,
  resume: `Pivot Smartflow integrated <b>hospital information systems</b> with instrument-tracking workflows. That's a typical case for an event bus: an external system emits events like "instrument sterilised" or "case scheduled", and rules route each one to the right handler without point-to-point coupling.`,
  scene: {
    nodes: [
      { id: 'ord', icon: 'lambda', label: 'Order service', pos: [-6, -2.2] },
      { id: 'saas', icon: 'r-internet', label: 'SaaS (payments)', pos: [-6, 0.6], size: 1.1 },
      { id: 'bus', icon: 'eventbridge', label: 'Event bus', pos: [-2.4, -0.8] },
      { id: 'sch', icon: 'eventbridge', label: 'Scheduler', pos: [-2.4, 2.7], size: 1.1 },
      { id: 'r1', icon: 'r-amazoneventbridgerule', label: 'Rule: DELIVERED', pos: [1, -2.5], size: 1 },
      { id: 'r2', icon: 'r-amazoneventbridgerule', label: 'Rule: CANCELLED', pos: [1, 0.6], size: 1 },
      { id: 'loy', icon: 'lambda', label: 'Loyalty points', pos: [4.6, -3] },
      { id: 'aud', icon: 'sqs', label: 'Audit queue', pos: [4.6, -0.9] },
      { id: 'sfn', icon: 'stepfunctions', label: 'Refund workflow', pos: [4.6, 1.3] },
      { id: 'rep', icon: 'lambda', label: 'Daily payout job', pos: [1, 3.1] },
    ],
    links: [['ord', 'bus'], ['saas', 'bus'], ['bus', 'r1'], ['bus', 'r2'], ['r1', 'loy'], ['r1', 'aud'], ['r2', 'sfn'], ['sch', 'rep']],
    scenarios: [
      {
        name: 'Content-based routing',
        steps: [
          { text: 'The order service emits a <b>domain event</b> with <code>PutEvents</code>: <code>{ source: "food.orders", detail-type: "OrderStatusChanged", detail: { status: "DELIVERED", total: 1450 } }</code>.', flows: [{ from: 'ord', to: 'bus', kind: 'event', label: 'OrderStatusChanged' }] },
          { text: 'Every rule\'s <b>event pattern</b> is evaluated against the event content. The DELIVERED rule matches; the CANCELLED rule doesn\'t.', flows: [{ from: 'bus', to: 'r1', kind: 'event', label: 'match ✓' }], badges: { r2: 'no match' } },
          { text: 'A rule can have several <b>targets</b> (up to 5): award loyalty points and write an audit record — in parallel, independently retried.', flows: [{ from: 'r1', to: 'loy', kind: 'event' }, { from: 'r1', to: 'aud', kind: 'event' }] },
        ],
      },
      {
        name: 'SaaS → workflow',
        steps: [
          { text: 'The payment provider sends a <code>refund.requested</code> event through a <b>partner event source</b> or API destination — no webhook server to run.', flows: [{ from: 'saas', to: 'bus', kind: 'event', label: 'refund.requested' }] },
          { text: 'The CANCELLED/refund rule matches and can <b>transform the input</b> (input transformer) to just the fields the target needs.', flows: [{ from: 'bus', to: 'r2', kind: 'event', label: 'match ✓' }] },
          { text: 'It starts a Step Functions refund workflow directly — no glue Lambda.', flows: [{ from: 'r2', to: 'sfn', kind: 'event', label: 'StartExecution' }] },
        ],
      },
      {
        name: 'Scheduler',
        steps: [
          { text: '<b>EventBridge Scheduler</b>: one-time or recurring schedules (cron/rate) with time zones — e.g. every day at 02:00 IST.', focus: ['sch'], badges: { sch: 'cron(0 2 * * ? *) Asia/Kolkata' } },
          { text: 'At the scheduled time it invokes the target with a fixed payload, with retries and a DLQ. Also used for per-entity reminders ("remind rider in 10 minutes").', flows: [{ from: 'sch', to: 'rep', kind: 'event', label: 'payout run' }] },
        ],
      },
      {
        name: 'Failure & replay',
        steps: [
          { text: 'The loyalty Lambda is down. EventBridge <b>retries</b> delivery with backoff for up to 24 hours / 185 attempts by default.', flows: [{ from: 'r1', to: 'loy', kind: 'fail', count: 3, gap: 0.6 }] },
          { text: 'Still failing? The event goes to the target\'s <b>DLQ</b> (SQS) instead of disappearing.', focus: ['loy'], badges: { loy: '!event → target DLQ (SQS)' } },
          { text: 'With an <b>archive</b> on the bus you can <b>replay</b> past events into the bus after fixing a bug or launching a new consumer.', flows: [{ from: 'bus', to: 'r1', kind: 'event', label: 'replay', count: 3, gap: 0.3 }] },
        ],
      },
    ],
  },
  limits: [
    ['Event size', '1 MB (raised from 256 KB in Jan 2026)'],
    ['Targets per rule', '5'],
    ['Rules per bus', '300 by default (raisable)'],
    ['PutEvents batch', 'Up to 10 entries per request'],
    ['Retry policy', 'Default up to 24 hours and 185 attempts, then DLQ if configured'],
    ['Delivery', 'At-least-once; no ordering guarantee'],
  ],
  concepts: [
    { h: 'Buses', html: '<p><b>Default bus</b> receives AWS service events; <b>custom buses</b> for your domain events; <b>partner buses</b> for SaaS. Cross-account/cross-region routing via bus targets.</p>' },
    { h: 'Event patterns', html: '<p>Match on any field: exact values, prefix/suffix, numeric ranges, anything-but, exists, wildcard. Keep events small but self-describing (IDs + key facts).</p>' },
    { h: 'Targets', html: '<p>Lambda, SQS, SNS, Step Functions, Kinesis, ECS tasks, API destinations (any HTTP API with auth), another bus. Input transformers reshape the payload.</p>' },
    { h: 'Pipes', html: '<p>Point-to-point source → (filter, enrich) → target, e.g. DynamoDB Stream → filter → enrich with Lambda → EventBridge bus. Replaces glue code.</p>' },
    { h: 'Schema registry', html: '<p>Discover event schemas and generate typed code bindings — useful for TypeScript consumers.</p>' },
    { h: 'Scheduler', html: '<p>Millions of one-time/recurring schedules with time zones and flexible windows; replaces cron servers and the older scheduled rules.</p>' },
  ],
  use: [
    'Domain events between microservices (event-driven architecture)',
    'Reacting to AWS events (EC2 state, S3 objects, CodePipeline, GuardDuty)',
    'SaaS integrations without running webhook servers',
    'Schedules and delayed one-off tasks',
  ],
  avoid: [
    'Very high-volume streams with ordering and replay by offset → Kinesis/MSK',
    'Work queues where one consumer pulls at its own pace → SQS',
    'Ultra-low-latency fan-out at very high throughput → SNS',
  ],
  failures: [
    { w: 'Rule never fires', why: 'Pattern doesn\'t match the real event (wrong source, nested field path, string vs number).', fix: 'Test patterns in the console/sandbox against real sample events.' },
    { w: 'Target silently not invoked', why: 'Missing resource policy/IAM role for EventBridge to call the target.', fix: 'Grant permissions; watch FailedInvocations metric; set a DLQ.' },
    { w: 'Duplicate side effects', why: 'At-least-once delivery and retries.', fix: 'Idempotent consumers keyed by event ID.' },
    { w: 'Infinite loop', why: 'A rule\'s target emits an event that matches the same rule.', fix: 'Narrow patterns; different detail-type/source for output events.' },
  ],
  qa: [
    { q: 'How do you design events for EventBridge?', a: '<p>Past-tense domain events (<code>OrderDelivered</code>), a stable <code>source</code> and <code>detail-type</code>, versioned schema, event ID and timestamp, enough data for common consumers (but not huge objects — include IDs to fetch more). Publish from the service that owns the data, ideally via an outbox/Streams to avoid dual-write inconsistency.</p>' },
    { q: 'How do you avoid losing events when publishing from a service?', a: '<p>Dual write problem: DB commit succeeds but PutEvents fails. Use the <b>transactional outbox</b> (write the event to an outbox table in the same transaction) or DynamoDB Streams → EventBridge Pipes, so the event is derived from the committed change.</p>' },
    { q: 'EventBridge vs SNS vs SQS?', a: '<p>EventBridge routes by content to many targets with schemas, archive/replay, SaaS sources and scheduling. SNS is high-throughput push fan-out. SQS is a pull-based buffer for one consumer group. They combine: EventBridge rule → SQS queue per consumer.</p>' },
  ],
  pitch: `EventBridge is a serverless event bus. Producers publish events, <b>rules match on event content</b>, and matching events go to up to five targets each, such as Lambda, SQS, Step Functions or HTTP APIs. Producers and consumers stay fully decoupled. It also brings in AWS and SaaS events, supports archive and replay, and EventBridge Scheduler replaces cron servers. Delivery is at-least-once with retries for up to 24 hours plus DLQs, so consumers are idempotent. I use the outbox pattern or Pipes so events always reflect committed data.`,
  related: ['sns', 'sqs', 'stepfunctions', 'lambda'],
};
