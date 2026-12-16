export default {
  connects: [
    { s: 'apigateway', dir: 'in', how: 'Synchronous invoke (Lambda proxy integration)', why: 'Turn functions into HTTP APIs; the caller waits for the response.' },
    { s: 's3', dir: 'in', how: 'Asynchronous invoke on object events', why: 'React to uploads — thumbnails, OCR, validation — without polling the bucket.' },
    { s: 'sqs', dir: 'both', how: 'Event source mapping: Lambda polls, batches, deletes on success', why: 'Buffered, retryable background processing (your poller migration).' },
    { s: 'sns', dir: 'in', how: 'Async invoke per published message', why: 'One of many subscribers to a fan-out topic.' },
    { s: 'eventbridge', dir: 'in', how: 'Rule target · Scheduler target (async)', why: 'React to domain events and run scheduled jobs (cron) without servers.' },
    { s: 'dynamodb', dir: 'both', how: 'SDK reads/writes · Streams event source mapping', why: 'Primary serverless datastore; Streams trigger functions on item changes.' },
    { s: 'stepfunctions', dir: 'in', how: 'Task state invoke', why: 'Each workflow step (charge, reserve, notify) is a small function; retries handled by the workflow.' },
    { s: 'cloudwatch', dir: 'out', how: 'stdout → Logs · built-in metrics · EMF', why: 'Every invocation logs automatically; alarms on Errors, Throttles, Duration.' },
    { s: 'xray', dir: 'out', how: 'Active tracing / OpenTelemetry layer', why: 'See where time goes across downstream calls.' },
    { icon: 'rds', name: 'RDS Proxy', dir: 'out', how: 'Pooled connections from the VPC', why: 'Stop hundreds of concurrent environments from exhausting Postgres connections.' },
    { icon: 'secretsmanager', name: 'Secrets Manager', dir: 'out', how: 'GetSecretValue at init (cached) / extension', why: 'Keep DB passwords and API keys out of code and env vars.' },
  ],
};
