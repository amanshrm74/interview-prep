export default {
  title: 'Sharding & consistent hashing',
  brain: `When one library gets too crowded, you open <b>several branches</b> and decide which books live where. The rule that decides is the <b>partition key</b>. A good key spreads readers evenly. A bad one, like "all books by the most famous author", sends everyone to one branch (a <b>hot shard</b>). <b>Consistent hashing</b> is a smart way to place branches on a circle, so that opening a new branch only moves the books from <b>one neighbour</b>, not from the whole city.`,
  resume: `DynamoDB partition-key design is the sharding you've done most: GSIs, hot keys, write sharding. Redis Cluster hash slots sit behind your rate limiter and caches. Expect "how would you shard orders for a food-delivery app?" and "what's a hot partition and how do you fix it?"`,
  scene: {
    nodes: [
      { id: 'app', icon: 'lambda', label: 'Order service', pos: [-6, 0], mpos: [0, -7.2] },
      { id: 'ring', text: 'hash ring\nhash(restaurantId) → slot', tone: 'purple', w: 2, pos: [-2.4, 0], size: 1.1, mpos: [0, -4.4] },
      { id: 's1', icon: 'r-postgres', label: 'Shard A', pos: [1.2, -2.8], mpos: [-2.4, -1.2] },
      { id: 's2', icon: 'r-postgres', label: 'Shard B', pos: [2.4, 0], mpos: [0, -1.2] },
      { id: 's3', icon: 'r-postgres', label: 'Shard C', pos: [1.2, 2.8], mpos: [2.4, -1.2] },
      { id: 's4', icon: 'r-postgres', label: 'New shard D', pos: [5, 2.4], mpos: [1.2, 2.2] },
      { id: 'hot', text: 'hot key:\nbig chain on sale day', tone: 'red', w: 1.8, pos: [5.2, -2], size: 0.95, mpos: [-1.6, 2.8] },
    ],
    links: [['app', 'ring'], ['ring', 's1'], ['ring', 's2'], ['ring', 's3'], ['ring', 's4', { dashed: true }], ['s1', 'hot', { dashed: true }]],
    scenarios: [
      {
        name: 'Route by key',
        steps: [
          { text: 'Orders are partitioned by <b>restaurantId</b>. The router hashes the key to a position on the ring.', flows: [{ from: 'app', to: 'ring', label: 'restaurant 881' }] },
          { text: 'The key belongs to the next shard clockwise — Shard B. All of that restaurant\'s orders live together, so its queries hit <b>one shard</b>.', flows: [{ from: 'ring', to: 's2', kind: 'data' }] },
          { text: 'Different restaurants spread across shards, so writes scale roughly linearly with shard count.', flows: [{ from: 'ring', to: 's1', kind: 'data' }, { from: 'ring', to: 's3', kind: 'data', at: 0.3 }, { from: 'ring', to: 's2', kind: 'data', at: 0.6 }] },
          { text: 'But "all orders for customer X" now needs a <b>scatter-gather</b> across every shard — or a second index (GSI / lookup table) keyed by customer.', flows: [{ from: 'app', to: 's1', kind: 'req', bend: -0.4 }, { from: 'app', to: 's2', kind: 'req' }, { from: 'app', to: 's3', kind: 'req', bend: 0.4 }] },
        ],
      },
      {
        name: 'Add a shard',
        steps: [
          { text: 'With naive <code>hash % N</code>, changing N from 3 to 4 remaps about <b>75%</b> of keys — a massive migration.', flows: [{ from: 's1', to: 's2', kind: 'fail' }, { from: 's2', to: 's3', kind: 'fail' }, { from: 's3', to: 's1', kind: 'fail', bend: 1 }] },
          { text: 'With consistent hashing, Shard D takes a position on the ring and only the keys between it and its predecessor move — about <b>1/N</b>.', flows: [{ from: 's3', to: 's4', kind: 'data', label: 'only this range' }], badges: { s4: 'new' } },
          { text: '<b>Virtual nodes</b> (many ring positions per shard) spread load evenly and let bigger machines take more ranges.', focus: ['ring'] },
        ],
      },
      {
        name: 'Hot partition',
        steps: [
          { text: 'A huge chain runs a flash sale; all its orders share one key → one shard is overwhelmed while others idle.', flows: [{ from: 'ring', to: 's1', kind: 'fail', count: 6, gap: 0.1 }], badges: { s1: '!hot' } },
          { text: 'Fixes: <b>write sharding</b> (key = restaurantId#0..9, read by querying all 10), caching hot reads, or splitting by a finer key (restaurantId + day).', flows: [{ from: 's1', to: 'hot', kind: 'event' }] },
          { text: 'DynamoDB helps with adaptive capacity and split-for-heat, but a single key is still bounded (~1,000 WCU / 3,000 RCU per partition) — design the key.', focus: ['hot'] },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['g', null, 'tenantId ✓\nhigh cardinality', 0, 0.8, { tone: 'green' }], ['b', null, 'status ✗\n4 values', 3.4, 0.8, { tone: 'red' }]] },
    { nodes: [['h', null, 'hash: even\nno range scans', 0, 0.8, { tone: 'blue' }], ['r', null, 'range: scans\nhot newest range', 3.4, 0.8, { tone: 'amber' }]] },
    { nodes: [['a', null, 'node A', 0, 0, { tone: 'blue' }], ['b', null, 'node B', 3, 0, { tone: 'blue' }], ['c', null, 'node C', 3, 1.8, { tone: 'blue' }], ['d', null, 'new D', 0, 1.8, { tone: 'green' }]], edges: [['a', 'b', 'res'], ['b', 'c', 'res'], ['c', 'd', 'data', 'moves 1/N'], ['d', 'a', 'res']] },
    { nodes: [['q', 'lambda', 'query by customer', 0, 0.8], ['g', 'r-gsi', 'GSI by customer', 3, 0.8]], edges: [['q', 'g', 'req', 'one hop']] },
    { nodes: [['o', null, 'old ranges', 0, 0.8, { tone: 'grey' }], ['c', null, 'copy + double-write', 2.6, 0.8, { tone: 'purple' }], ['n', null, 'switch routing', 5.2, 0.8, { tone: 'green' }]], edges: [['o', 'c', 'data'], ['c', 'n', 'res']], seq: true },
  ],
};
