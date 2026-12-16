export default {
  connects: [
    { s: 'lambda', dir: 'out', how: 'Rule / Scheduler target (async)', why: 'Run code when a matching event or schedule fires.' },
    { s: 'sqs', dir: 'out', how: 'Rule target', why: 'Durable buffer per consumer so slow consumers don\'t lose events.' },
    { s: 'sns', dir: 'out', how: 'Rule target', why: 'Turn matching events into notifications / wider fan-out.' },
    { s: 'stepfunctions', dir: 'out', how: 'StartExecution target', why: 'An event (refund requested) starts a whole workflow — no glue code.' },
    { icon: 'r-internet', name: 'API destinations', dir: 'out', how: 'HTTP target with connection auth + rate limit', why: 'Call partner/SaaS webhooks directly from rules.' },
    { icon: 'r-internet', name: 'SaaS partners', dir: 'in', how: 'Partner event source → partner bus', why: 'Receive events from Stripe, Shopify, Zendesk etc. without running webhook servers.' },
    { s: 's3', dir: 'in', how: 'Bucket "send to EventBridge"', why: 'Rich filtering on object events (prefix, size, metadata).' },
    { s: 'dynamodb', dir: 'in', how: 'Streams → EventBridge Pipes', why: 'Domain events derived from committed data changes.' },
    { icon: 'cloudtrail', name: 'CloudTrail / AWS services', dir: 'in', how: 'Default bus receives AWS events', why: 'React to infrastructure events (EC2 state, IAM changes, CodePipeline) — automation and security.' },
    { icon: 'ecs', name: 'ECS tasks', dir: 'out', how: 'RunTask target', why: 'Start a container job when an event arrives.' },
    { icon: 'kinesis', name: 'Kinesis', dir: 'out', how: 'Stream target', why: 'Feed high-volume event analytics.' },
  ],
};
