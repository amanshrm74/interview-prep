export default {
  ticket: 'INC-2240 · SEV-1 · Sale day',
  brief: `At 10:00 the flash sale started. Within 2 minutes the checkout API (API Gateway → Lambda → RDS Postgres) returned <b>500s for 30% of requests</b>. Lambda duration is fine for the successful calls.`,
  evidence: [
    { label: 'Lambda concurrent executions', kind: 'metric', unit: '', series: [40, 42, 45, 380, 820, 950, 990, 1000, 1000, 1000] },
    { label: 'RDS DatabaseConnections (max_connections = 410)', kind: 'metric', unit: '', series: [80, 82, 85, 405, 410, 410, 410, 410, 410, 410] },
    { label: 'Lambda logs', kind: 'log', body: `ERROR error: sorry, too many clients already
    at Parser.parseErrorMessage (pg-protocol/dist/parser.js:287)
ERROR error: remaining connection slots are reserved for non-replication superuser connections
INFO  checkout ok order=o_99812 duration=180ms` },
    { label: 'db.ts', kind: 'code', body: `import { Pool } from 'pg';
export const handler = async (event) => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
  const client = await pool.connect();
  try { /* ... checkout queries ... */ }
  finally { client.release(); }   // pool never ended
};` },
  ],
  question: {
    q: 'What is the root cause?',
    options: ['The RDS instance is too small (CPU)', 'Each concurrent Lambda (and each invocation!) opens its own pool; 1,000 concurrent environments exhaust Postgres max_connections, and pools created per invocation leak connections', 'API Gateway throttling', 'A slow checkout query'],
    answer: 1,
    explain: 'Connections hit the 410 ceiling exactly when concurrency rose, and errors are "too many clients". The Pool is created inside the handler, so every invocation creates a new pool that is never closed (leaked until the environment dies), and each of the 1,000 environments wants connections.',
  },
  fix: `<ol><li>Create the pool OUTSIDE the handler with <code>max: 1–2</code> (one request per environment at a time).</li><li>Put <b>RDS Proxy</b> in front of Postgres to pool and multiplex connections across environments.</li><li>Cap Lambda <b>reserved concurrency</b> to what the database can serve; use SQS to buffer non-interactive work.</li><li>Alarm on DatabaseConnections &gt; 80% of max; load-test before sales.</li></ol>`,
  followups: [
    { q: 'Why is Lambda + relational DB a classic problem?', a: 'Scaling is per-request concurrency with no shared process, so connections scale with concurrency. Databases scale connections poorly (memory per connection).' },
    { q: 'Alternatives to RDS Proxy?', a: 'Aurora Data API (HTTP), DynamoDB for the hot path, or containers (ECS) with a proper shared pool.' },
  ],
};
