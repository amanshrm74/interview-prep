export default {
  ticket: 'Lab · AWS, ~3 h',
  brief: `Build an <b>event-driven document pipeline</b>: a CSV of orders is uploaded to S3, an event goes to SQS, a worker validates each row and writes valid rows to DynamoDB/Postgres, bad rows go to an error report, and failures land in a DLQ. Must be safe to re-run.`,
  choices: [{ h: 'Worker', options: ['Lambda (SQS trigger)', 'ECS Fargate consumer', 'Local Node consumer against real SQS'] }, { h: 'IaC', options: ['SAM', 'CDK', 'Terraform'] }],
  milestones: [
    { h: 'Wire the events', goal: 'S3 bucket (uploads/ prefix) → SQS queue with a DLQ (maxReceiveCount 3) → worker.', hints: ['Queue policy must allow s3.amazonaws.com to send, scoped by aws:SourceArn.', 'Visibility timeout ≥ 6× the Lambda timeout.'], check: 'Uploading a file produces one worker invocation with the bucket/key.' },
    { h: 'Stream, don\'t load', goal: 'Read the CSV as a stream and process rows in batches of 100.', hints: ['GetObject Body is a Node Readable: pipe it into a CSV parser.', 'Batch writes (BatchWriteItem 25 at a time / multi-row INSERT).'], check: 'A 200 MB file processes with flat memory (watch Max Memory Used).' },
    { h: 'Idempotent', goal: 'Re-processing the same file (redelivery or manual replay) creates no duplicates.', hints: ['Key rows by (file etag, row number) or the business order id; use conditional writes / ON CONFLICT DO NOTHING.'], check: 'Upload the same file twice → same row count.' },
    { h: 'Partial failures', goal: 'Invalid rows go to <code>reports/&lt;file&gt;.errors.csv</code>; a poison file ends in the DLQ after 3 tries without blocking others.', hints: ['Lambda SQS: return batchItemFailures so only failed messages retry.'], check: 'A corrupt file shows up in the DLQ; other files still process.' },
    { h: 'Observe & alarm', goal: 'Metrics: rows processed / rejected; alarm on DLQ depth > 0 and on queue age.', hints: ['ApproximateAgeOfOldestMessage is the lag metric.'], check: 'The alarm fires for the poison file.' },
    { h: 'Redrive', goal: 'Fix the "bug", then redrive the DLQ back to the source queue.', hints: ['SQS console "Start DLQ redrive" or the StartMessageMoveTask API.'], check: 'The previously failed file is now processed exactly once.' },
  ],
  files: [],
  pitfalls: ['S3 event notifications can be duplicated or delayed, so the worker must be idempotent.', 'Lambda timeout longer than the queue visibility timeout → duplicate processing.', 'Reading the whole object into memory.', 'Recursive trigger: writing reports into the prefix that triggers the pipeline.'],
  followups: [
    { q: 'Why SQS between S3 and Lambda instead of a direct trigger?', a: 'Buffering, controlled concurrency, retries with a DLQ, and the ability to pause and redrive.' },
    { q: 'How do you process a 50 GB file?', a: 'Step Functions Distributed Map over S3 byte ranges or row chunks, or Fargate/EMR. Lambda has 15 min and memory limits.' },
    { q: 'How do you show the user progress?', a: 'A job record (status, counts) updated by the worker; the UI polls or gets pushed updates over WebSocket/SSE.' },
  ],
};
