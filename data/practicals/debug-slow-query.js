export default {
  ticket: 'INC-2260 · SEV-3 · Performance',
  brief: `The "find customer by email" lookup on login takes <b>1.8 s</b> with 6M customers, although there is an index on <code>email</code>. It became slow after a change that made email lookups case-insensitive.`,
  evidence: [
    { label: 'Query', kind: 'code', body: `SELECT id, password_hash FROM customers WHERE lower(email) = lower($1);` },
    { label: 'Indexes', kind: 'code', body: `"customers_pkey" PRIMARY KEY, btree (id)
"customers_email_idx" UNIQUE, btree (email)` },
    { label: 'EXPLAIN (ANALYZE, BUFFERS)', kind: 'log', body: `Gather  (actual time=1795.2..1801.6 rows=1 loops=1)
  Workers Planned: 2
  ->  Parallel Seq Scan on customers  (actual time=1190.4..1790.9 rows=0 loops=3)
        Filter: (lower(email) = 'ana@example.com'::text)
        Rows Removed by Filter: 2000000
        Buffers: shared hit=1204 read=88310
Planning Time: 0.2 ms
Execution Time: 1801.7 ms` },
  ],
  question: {
    q: 'Why is the index not used?',
    options: ['The table needs VACUUM', 'The index is on email, but the query filters on the expression lower(email); a plain B-tree on the column can\'t serve an expression', 'Parallel workers are misconfigured', 'Statistics are stale; run ANALYZE'],
    answer: 1,
    explain: 'An index only helps when the query predicate matches the indexed expression. lower(email) is a different expression from email, so Postgres scans all 6M rows (88k blocks read from disk).',
  },
  fix: `<ol><li><code>CREATE UNIQUE INDEX CONCURRENTLY customers_email_lower_idx ON customers (lower(email));</code>, which also enforces case-insensitive uniqueness.</li><li>Or use the <code>citext</code> type, or store emails normalised (lowercased) at write time and query the column directly.</li><li>Drop the old index if it is no longer used (check pg_stat_user_indexes).</li><li>Verify with EXPLAIN: an Index Scan, under 1 ms.</li></ol>`,
  followups: [
    { q: 'Other ways an index gets skipped?', a: 'Type mismatch (text vs int, implicit casts), leading wildcard LIKE \'%x\', low selectivity, OR across columns, functions on the column, wrong column order in a composite index.' },
    { q: 'Why CONCURRENTLY?', a: 'A normal CREATE INDEX blocks writes for the whole build; CONCURRENTLY doesn\'t (slower, can\'t run inside a transaction).' },
  ],
};
