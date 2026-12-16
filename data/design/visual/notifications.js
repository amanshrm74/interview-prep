const scene = {
  nodes: [
    { id: 'ord', icon: 'ecs', label: 'Order service', pos: [-6.2, 0] },
    { id: 'eb', icon: 'eventbridge', label: 'Event bus', pos: [-3.8, 0] },
    { id: 'ns', icon: 'lambda', label: 'Notification svc', pos: [-1.2, 0] },
    { id: 'pref', icon: 'dynamodb', label: 'prefs + log', pos: [-1.2, 2.6] },
    { id: 'qh', icon: 'sqs', label: 'high priority', pos: [1.8, -2] },
    { id: 'ql', icon: 'sqs', label: 'marketing', pos: [1.8, 2] },
    { id: 'push', text: 'push\nAPNs / FCM', tone: 'blue', pos: [4.8, -2.6] },
    { id: 'sms', text: 'SMS\nprovider A / B', tone: 'green', pos: [4.8, -0.6] },
    { id: 'mail', text: 'email\nSES', tone: 'amber', pos: [4.8, 1.6] },
  ],
  links: [['ord', 'eb'], ['eb', 'ns'], ['ns', 'pref'], ['ns', 'qh'], ['ns', 'ql'], ['qh', 'push'], ['qh', 'sms'], ['ql', 'mail']],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '📮',
    hook: 'A company post office: check each person\'s preferences, put each letter in the right van, retry broken vans, never deliver twice, and never let marketing delay urgent mail.',
    facts: [
      'Events → notification service (preferences, templates) → <b>per-channel, per-priority queues</b> → channel workers → providers.',
      'At-least-once delivery + a <b>deterministic notification id</b> = no duplicates.',
      'Provider failover, retries with backoff, DLQ, per-user rate limits, quiet hours.',
    ],
    trap: 'One shared queue: a 2-million-email campaign delays every OTP behind it.',
  },
  scenarios: [
    {
      name: 'Order update',
      steps: [
        { text: 'The order service publishes <code>OrderOutForDelivery</code>. It knows nothing about channels.', flows: [{ from: 'ord', to: 'eb', kind: 'event', label: 'OrderOutForDelivery' }, { from: 'eb', to: 'ns', kind: 'event', at: 0.9 }] },
        { text: 'The notification service checks the user\'s <b>preferences</b> (push yes, SMS only for OTP), renders the template, and records <code>notif:evt91:u7:push</code>.', flows: [{ from: 'ns', to: 'pref', kind: 'data', label: 'prefs + insert id' }] },
        { text: 'It goes to the <b>high-priority</b> queue, and the push worker delivers it through FCM/APNs.', flows: [{ from: 'ns', to: 'qh', kind: 'msg' }, { from: 'qh', to: 'push', kind: 'res', label: 'delivered', at: 1 }] },
      ],
    },
    {
      name: 'Provider failure',
      steps: [
        { text: 'An OTP SMS fails at provider A (timeout).', flows: [{ from: 'qh', to: 'sms', kind: 'fail', label: 'provider A timeout' }], badges: { sms: '!A down' } },
        { text: 'The worker retries with the <b>same notification id</b> on provider B. Because the id is recorded, a late success from A can\'t cause a second SMS.', flows: [{ from: 'qh', to: 'sms', kind: 'res', label: 'provider B ✓', at: 0.4 }], badges: { sms: 'failover → B' } },
        { text: 'Meanwhile a 2M-email campaign drains slowly from its <b>own queue</b>, rate-limited. OTPs were never behind it.', flows: [{ from: 'ql', to: 'mail', kind: 'data', count: 4, gap: 0.3, label: 'campaign' }] },
      ],
    },
  ],
};
