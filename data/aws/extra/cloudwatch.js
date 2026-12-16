export default {
  connects: [
    { s: 'lambda', dir: 'in', how: 'Automatic logs + metrics (Invocations, Errors, Throttles, Duration)', why: 'Zero-setup visibility into every function.' },
    { s: 'apigateway', dir: 'in', how: 'Metrics + access logs', why: 'API latency and error rates per route/stage.' },
    { s: 'sqs', dir: 'in', how: 'Queue metrics', why: 'Backlog and age of oldest message — the key signal for async pipelines.' },
    { s: 'dynamodb', dir: 'in', how: 'Capacity, throttles, latency metrics', why: 'Spot hot partitions and capacity problems.' },
    { icon: 'ecs', name: 'ECS / EC2', dir: 'in', how: 'Container Insights / CloudWatch agent', why: 'CPU, memory, and app logs from servers and containers.' },
    { s: 'sns', dir: 'out', how: 'Alarm action', why: 'Page on-call (PagerDuty, Slack, email) when an alarm fires.' },
    { s: 'eventbridge', dir: 'out', how: 'Alarm state-change events', why: 'Trigger automation (runbooks, tickets) from alarm transitions.' },
    { icon: 'codedeploy', name: 'CodeDeploy', dir: 'out', how: 'Alarms as deployment guards', why: 'Automatically roll back a Lambda/ECS deploy when errors spike.' },
    { icon: 'ec2', name: 'Auto Scaling', dir: 'out', how: 'Scaling policies on alarms/metrics', why: 'Scale capacity on demand (CPU, queue depth).' },
    { s: 'xray', dir: 'both', how: 'Application Signals · Transaction Search', why: 'Correlate metrics, logs and traces in one view.' },
    { icon: 'firehose', name: 'Firehose / OpenSearch', dir: 'out', how: 'Logs subscription filters', why: 'Stream logs to S3/OpenSearch/third-party (Splunk, DataDog).' },
  ],
};
