// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '⚡',
    hook: 'A taxi rank of functions: a car (execution environment) appears when a request arrives, serves it, and waits around a while for the next one.',
    facts: [
      'Pay per request + GB-second; up to 15 min, 10 GB memory; concurrency scales per request (account default 1,000).',
      '<b>Cold start</b> = new environment (init code runs once); reuse clients/pools outside the handler. Provisioned concurrency / SnapStart reduce it.',
      'Invocation types: sync (API GW), async (S3/EventBridge, with retries + DLQ/destinations), poll-based (SQS, Kinesis, DynamoDB Streams).',
    ],
    trap: 'Opening a new DB connection per invocation, with hundreds of concurrent environments: use RDS Proxy and initialise outside the handler.',
  },
};
