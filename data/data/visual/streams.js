// Pub/Sub vs Streams: a radio broadcast (miss it and it's gone) vs a logbook (come back and continue).
export default {
  engine: 'redis',
  card: {
    emoji: '📻',
    hook: 'Pub/Sub is a radio broadcast: if you weren\'t listening, you missed it. Streams are a logbook: every entry has an ID, so readers can catch up.',
    facts: [
      '<b>Pub/Sub</b>: fire-and-forget, <b>at-most-once</b>, no storage. Great for live fan-out (Socket.io Redis adapter).',
      '<b>Streams</b>: append-only log with IDs. <b>Consumer groups</b> split entries across workers; unacked entries sit in the PEL until <code>XACK</code>.',
      'Crashed worker → <code>XAUTOCLAIM</code> gives its pending entries to another, so delivery is <b>at-least-once</b> and handlers must be idempotent.',
    ],
    trap: 'Using Pub/Sub for anything that must not be lost (payments, order status) without a fallback to fetch missed events.',
  },
  scenarios: [
    {
      name: 'Pub/Sub fan-out',
      steps: [
        { text: 'Two socket servers subscribe to the order\'s channel. Each holds some users\' WebSockets.', cmds: [['socket-A', 'SUBSCRIBE order:42'], ['socket-B', 'SUBSCRIBE order:42']], keys: [{ k: 'order:42', type: 'channel', v: { subs: ['^socket-A', '^socket-B'] }, tone: 'pink' }] },
        { text: 'The order service publishes <code>OUT_FOR_DELIVERY</code>. Every <b>currently subscribed</b> server receives it instantly.', '+cmds': [['orders', 'PUBLISH order:42 OUT_FOR_DELIVERY', '2 receivers', 'green']], keys: [{ k: 'order:42', type: 'channel', v: { subs: ['+socket-A ✓', '+socket-B ✓'], msg: 'OUT_FOR_DELIVERY' }, tone: 'pink', hl: true }] },
        { text: 'Each server pushes the update to its connected users. This is how the Socket.io Redis adapter scales rooms across many servers.', note: '+Fast, simple, and nothing is stored.' },
      ],
    },
    {
      name: 'Pub/Sub drops',
      steps: [
        { text: 'Socket server B restarts during a deploy and is disconnected from Redis.', cmds: [['socket-B', '(restarting…)', 'disconnected', 'amber']], keys: [{ k: 'order:42', type: 'channel', v: { subs: ['^socket-A', '_socket-B (offline)'] }, tone: 'pink' }] },
        { text: 'A status update is published right now. Redis delivers only to <b>currently connected</b> subscribers: at-most-once, no storage.', '+cmds': [['orders', 'PUBLISH order:42 DELIVERED', '1 receiver', 'amber']], keys: [{ k: 'order:42', type: 'channel', v: { subs: ['+socket-A ✓', '!socket-B missed it'], msg: 'DELIVERED' }, tone: 'pink', hl: true }] },
        { text: 'The rider\'s app on server B never hears it. Fix: persist notifications in Postgres and let clients <b>fetch missed ones on reconnect</b> (last-seen ID), or use Streams.', note: '!Pub/Sub has no memory. Missed = lost.' },
      ],
    },
    {
      name: 'Streams + groups',
      steps: [
        { text: '<code>XADD</code> appends entries with IDs (timestamp-sequence). They stay in the stream until trimmed.', cmds: [['orders', 'XADD notifications * order 42 OUT_FOR_DELIVERY', '1700-0'], ['orders', 'XADD notifications * order 43 PAID', '1701-0'], ['orders', 'XADD notifications * order 44 PAID', '1702-0']], keys: [{ k: 'notifications', type: 'stream', v: { entries: [['1700-0', 'order 42 OUT_FOR_DELIVERY'], ['1701-0', 'order 43 PAID'], ['1702-0', 'order 44 PAID']], groups: [{ name: 'notifier', last: '0-0' }] } }] },
        { text: 'Workers in consumer group <code>notifier</code> call <code>XREADGROUP</code>. Each entry goes to <b>one</b> consumer in the group, like a queue.', '+cmds': [['worker-1', 'XREADGROUP GROUP notifier w1 COUNT 1 STREAMS notifications >', '1700-0'], ['worker-2', 'XREADGROUP GROUP notifier w2 COUNT 2 …', '1701-0, 1702-0']], keys: [{ k: 'notifications', type: 'stream', v: { entries: [['1700-0', 'order 42 OUT_FOR_DELIVERY', 'pending'], ['1701-0', 'order 43 PAID', 'pending'], ['1702-0', 'order 44 PAID', 'pending']], groups: [{ name: 'notifier', last: '1702-0', pending: ['1700-0 (w1)', '1701-0 (w2)', '1702-0 (w2)'] }] }, hl: true }] },
        { text: 'Delivered entries stay in the <b>pending entries list</b> (PEL) until the worker sends <code>XACK</code>.', '+cmds': [['worker-1', 'XACK notifications notifier 1700-0', '1', 'green']], keys: [{ k: 'notifications', type: 'stream', v: { entries: [['1700-0', 'order 42 OUT_FOR_DELIVERY', 'acked'], ['1701-0', 'order 43 PAID', 'pending'], ['1702-0', 'order 44 PAID', 'pending']], groups: [{ name: 'notifier', last: '1702-0', pending: ['1701-0 (w2)', '1702-0 (w2)'] }] } }] },
        { text: 'Worker 2 crashed before acking. Another consumer claims its stale entries with <code>XAUTOCLAIM</code> and processes them: <b>at-least-once</b>, so handlers must be idempotent.', '+cmds': [['worker-2', '💥 crashed', '', 'red'], ['worker-1', 'XAUTOCLAIM notifications notifier w1 60000 0', '1701-0, 1702-0', 'purple'], ['worker-1', 'XACK … 1701-0 1702-0', '2', 'green']], keys: [{ k: 'notifications', type: 'stream', v: { entries: [['1700-0', 'order 42 OUT_FOR_DELIVERY', 'acked'], ['1701-0', 'order 43 PAID', 'claimed'], ['1702-0', 'order 44 PAID', 'claimed']], groups: [{ name: 'notifier', last: '1702-0', pending: [], who: 'all acked ✓' }] } }], note: '^Kafka/Kinesis work the same way: a log + offsets per consumer group.' },
      ],
    },
  ],
};
