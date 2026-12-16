export default {
  engine: 'seq',
  cfg: { actors: [{ id: 'p', label: 'Payment provider', tone: 'purple' }, { id: 'h', label: 'Webhook endpoint', tone: 'amber' }, { id: 'db', label: 'events table', tone: 'blue' }, { id: 'q', label: 'SQS → worker', tone: 'green' }] },
  card: {
    emoji: '📞',
    hook: 'The shop calls you when the parcel arrives. Check it\'s really the shop (signature), expect repeat calls (duplicates), say "got it" quickly, and do the work later.',
    facts: [
      'Verify HMAC over the <b>raw body</b> + timestamp window (constant-time compare).',
      'Dedupe by <b>event id</b> (unique constraint); tolerate out-of-order events.',
      'Enqueue and return 2xx fast; process async with retries and a DLQ.',
    ],
    trap: 'Heavy processing inside the webhook request: timeouts cause retries, retries cause duplicates, and the provider may disable your endpoint.',
  },
  scenarios: [
    {
      name: 'Receive reliably',
      code: `app.post('/webhooks/razorpay', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = hmacSha256(secret, req.body);                       // raw bytes, not parsed JSON
  if (!timingSafeEqual(sig, req.get('X-Razorpay-Signature'))) return res.sendStatus(401);
  const ev = JSON.parse(req.body);
  const fresh = await db.insertIgnore('webhook_events', { id: ev.id });   // unique id
  if (fresh) await sqs.send({ body: ev });
  res.sendStatus(200);                                            // fast
});`,
      steps: [
        { text: 'The provider POSTs <code>payment.captured</code> with a signature header.', line: 1, msgs: [['p', 'h', 'POST payment.captured (evt_91, sig)']] },
        { text: 'Verify the HMAC over the <b>raw body</b> in constant time. Forged calls get 401.', line: '2-3', '+msgs': [['h', 'h', 'verify signature + timestamp', 'event']] },
        { text: 'Record the event id (unique). New, so enqueue it and return <b>200 immediately</b>.', line: '5-7', '+msgs': [['h', 'db', 'INSERT evt_91'], ['h', 'q', 'enqueue'], ['h', 'p', '200', 'res']] },
        { text: 'The provider retries anyway (its timeout hit). The duplicate id is detected; return 200, do nothing.', '+msgs': [['p', 'h', 'POST payment.captured (evt_91) retry'], ['h', 'db', 'evt_91 exists'], ['h', 'p', '200 (duplicate ignored)', 'res']], note: '+Fast 200, async work, dedupe by id.' },
      ],
    },
  ],
};
