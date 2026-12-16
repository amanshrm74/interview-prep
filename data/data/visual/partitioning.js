// Partitioning (drawers in one cabinet) vs sharding (separate offices).
const P = (m, tone) => ({ id: m, name: `orders_2026_${m}`, cols: ['id', 'created_at', 'customer'], tone });
const rows = { '10': [['9001', '2026-10-03', '7'], ['9002', '2026-10-21', '9']], '11': [['9100', '2026-11-11', '7'], ['9101', '2026-11-29', '12']], '12': [['9200', '2026-12-01', '9'], ['9201', '2026-12-15', '7']] };
const R = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.map((c) => ({ c, id: c[0] }))]));
export default {
  engine: 'table',
  cfg: { tables: [P('10', 'grey'), P('11', 'blue'), P('12', 'green')] },
  card: {
    emoji: '🗃️',
    hook: 'Partitioning = one drawer per month in the same cabinet. Sharding = separate offices, each with its own cabinet.',
    facts: [
      '<b>Partition pruning</b>: queries that include the partition key only touch matching partitions. Each partition has small, hot indexes.',
      'Retention becomes <code>DETACH</code> + <code>DROP</code> a partition: instant, no DELETE storm, no bloat. Create future partitions ahead of time (pg_partman).',
      '<b>Sharding</b> splits data across databases by a shard key. Single-key queries stay fast, but cross-shard queries, joins and transactions get hard.',
    ],
    trap: 'Queries that don\'t include the partition/shard key quietly hit every partition (or every shard).',
  },
  scenarios: [
    {
      name: 'Partition pruning',
      code: `CREATE TABLE orders (…) PARTITION BY RANGE (created_at);
CREATE TABLE orders_2026_12 PARTITION OF orders FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

SELECT * FROM orders WHERE created_at >= '2026-12-01';   -- scans 1 partition
SELECT * FROM orders WHERE customer_id = 7;              -- scans ALL partitions`,
      steps: [
        { text: 'The orders table is <b>range-partitioned by created_at</b>: one child table per month. The app still just queries <code>orders</code>.', line: '1-2', rows: R },
        { text: 'A query on December: the planner <b>prunes</b> partitions that can\'t match and scans only one.', line: 4, rows: { ...R, 12: R[12].map((r) => ({ ...r, hl: true })) }, dimT: ['10', '11'], on: ['12'], ttag: { 10: '_pruned', 11: '_pruned', 12: '+scanned' } },
        { text: 'A query <b>without the partition key</b> (by customer only) must check every partition. Always include the key in hot queries.', line: 5, rows: Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v.map((r) => ({ ...r, tone: r.c[2] === '7' ? 'amber' : undefined }))])), dimT: [], on: ['10', '11', '12'], ttag: { 10: '~scanned', 11: '~scanned', 12: '~scanned' } },
      ],
    },
    {
      name: 'Cheap retention',
      code: `-- ❌ hours of I/O, WAL, and vacuum
DELETE FROM orders WHERE created_at < '2026-11-01';

-- ✅ near-instant
ALTER TABLE orders DETACH PARTITION orders_2026_10 CONCURRENTLY;
-- archive to S3, then:
DROP TABLE orders_2026_10;`,
      steps: [
        { text: 'Retention says: keep only recent data. <code>DELETE</code> on billions of rows means hours of I/O, WAL, replica lag and vacuum.', line: 2, rows: { ...R, 10: R[10].map((r) => ({ ...r, dead: true })) }, ttag: { 10: '!DELETE row by row…' } },
        { text: 'With partitions: <code>DETACH</code> the old month (it becomes a normal table), archive it to S3, then <code>DROP</code>. Near-instant, and no bloat.', line: '5-7', rows: R, dimT: ['10'], ttag: { 10: '_detached → dropped' } },
        { text: 'A scheduled job (pg_partman or a cron Lambda) <b>creates next month\'s partition in advance</b>, so inserts never fail for lack of one.', tables: [P('11', 'blue'), P('12', 'green'), P('01', 'purple')], rows: { 11: R[11], 12: R[12], '01': [] }, dimT: [], ttag: { '01': '*created ahead' } },
      ],
    },
    {
      name: 'Sharding',
      cfg: { tables: [{ id: 'A', name: 'shard A · hash(customer) % 3 = 0', cols: ['customer', 'order', 'restaurant'], tone: 'blue' }, { id: 'B', name: 'shard B · = 1', cols: ['customer', 'order', 'restaurant'], tone: 'purple' }, { id: 'C', name: 'shard C · = 2', cols: ['customer', 'order', 'restaurant'], tone: 'pink' }] },
      init: { rows: { A: [{ c: ['9', '9200', 'r9'], id: 'a1' }, { c: ['12', '9101', 'r3'], id: 'a2' }], B: [{ c: ['7', '9001', 'r9'], id: 'b1' }, { c: ['7', '9100', 'r4'], id: 'b2' }, { c: ['7', '9201', 'r9'], id: 'b3' }], C: [{ c: ['14', '9300', 'r9'], id: 'c1' }] } },
      steps: [
        { text: 'Write volume outgrows one primary, so data is split across <b>separate databases</b> by a shard key, here <code>customer_id</code>.' },
        { text: '"Orders for customer 7": the router hashes the key and goes straight to <b>shard B</b>. One shard, fast.', rows: { A: [{ c: ['9', '9200', 'r9'], id: 'a1' }, { c: ['12', '9101', 'r3'], id: 'a2' }], B: [{ c: ['7', '9001', 'r9'], id: 'b1', hl: true }, { c: ['7', '9100', 'r4'], id: 'b2', hl: true }, { c: ['7', '9201', 'r9'], id: 'b3', hl: true }], C: [{ c: ['14', '9300', 'r9'], id: 'c1' }] }, dimT: ['A', 'C'], ttag: { B: '+1 shard' } },
        { text: '"All orders for restaurant 9" spans every shard: <b>scatter-gather</b> and merge. Cross-shard joins and transactions are hard, so pick the key from the dominant access pattern.', rows: { A: [{ c: ['9', '9200', 'r9'], id: 'a1', tone: 'amber' }, { c: ['12', '9101', 'r3'], id: 'a2' }], B: [{ c: ['7', '9001', 'r9'], id: 'b1', tone: 'amber' }, { c: ['7', '9100', 'r4'], id: 'b2' }, { c: ['7', '9201', 'r9'], id: 'b3', tone: 'amber' }], C: [{ c: ['14', '9300', 'r9'], id: 'c1', tone: 'amber' }] }, dimT: [], ttag: { A: '~scatter', B: '~scatter', C: '~scatter' }, note: '^Before sharding: indexes, read replicas, caching, partitioning, a bigger instance. Shard last.' },
      ],
    },
  ],
};
