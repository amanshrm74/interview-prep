export default {
  title: 'SQL vs NoSQL modelling',
  brain: `A relational database is a <b>well-indexed library</b>: store each fact once and ask any question later with JOINs, which the planner figures out. A key-value or document store is a <b>vending machine</b>: you decide up front which buttons exist (access patterns), each press is instantly answered at any scale, but you can't ask for anything that doesn't have a button. Choosing between them comes down to <b>known access patterns vs flexible questions</b>.`,
  resume: `You've used both: <b>DynamoDB</b> on a 100K+ user platform (EPAM) and <b>PostgreSQL</b> across several projects. That puts you in a good position to answer "why DynamoDB there, Postgres here?" with real trade-offs instead of hype. Many real systems use both: Postgres for back-office and reporting, DynamoDB or Redis for hot key-based paths.`,
  scene: {
    nodes: [
      { id: 'app', icon: 'r-genericapplication', label: 'Food-delivery app', pos: [-6.4, 0] },
      { id: 'q1', text: 'report: revenue by city\nJOIN orders · items · restaurants', tone: 'blue', w: 2.1, pos: [-2.6, -2], size: 1.05 },
      { id: 'q2', text: 'GET order by id\nGET customer\'s orders\n(millions / min)', tone: 'amber', w: 1.9, pos: [-2.6, 2], size: 1.15 },
      { id: 'pg', icon: 'r-postgres', label: 'PostgreSQL (normalised)', pos: [2, -2] },
      { id: 'dd', icon: 'dynamodb', label: 'DynamoDB (single table)', pos: [2, 2] },
      { id: 'cdc', text: 'CDC / events', tone: 'purple', w: 1.2, pos: [5.4, 0], size: 0.95 },
    ],
    links: [['app', 'q1'], ['app', 'q2'], ['q1', 'pg'], ['q2', 'dd'], ['pg', 'cdc'], ['cdc', 'dd']],
    scenarios: [
      {
        name: 'Flexible questions → SQL',
        steps: [
          { text: 'Finance asks a new question every week: revenue by city, by cuisine, by hour.', flows: [{ from: 'app', to: 'q1', label: 'ad-hoc report' }] },
          { text: 'In PostgreSQL the data is <b>normalised</b>; the planner combines tables with JOINs and aggregates — <b>no redesign</b> needed for new questions (maybe a new index).', flows: [{ from: 'q1', to: 'pg', label: 'JOIN + GROUP BY' }, { from: 'pg', to: 'q1', kind: 'res', label: 'result', at: 1.3 }] },
          { text: 'Strong consistency, constraints and multi-row transactions come built in. Scaling writes beyond one primary is the hard part.', focus: ['pg'], badges: { pg: 'ACID · JOINs · constraints' } },
        ],
      },
      {
        name: 'Known patterns → NoSQL',
        steps: [
          { text: 'The customer app does the same few lookups, millions of times: get order by ID, list a customer\'s recent orders.', flows: [{ from: 'app', to: 'q2', label: 'hot path', count: 3, gap: 0.25 }] },
          { text: 'In DynamoDB those are modelled as keys: <code>PK=CUSTOMER#7, SK=ORDER#…</code> — <b>one Query, one partition</b>, single-digit ms at any scale, no connection pool.', flows: [{ from: 'q2', to: 'dd', kind: 'data', label: 'Query PK' }, { from: 'dd', to: 'q2', kind: 'res', at: 1.2 }] },
          { text: 'But "revenue by city" has no key → Scan or a new GSI/export. <b>New questions cost redesign</b>.', flows: [{ from: 'q1', to: 'dd', kind: 'fail', label: 'no key → Scan', bend: 1 }] },
        ],
      },
      {
        name: 'Polyglot',
        steps: [
          { text: 'Many systems keep <b>one source of truth</b> (often Postgres) and project read models into other stores.', focus: ['pg'] },
          { text: 'Committed changes flow out through <b>CDC or an outbox</b>…', flows: [{ from: 'pg', to: 'cdc', kind: 'event', label: 'order changed' }] },
          { text: '…into DynamoDB (hot lookups), OpenSearch (search), Redis (cache) or S3 (analytics). Each store does what it\'s best at; the cost is eventual consistency and more moving parts.', flows: [{ from: 'cdc', to: 'dd', kind: 'event', label: 'project read model' }] },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['ap', null, 'access patterns\nknown & few?', 0, 0.8, { tone: 'purple' }], ['dd', 'dynamodb', 'yes → key-value', 3.2, 0], ['pg', 'r-postgres', 'no / evolving → SQL', 3.2, 1.7]],
      edges: [['ap', 'dd', 'res', 'yes'], ['ap', 'pg', 'res', 'no']] },
    { nodes: [['o', null, 'orders', 0, 0, { tone: 'blue' }], ['i', null, 'order_items', 0, 0.8, { tone: 'blue' }], ['c', null, 'customers', 0, 1.6, { tone: 'blue' }], ['d', null, 'PK=ORDER#123\nSK=META · ITEM#1 · ITEM#2', 3.8, 0.8, { tone: 'amber' }]],
      edges: [['i', 'd', 'data', 'pre-joined'], ['o', 'd', 'data'], ['c', 'd', 'data']], groups: [[-1.1, -0.8, 1.1, 2.05, 'SQL: JOIN at read', 'blue']], notes: [[3.8, 1.85, 'NoSQL: shaped for the read', 'amber']] },
    { nodes: [['w', 'r-user', 'write', 0, 0.8], ['pg', 'r-postgres', 'primary\n(strong)', 2.6, 0], ['dd', 'dynamodb', 'GSI\n(eventual)', 2.6, 1.7]],
      edges: [['w', 'pg', 'res', 'read-after-write ✓'], ['w', 'dd', 'fail', 'may lag']] },
    { nodes: [['doc', null, 'Document', 0, 0, { tone: 'green' }], ['wc', null, 'Wide-column', 2.2, 0, { tone: 'blue' }], ['g', null, 'Graph', 4.4, 0, { tone: 'purple' }], ['s', null, 'Search', 0, 1.2, { tone: 'amber' }], ['ts', null, 'Time-series', 2.2, 1.2, { tone: 'pink' }], ['kv', null, 'Key-value', 4.4, 1.2, { tone: 'red' }]] },
    { nodes: [['pg', 'r-postgres', 'source of truth', 0, 1.2], ['c', null, 'CDC / outbox', 2.4, 1.2, { tone: 'purple' }], ['d', 'dynamodb', 'hot lookups', 4.8, 0], ['o', 'opensearch', 'search', 4.8, 1.2], ['r', 'r-redis', 'cache', 4.8, 2.4]],
      edges: [['pg', 'c', 'event'], ['c', 'd', 'event'], ['c', 'o', 'event'], ['c', 'r', 'event']] },
  ],
};
