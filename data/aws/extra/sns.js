export default {
  connects: [
    { s: 'sqs', dir: 'out', how: 'SQS subscription (raw delivery optional)', why: 'Durable fan-out: every consumer gets its own queue, buffering and DLQ.' },
    { s: 'lambda', dir: 'out', how: 'Lambda subscription (async invoke)', why: 'Lightweight reactions to events — push notifications, cache invalidation.' },
    { icon: 'r-email', name: 'Email / SMS', dir: 'out', how: 'Email, SMS subscriptions', why: 'Human alerts and OTP/notification messages.' },
    { icon: 'r-mobileclient', name: 'Mobile push', dir: 'out', how: 'Platform endpoints (FCM / APNs)', why: 'Send push notifications to app users ("order out for delivery").' },
    { icon: 'r-internet', name: 'HTTPS webhooks', dir: 'out', how: 'HTTP/S subscription with retries', why: 'Notify partner systems over webhooks with a delivery retry policy.' },
    { s: 'cloudwatch', dir: 'in', how: 'Alarm action → topic', why: 'The standard way alarms reach on-call: SNS → PagerDuty / Slack / email.' },
    { s: 'eventbridge', dir: 'in', how: 'Rule target', why: 'Content-routed events fanned out to SNS subscribers.' },
    { s: 's3', dir: 'in', how: 'Bucket event notification', why: 'Fan out upload events to several consumers.' },
    { icon: 'firehose', name: 'Data Firehose', dir: 'out', how: 'Firehose subscription', why: 'Archive every message to S3 for audit/analytics.' },
  ],
};
