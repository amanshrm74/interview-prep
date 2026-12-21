export default {
  title: 'Event sourcing & CQRS',
  brain: `A <b>bank statement</b> doesn't store your balance. It stores every deposit and withdrawal, and the balance is just the sum. That's <b>event sourcing</b>: the append-only list of facts is the truth, and the current state is calculated from it. <b>CQRS</b> separates the <b>cashier</b> (who accepts commands and records events) from the <b>information desk</b>, which keeps ready-made answers (read models) shaped for each question, updated from the events.`,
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
};
