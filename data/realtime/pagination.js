export default {
  title: 'Pagination, filtering & sorting',
  brain: `<b>Offset pagination</b> is "skip the first 10,000 pages, then read 20": the database still walks past all 10,000. <b>Cursor pagination</b> is a <b>bookmark</b>: "continue right after the order created at 10:02:01 with id 509". The database jumps straight to the bookmark using an index, so page 500 is as fast as page 1, and new rows arriving at the top don't shift what you see.`,
  resume: `Dashboards at EPAM and Pivot Smartflow list orders, trays and incidents. "This list got slow at page 200" and "users see duplicates while scrolling" are classic questions, and keyset pagination with a matching composite index is the answer.`,
  limits: [
    ['Offset cost', 'O(offset + limit): OFFSET 100000 reads and discards 100k rows'],
    ['Cursor cost', 'O(limit) with an index on the sort columns'],
    ['Typical page size', '20–100, with a server-enforced max'],
    ['Stable sort', 'Always add a unique tiebreaker: <code>ORDER BY created_at DESC, id DESC</code>'],
  ],
  concepts: [
    { h: 'Offset / limit', html: '<p><code>?page=5&size=20</code>. Simple, allows jumping to page N and showing totals. Slow for deep pages and unstable when rows are inserted or deleted while paging.</p>' },
    { h: 'Cursor (keyset)', html: '<p><code>WHERE (created_at, id) &lt; ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20</code>. Return an opaque <code>nextCursor</code> (base64 of the last row\'s sort keys). Fast and stable; no "jump to page 37".</p>' },
    { h: 'Filtering & sorting', html: '<p>Whitelist filterable/sortable fields; validate operators; map to indexed columns. Composite index = equality filters first, then the sort columns.</p>' },
    { h: 'Totals', html: '<p><code>count(*)</code> on big filtered sets is expensive. Return <code>hasMore</code>, an estimate, or a capped count ("10,000+").</p>' },
  ],
  use: ['Cursor for infinite scroll, feeds, APIs consumed by sync jobs', 'Offset for small admin tables that need page numbers', 'DynamoDB: LastEvaluatedKey is a cursor'],
  avoid: ['Deep OFFSET on large tables', 'Sorting by non-unique columns without a tiebreaker', 'Letting clients sort/filter on any column'],
  failures: [
    { w: 'Deep pages time out', why: 'OFFSET 200000 scans and throws away 200k rows.', fix: 'Keyset pagination with a composite index on the sort keys.' },
    { w: 'Duplicates / missing rows while scrolling', why: 'New rows shift offsets between requests, or ties in the sort column reorder.', fix: 'Cursor pagination plus a unique tiebreaker (id).' },
    { w: 'Slow list endpoint', why: 'Filter + sort columns not indexed together, or count(*) on every request.', fix: 'Index (filter, sort, id); drop exact totals or cache them.' },
  ],
  qa: [
    { q: 'Offset vs cursor pagination?', a: '<p>Offset is simple and supports page numbers, but cost grows with depth and results shift when data changes. Cursor (keyset) uses the last row\'s sort keys as a bookmark: constant cost with an index and stable results, but no random page access. I default to cursors for APIs and feeds.</p>' },
    { q: 'How do you encode a cursor?', a: '<p>Opaque base64 of the sort keys of the last item (e.g. <code>{createdAt, id}</code>), optionally signed so clients can\'t tamper. The server decodes it into a <code>WHERE (created_at, id) &lt; (…)</code> condition. Clients just pass <code>nextCursor</code> back.</p>' },
    { q: 'Why add id to ORDER BY?', a: '<p>Sort columns like <code>created_at</code> can tie. Without a unique tiebreaker the order between equal rows is undefined, so rows can repeat or vanish across pages. <code>ORDER BY created_at DESC, id DESC</code> makes it total.</p>' },
  ],
  pitch: `For large or changing lists I use cursor pagination: the cursor encodes the last row's sort keys, the query uses a row comparison with ORDER BY created_at and id, and a composite index makes every page constant cost and stable. Offset pagination is fine for small admin tables with page numbers. I whitelist filters and sorts that match indexes, cap page size, and avoid exact counts on big sets.`,
  related: ['rest', 'data/indexing'],
  connects: [
    { s: 'data/indexing', dir: 'out', how: 'Composite index (filters, sort, id)', why: 'Keyset pagination is only fast with a matching index.' },
    { s: 'aws/dynamodb', dir: 'out', how: 'LastEvaluatedKey', why: 'DynamoDB paginates with cursors natively.' },
  ],
};
