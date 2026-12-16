const ROWS = [['509', '10:02:01'], ['508', '10:01:47'], ['507', '10:01:47'], ['506', '10:00:12'], ['505', '09:58:30'], ['504', '09:57:02']];
export default {
  engine: 'table',
  cfg: { tables: [{ id: 'o', name: 'orders ORDER BY created_at DESC, id DESC', cols: ['id', 'created_at'], tone: 'blue' }] },
  card: {
    emoji: '🔖',
    hook: 'Offset is "skip 10,000 pages, then read". A cursor is a bookmark: "continue right after this row".',
    facts: [
      'Offset cost grows with depth and results shift when rows are inserted. Cursor (keyset) cost is constant with an index.',
      'Cursor query: <code>WHERE (created_at, id) &lt; (:t, :id) ORDER BY created_at DESC, id DESC LIMIT 20</code>.',
      'Always add a <b>unique tiebreaker</b> to the sort, and return an opaque <code>nextCursor</code>.',
    ],
    trap: 'Infinite scroll with OFFSET: a new order arrives, everything shifts by one, and the user sees a duplicate.',
  },
  scenarios: [
    {
      name: 'Offset shifts',
      code: `GET /orders?offset=0&limit=3     -- page 1
GET /orders?offset=3&limit=3     -- page 2 (after a new order arrived)`,
      steps: [
        { text: 'Page 1 with <code>OFFSET 0 LIMIT 3</code> returns 509, 508, 507.', line: 1, rows: { o: ROWS.map((c, i) => ({ c, id: c[0], hl: i < 3 })) } },
        { text: 'A new order <b>510</b> arrives at the top. Every row shifts down by one.', rows: { o: [{ c: ['510', '10:03:10'], id: '510', tone: 'green', tag: '+new' }, ...ROWS.map((c) => ({ c, id: c[0] }))] } },
        { text: 'Page 2 with <code>OFFSET 3</code> now starts at 507, which the user <b>already saw</b>. Deep offsets also read and discard every skipped row.', line: 2, rows: { o: [{ c: ['510', '10:03:10'], id: '510' }, ...ROWS.map((c, i) => ({ c, id: c[0], tone: i === 2 ? 'red' : undefined, hl: i >= 2 && i < 5, tag: i === 2 ? '!duplicate' : undefined }))] } },
      ],
    },
    {
      name: 'Cursor',
      code: `-- nextCursor = base64({ createdAt: '10:01:47', id: 507 })
SELECT * FROM orders
WHERE (created_at, id) < ('10:01:47', 507)
ORDER BY created_at DESC, id DESC LIMIT 3;     -- index (created_at DESC, id DESC)`,
      steps: [
        { text: 'Page 1 returns 509, 508, 507 plus a <code>nextCursor</code>: the sort keys of the last row.', line: 1, rows: { o: ROWS.map((c, i) => ({ c, id: c[0], hl: i < 3, tag: i === 2 ? '^cursor' : undefined })) } },
        { text: 'Order 510 arrives at the top. It doesn\'t matter: the cursor points at a row, not a position.', rows: { o: [{ c: ['510', '10:03:10'], id: '510', tone: 'green', tag: '+new' }, ...ROWS.map((c, i) => ({ c, id: c[0], tag: i === 2 ? '^cursor' : undefined }))] } },
        { text: 'Page 2 continues <b>right after 507</b>: 506, 505, 504. The index seeks straight there, so page 500 is as fast as page 1.', line: '2-5', rows: { o: [{ c: ['510', '10:03:10'], id: '510' }, ...ROWS.map((c, i) => ({ c, id: c[0], hl: i >= 3, tone: i >= 3 ? 'green' : undefined }))] }, note: '+Stable and constant-time. Note 508 and 507 tie on time: the id tiebreaker keeps the order total.' },
      ],
    },
  ],
};
