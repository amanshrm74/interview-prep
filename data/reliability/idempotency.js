export default {
  title: 'Idempotency & delivery guarantees',
  brain: `An <b>idempotent</b> operation is a <b>lift call button</b>: press it once or ten times, the lift comes once. Distributed systems retry, because networks drop replies and queues redeliver. So every important operation must behave like that button. The trick is a <b>receipt book</b> (idempotency store). Before doing the work, check "have I already handled request <i>abc-123</i>?" If yes, hand back the same receipt. If no, do the work and write the receipt <b>in the same step</b>.`,
  limits: [
    ['HTTP methods', 'GET, PUT, DELETE are idempotent by definition; POST is not — add an Idempotency-Key header'],
    ['SQS standard', 'At-least-once, best-effort ordering'],
    ['SQS FIFO', 'Ordering per message group + deduplication within a 5-minute window'],
    ['Key retention', 'Keep keys at least as long as clients may retry (often 24 h – 7 days, with TTL)'],
    ['Exactly-once', 'Delivery can\'t be guaranteed end-to-end; the effect can — with idempotent consumers'],
  ],
  concepts: [
    { h: 'Delivery guarantees', html: '<p><b>At-most-once</b>: never retried, may be lost. <b>At-least-once</b>: retried until acked, may duplicate. <b>Exactly-once</b>: in practice = at-least-once + idempotent processing (or transactional sinks).</p>' },
    { h: 'Naturally idempotent operations', html: '<p>"Set status = SHIPPED", upserts, deletes by id, PUT whole resource. Not idempotent: "increment", "append", "charge", "send email" — they need keys or dedupe.</p>' },
    { h: 'Idempotency keys', html: '<p>Client-generated per logical operation, stored with status and the response. Concurrent duplicates: the second sees IN_PROGRESS and gets 409/retry-later. Mismatched payload for the same key → 422.</p>' },
    { h: 'Atomicity of check + act', html: '<p>The dedupe record and the side effect must commit together (same DB transaction / conditional write), otherwise a crash between them breaks the guarantee. External side effects: pass the key downstream (Stripe and most PSPs accept idempotency keys).</p>' },
    { h: 'Consumers', html: '<p>Dedupe by event id, or make the write itself conditional (<code>WHERE version = n</code>, <code>ON CONFLICT DO NOTHING</code>). Use SQS partial batch failure responses so one bad message doesn\'t redeliver the whole batch.</p>' },
  ],
  use: [
    'Payments, orders, bookings — anything a retry could duplicate',
    'All queue/stream consumers (SQS, SNS, EventBridge, Kinesis)',
    'Bulk jobs that may restart (GDPR deletion, migrations, backfills)',
  ],
  avoid: [
    'Relying on "the network won\'t retry"',
    'Server-generated keys per attempt (defeats the purpose)',
    'Dedupe stores without TTL (grow forever)',
  ],
  failures: [
    { w: 'Customer charged twice', why: 'Client retried a timed-out POST without a key.', fix: 'Idempotency-Key stored with response; pass key to the PSP.' },
    { w: 'Duplicate emails / notifications', why: 'At-least-once delivery, non-idempotent consumer.', fix: 'Dedupe by event id with conditional write.' },
    { w: 'Counter drifts upward', why: 'Increments re-applied on redelivery.', fix: 'Record processed ids, or store the event and derive the count.' },
    { w: 'Dedupe check passes twice', why: 'Check and insert not atomic (race).', fix: 'Conditional put / unique constraint, not read-then-write.' },
  ],
  qa: [
    { q: 'How do you make a payment API idempotent?', a: '<p>The client sends a unique Idempotency-Key per checkout. The server atomically inserts the key (conditional write / unique constraint) with IN_PROGRESS, performs the charge passing the key to the processor, then stores the final response. Retries with the same key return the stored response; concurrent duplicates get 409; keys expire with a TTL.</p>' },
    { q: 'Is exactly-once delivery possible?', a: '<p>Not over an unreliable network in general — you either risk loss or duplicates. Systems achieve exactly-once <i>processing</i>: at-least-once delivery plus idempotent consumers or transactional writes that commit the offset/dedupe record with the effect.</p>' },
    { q: 'How would you make a GDPR deletion pipeline idempotent?', a: '<p>Each deletion request had a stable id; every step (delete from each store, notify downstream) was a naturally idempotent "delete if exists" or recorded per-step completion keyed by request id, so retries and SQS redeliveries simply skipped completed work. Progress was checkpointed so the job could resume after failures.</p>' },
  ],
  pitch: `In distributed systems, retries and redeliveries are normal, so every important operation must be idempotent. For APIs, the client sends an idempotency key. I atomically insert it with a conditional write, do the work, store the response, and return that same response on retries. For consumers on at-least-once queues like SQS, I dedupe by event id in the same write as the effect. Exactly-once delivery isn't real, but exactly-once effects are. That's how bulk jobs and payments stay safe through retries.`,
  related: ['resilience', 'outbox', 'saga', 'aws/sqs'],
  connects: [
    { s: 'aws/sqs', dir: 'in', how: 'At-least-once delivery, redrive, FIFO dedupe', why: 'The reason consumers must be idempotent.' },
    { s: 'aws/dynamodb', dir: 'out', how: 'Conditional put + TTL for keys', why: 'Atomic, auto-expiring dedupe store.' },
    { s: 'resilience', dir: 'in', how: 'Retries create duplicates', why: 'Idempotency makes retries safe.' },
    { s: 'outbox', dir: 'out', how: 'Relays may publish twice', why: 'Consumers dedupe by event id.' },
    { s: 'data/transactions', dir: 'out', how: 'Dedupe row + effect in one transaction', why: 'No gap for crashes.' },
    { s: 'aws/stepfunctions', dir: 'out', how: 'Retries per state', why: 'Each task must tolerate re-execution.' },
  ],
};
