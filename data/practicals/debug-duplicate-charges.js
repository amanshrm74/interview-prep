export default {
  ticket: 'INC-2252 · SEV-1 · Finance',
  brief: `Finance reports <b>214 customers charged twice</b> yesterday, all between 19:40 and 19:55. The payment provider had an incident at that time. Orders show one order each, but two successful charges at the provider.`,
  evidence: [
    { label: 'Payment provider p99 latency (s)', kind: 'metric', unit: 's', series: [0.4, 0.5, 0.4, 0.5, 9.5, 12.1, 11.8, 10.4, 0.6, 0.5] },
    { label: 'Checkout service logs (one customer)', kind: 'log', body: `19:42:01.004 POST /checkout order=o_7731 attempt=1
19:42:06.010 ERROR charge timeout after 5000ms order=o_7731 → retrying
19:42:06.011 POST provider /v1/charges amount=149900 order=o_7731 attempt=2
19:42:09.870 provider webhook charge.succeeded ch_A1 order=o_7731
19:42:10.204 provider response 200 ch_B7 order=o_7731
19:42:10.205 order o_7731 marked paid (ch_B7)` },
    { label: 'payments.ts', kind: 'code', body: `async function charge(order) {
  return retry(() =>
    http.post('https://provider/v1/charges',
      { amount: order.total, currency: 'INR', source: order.paymentMethodId },
      { timeout: 5000 }),            // no idempotency key
    { attempts: 3 });
}` },
  ],
  question: {
    q: 'What is the root cause?',
    options: ['The webhook handler creates a second charge', 'The client timeout (5 s) fired while the provider was slow but still processing; the retry created a NEW charge because no idempotency key was sent', 'Users double-clicked the Pay button', 'The provider charged twice due to their bug'],
    answer: 1,
    explain: 'A timeout is ambiguous: the first charge (ch_A1) succeeded at the provider after our 5 s timeout. The retry was a brand-new request, so a second charge (ch_B7) was created. With an Idempotency-Key, the provider would have returned ch_A1 again.',
  },
  fix: `<ol><li>Send an <code>Idempotency-Key</code> derived from the order (e.g. <code>order:o_7731:charge</code>) on every attempt.</li><li>Treat a timeout as "unknown": look up the charge by order id or idempotency key before retrying.</li><li>The webhook is the source of truth: mark paid on <code>charge.succeeded</code> idempotently; a reconciliation job compares provider charges with orders daily.</li><li>Refund the 214 duplicates (script: one charge per order, refund extras), then a post-mortem.</li><li>Client: disable the Pay button and reuse the same checkout session on retries.</li></ol>`,
  followups: [
    { q: 'Why not just increase the timeout?', a: 'It narrows the window but never closes it: networks can always fail after the server committed. Only idempotency fixes it.' },
    { q: 'What does reconciliation catch that idempotency doesn\'t?', a: 'Missed webhooks, partial failures, bugs, manual changes at the provider: it\'s the safety net for money.' },
  ],
};
