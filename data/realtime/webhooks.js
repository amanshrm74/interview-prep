export default {
  title: 'Webhooks',
  brain: `A webhook is the shop <b>calling you</b> when your parcel arrives, instead of you calling every hour. But anyone could phone you pretending to be the shop, so the shop <b>signs</b> each call (HMAC with a shared secret) and you check the signature and timestamp. The shop also calls again if you don't pick up (<b>retries</b>), sometimes twice for the same news (<b>duplicates</b>), and not always in order, so you note each call's id and answer quickly, doing the real work later.`,
  resume: `Payment providers (Razorpay/Stripe), hospital-system integrations at Digit88 and document vendors all deliver via webhooks. Expect "how do you verify and process webhooks reliably?" and "how would you design sending them?".`,
  limits: [
    ['Respond fast', 'Return 2xx within a few seconds; providers time out (often 5–30 s)'],
    ['Retries', 'Providers retry with backoff for hours to days; expect duplicates'],
    ['Signature', 'HMAC-SHA256 over timestamp + raw body; compare in constant time'],
    ['Replay window', 'Reject timestamps older than ~5 minutes'],
  ],
  concepts: [
    { h: 'Receiving safely', html: '<ol><li>Verify the signature on the <b>raw body</b> (before JSON parsing changes it).</li><li>Check the timestamp window.</li><li>Store the event id (unique) → if seen, return 200.</li><li>Enqueue, return 200, process async.</li></ol>' },
    { h: 'Idempotent, order-tolerant processing', html: '<p>Dedupe by event id. Events can arrive out of order: use the event\'s timestamp/version or re-fetch the object\'s current state from the provider API before acting.</p>' },
    { h: 'Sending webhooks', html: '<p>Outbox → delivery workers; sign payloads; retries with exponential backoff and jitter; per-endpoint circuit breaking; a delivery log and manual replay; secret rotation with two valid secrets.</p>' },
    { h: 'Thin vs fat payloads', html: '<p>Thin events ("payment 42 changed") make receivers fetch the latest state: safer with ordering and stale data. Fat events save a call but can be out of date.</p>' },
  ],
  use: ['Payment, shipping and SaaS integrations', 'Notifying partners of events without them polling', 'Async results from long jobs (OCR, video)'],
  avoid: ['Doing heavy work inside the webhook request', 'Trusting payloads without signature checks', 'Assuming exactly-once or in-order delivery'],
  failures: [
    { w: 'Order marked paid twice / loyalty points doubled', why: 'Duplicate deliveries processed twice.', fix: 'Unique event id table; idempotent handlers.' },
    { w: 'Provider disables your endpoint', why: 'Slow responses (heavy work inline) cause timeouts and retries.', fix: 'Verify, enqueue, return 200 immediately; process from SQS.' },
    { w: 'Forged "payment succeeded" event', why: 'No signature verification, or verification on re-serialised JSON.', fix: 'HMAC over the raw body, constant-time compare, timestamp window; optionally re-fetch from the provider API.' },
  ],
  qa: [
    { q: 'How do you process payment webhooks reliably?', a: '<p>Verify the HMAC signature over the raw body and the timestamp, insert the event id with a unique constraint (duplicates → 200 and stop), enqueue to SQS, return 200 fast. A worker processes idempotently, handles out-of-order events by checking state or re-fetching the payment from the provider, and failures go to a DLQ with alerts.</p>' },
    { q: 'How would you build a webhook delivery system?', a: '<p>Write events to an outbox in the same transaction, a dispatcher fans out per subscriber, signs with the subscriber\'s secret, retries with exponential backoff + jitter for ~24–72 h, isolates slow endpoints with per-endpoint queues and circuit breakers, logs every attempt, and offers manual replay and secret rotation.</p>' },
  ],
  pitch: `Webhooks are at-least-once, possibly out of order, and spoofable. So on receipt I verify the HMAC over the raw body and the timestamp, dedupe by event id with a unique constraint, enqueue, and return 200 immediately. Processing is async and idempotent, tolerates ordering issues by checking current state, and failures go to a DLQ. When sending them, I use an outbox, signed payloads, backoff retries, per-endpoint isolation and replay.`,
  related: ['reliability/idempotency', 'reliability/outbox', 'rest'],
  connects: [{ s: 'aws/sqs', dir: 'out', how: 'Receiver enqueues, worker processes', why: 'Fast 200s and retries with a DLQ.' }, { s: 'aws/eventbridge', dir: 'both', how: 'API destinations / partner event sources', why: 'Managed delivery of events to HTTP endpoints.' }],
};
