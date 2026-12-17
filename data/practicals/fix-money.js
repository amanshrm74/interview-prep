export default {
  ticket: 'BILL-77 · P2 · Finance escalation',
  brief: `Finance found split bills that add up to <b>₹10.01</b> on a ₹10.00 order and cart totals like <code>59.97000000000001</code>. Move the money code to integer paise and make splits exact.`,
  requirements: ['All amounts are <b>integer paise</b> in and out; reject floats', '<code>splitBill(totalPaise, weights)</code>: shares are integers that sum exactly to the total (largest remainder; ties go to the earlier person)', '<code>cartTotal(items)</code> exact in paise', '<code>formatINR(paise)</code> → <code>₹12,34,567.89</code> (Indian grouping)'],
  hints: ['Floor every exact share, then count how many paise are left over.', 'Give the leftover paise, one each, to the shares with the biggest fractional part.', '<code>new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })</code> does the lakh grouping.'],
  explain: `Binary floats can't represent 0.1 exactly, so money is stored as integer minor units (or a decimal type like Postgres NUMERIC). Rounding each share on its own loses or creates paise; the largest-remainder method guarantees the parts add up. Convert to a display string only at the edge.`,
  followups: [
    { q: 'How do you store money in Postgres and JSON?', a: 'BIGINT minor units (or NUMERIC(19,4)) plus a currency code column. In JSON: an integer amount plus a currency string, never a float.' },
    { q: 'What about currencies without 2 decimals?', a: 'Minor units differ (JPY 0, KWD 3). Keep an ISO 4217 exponent table and convert per currency.' },
    { q: 'How do you apply a percentage discount?', a: 'Compute in minor units, round once with a defined rule (banker\'s or half-up), and record the rule for audits.' },
  ],
};
