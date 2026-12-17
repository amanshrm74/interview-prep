export default {
  ticket: 'PAY-377 · P1 · Incident follow-up',
  brief: `During yesterday's payment-provider blip our API hammered them with retries in lock-step, got banned for 10 minutes, and also kept retrying <b>400 Bad Request</b> errors that could never succeed. Fix the shared <code>retry()</code> helper.`,
  requirements: ['<code>attempts</code> is the <b>total</b> number of calls', 'Retry only 429, 5xx and network errors (ECONNRESET, ETIMEDOUT, ECONNREFUSED); throw others at once', 'Delay before retry n: <code>random() × min(maxMs, baseMs × 2ⁿ)</code> (full jitter), n = 0, 1, 2…', 'If the error has <code>retryAfterMs</code>, wait exactly that (capped at maxMs)', 'When giving up, throw the last error'],
  hints: ['Count calls, not failures. With attempts = 3, fn runs 3 times.', 'Write an <code>isRetryable(err)</code> helper first.', 'Jitter: multiply the exponential delay by <code>random()</code>. That is what de-synchronises thousands of clients.'],
  explain: `Retries are only safe and useful for transient failures. Exponential backoff gives the dependency room to recover; full jitter stops every client retrying at the same instant (the thundering herd). Honour <code>Retry-After</code> when the server tells you. And only retry operations that are idempotent, or that carry an idempotency key.`,
  followups: [
    { q: 'Where else should retries live? Client, gateway, service, SDK?', a: 'Retry at ONE layer. Retries at every layer multiply (3×3×3 = 27 calls). Add a retry budget and a circuit breaker.' },
    { q: 'Is retrying a POST /payments safe?', a: 'Only with an Idempotency-Key the server honours. Otherwise a timeout after the charge succeeded means a double charge.' },
    { q: 'Full jitter vs equal jitter vs decorrelated?', a: 'Full jitter (random 0..cap) spreads load best; equal jitter keeps a minimum wait; decorrelated grows from the previous delay. All beat no jitter.' },
  ],
};
