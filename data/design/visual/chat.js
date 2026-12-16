const scene = {
  nodes: [
    { id: 'a', icon: 'r-mobileclient', label: 'Aman', pos: [-6.2, -1.6] },
    { id: 'g1', icon: 'ecs', label: 'WS gateway 1', pos: [-3.6, -1.6] },
    { id: 'cs', icon: 'lambda', label: 'Chat service', pos: [-0.6, 0] },
    { id: 'db', icon: 'dynamodb', label: 'messages (conv, seq)', pos: [-0.6, 2.8] },
    { id: 'reg', icon: 'elasticache', label: 'presence / registry', pos: [-0.6, -2.8] },
    { id: 'g2', icon: 'ecs', label: 'WS gateway 2', pos: [3, -1.6] },
    { id: 'b', icon: 'r-mobileclient', label: 'Riya', pos: [5.8, -1.6] },
    { id: 'push', icon: 'sns', label: 'push (APNs/FCM)', pos: [3, 2] },
  ],
  links: [['a', 'g1'], ['g1', 'cs'], ['cs', 'db'], ['cs', 'reg'], ['cs', 'g2'], ['g2', 'b'], ['cs', 'push'], ['push', 'b', { dashed: true }]],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '💬',
    hook: 'A post office plus phone lines: messages fly over open lines, but are always written in the ledger first, so a phone that was off can catch up.',
    facts: [
      'Persist first with a <b>per-conversation sequence</b>; ack the sender; then fan out to the recipient\'s gateway (registry + pub/sub).',
      'Offline → push notification; on reconnect, <b>sync from last-seen sequence</b>.',
      'Client message ids dedupe retries; receipts and presence are small, batched messages.',
    ],
    trap: 'Ordering by client timestamps: phones\' clocks disagree, and messages shuffle.',
  },
  scenarios: [
    {
      name: 'Online delivery',
      steps: [
        { text: 'Aman sends "On my way" with a client message id over his WebSocket.', flows: [{ from: 'a', to: 'g1', label: 'msg c-81' }, { from: 'g1', to: 'cs', at: 0.8 }] },
        { text: 'The chat service assigns <b>seq 57</b> in conversation 12, persists, and acks Aman (✓ sent).', flows: [{ from: 'cs', to: 'db', kind: 'data', label: 'conv 12 · seq 57' }, { from: 'cs', to: 'a', kind: 'res', label: '✓ sent', at: 1, bend: -1 }] },
        { text: 'The registry says Riya is on gateway 2; the message is routed there and pushed to her socket. Her app acks: <b>✓✓ delivered</b>.', flows: [{ from: 'cs', to: 'reg', kind: 'msg', label: 'where is Riya?' }, { from: 'cs', to: 'g2', kind: 'msg', at: 0.8 }, { from: 'g2', to: 'b', kind: 'res', label: 'seq 57', at: 1.6 }] },
      ],
    },
    {
      name: 'Offline & sync',
      steps: [
        { text: 'Riya\'s phone is offline: no connection in the registry. The message is still persisted.', flows: [{ from: 'cs', to: 'db', kind: 'data', label: 'seq 58, 59' }, { from: 'cs', to: 'reg', kind: 'fail', label: 'Riya offline', at: 0.6 }], badges: { b: '!offline' } },
        { text: 'A <b>push notification</b> wakes her app.', flows: [{ from: 'cs', to: 'push', kind: 'event' }, { from: 'push', to: 'b', kind: 'event', label: '2 new messages', at: 0.9 }] },
        { text: 'The app reconnects and asks for everything after its last-seen <b>seq 57</b>. No gaps, no duplicates.', flows: [{ from: 'b', to: 'g2', label: 'sync after 57' }, { from: 'g2', to: 'cs', at: 0.8 }, { from: 'cs', to: 'db', kind: 'data', at: 1.4 }, { from: 'g2', to: 'b', kind: 'res', label: 'seq 58, 59', at: 2.2 }] },
      ],
    },
  ],
};
