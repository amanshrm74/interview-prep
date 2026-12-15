export default {
  title: 'Event sourcing & CQRS',
  brain: `A <b>bank statement</b> doesn't store your balance. It stores every deposit and withdrawal, and the balance is just the sum. That's <b>event sourcing</b>: the append-only list of facts is the truth, and the current state is calculated from it. <b>CQRS</b> separates the <b>cashier</b> (who accepts commands and records events) from the <b>information desk</b>, which keeps ready-made answers (read models) shaped for each question, updated from the events.`,
  resume: `Order status timelines, audit trails for surgical instrument tracking (Pivot Smartflow logs every scan and sterilization cycle), and dashboards built from event streams are all close cousins. Interviewers ask "when would you use event sourcing?" and "what is CQRS? Is it the same thing?"`,
  scene: {
    nodes: [
      { id: 'cmd', icon: 'r-mobileclient', label: 'Command: AddItem', pos: [-6.2, -1.6], mpos: [-1.6, -8] },
      { id: 'agg', text: 'Order aggregate\nvalidate rules', tone: 'amber', w: 1.6, pos: [-3, -1.6], size: 1.05, mpos: [0.8, -5] },
      { id: 'store', icon: 'dynamodb', label: 'Event store (append-only)', pos: [0.4, -1.6], mpos: [0, -2] },
      { id: 'proj', text: 'projector', tone: 'purple', w: 1.1, pos: [3, 0], size: 0.95, mpos: [0, 0.8] },
      { id: 'rm1', icon: 'r-postgres', label: 'Order details view', pos: [6, -1.8], mpos: [-2.2, 3.4] },
      { id: 'rm2', icon: 'opensearch', label: 'Search view', pos: [6, 1.8], mpos: [2.2, 3.4] },
      { id: 'q', icon: 'r-users', label: 'Queries', pos: [3, 3.2], mpos: [0, 5.6] },
    ],
    links: [['cmd', 'agg'], ['agg', 'store'], ['store', 'proj'], ['proj', 'rm1'], ['proj', 'rm2'], ['q', 'rm1'], ['q', 'rm2']],
    scenarios: [
      {
        name: 'Write side',
        steps: [
          { text: 'A command arrives. The aggregate <b>rebuilds current state</b> by replaying its events (or a snapshot + recent events).', flows: [{ from: 'cmd', to: 'agg', label: 'AddItem' }, { from: 'store', to: 'agg', kind: 'data', label: 'replay', at: 0.8 }] },
          { text: 'It checks business rules (order not yet paid) and emits a new event <code>ItemAdded</code>.', focus: ['agg'] },
          { text: 'The event is <b>appended</b> with an expected version — if another writer appended first, the write fails (optimistic concurrency).', flows: [{ from: 'agg', to: 'store', kind: 'event', label: 'append v=7' }], badges: { store: 'v7' } },
        ],
      },
      {
        name: 'Read side (CQRS)',
        steps: [
          { text: 'A projector subscribes to the event stream (e.g. DynamoDB Streams) and updates read models.', flows: [{ from: 'store', to: 'proj', kind: 'event' }] },
          { text: 'Each read model is shaped for one use: a denormalised order view in Postgres, a search index in OpenSearch.', flows: [{ from: 'proj', to: 'rm1', kind: 'data' }, { from: 'proj', to: 'rm2', kind: 'data' }] },
          { text: 'Queries hit the read models — fast and simple — but they\'re <b>eventually consistent</b> (a few hundred ms behind the event store).', flows: [{ from: 'q', to: 'rm1' }, { from: 'q', to: 'rm2' }, { from: 'rm1', to: 'q', kind: 'res', at: 1 }] },
          { text: 'Need a new report? Build a new projection and <b>replay all past events</b> into it — history is never lost.', flows: [{ from: 'store', to: 'proj', kind: 'event', count: 4, gap: 0.15 }] },
        ],
      },
    ],
  },
  limits: [
    ['Events', 'Immutable, past tense facts (OrderPlaced); never update or delete — correct with new events'],
    ['Concurrency', 'Append with expected version per stream'],
    ['Snapshots', 'Periodic state snapshots so replays stay fast'],
    ['Schema evolution', 'Version events; upcast old versions when reading'],
    ['GDPR', 'Immutable logs vs right to erasure → crypto-shredding or keep PII outside events'],
  ],
  concepts: [
    { h: 'Event sourcing', html: '<p>Persist state changes as a sequence of events; current state = fold over events. Gives a perfect audit log, temporal queries ("what did we know on Monday?") and replay.</p>' },
    { h: 'CQRS', html: '<p>Separate models for writes (commands, invariants) and reads (projections optimised per query). Can be used without event sourcing — e.g. writes to Postgres, reads from a denormalised cache or search index.</p>' },
    { h: 'Projections', html: '<p>Idempotent consumers that build read models; can be rebuilt from scratch by replaying. Track the last processed position.</p>' },
    { h: 'Costs', html: '<p>More moving parts, eventual consistency on reads, event versioning, harder ad-hoc queries, team learning curve. Use where the audit/history value is real.</p>' },
    { h: 'Good fits', html: '<p>Ledgers and payments, order lifecycles, compliance/audit-heavy domains (medical device tracking), collaborative editing, systems needing many read shapes.</p>' },
  ],
  use: [
    'Audit-critical domains: finance, healthcare tracking, compliance',
    'Many different read models from the same data',
    'Rebuilding/debugging state from history',
  ],
  avoid: [
    'Simple CRUD apps',
    'Teams/domains without real need for history',
    'Treating events as a public integration contract without versioning',
  ],
  failures: [
    { w: 'Reads don\'t show the user\'s change', why: 'Projection lag.', fix: 'Return the new state from the command, or wait for the projection version.' },
    { w: 'Replay takes hours', why: 'Long streams without snapshots.', fix: 'Snapshots; parallel projection rebuilds.' },
    { w: 'Old events can\'t be read', why: 'Breaking event schema changes.', fix: 'Versioned events + upcasters.' },
    { w: 'Lost updates', why: 'No expected-version check on append.', fix: 'Optimistic concurrency per stream.' },
  ],
  qa: [
    { q: 'What is event sourcing?', a: '<p>Storing every state change as an immutable event in an append-only log, and deriving current state by replaying them. Benefits: complete audit history, temporal queries, rebuildable read models. Costs: complexity, eventual consistency of reads, schema evolution.</p>' },
    { q: 'What is CQRS and is it the same as event sourcing?', a: '<p>CQRS separates the write model from read models. It pairs naturally with event sourcing (events feed projections) but is independent: you can do CQRS with a normal database and a search index or cache as the read side.</p>' },
    { q: 'How do you handle GDPR deletion with an immutable event log?', a: '<p>Keep personal data out of events (reference ids), or encrypt PII per user and delete the key on erasure (crypto-shredding), so events stay immutable but unreadable.</p>' },
  ],
  pitch: `Event sourcing stores facts, not current state. Every change is an immutable event in an append-only stream, and state is a fold over those events. CQRS separates the write model, which enforces rules with optimistic concurrency on the stream, from read models that projectors build for each query and can rebuild by replay. It's worth it where history matters, like payments, order lifecycles or the instrument-tracking audit trail. For plain CRUD I don't use it, because the cost is eventual consistency, event versioning and more moving parts.`,
  related: ['outbox', 'saga', 'consistency', 'aws/dynamodb'],
  connects: [
    { s: 'aws/dynamodb', dir: 'out', how: 'Event store with conditional append + Streams', why: 'Serverless event sourcing.' },
    { s: 'aws/eventbridge', dir: 'out', how: 'Publish integration events', why: 'Other services react.' },
    { s: 'outbox', dir: 'in', how: 'The event IS the write', why: 'No dual-write problem.' },
    { s: 'consistency', dir: 'out', how: 'Read models lag', why: 'Design UX for eventual consistency.' },
    { s: 'data/caching', dir: 'out', how: 'Read models are purpose-built caches', why: 'Fast queries.' },
    { icon: 'kinesis', name: 'Kinesis / Kafka', dir: 'both', how: 'Durable ordered event log', why: 'High-throughput streams and replay.' },
  ],
  viz: [
    { nodes: [['a', null, 'Deposit 100', 0, 0, { tone: 'green' }], ['b', null, 'Withdraw 30', 0, 0.9, { tone: 'red' }], ['c', null, 'Deposit 20', 0, 1.8, { tone: 'green' }], ['s', null, 'balance = 90', 3.4, 0.9, { tone: 'amber' }]], edges: [['b', 's', 'data', 'fold']] },
    { nodes: [['c', 'r-mobileclient', 'commands', 0, 0], ['w', null, 'write model', 2.6, 0, { tone: 'amber' }], ['q', 'r-users', 'queries', 0, 1.6], ['r', null, 'read models', 2.6, 1.6, { tone: 'purple' }]], edges: [['c', 'w', 'req'], ['q', 'r', 'req'], ['w', 'r', 'event', 'events', { curve: 0.3 }]] },
    { nodes: [['e', 'dynamodb', 'events', 0, 0.8], ['p', null, 'projector', 2.6, 0.8, { tone: 'purple' }], ['v', 'r-postgres', 'view (rebuildable)', 5.2, 0.8]], edges: [['e', 'p', 'event'], ['p', 'v', 'data']] },
    { nodes: [['x', null, 'complexity\neventual reads\nversioning', 0, 0.8, { tone: 'red' }], ['y', null, 'audit\nreplay\nmany views', 3.4, 0.8, { tone: 'green' }]] },
    { nodes: [['l', null, 'ledger', 0, 0, { tone: 'blue' }], ['o', null, 'order lifecycle', 2.6, 0, { tone: 'blue' }], ['m', null, 'device tracking', 1.3, 1.5, { tone: 'blue' }]] },
  ],
};
