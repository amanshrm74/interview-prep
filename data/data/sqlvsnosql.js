export default {
  title: 'SQL vs NoSQL modelling',
  brain: `A relational database is a <b>well-indexed library</b>: store each fact once and ask any question later with JOINs, which the planner figures out. A key-value or document store is a <b>vending machine</b>: you decide up front which buttons exist (access patterns), each press is instantly answered at any scale, but you can't ask for anything that doesn't have a button. Choosing between them comes down to <b>known access patterns vs flexible questions</b>.`,
  resume: `You've used both: <b>DynamoDB</b> on a 100K+ user platform (EPAM) and <b>PostgreSQL</b> across several projects. That puts you in a good position to answer "why DynamoDB there, Postgres here?" with real trade-offs instead of hype. Many real systems use both: Postgres for back-office and reporting, DynamoDB or Redis for hot key-based paths.`,
  limits: [
    ['Relational strengths', 'Joins, ad-hoc queries, constraints, multi-row ACID, mature tooling'],
    ['Relational limits', 'Writes scale vertically (one primary) until you shard; connection-heavy'],
    ['Key-value/doc strengths', 'Predictable latency at huge scale, horizontal partitioning built in, serverless-friendly'],
    ['Key-value/doc limits', 'Access patterns fixed up front, no joins, limited ad-hoc queries, item size limits (DynamoDB 400 KB)'],
    ['CAP / PACELC', 'Under partition choose consistency or availability; otherwise trade latency vs consistency'],
  ],
  concepts: [
    { h: 'Start from access patterns', html: '<p>List the reads and writes with their frequency and latency needs. If they\'re few, known and massive → key-value. If they\'re many, evolving and relational → SQL.</p>' },
    { h: 'Same order, two models', html: '<p><b>SQL</b>: orders, order_items, customers tables + JOIN. <b>DynamoDB</b>: item collection under <code>PK=ORDER#123</code> with SK=META, ITEM#1, ITEM#2 — pre-joined for the read.</p>' },
    { h: 'Consistency', html: '<p>Postgres: strong consistency on the primary. DynamoDB: eventually consistent by default (strong reads optional on base table, never on GSIs). Design UX accordingly.</p>' },
    { h: 'Other NoSQL families', html: '<ul><li>Document (MongoDB, DocumentDB)</li><li>Wide-column (Cassandra, Keyspaces)</li><li>Graph (Neptune)</li><li>Search (OpenSearch)</li><li>Time-series (Timestream)</li><li>In-memory (Redis)</li></ul>' },
    { h: 'Polyglot persistence', html: '<p>One source of truth + derived stores fed by CDC/events. Each derived store is rebuildable from the source.</p>' },
  ],
  use: [
    'SQL: transactional business data, reporting, evolving requirements, strong integrity',
    'DynamoDB: high-scale key-based access, serverless backends, predictable latency',
    'Both: Postgres as truth, DynamoDB/Redis/OpenSearch as purpose-built read models',
  ],
  avoid: [
    'Picking NoSQL "for scale" before knowing access patterns',
    'Forcing analytics or ad-hoc search onto DynamoDB',
    'Hand-rolling joins across many NoSQL calls on every request',
  ],
  failures: [
    { w: 'Endless Scans in DynamoDB', why: 'Data modelled relationally; new questions have no key.', fix: 'Model access patterns, add GSIs, export to S3/Athena for analytics.' },
    { w: 'Postgres write bottleneck', why: 'Huge write volume on one primary.', fix: 'Batching, partitioning, moving hot key-value paths to DynamoDB, sharding.' },
    { w: 'Inconsistent read models', why: 'Dual writes to two stores without a transaction.', fix: 'Outbox/CDC from the source of truth; idempotent projections.' },
  ],
  qa: [
    { q: 'How do you choose between PostgreSQL and DynamoDB?', a: '<p>I start from access patterns and requirements. Relational data with integrity rules, multi-row transactions and evolving/ad-hoc queries → PostgreSQL. A few well-known key-based access patterns at very high scale, serverless, predictable latency → DynamoDB. Often both: Postgres as system of record, DynamoDB for hot lookups fed by CDC.</p>' },
    { q: 'Model "customer\'s recent orders with items" in both.', a: '<p><b>SQL</b>: orders(customer_id, created_at) index + JOIN order_items + dishes, LIMIT 20. <b>DynamoDB</b>: PK=CUSTOMER#7, SK=ORDER#&lt;ts&gt; for the list; order details under PK=ORDER#id with SK=ITEM#n, or denormalised item summary in the order item. One Query per screen, data duplicated deliberately.</p>' },
    { q: 'Explain CAP briefly.', a: '<p>During a network partition a distributed system must choose between consistency (reject/delay some requests) and availability (answer, possibly stale). PACELC adds: even without partitions you trade latency against consistency. Postgres primary favours consistency; DynamoDB defaults favour availability/latency with optional strong reads.</p>' },
  ],
  pitch: `I choose the datastore from the access patterns. PostgreSQL wins when data is relational, integrity and multi-row transactions matter, and the questions keep changing, because JOINs and a planner make new queries cheap. DynamoDB wins when there are a few known key-based access patterns at very high scale with predictable latency and no connection management. The cost there is that new questions need new keys or indexes. In practice I often combine them: Postgres as the source of truth, with DynamoDB, Redis or OpenSearch read models fed by CDC or an outbox.`,
  related: ['schema', 'aws/dynamodb', 'partitioning', 'caching'],
  connects: [
    { s: 'postgres', dir: 'both', how: 'System of record', why: 'Relational truth and reporting.' },
    { s: 'aws/dynamodb', dir: 'both', how: 'Key-value read models / hot paths', why: 'Scale and latency for known patterns.' },
    { s: 'redis', dir: 'out', how: 'Cache / ephemeral state', why: 'Sub-millisecond reads of hot data.' },
    { icon: 'opensearch', name: 'OpenSearch', dir: 'out', how: 'CDC-fed search index', why: 'Full-text, fuzzy search and facets.' },
    { s: 'aws/s3', dir: 'out', how: 'Exports / data lake', why: 'Analytics without loading OLTP stores.' },
    { s: 'aws/eventbridge', dir: 'out', how: 'Outbox / CDC events', why: 'Keep derived stores in sync.' },
  ],
};
