export default {
  ticket: 'PAY-501 · P0 · Double charges',
  brief: `Customers on flaky mobile networks were <b>charged twice</b>. The app retries <code>POST /payments</code> with the same <code>Idempotency-Key</code> while the first request is still running, and our middleware lets both through.`,
  requirements: ['No key → <code>400</code>, handler not called', 'Same key + same body → handler runs once; retries get the stored response', 'Concurrent duplicate while the first is running → <code>409</code>', 'Same key, different body → <code>422</code>', 'If the handler throws, release the key so the client can retry'],
  hints: ['The check-then-act (get, then set later) is the race. Reserve the key FIRST, atomically.', 'Store a record like <code>{ state: "running" | "done", fp, response }</code> where fp is a fingerprint of the body.', 'Wrap the handler in try/catch and <code>store.delete(key)</code> on failure.'],
  explain: `The fix is an atomic reservation (Redis <code>SET key value NX PX</code>, or a DB unique constraint on the key) before doing the work. Then: in progress → 409, done → replay, different payload → 422. Give keys a TTL (24 h–7 days), and scope them per client or merchant.`,
  followups: [
    { q: 'What if the process crashes after charging but before storing the response?', a: 'The key stays "running" forever. Give the reservation a lease or TTL, and make the downstream call idempotent too: pass the same key to the payment provider.' },
    { q: 'Where do you store keys at scale?', a: 'Redis with TTL for speed, or the same DB transaction as the business write (an idempotency table with a unique key), which is the strongest option.' },
    { q: 'Idempotency vs exactly-once?', a: 'Networks give at-least-once delivery; idempotent handling turns that into "effectively once" from the user\'s point of view.' },
  ],
};
