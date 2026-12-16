export default {
  title: 'Payment system',
  brain: `A payment system is a <b>bank teller who writes everything in ink</b>. Every request has a <b>receipt number</b> (idempotency key), so pressing "pay" twice never charges twice. Money is never just "updated": every movement is written as <b>two matching ledger lines</b> (debit one account, credit another), and nothing is erased; mistakes are fixed with new lines. Every night the teller <b>reconciles</b> the book against the bank's statement, because the outside world (cards, UPI, webhooks) sometimes says yes late, twice, or not at all.`,
  resume: `Food-delivery checkout, refunds in the agents lesson, and idempotent GDPR processing at EPAM all lead here. Expect "how do you avoid double charges?", "what if the provider times out?" and "why a ledger?".`,
  limits: [
    ['Money type', 'Integer minor units (paise/cents) + currency, never floats'],
    ['Idempotency key', 'Required on every money-moving request; stored with the result'],
    ['Payment states', 'CREATED → AUTHORIZED → CAPTURED → (REFUNDED) · FAILED · UNKNOWN (timeout)'],
    ['Reconciliation', 'Daily (or continuous) match of internal ledger vs provider settlement reports'],
  ],
  concepts: [
    { h: 'Idempotency end to end', html: '<p>Client key → your API (stored with response) → the same key passed to the PSP. Retries at any layer return the original result.</p>' },
    { h: 'Unknown outcomes', html: '<p>A timeout means "don\'t know", not "failed". Mark the payment UNKNOWN, then resolve it by querying the provider with the same key and by webhooks; never blindly retry a charge without the key.</p>' },
    { h: 'Double-entry ledger', html: '<p>Append-only entries; every transaction\'s debits equal its credits; balances are derived. Gives an audit trail and makes reconciliation possible.</p>' },
    { h: 'Async & compliance', html: '<p>Webhooks for final status (verify signatures, dedupe); outbox for internal events; PCI scope minimised by tokenization (never store card numbers); strong audit logs.</p>' },
  ],
  use: ['Checkout, wallets, refunds, payouts to restaurants and riders'],
  avoid: ['Float amounts', 'Updating a balance column in place without a ledger', 'Treating timeouts as failures'],
  failures: [
    { w: 'Customer charged twice', why: 'Retry after timeout without idempotency key.', fix: 'Idempotency key at every hop; UNKNOWN state resolved by status query.' },
    { w: 'Order says unpaid, bank says paid', why: 'Webhook lost or processed out of order.', fix: 'Idempotent webhook handling + periodic status sync + daily reconciliation.' },
    { w: 'Balances drift', why: 'In-place balance updates and race conditions.', fix: 'Double-entry ledger; balances computed from entries (or updated in the same transaction).' },
  ],
  qa: [
    { q: 'The payment provider times out. What do you do?', a: '<p>Mark the payment UNKNOWN, not failed. Query the provider\'s status API using the same idempotency key / order id, and listen for the webhook. If captured, continue the order; if not found after a window, retry with the same key (safe) or fail and release the order. Show the user "processing", not an error.</p>' },
    { q: 'Why a double-entry ledger?', a: '<p>Every movement is recorded as balanced debits and credits that are never edited, so you get a complete audit trail, can recompute any balance at any time, detect bugs (entries that don\'t sum to zero), and reconcile against bank statements.</p>' },
  ],
  pitch: `Payments are about never charging twice and never losing track. Every request carries an idempotency key that flows from the client through my API to the provider. Timeouts become an UNKNOWN state, resolved by status queries and signed, deduplicated webhooks. Money moves as append-only, double-entry ledger lines in integer minor units, and a daily reconciliation against provider reports catches anything the real-time path missed.`,
  related: ['reliability/idempotency', 'realtime/webhooks', 'fooddelivery', 'data/transactions'],
};
