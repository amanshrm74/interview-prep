// Indexes & query plans: descend a real-looking B-tree, watch a seq scan read every page, and see why column order matters.
const TREE = {
  k: ['Jaipur'],
  c: [
    { k: ['Chennai', 'Delhi'], c: [{ k: ['Agra→p3', 'Bhopal→p9'] }, { k: ['Chennai→p1', 'Cochin→p7'] }, { k: ['Delhi→p4', 'Gurgaon→p12'] }] },
    { k: ['Mumbai', 'Pune'], c: [{ k: ['Jaipur→p2', 'Kochi→p6'] }, { k: ['Mumbai→p8', 'Nagpur→p5'] }, { k: ['Pune→p10', 'Surat→p11'] }] },
  ],
};
const PAGES = [
  { id: 'p1', rows: ['Chennai', 'Ooty'] }, { id: 'p2', rows: ['Jaipur', 'Hisar'] }, { id: 'p3', rows: ['Agra', 'Rewa'] }, { id: 'p4', rows: ['Delhi', 'Goa'] },
  { id: 'p5', rows: ['Nagpur', 'Ajmer'] }, { id: 'p6', rows: ['Kochi', 'Indore'] }, { id: 'p7', rows: ['Cochin', 'Patna'] }, { id: 'p8', rows: ['Mumbai', 'Vapi'] },
  { id: 'p9', rows: ['Bhopal', 'Kota'] }, { id: 'p10', rows: ['Pune', 'Nasik'] }, { id: 'p11', rows: ['Surat', 'Udaipur'] }, { id: 'p12', rows: ['Gurgaon', 'Noida'] },
];
const ALL = Object.fromEntries(PAGES.map((p) => [p.id, 'scan']));
// same shape, different keys: a 3-level tree from root key, 2 inner nodes and 6 leaves
const mk = (root, inner, leaves) => ({ k: [root], c: [0, 1].map((h) => ({ k: inner[h], c: [0, 1, 2].map((j) => ({ k: leaves[h * 3 + j] })) })) });
const EMAIL = mk('meera@', [['bala@', 'divya@'], ['priya@', 'sara@']], [['aman@→p7', 'anu@→p3'], ['bala@→p9', 'chen@→p1'], ['divya@→p4', 'kiran@→p12'], ['meera@→p2', 'nisha@→p6'], ['priya@→p8', 'ravi@→p5'], ['sara@→p10', 'zoya@→p11']]);
const COVER = mk('9', [['3', '5'], ['12', '20']], [['1 PAID', '2 NEW'], ['3 PAID', '4 NEW'], ['5 PAID', '7 PAID'], ['9 NEW', '9 PAID'], ['12 NEW', '15 PAID'], ['20 PAID', '31 NEW']]);
export default {
  engine: 'btree',
  cfg: { tree: TREE, pages: PAGES, indexName: 'restaurants_city_idx' },
  card: {
    emoji: '📒',
    hook: 'A phone directory: open the middle, go left or right a few times, land on the line that tells you the page and slot.',
    facts: [
      'B-tree = sorted, balanced: <b>O(log n)</b> lookups, ranges, ORDER BY without a sort. Leaf entries point to heap rows (ctid).',
      'Composite <code>(a, b, c)</code> works for <code>a</code>, <code>a+b</code>, <code>a+b+c</code> (<b>leftmost prefix</b>). Put equality columns first, then range/sort.',
      'Read plans with <code>EXPLAIN (ANALYZE, BUFFERS)</code>: compare <b>estimated vs actual rows</b> and look for seq scans on big tables.',
    ],
    trap: '<code>WHERE lower(email) = …</code>, <code>LIKE \'%x\'</code> or a type mismatch silently skips the index. Every index also slows writes.',
  },
  scenarios: [
    {
      name: 'Index scan',
      code: `SELECT * FROM restaurants WHERE city = 'Gurgaon';

-- Index Scan using restaurants_city_idx  (cost=0.42..8.44 rows=1)
--   Index Cond: (city = 'Gurgaon')`,
      steps: [
        { text: 'The planner uses table statistics to estimate costs: index scan ≈ 8 vs sequential scan ≈ 9,000. The index wins.', line: '1-3', label: 'Index Scan', cost: 'cost ≈ 8 vs 9,000' },
        { text: '<b>Root</b>: "Gurgaon" &lt; "Jaipur", so go left. One page read.', path: ['r'], hit: { r: 0 } },
        { text: '<b>Inner page</b>: "Gurgaon" ≥ "Delhi", so take the right-most child.', path: ['r', 'r0'], hit: { r: 0, r0: 1 } },
        { text: '<b>Leaf</b>: found "Gurgaon → page 12". 3 page reads, even for 10 million rows: height grows as <b>log n</b>.', path: ['r', 'r0', 'r02'], hit: { r: 0, r0: 1, r02: 1 } },
        { text: 'Postgres fetches <b>just heap page 12</b> to get the full row. That\'s 4 pages read instead of all of them.', pages: { p12: 'hit' }, note: '+Index Scan = walk the index, then fetch only matching heap pages.' },
      ],
    },
    {
      name: 'Seq scan trap',
      code: `CREATE INDEX ON users (email);
SELECT * FROM users WHERE lower(email) = 'aman@x.com';
-- Seq Scan on users  Filter: (lower(email) = …)  Rows Removed by Filter: 4999999

CREATE INDEX ON users (lower(email));     -- ✅ expression index (or citext)`,
      cfg: { tree: EMAIL, pages: PAGES.map((p, i) => ({ id: p.id, rows: [['chen','sara','anu','divya','ravi','nisha','aman','priya','bala','sara','zoya','kiran'][i] + '@x.com'] })), indexName: 'users_lower_email_idx' },
      steps: [
        { text: 'Before the fix: there\'s an index on <code>email</code>, but the query filters on <code>lower(email)</code>, a different expression. The index <b>can\'t be used</b>.', line: '1-2', label: '!no usable index' },
        { text: '→ <b>Seq Scan</b>: every page of the table is read and filtered. Fine for 1,000 rows, a disaster for 5 million.', line: 3, label: '!Seq Scan', pages: ALL, cost: 'Rows Removed by Filter: 4,999,999' },
        { text: 'Fix: an <b>expression index</b> on <code>lower(email)</code> (or the citext type). Then confirm with <code>EXPLAIN ANALYZE</code>.', line: 5, label: '+Index Scan', pages: { p7: 'hit' }, path: ['r', 'r0', 'r00'], hit: { r: 0, r0: 0, r00: 0 }, cost: '0.04 ms' },
        { text: 'Other ways to lose the index: <code>LIKE \'%x\'</code> (leading wildcard, so use pg_trgm GIN), comparing text to a number, or a composite index used without its first column.', note: '~Rule: the WHERE expression must match the indexed expression exactly.' },
      ],
    },
    {
      name: 'Index-only scan',
      code: `CREATE INDEX ON orders (restaurant_id) INCLUDE (status);
SELECT status, count(*) FROM orders WHERE restaurant_id = 9 GROUP BY status;
-- Index Only Scan  Heap Fetches: 0`,
      cfg: { tree: COVER, pages: PAGES, indexName: 'orders_restaurant_id_include_status' },
      steps: [
        { text: 'A dashboard query only needs <code>restaurant_id</code> and <code>status</code>.', line: 2, label: 'Index Only Scan' },
        { text: 'The index <code>(restaurant_id) INCLUDE (status)</code> stores <b>both</b> columns in its leaves.', line: 1, path: ['r', 'r1', 'r10'], hit: { r: 0, r10: [0, 1] } },
        { text: 'If the <b>visibility map</b> says those pages are all-visible, Postgres answers from the index and <b>never touches the heap</b>.', line: 3, heapSkipped: true, note: '^Needs a recently vacuumed table, otherwise it still checks heap visibility ("Heap Fetches").' },
      ],
    },
    {
      name: 'Composite order',
      engine: 'table',
      code: `CREATE INDEX ON orders (restaurant_id, created_at DESC);

SELECT * FROM orders WHERE restaurant_id = 9 ORDER BY created_at DESC LIMIT 20;  -- ✅ seek + read 20
SELECT * FROM orders WHERE created_at > now() - interval '1 day';                   -- ❌ can't seek`,
      cfg: { tables: [{ id: 'ix', name: 'index (restaurant_id, created_at DESC): entries are stored sorted like this', cols: ['restaurant_id', 'created_at', '→ row'], tone: 'purple' }] },
      init: { rows: { ix: [['3', '2026-12-16 09:10', 'p4'], ['3', '2026-12-01 13:02', 'p9'], ['9', '2026-12-16 21:40', 'p2'], ['9', '2026-12-16 20:05', 'p7'], ['9', '2026-12-15 19:30', 'p1'], ['9', '2026-11-30 08:15', 'p6'], ['14', '2026-12-16 22:01', 'p3'], ['14', '2026-12-10 11:11', 'p8']].map((c, i) => ({ c, id: String(i) })) } },
      steps: [
        { text: 'A composite index is sorted by the <b>first</b> column, then by the second <i>within</i> each first value, like a phone book sorted by (city, name).', line: 1 },
        { text: '<code>restaurant_id = 9 ORDER BY created_at DESC LIMIT 20</code>: <b>seek</b> to the 9s, which are already in date order, and read the first 20. No sort step.', line: 3, rows: { ix: [['3', '2026-12-16 09:10', 'p4'], ['3', '2026-12-01 13:02', 'p9'], ['9', '2026-12-16 21:40', 'p2'], ['9', '2026-12-16 20:05', 'p7'], ['9', '2026-12-15 19:30', 'p1'], ['9', '2026-11-30 08:15', 'p6'], ['14', '2026-12-16 22:01', 'p3'], ['14', '2026-12-10 11:11', 'p8']].map((c, i) => ({ c, id: String(i), tone: c[0] === '9' ? 'green' : undefined, dim: c[0] !== '9' })) }, ttag: { ix: '+seek: one contiguous range' } },
        { text: '<code>created_at</code> alone: the recent dates are <b>scattered</b> across every restaurant, so there\'s no single range to seek. That\'s the <b>leftmost-prefix rule</b>.', line: 4, rows: { ix: [['3', '2026-12-16 09:10', 'p4'], ['3', '2026-12-01 13:02', 'p9'], ['9', '2026-12-16 21:40', 'p2'], ['9', '2026-12-16 20:05', 'p7'], ['9', '2026-12-15 19:30', 'p1'], ['9', '2026-11-30 08:15', 'p6'], ['14', '2026-12-16 22:01', 'p3'], ['14', '2026-12-10 11:11', 'p8']].map((c, i) => ({ c, id: String(i), tone: c[1].startsWith('2026-12-16') ? 'amber' : undefined, dim: !c[1].startsWith('2026-12-16') })) }, ttag: { ix: '!scattered: no single range' } },
        { text: 'Rule of thumb: <b>equality columns first, then range / ORDER BY</b>. <code>WHERE restaurant_id = ? AND status = ? ORDER BY created_at</code> → <code>(restaurant_id, status, created_at)</code>.', note: '^PG 18 can sometimes skip-scan a leading column, but don\'t design for it.' },
      ],
    },
  ],
};
