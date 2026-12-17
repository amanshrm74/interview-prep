export default {
  ticket: 'API-904 · P2 · Partner bug report',
  brief: `A partner syncing all orders through <code>GET /orders?cursor=</code> reports <b>missing orders</b>. All the missing ones came from a bulk import, so they share the same <code>createdAt</code>. They also get an empty last page.`,
  requirements: ['Order newest first and stable: <code>createdAt desc</code>, then <code>id desc</code>', 'Walking all pages returns every row exactly once', '<code>nextCursor</code> is <code>null</code> on the last page (no empty page)', 'Cursor is opaque (not a raw timestamp); a tampered cursor throws <code>Invalid cursor</code>', 'Clamp <code>limit</code> to 1..100'],
  hints: ['The cursor must identify a position in a <b>unique</b> ordering. Which column makes it unique?', 'Compare rows with the same comparator you sort with: "comes after the cursor row".', 'Fetch <code>limit + 1</code> rows. If you got the extra one, there is a next page.'],
  explain: `Keyset pagination needs a total order: add the primary key as a tie-breaker, and put both values in the cursor. In SQL: <code>WHERE (created_at, id) &lt; ($1, $2) ORDER BY created_at DESC, id DESC LIMIT $3</code>, backed by an index on <code>(created_at DESC, id DESC)</code>. The limit+1 trick avoids a COUNT and the empty last page.`,
  followups: [
    { q: 'Why not OFFSET pagination?', a: 'OFFSET scans and discards rows (slow deep pages) and shifts when rows are inserted or deleted, which causes duplicates or skips.' },
    { q: 'What index supports this query?', a: 'A composite index matching the sort: (created_at DESC, id DESC), plus any equality filter columns first (e.g. (tenant_id, created_at, id)).' },
    { q: 'Should the cursor be signed?', a: 'Base64 is opaque, not secret. Sign it (HMAC) if it carries filters or tenant info you must not let clients change.' },
  ],
};
