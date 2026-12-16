export default {
  connects: [
    { s: 'apigateway', dir: 'in', how: 'StartExecution / StartSyncExecution integration', why: 'An API call starts a workflow (sync Express for short request/response).' },
    { s: 'eventbridge', dir: 'in', how: 'Rule / Scheduler target', why: 'Events and schedules start workflows (refund requested, nightly batch).' },
    { s: 'lambda', dir: 'out', how: 'Task state: Invoke', why: 'Custom business logic per step; retries and catches live in the workflow.' },
    { s: 'dynamodb', dir: 'out', how: 'Optimised SDK integration (PutItem/UpdateItem)', why: 'Persist state without a glue Lambda.' },
    { s: 'sqs', dir: 'both', how: 'SendMessage · .waitForTaskToken', why: 'Hand off to queue workers and pause until they call back.' },
    { s: 'sns', dir: 'out', how: 'Publish', why: 'Notify people/systems at workflow milestones or on failure.' },
    { icon: 'ecs', name: 'ECS / Fargate', dir: 'out', how: 'RunTask.sync', why: 'Long or heavy steps (video processing) — the workflow waits for the container to finish.' },
    { s: 'bedrock', dir: 'out', how: 'InvokeModel integration', why: 'AI steps (classify, extract) inside document pipelines with built-in retries.' },
    { s: 's3', dir: 'out', how: 'Distributed Map reads items from S3', why: 'Process thousands of files/rows in parallel child executions.' },
    { s: 'cloudwatch', dir: 'out', how: 'Execution metrics + logs', why: 'Alarm on failed/timed-out executions.' },
    { s: 'xray', dir: 'out', how: 'Tracing enabled on state machine', why: 'Trace across every step and service.' },
  ],
};
