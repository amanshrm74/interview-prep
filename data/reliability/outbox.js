export default {
  title: 'Transactional outbox & CDC',
  brain: `The classic bug is the <b>dual write</b>: you save the order in the database, then publish "OrderCreated" to a queue. If you crash between the two, the database says yes and the world never hears about it. The outbox fix is a <b>notice board inside the same building</b>. In the <b>same transaction</b> as the order, you pin a note to an <code>outbox</code> table. A separate <b>courier</b> (a relay or CDC) reads new notes and delivers them, retrying until it's done. Database and events can't disagree any more.`,
  resume: `Any service you built that writes to Postgres or DynamoDB and then notifies others (Socket.io notifications, emails, downstream syncs) has this race. On AWS, DynamoDB Streams is built-in CDC. Expect "how do you guarantee an event is published when the DB write succeeds?"`,
  scene: {
    nodes: [
      { id: 'api', icon: 'lambda', label: 'Order API', pos: [-6, 0], mpos: [0, -7.2] },
      { id: 'db', icon: 'r-postgres', label: 'orders + outbox (1 txn)', pos: [-2.4, 0], mpos: [0, -4.2] },
      { id: 'q', icon: 'sqs', label: 'Direct publish', pos: [-2.4, -2.8], mpos: [-2.6, -5.6] },
      { id: 'relay', text: 'relay / CDC\n(Debezium · Streams)', tone: 'purple', w: 1.8, pos: [1.2, 0], size: 1, mpos: [0, -1.4] },
      { id: 'eb', icon: 'eventbridge', label: 'Event bus', pos: [4.2, 0], mpos: [0, 1.4] },
      { id: 'n', icon: 'lambda', label: 'Notifications', pos: [6.4, -2], mpos: [-2, 4] },
      { id: 's', icon: 'opensearch', label: 'Search index', pos: [6.4, 2], mpos: [2, 4] },
    ],
    links: [['api', 'db'], ['api', 'q', { dashed: true }], ['db', 'relay'], ['relay', 'eb'], ['eb', 'n'], ['eb', 's']],
    scenarios: [
      {
        name: 'Dual-write bug',
        steps: [
          { text: 'The handler commits the order to the database…', flows: [{ from: 'api', to: 'db', kind: 'data', label: 'INSERT order ✓' }] },
          { text: '…then the Lambda times out / the pod is killed before <code>sendMessage</code>. The order exists, but <b>no event was ever published</b>.', flows: [{ from: 'api', to: 'q', kind: 'fail', label: 'never sent' }], badges: { api: '!crashed' } },
          { text: 'Reversing the order (publish first) is worse: consumers act on an order that was rolled back. You can\'t make two separate systems atomic with two calls.', focus: ['db', 'q'] },
        ],
      },
      {
        name: 'Outbox',
        steps: [
          { text: 'In <b>one transaction</b>: insert the order <b>and</b> an outbox row <code>{id, type: "OrderCreated", payload}</code>. Both commit or neither.', flows: [{ from: 'api', to: 'db', kind: 'data', label: 'BEGIN … COMMIT' }] },
          { text: 'A <b>relay</b> polls unsent outbox rows (or a <b>CDC</b> connector tails the WAL / DynamoDB Stream) and publishes them.', flows: [{ from: 'db', to: 'relay', kind: 'event' }, { from: 'relay', to: 'eb', kind: 'event', at: 0.9 }] },
          { text: 'Consumers update notifications and the search index. If the relay crashes mid-way it <b>republishes</b> — at-least-once — so consumers dedupe by event id.', flows: [{ from: 'eb', to: 'n', kind: 'event' }, { from: 'eb', to: 's', kind: 'event' }, { from: 'relay', to: 'eb', kind: 'fail', label: 'duplicate ok', at: 1.2 }] },
          { text: 'Rows are marked sent / deleted after publish (or rely on the stream\'s retention). Order of events per aggregate is preserved by publishing in commit order per key.', focus: ['relay'] },
        ],
      },
    ],
  },
  limits: [
    ['Guarantee', 'Event published at-least-once iff the transaction commits'],
    ['Latency', 'Polling relay: interval-bound (100 ms–seconds); CDC: near real-time'],
    ['DynamoDB Streams', 'Item-level changes, ordered per partition key, retained 24 h; triggers Lambda'],
    ['Postgres CDC', 'Logical replication / Debezium reading the WAL; mind replication slot growth'],
    ['Alternatives', 'Event sourcing (the event IS the write); listen-to-yourself; DynamoDB TransactWriteItems for multi-item atomic writes'],
  ],
  concepts: [
    { h: 'Dual-write problem', html: '<p>Two independent writes (DB + broker, DB + cache, DB + search) can\'t be made atomic by sequencing them; crashes, timeouts and retries leave them inconsistent.</p>' },
    { h: 'Transactional outbox', html: '<p>Write business data + outgoing message in the same local transaction. A relay publishes from the outbox afterwards. The DB becomes the single source of truth for "what must be announced".</p>' },
    { h: 'Change data capture', html: '<p>Instead of an outbox table, stream the DB\'s own change log (WAL, binlog, DynamoDB Streams) to consumers. Great for search/analytics sync; publish an explicit outbox for domain events with a stable contract.</p>' },
    { h: 'Consumer side', html: '<p>At-least-once: dedupe by event id (inbox table). Ordering: per aggregate key (FIFO group / partition key).</p>' },
    { h: 'Operational care', html: '<p>Monitor outbox backlog age, clean old rows, alert on relay lag; CDC slots must not block WAL cleanup.</p>' },
  ],
  use: [
    'Publishing domain events after DB writes',
    'Keeping search indexes, caches, analytics in sync',
    'Saga steps that must announce completion',
  ],
  avoid: [
    'DB write followed by a "best effort" publish for important events',
    'Distributed transactions across DB and broker',
    'Exposing raw table changes as your public event contract',
  ],
  failures: [
    { w: 'Missing downstream updates', why: 'Dual write; crash between DB and publish.', fix: 'Outbox or CDC.' },
    { w: 'Consumers act on rolled-back data', why: 'Published before commit.', fix: 'Publish only from committed outbox rows.' },
    { w: 'Duplicate events', why: 'Relay republished after crash.', fix: 'Idempotent consumers keyed by event id.' },
    { w: 'Postgres disk fills up', why: 'Stalled CDC replication slot retains WAL.', fix: 'Monitor slot lag; alert; drop stale slots.' },
  ],
  qa: [
    { q: 'How do you reliably publish an event after a database write?', a: '<p>Transactional outbox: insert the event into an outbox table in the same transaction as the business write. A relay (polling or CDC on the WAL / DynamoDB Streams) publishes outbox rows to the broker and marks them sent. Delivery is at-least-once, so consumers are idempotent.</p>' },
    { q: 'Outbox vs CDC?', a: '<p>Both read committed data. An explicit outbox gives a deliberate, versioned event contract; raw CDC exposes table changes and couples consumers to your schema but needs no extra writes. Often CDC is the transport for the outbox table itself (Debezium outbox router).</p>' },
    { q: 'How would you do this on DynamoDB?', a: '<p>Write the item (or the item plus an event item via TransactWriteItems) and let DynamoDB Streams trigger a Lambda that publishes to EventBridge/SNS. Streams are ordered per key and retried; the Lambda uses partial batch failures and a DLQ/on-failure destination.</p>' },
  ],
  pitch: `Writing to the database and then publishing an event is a dual write. A crash in between silently loses the event. I use a transactional outbox: the business row and the event row commit in the same transaction, and a relay or CDC publishes from the outbox, retrying until it's sent. On AWS with DynamoDB, Streams plus a Lambda relay gives that for free. Delivery is at-least-once, so consumers dedupe by event id, and I alert on outbox backlog age.`,
  related: ['saga', 'idempotency', 'eventsourcing', 'data/transactions'],
  connects: [
    { s: 'data/transactions', dir: 'in', how: 'Same ACID transaction for row + event', why: 'The core of the pattern.' },
    { s: 'aws/dynamodb', dir: 'out', how: 'DynamoDB Streams as CDC', why: 'Built-in change feed.' },
    { s: 'aws/eventbridge', dir: 'out', how: 'Relay publishes domain events', why: 'Fan-out to many consumers.' },
    { s: 'idempotency', dir: 'out', how: 'Consumers dedupe by event id', why: 'Relays can publish twice.' },
    { s: 'saga', dir: 'out', how: 'Saga steps announce results', why: 'No lost step events.' },
    { s: 'data/replication', dir: 'in', how: 'Logical replication / WAL', why: 'CDC reads the same log replicas use.' },
  ],
  viz: [
    { nodes: [['h', 'lambda', 'handler', 0, 0.8], ['d', 'r-postgres', 'DB ✓', 3, 0], ['q', 'sqs', 'queue ✗', 3, 1.6]], edges: [['h', 'd', 'data'], ['h', 'q', 'fail', 'crash']] },
    { nodes: [['t', null, 'BEGIN\n INSERT order\n INSERT outbox\nCOMMIT', 0, 0.8, { tone: 'green' }], ['r', null, 'relay', 3.2, 0.8, { tone: 'purple' }], ['e', 'eventbridge', 'bus', 5.6, 0.8]], edges: [['t', 'r', 'event'], ['r', 'e', 'event']] },
    { nodes: [['w', null, 'WAL / Streams', 0, 0.8, { tone: 'grey' }], ['c', null, 'CDC connector', 2.8, 0.8, { tone: 'purple' }], ['s', 'opensearch', 'search', 5.4, 0.8]], edges: [['w', 'c', 'data'], ['c', 's', 'data']] },
    { nodes: [['e', 'eventbridge', 'event ×2', 0, 0.8], ['i', null, 'inbox: seen id?', 3, 0.8, { tone: 'green' }]], edges: [['e', 'i', 'event']] },
    { nodes: [['o', null, 'outbox backlog age', 0, 0.8, { tone: 'amber' }], ['a', 'cloudwatch', 'alarm', 3, 0.8]], edges: [['o', 'a', 'log']] },
  ],
};
