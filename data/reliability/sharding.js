export default {
  title: 'Sharding & consistent hashing',
  brain: `When one library gets too crowded, you open <b>several branches</b> and decide which books live where. The rule that decides is the <b>partition key</b>. A good key spreads readers evenly. A bad one, like "all books by the most famous author", sends everyone to one branch (a <b>hot shard</b>). <b>Consistent hashing</b> is a smart way to place branches on a circle, so that opening a new branch only moves the books from <b>one neighbour</b>, not from the whole city.`,
  limits: [
    ['hash % N', 'Adding a node remaps most keys'],
    ['Consistent hashing', 'Adding/removing a node moves ~1/N of keys; use virtual nodes'],
    ['DynamoDB partition', '~1,000 WCU and 3,000 RCU per partition; adaptive capacity redistributes'],
    ['Redis Cluster', '16,384 hash slots; multi-key ops need the same slot ({hashtag})'],
    ['Postgres', 'Native partitioning is single-node; sharding via Citus or app-level routing'],
  ],
  concepts: [
    { h: 'Partition key choice', html: '<p>High cardinality, even access, and matches your main access pattern so most queries hit one shard. Tenant id, user id, restaurant id are common choices.</p>' },
    { h: 'Hash vs range', html: '<p>Hash partitioning spreads load but kills range scans; range partitioning (by time, alphabet) supports scans but creates hot tails (all new writes to the latest range).</p>' },
    { h: 'Consistent hashing', html: '<p>Keys and nodes on a ring; a key belongs to the next node clockwise. Membership changes move only neighbouring ranges. Used by DynamoDB, Cassandra, many caches.</p>' },
    { h: 'Cross-shard queries', html: '<p>Scatter-gather, secondary indexes (GSI), or denormalised copies keyed differently. Cross-shard transactions need sagas.</p>' },
    { h: 'Rebalancing', html: '<p>Move ranges online: double-write or copy-then-switch, with routing metadata versioned. Managed stores do this automatically.</p>' },
  ],
  use: [
    'Write throughput or data size beyond one node',
    'Multi-tenant SaaS with natural tenant boundaries',
    'Caches and rate-limit stores at scale',
  ],
  avoid: [
    'Sharding before exhausting vertical scaling, replicas, caching',
    'Low-cardinality or skewed keys (status, country)',
    'Designs needing frequent cross-shard transactions',
  ],
  failures: [
    { w: 'One shard at 100%, others idle', why: 'Hot key / skewed distribution.', fix: 'Write sharding, finer keys, caching.' },
    { w: 'Huge migration when scaling out', why: 'hash % N.', fix: 'Consistent hashing / fixed many-slot scheme.' },
    { w: 'Slow "list by X" queries', why: 'Scatter-gather across all shards.', fix: 'Secondary index keyed by X.' },
    { w: 'CROSSSLOT errors in Redis', why: 'Multi-key op across slots.', fix: 'Hash tags {user42}.' },
  ],
  qa: [
    { q: 'How would you shard an orders table?', a: '<p>By the key of the dominant access pattern — e.g. customerId for "my orders" or restaurantId for restaurant dashboards — hashed for even spread; secondary index for the other access path; avoid hot keys with write sharding for very large tenants; time-based archival for old orders.</p>' },
    { q: 'Explain consistent hashing.', a: '<p>Hash both nodes and keys onto a ring; each key is stored on the first node clockwise. Adding or removing a node only moves keys in the adjacent range (~1/N), unlike modulo hashing. Virtual nodes give each physical node many positions for even distribution.</p>' },
    { q: 'What is a hot partition and how do you fix it?', a: '<p>A partition receiving disproportionate traffic because many requests share a key. Fix with better keys (higher cardinality, composite), write sharding with random suffixes, caching hot reads, or isolating the heavy tenant.</p>' },
  ],
  pitch: `Sharding splits data across nodes by a partition key, so the key design is everything. It needs high cardinality and even access, and it should match the main query so most requests hit one shard. Other access paths get a secondary index rather than scatter-gather. I use consistent hashing with virtual nodes, so adding a shard moves about one Nth of the keys instead of nearly all of them. I watch for hot keys, like one giant tenant on sale day, and handle them with write sharding or caching. In practice, that's the DynamoDB partition-key work I've done.`,
  related: ['consistency', 'ratelimit', 'data/partitioning', 'aws/dynamodb'],
  connects: [
    { s: 'aws/dynamodb', dir: 'in', how: 'Partition key → internal partitions', why: 'Managed sharding with adaptive capacity.' },
    { s: 'data/partitioning', dir: 'in', how: 'Postgres declarative partitioning', why: 'Single-node partitioning first.' },
    { s: 'data/redis', dir: 'out', how: 'Redis Cluster hash slots', why: 'Scale caches and limiters.' },
    { s: 'saga', dir: 'out', how: 'Cross-shard workflows', why: 'No cheap cross-shard transactions.' },
    { s: 'locks', dir: 'out', how: 'One owner per partition', why: 'Partition instead of lock.' },
    { icon: 'kinesis', name: 'Kinesis / Kafka', dir: 'out', how: 'Partitioned streams by key', why: 'Ordering per key, parallelism across keys.' },
  ],
};
