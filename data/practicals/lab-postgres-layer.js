export default {
  ticket: 'Lab · local, ~2 h',
  brief: `Build a <b>production-grade data-access layer</b> in Node for an orders service on Postgres: connection pooling, transactions, migrations, safe queries and no N+1 queries. Prove it with tests against a real Postgres (Docker).`,
  choices: [{ h: 'Driver / ORM', options: ['pg + SQL', 'Prisma', 'Drizzle', 'Kysely'] }, { h: 'Migrations', options: ['node-pg-migrate', 'Prisma migrate', 'drizzle-kit', 'Flyway'] }],
  milestones: [
    { h: 'Pool configured on purpose', goal: 'One pool per process with max size, idle timeout, connection timeout and statement_timeout; a pool error handler.', hints: ['Total connections = pool max × instances; keep it under Postgres max_connections (with headroom).', '<code>pool.on("error")</code> so an idle client error doesn\'t crash the process.'], check: 'You can state your pool math: e.g. 4 pods × 10 = 40 &lt; 100.' },
    { h: 'Migrations', goal: 'orders + order_items with FKs, CHECK constraints, money as bigint, indexes on FKs; reversible migrations.', hints: ['Index every FK column.', 'For big tables: <code>CREATE INDEX CONCURRENTLY</code> (outside a transaction).'], check: 'migrate up → down → up runs cleanly.' },
    { h: 'Transactions done right', goal: '<code>createOrder</code> inserts the order and items atomically; any error rolls back; the client is always released.', hints: ['Get a client, BEGIN, try/COMMIT, catch/ROLLBACK, finally/release.', 'Write a <code>withTransaction(fn)</code> helper.'], check: 'A test that throws after inserting the order leaves 0 rows.' },
    { h: 'Concurrency', goal: '"Reserve stock" with no overselling when 50 requests buy the last 10 units.', hints: ['<code>UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock &gt;= $1 RETURNING stock</code>', 'Or SELECT … FOR UPDATE inside the transaction.'], check: 'A test firing 50 parallel purchases ends with stock = 0 and exactly 10 successes.' },
    { h: 'No N+1', goal: '"List 50 orders with their items" in at most 2 queries.', hints: ['<code>WHERE order_id = ANY($1)</code>, then group in JS; or json_agg.'], check: 'Query logging shows 2 queries.' },
    { h: 'Read the plan', goal: 'EXPLAIN ANALYZE your list query with 1M rows and make it use an index.', hints: ['Seed with <code>generate_series</code>.', 'Composite index matching WHERE + ORDER BY.'], check: 'Index Scan, and under 5 ms.' },
  ],
  files: [{ name: 'withTransaction.ts', body: `export async function withTransaction<T>(pool: Pool, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}` }],
  pitfalls: ['Using <code>pool.query</code> for BEGIN/COMMIT: each call can run on a different connection.', 'Forgetting <code>release()</code> on an error path: the pool slowly drains and every request hangs.', 'A new Pool per request.', 'Long transactions holding locks while calling external APIs.'],
  followups: [
    { q: 'Why does Lambda + Postgres need RDS Proxy?', a: 'Each concurrent Lambda opens its own connections, so bursts exhaust max_connections. A proxy pools and multiplexes them.' },
    { q: 'Isolation level for "reserve stock"?', a: 'READ COMMITTED + a conditional update is enough. SERIALIZABLE works too but needs retry on serialization failures.' },
    { q: 'How do you run migrations safely with zero downtime?', a: 'Expand → migrate → contract: add nullable columns, backfill in batches, deploy code, then add constraints and drop old columns later.' },
  ],
};
