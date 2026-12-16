export default {
  title: 'Partitioning & sharding',
  brain: `<b>Partitioning</b> is putting one huge filing cabinet's papers into <b>one drawer per month</b>, all in the same room. Searching December only opens December's drawer, and throwing away 2023 means removing a whole drawer instead of shredding page by page. <b>Sharding</b> is opening <b>separate offices</b> (databases) and sending each customer's files to one office by a rule. Each office is smaller and faster, but any question that spans offices means calling all of them.`,
  resume: `High-volume workflows like order history, audit logs, sterilisation cycle events and GDPR request logs grow forever. Interviewers like "the orders table has 2 billion rows, what now?". Partitioning by time plus retention policies is usually the first answer. Sharding comes in only when one primary can't handle the writes.`,
  limits: [
    ['Partitioning methods', 'RANGE (time), LIST (region/tenant), HASH (spread evenly)'],
    ['Primary keys / unique', 'Must include the partition key'],
    ['Pruning', 'At plan time and execution time — needs the partition key in the WHERE'],
    ['Sensible partition count', 'Hundreds to low thousands; too many hurts planning'],
    ['Sharding options', 'App-level routing, Citus (distributed Postgres), Aurora Limitless Database, or a different datastore (DynamoDB)'],
  ],
  concepts: [
    { h: 'Declarative partitioning', html: '<p><code>CREATE TABLE orders (...) PARTITION BY RANGE (created_at)</code>, then child tables per range. One logical table; the planner routes inserts and prunes reads.</p>' },
    { h: 'Choosing a partition key', html: '<p>The column almost every big query filters on, usually time for event/log data. Aim for partitions of manageable size (e.g. monthly).</p>' },
    { h: 'Retention by partition', html: '<p>Detach/drop old partitions instead of bulk DELETE. Archive detached partitions to S3/Parquet for analytics.</p>' },
    { h: 'Sharding key', html: '<p>High cardinality, evenly distributed, matches the main access pattern (tenant_id, customer_id). Avoid keys that create hot shards (a single mega-tenant).</p>' },
    { h: 'Cross-shard costs', html: '<p>Scatter-gather queries, no cross-shard foreign keys, distributed transactions (avoid → sagas), global unique IDs (UUIDv7/Snowflake), resharding pain (consistent hashing / many logical shards on few hosts).</p>' },
  ],
  use: [
    'Partition: huge, time-ordered tables with retention (events, logs, orders history)',
    'Partition: multi-tenant tables where queries are always per tenant (LIST/HASH)',
    'Shard: write throughput or data size beyond one primary, with a natural shard key',
  ],
  avoid: [
    'Partitioning small tables "for performance" — adds planning overhead',
    'Sharding before exhausting indexing, caching, replicas, vertical scaling',
    'Shard keys that don\'t match how data is queried',
  ],
  failures: [
    { w: 'Inserts fail on Jan 1', why: 'No partition exists for the new month.', fix: 'Pre-create partitions (pg_partman / cron) + a DEFAULT partition + alarm.' },
    { w: 'Queries got slower after partitioning', why: 'Queries don\'t include the partition key, so every partition is scanned.', fix: 'Add the key to queries, or pick a key that matches access.' },
    { w: 'Hot shard', why: 'One giant tenant/customer on one shard.', fix: 'Finer key, split big tenants, many logical shards per host.' },
    { w: 'Resharding nightmare', why: 'hash % N with N physical shards — changing N moves most keys.', fix: 'Many logical shards mapped to hosts, or consistent hashing.' },
  ],
  qa: [
    { q: 'Partitioning vs sharding?', a: '<p>Partitioning splits a table into child tables <b>inside one database</b> — transparent to the app, helps pruning, index size and retention. Sharding splits data across <b>multiple database servers</b> — scales writes and storage beyond one node, but the app or a middleware must route queries and cross-shard operations get hard.</p>' },
    { q: 'The orders table has 2 billion rows. What do you do?', a: '<p>Check access patterns: most queries hit recent data by customer or restaurant. Range-partition by created_at monthly with matching composite indexes, archive and drop partitions past retention, move analytics to a replica or lake. If write throughput is the limit, consider sharding by customer_id, or moving hot key-value paths to DynamoDB.</p>' },
    { q: 'How do you choose a shard key?', a: '<p>From the dominant access pattern so most queries hit one shard, with high cardinality and even distribution. Tenant or customer ID is common. Plan for hot keys and resharding (many logical shards), and design IDs to be globally unique.</p>' },
  ],
  pitch: `Partitioning splits one big table into child tables, usually monthly ranges, inside the same database. Queries that include the partition key scan only the relevant partitions, indexes stay small, and retention becomes "drop a partition" instead of a huge DELETE. Sharding spreads data across separate databases by a key like customer_id to scale writes beyond one primary. The cost is that cross-shard queries become scatter-gather and joins and transactions get hard. So I partition early for big time-series tables and shard only when a single primary truly isn't enough.`,
  related: ['indexing', 'replication', 'sqlvsnosql', 'migrations'],
  connects: [
    { s: 'indexing', dir: 'both', how: 'Indexes are per partition', why: 'Smaller indexes that stay in memory.' },
    { s: 'aws/s3', dir: 'out', how: 'Archive detached partitions (Parquet)', why: 'Cheap long-term storage queryable with Athena.' },
    { s: 'aws/eventbridge', dir: 'in', how: 'Scheduled job creates future partitions', why: 'Never miss next month\'s partition.' },
    { s: 'aws/dynamodb', dir: 'both', how: 'Built-in hash partitioning', why: 'DynamoDB shards automatically by partition key — same trade-offs, managed.' },
    { icon: 'aurora', name: 'Aurora Limitless / Citus', dir: 'out', how: 'Managed horizontal sharding for Postgres', why: 'Distributed tables without hand-written routing.' },
  ],
};
