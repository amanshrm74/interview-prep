export default {
  title: 'Amazon SNS',
  brain: `Picture a <b>loudspeaker announcement</b>. The order service shouts once: "Order 123 placed!" Everyone who <b>subscribed</b> hears their own copy at the same moment: the restaurant tablet, the analytics team, the customer's phone. The speaker doesn't know or care who's listening, and nobody waits for anyone else. A filter is like headphones that only let through announcements you care about (<b>filter policy</b>).`,
  resume: `Your real-time notification engine (Socket.io + Redis pub/sub) is the same <b>pub/sub idea</b> at application level. SNS is the managed, cross-service version, so you can contrast the two: Redis pub/sub is fire-and-forget in memory, while SNS adds retries, DLQs and durable fan-out into SQS.`,
  scene: {
    nodes: [
      { id: 'pub', icon: 'lambda', label: 'Order service', pos: [-5.8, 0] },
      { id: 'topic', icon: 'sns', label: 'order-events topic', pos: [-2.2, 0] },
      { id: 'q1', icon: 'sqs', label: 'Restaurant queue', pos: [1.6, -2.7] },
      { id: 'q2', icon: 'sqs', label: 'Analytics queue', pos: [1.6, -0.4] },
      { id: 'push', icon: 'lambda', label: 'Push-notify Lambda', pos: [1.6, 1.9] },
      { id: 'mail', icon: 'r-email', label: 'Email / SMS', pos: [-2.2, 3] , size: 1.1},
      { id: 'w1', icon: 'lambda', label: 'Restaurant worker', pos: [5.2, -2.7] },
      { id: 'w2', icon: 'r-database', label: 'Data lake', pos: [5.2, -0.4], size: 1.1 },
      { id: 'dlq', icon: 'sqs', label: 'Subscription DLQ', pos: [5.2, 2] },
    ],
    links: [['pub', 'topic'], ['topic', 'q1'], ['topic', 'q2'], ['topic', 'push'], ['topic', 'mail'], ['q1', 'w1'], ['q2', 'w2'], ['push', 'dlq']],
    scenarios: [
      {
        name: 'Fan-out',
        steps: [
          { text: 'The order service publishes <b>one</b> message: <code>OrderPlaced</code> with attributes <code>status=PLACED, city=GGN</code>.', flows: [{ from: 'pub', to: 'topic', kind: 'event', label: 'Publish OrderPlaced' }] },
          { text: 'SNS <b>pushes a copy to every subscription</b> in parallel. The publisher has no idea how many consumers exist — add new ones without touching it.', flows: [{ from: 'topic', to: 'q1', kind: 'event' }, { from: 'topic', to: 'q2', kind: 'event' }, { from: 'topic', to: 'push', kind: 'event' }, { from: 'topic', to: 'mail', kind: 'event' }] },
          { text: 'SQS subscribers <b>buffer</b> the event so each consumer processes at its own speed, with its own retries and DLQ. This <b>SNS → SQS fan-out</b> is the classic durable pattern.', flows: [{ from: 'q1', to: 'w1', kind: 'msg' }, { from: 'q2', to: 'w2', kind: 'msg' }] },
        ],
      },
      {
        name: 'Filter policies',
        steps: [
          { text: 'Later, the order is delivered: <code>status=DELIVERED</code> is published.', flows: [{ from: 'pub', to: 'topic', kind: 'event', label: 'status=DELIVERED' }] },
          { text: 'The restaurant queue\'s <b>filter policy</b> only accepts <code>status in [PLACED, CANCELLED]</code>, so it gets nothing. Analytics has no filter and gets everything. The push Lambda only wants DELIVERED.', flows: [{ from: 'topic', to: 'q2', kind: 'event' }, { from: 'topic', to: 'push', kind: 'event', label: 'match' }], badges: { q1: 'filtered out' } },
          { text: 'Filtering happens <b>inside SNS</b> (on message attributes or the JSON body), so consumers don\'t pay for events they\'d just discard.', focus: ['topic'] },
        ],
      },
      {
        name: 'Delivery failure',
        steps: [
          { text: 'The push Lambda is failing (a bug in a new deployment).', flows: [{ from: 'topic', to: 'push', kind: 'fail', label: 'error' }] },
          { text: 'SNS invokes Lambda asynchronously, and both layers retry with backoff according to the <b>delivery policy</b>.', flows: [{ from: 'topic', to: 'push', kind: 'fail', label: 'retry', count: 2, gap: 0.8 }] },
          { text: 'Undeliverable messages go to the <b>subscription\'s DLQ</b> (an SQS queue) instead of being dropped. Fix the bug, then reprocess from the DLQ.', flows: [{ from: 'push', to: 'dlq', kind: 'fail', label: 'undeliverable' }] },
        ],
      },
    ],
  },
  limits: [
    ['Message size', '256 KiB by default; configurable up to 1 MiB with the topic\'s <code>MaximumMessageSize</code> attribute'],
    ['Delivery', 'Standard topics: at-least-once, no ordering guarantee. FIFO topics: ordered + deduplicated, deliver to SQS queues'],
    ['Message attributes', 'Up to 10 per message (used for filtering)'],
    ['Protocols', 'SQS, Lambda, HTTP/S, email, SMS, mobile push, Firehose'],
    ['Subscriptions', 'Millions per standard topic'],
  ],
  concepts: [
    { h: 'Topic & subscriptions', html: '<p>A topic is a named channel; subscriptions attach endpoints. HTTP/email subscriptions must be confirmed. Access controlled by topic policies.</p>' },
    { h: 'Push, not pull', html: '<p>SNS pushes immediately and does not store messages for later reading. If a consumer needs buffering or replay, put an SQS queue in between.</p>' },
    { h: 'Filter policies', html: '<p>JSON rules on attributes or payload (exact, prefix, numeric ranges, anything-but, exists). Reduces cost and code in consumers.</p>' },
    { h: 'FIFO topics', html: '<p>Strict ordering per message group and deduplication — pair with SQS FIFO queues for ordered fan-out (e.g. ledger updates to several services).</p>' },
    { h: 'Raw message delivery', html: '<p>For SQS/HTTP subscribers, deliver the original payload without the SNS JSON envelope — simpler parsing.</p>' },
  ],
  use: [
    'One event, many independent consumers (fan-out)',
    'Alerts: CloudWatch alarm → SNS → email/SMS/PagerDuty/Slack',
    'Mobile push and SMS notifications',
    'Simple pub/sub where attribute filtering is enough',
  ],
  avoid: [
    'A single consumer that needs buffering → SQS alone',
    'Complex routing on event content, SaaS sources, archive/replay → EventBridge',
    'Streams with replay and multiple readers at their own offsets → Kinesis/MSK',
  ],
  failures: [
    { w: 'Events lost for an offline consumer', why: 'Direct HTTP/Lambda subscriber down beyond the retry policy.', fix: 'Subscribe an SQS queue instead, and set a subscription DLQ.' },
    { w: 'Duplicate notifications', why: 'At-least-once delivery.', fix: 'Idempotent consumers (dedupe by event ID).' },
    { w: 'SQS subscriber not receiving', why: 'Queue policy doesn\'t allow the topic to send, or KMS key policy blocks SNS.', fix: 'Grant sns.amazonaws.com SendMessage with an aws:SourceArn condition; allow SNS in the KMS key policy.' },
    { w: 'Filter not matching', why: 'Filtering on attributes but publisher put the field only in the body (or vice versa).', fix: 'Set the FilterPolicyScope correctly; test policies.' },
  ],
  qa: [
    { q: 'Why put SQS behind SNS instead of subscribing Lambda directly?', a: '<p>Durability and control: the queue buffers when the consumer is down or slow, lets me batch and throttle (max concurrency), and gives a DLQ and redrive per consumer. It also isolates consumers — one slow subscriber doesn\'t affect others.</p>' },
    { q: 'SNS vs EventBridge?', a: '<p>SNS: high-throughput, low-latency push fan-out with attribute/payload filtering, mobile/SMS/email endpoints. EventBridge: an event bus with richer content-based rules, AWS and SaaS event sources, schema registry, scheduling, archive and replay, and API destinations. For domain events between microservices I usually prefer EventBridge; for raw fan-out and notifications, SNS.</p>' },
    { q: 'How do you preserve ordering in a fan-out?', a: '<p>SNS FIFO topic → SQS FIFO queues, with the entity ID as message group ID. Each consumer sees events for the same entity in order.</p>' },
  ],
  pitch: `SNS is managed pub/sub: a publisher sends one message to a topic, and SNS pushes a copy to every subscriber (SQS, Lambda, HTTP, email, SMS, mobile push). Filter policies route only relevant events. Because SNS pushes rather than stores, I usually put <b>SQS between SNS and each consumer</b>. That gives buffering, retries and a DLQ per consumer, and I keep consumers idempotent since delivery is at-least-once. For strict ordering I use FIFO topics with FIFO queues.`,
  related: ['sqs', 'eventbridge', 'lambda', 'cloudwatch'],
};
