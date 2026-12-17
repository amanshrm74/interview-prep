export default {
  ticket: 'System design · Concurrency',
  brief: `Design the booking backend for a <b>movie-ticket</b> app: users pick seats, have 8 minutes to pay, and two people must <b>never</b> get the same seat, including during a blockbuster's opening minute (50k users on one show).`,
  constraints: ['Seats are held during checkout, then released if unpaid', 'Payment is an external provider (can be slow or time out)', 'Opening-minute spikes: 50k concurrent users on one show', 'Exactly one booking per seat per show'],
  sections: [
    { h: 'Data model', prompt: 'Tables and the constraint that makes double booking impossible.' },
    { h: 'Hold & confirm flow', prompt: 'Step by step, including what happens on timeout and payment failure.' },
    { h: 'Concurrency control', prompt: 'Which locking / constraint strategy and why?' },
    { h: 'The opening-minute spike', prompt: 'How do you keep the DB alive?' },
    { h: 'Payments & consistency', prompt: 'Paid but hold expired? Payment timed out? Duplicate callbacks?' },
  ],
  rubric: [
    { item: 'A DB-level guarantee: UNIQUE (show_id, seat_id) on bookings/holds, or a conditional UPDATE … WHERE status = \'available\'', why: 'The database enforces the invariant, not app code.' },
    { item: 'Hold with expires_at (TTL), released lazily or by a sweeper; no long-held DB locks', why: 'Users abandon checkout.' },
    { item: 'Atomic multi-seat hold (all or nothing in one transaction / one conditional update)', why: 'A group booking of 4 shouldn\'t get 3.' },
    { item: 'Optimistic approach (conditional update / version) over SELECT FOR UPDATE held across the payment', why: 'Never hold locks across network calls.' },
    { item: 'Spike handling: virtual waiting room / queue, seat map cached, holds in Redis (SET NX PX) backed by the DB', why: 'Protects the DB from a thundering herd.' },
    { item: 'Payment with an idempotency key (booking id); confirm only if the hold is still valid, else refund automatically', why: 'Paid-but-expired race.' },
    { item: 'Payment webhook handled idempotently; reconcile pending payments with the provider', why: 'Timeouts are ambiguous.' },
    { item: 'Clear state machine: available → held → booked (and held → available on expiry)', why: 'Reasoning about states.' },
    { item: 'Saga / compensation thinking across booking and payment', why: 'No distributed transactions.' },
    { item: 'Seat map reads served from a cache/replica; writes to the primary', why: 'Reads ≫ writes.' },
  ],
  reference: `<pre>seats(show_id, seat_id, status, hold_id, hold_expires_at, booking_id, version)   PK (show_id, seat_id)

-- hold 3 seats atomically (all or nothing)
UPDATE seats SET status='held', hold_id=$hold, hold_expires_at=now()+interval '8 min'
WHERE show_id=$show AND seat_id = ANY($seats)
  AND (status='available' OR (status='held' AND hold_expires_at &lt; now()))
RETURNING seat_id;            -- if fewer rows than requested → ROLLBACK, return 409

-- confirm after payment success (idempotent)
UPDATE seats SET status='booked', booking_id=$b
WHERE show_id=$show AND hold_id=$hold AND hold_expires_at &gt; now() AND status='held';
-- 0 rows → hold expired → refund via provider (same idempotency key) and apologise</pre>
<p>Spike: a waiting room admits N users per second per show; the seat map comes from Redis (refreshed on change); optional Redis <code>SET seat:{show}:{seat} hold NX PX 480000</code> pre-filter, with the DB update as the source of truth. Payment: create the intent with idempotency key = hold_id; the webhook <code>payment.succeeded</code> → confirm; a nightly reconciliation job compares provider payments with bookings.</p>`,
  followups: [
    { q: 'Pessimistic vs optimistic locking here?', a: 'Pessimistic (FOR UPDATE) is fine for the short hold transaction itself, but never across the payment. The conditional update is optimistic and lock-free from the user\'s view.' },
    { q: 'What if Redis and the DB disagree?', a: 'The DB is the source of truth; Redis is a fast filter. A failed DB update releases the Redis key.' },
    { q: 'How would you test that double booking is impossible?', a: 'A concurrency test: 100 parallel holds on the same seat → exactly 1 succeeds. Plus a property test on the state machine.' },
  ],
};
