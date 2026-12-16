// Transactional outbox: the event is saved in the same transaction as the data, then relayed.
export default {
  card: {
    emoji: '📌',
    hook: 'Don\'t shout the news on your way out the door. Pin it on the notice board in the same motion as you file the paperwork; a messenger reads the board and delivers it.',
    facts: [
      'The <b>dual write</b> bug: commit to the DB, then publish. A crash in between loses the event forever.',
      '<b>Outbox</b>: insert the event row in the <b>same transaction</b> as the business change; a relay (poller or CDC) publishes it later.',
      'Delivery is <b>at-least-once</b>: consumers must be idempotent (dedupe by event id).',
    ],
    trap: 'Publishing inside the transaction instead: the event goes out, then the transaction rolls back, and the world hears about an order that doesn\'t exist.',
  },
  scenarios: [
    {
      name: 'Dual-write bug',
      engine: 'seq',
      cfg: { actors: [{ id: 'fn', label: 'Order Lambda', tone: 'amber' }, { id: 'db', label: 'Postgres', tone: 'blue' }, { id: 'eb', label: 'EventBridge', tone: 'pink' }, { id: 'n', label: 'Notifications', tone: 'green' }] },
      steps: [
        { text: 'The order is saved and <b>committed</b>.', msgs: [['fn', 'db', 'INSERT order; COMMIT'], ['db', 'fn', 'ok', 'res']] },
        { text: 'The Lambda <b>crashes</b> (timeout, deploy, OOM) before publishing.', '+msgs': [['fn', 'fn', '💥 crash', 'fail']], down: ['fn'] },
        { text: 'The event is <b>never sent</b>. The customer gets no confirmation, and search never shows the order.', '+msgs': [['fn', 'eb', 'OrderCreated (never sent)', 'fail']], badges: { n: '!never heard' } },
      ],
    },
    {
      name: 'Outbox',
      engine: 'swim',
      cfg: { sessions: [{ id: 'T', label: 'order transaction', tone: 'amber' }, { id: 'R', label: 'outbox relay (CDC / poller)', tone: 'pink' }], tables: [{ id: 'o', name: 'orders', cols: ['id', 'status'], tone: 'blue' }, { id: 'x', name: 'outbox', cols: ['event_id', 'type', 'sent'], tone: 'pink' }] },
      steps: [
        { text: 'The order <b>and</b> its outbox row are written in <b>one transaction</b>. Both or neither.', log: [['T', 'BEGIN'], ['T', 'INSERT INTO orders …', 'ok'], ['T', "INSERT INTO outbox (type) VALUES ('OrderCreated')", 'ok'], ['T', 'COMMIT', 'done']], rows: { o: [{ c: ['501', 'PLACED'], id: 'o' }], x: [{ c: ['e-9', 'OrderCreated', 'no'], id: 'e' }] } },
        { text: 'The relay reads unsent rows (or the WAL via CDC) and <b>publishes</b> to EventBridge.', '+log': [['R', 'SELECT … FROM outbox WHERE sent = false', 'ok'], ['R', 'PutEvents(OrderCreated e-9)', 'ok']] },
        { text: 'It crashes before marking the row sent, so after restart it <b>publishes again</b>. Consumers dedupe by <code>event_id</code>.', '+log': [['R', '💥 restart → PutEvents(e-9) again', 'warn', 'duplicate'], ['R', 'UPDATE outbox SET sent = true', 'done']], rows: { o: [{ c: ['501', 'PLACED'], id: 'o' }], x: [{ c: ['e-9', 'OrderCreated', 'yes'], id: 'e2', tone: 'green' }] }, note: '+Never lost; maybe duplicated, so make consumers idempotent.' },
      ],
    },
  ],
};
