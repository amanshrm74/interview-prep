export default {
  card: {
    emoji: '🧾',
    hook: 'A bank teller who writes everything in ink: a receipt number for every request, two matching ledger lines for every movement, and a nightly check against the bank\'s statement.',
    facts: [
      '<b>Idempotency key</b> at every hop (client → API → provider). Money in integer minor units.',
      'A timeout is <b>UNKNOWN</b>, not failed: resolve via status query + webhook.',
      '<b>Double-entry, append-only ledger</b>; daily <b>reconciliation</b> with provider settlements.',
    ],
    trap: 'Retrying a charge after a timeout without the same idempotency key: the customer pays twice.',
  },
  scenarios: [
    {
      name: 'Timeout, resolved safely',
      engine: 'seq',
      cfg: { actors: [{ id: 'app', label: 'Checkout', tone: 'grey' }, { id: 'ps', label: 'Payment service', tone: 'amber' }, { id: 'psp', label: 'Provider (UPI/card)', tone: 'purple' }, { id: 'l', label: 'Ledger', tone: 'blue' }] },
      steps: [
        { text: 'Checkout calls with idempotency key <code>ord-501</code>. The payment service records CREATED and calls the provider <b>with the same key</b>.', msgs: [['app', 'ps', 'pay ₹620 (key ord-501)'], ['ps', 'psp', 'charge (key ord-501)']] },
        { text: 'The provider <b>times out</b>. That means "unknown", not "failed". The user sees "processing".', '+msgs': [['psp', 'ps', 'timeout', 'fail'], ['ps', 'app', 'status: PROCESSING', 'res']], badges: { ps: '~UNKNOWN' } },
        { text: 'A status query with the same key (and the webhook) reveals it was <b>captured</b>. No second charge was ever made.', '+msgs': [['ps', 'psp', 'GET status (ord-501)'], ['psp', 'ps', 'CAPTURED', 'res']], badges: { ps: '+CAPTURED' } },
        { text: 'Two balanced ledger entries are written: debit customer funds, credit the merchant\'s payable. Never edited, only appended.', '+msgs': [['ps', 'l', 'DR customer 62000 · CR merchant 62000', 'data'], ['ps', 'app', 'paid ✓', 'res']] },
      ],
    },
    {
      name: 'Ledger & reconciliation',
      engine: 'table',
      cfg: { tables: [{ id: 'l', name: 'ledger_entries (append-only, paise)', cols: ['txn', 'account', 'debit', 'credit'], tone: 'blue' }, { id: 'r', name: 'nightly reconciliation vs provider report', cols: ['order', 'ledger', 'provider', 'result'], tone: 'purple' }] },
      steps: [
        { text: 'Every movement is two lines that sum to zero. A refund isn\'t an edit; it\'s a new, opposite pair.', rows: { l: [{ c: ['t1', 'customer:7', '62000', ''], id: '1' }, { c: ['t1', 'merchant:9', '', '62000'], id: '2' }, { c: ['t2', 'merchant:9', '12000', ''], id: '3', tone: 'amber', tag: '~refund' }, { c: ['t2', 'customer:7', '', '12000'], id: '4', tone: 'amber' }] } },
        { text: 'Nightly, ledger totals are matched to the provider\'s settlement file. Mismatches become tickets, not silent drift.', rows: { l: [{ c: ['t1', 'customer:7', '62000', ''], id: '1' }, { c: ['t1', 'merchant:9', '', '62000'], id: '2' }, { c: ['t2', 'merchant:9', '12000', ''], id: '3' }, { c: ['t2', 'customer:7', '', '12000'], id: '4' }], r: [{ c: ['501', '62000', '62000', '✓'], id: 'a', tone: 'green' }, { c: ['502', '—', '35000', 'paid but no order!'], id: 'b', tone: 'red', tag: '!investigate' }] }, note: '+Reconciliation catches what the real-time path missed (a lost webhook here).' },
      ],
    },
  ],
};
