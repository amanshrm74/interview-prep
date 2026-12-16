export default {
  connects: [
    { s: 'lambda', dir: 'out', how: 'Lambda event source mapping polls, batches, deletes on success', why: 'Serverless consumers that scale with queue depth (your poller → Lambda + SQS migration).' },
    { s: 'sns', dir: 'in', how: 'Queue subscribed to a topic (queue policy allows SNS)', why: 'Durable fan-out: each consumer gets its own buffered copy with retries and DLQ.' },
    { s: 'eventbridge', dir: 'in', how: 'Rule target', why: 'Route matching domain events into a work queue for one consumer.' },
    { s: 's3', dir: 'in', how: 'Bucket event notification', why: 'Queue upload events so processing can be throttled and retried.' },
    { s: 'apigateway', dir: 'in', how: 'AWS service integration: SendMessage', why: 'Accept requests and return 202 immediately — async API pattern.' },
    { s: 'stepfunctions', dir: 'both', how: 'SendMessage task · .waitForTaskToken', why: 'Hand work to a queue-based worker and pause the workflow until it reports back.' },
    { icon: 'ecs', name: 'ECS / Fargate workers', dir: 'out', how: 'Workers long-poll ReceiveMessage; scale on queue depth', why: 'Long-running or heavy consumers (> 15 min, big memory) that don\'t fit Lambda.' },
    { s: 'cloudwatch', dir: 'out', how: 'Metrics: AgeOfOldestMessage, Visible, DLQ depth', why: 'Alarm when consumers fall behind or poison messages pile up.' },
    { icon: 'kms', name: 'KMS', dir: 'out', how: 'SSE-KMS', why: 'Encrypt message bodies with keys you control (also needs SNS/producers allowed in the key policy).' },
  ],
};
