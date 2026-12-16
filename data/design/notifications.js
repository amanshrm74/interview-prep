export default {
  title: 'Notification system',
  brain: `A notification system is a <b>post office for a whole company</b>. Departments drop off messages ("order shipped"), the post office checks each person's <b>preferences</b> (SMS? email? quiet hours?), puts each message in the right <b>delivery van</b> (push, SMS, email, in-app), and tracks delivery. Vans break down (providers fail), so letters wait in a depot (queues) and are retried, never sent twice, and urgent mail (OTP) never waits behind marketing.`,
  resume: `Your Socket.io + Redis real-time notification engine is the in-app channel of this design. Expect follow-ups on priorities, deduplication, provider failover and user preferences.`,
  limits: [
    ['Channels', 'In-app/WebSocket, mobile push (APNs/FCM), SMS, email, WhatsApp'],
    ['Priorities', 'Transactional/OTP (seconds) > order updates > marketing (can wait, rate-limited)'],
    ['Delivery semantics', 'At-least-once to providers → dedupe with a notification id / idempotency key'],
    ['Compliance', 'Opt-in/out, quiet hours, DND registries, unsubscribe links'],
  ],
  concepts: [
    { h: 'Flow', html: '<p>Producers publish events → notification service renders templates and applies preferences → per-channel queues → channel workers call providers → delivery status stored and exposed.</p>' },
    { h: 'Priority & isolation', html: '<p>Separate queues per channel and priority so a marketing blast can\'t delay OTPs. Rate-limit per provider and per user (no spam).</p>' },
    { h: 'Reliability', html: '<p>Retries with backoff; provider failover (two SMS providers); DLQ; idempotency key per (user, event, channel) so retries don\'t double-send; status callbacks from providers.</p>' },
    { h: 'Preferences & templates', html: '<p>User settings per category and channel, quiet hours, language; versioned templates; device token registry (remove tokens that bounce).</p>' },
  ],
  use: ['Any product sending order updates, OTPs and campaigns', 'Multi-channel delivery with user preferences'],
  avoid: ['Calling SMS/email providers synchronously from business services', 'One queue for everything', 'Sending without dedupe keys'],
  failures: [
    { w: 'OTPs delayed by minutes', why: 'Stuck behind a marketing campaign in the same queue.', fix: 'Separate high-priority queues and workers.' },
    { w: 'Users get the same SMS three times', why: 'Retries after provider timeouts without idempotency.', fix: 'Notification id as idempotency key; record sent state before acking.' },
    { w: 'SMS provider outage', why: 'Single provider.', fix: 'Health-based failover to a second provider.' },
  ],
  qa: [
    { q: 'Design a notification system for order updates and OTPs.', a: '<p>Services publish events (EventBridge/SNS). A notification service consumes them, loads preferences and templates, and writes a notification record (id, user, channel, status). It enqueues to per-channel, per-priority SQS queues. Channel workers send via APNs/FCM, SMS and email providers with retries, failover and per-user rate limits, updating status from provider callbacks. In-app delivery goes through the WebSocket service; offline users fetch history.</p>' },
    { q: 'How do you avoid duplicate notifications?', a: '<p>Deterministic notification id from (event id, user, channel); a unique constraint on it; workers mark "sending" then "sent" and skip if already sent; providers that support idempotency keys get the same id.</p>' },
  ],
  pitch: `Producers publish events. A notification service applies user preferences, templates and quiet hours, records a notification with a deterministic id, and routes it to per-channel, per-priority queues, so OTPs never wait behind marketing. Channel workers send with retries, provider failover and per-user rate limits; provider callbacks update delivery status; duplicates are prevented by the notification id. In-app messages go over WebSockets, with history for offline users.`,
  related: ['realtime/websockets', 'aws/sns', 'aws/sqs'],
};
