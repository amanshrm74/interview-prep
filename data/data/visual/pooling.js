// Connection pooling as timelines: each lane is a real Postgres connection (a whole process). Who holds it, and for how long?
const conns = (n) => Array.from({ length: n }, (_, i) => ({ id: `c${i + 1}`, label: `pg conn ${i + 1}`, tone: 'blue' }));
const idle = (lane, from, to) => ({ lane, from, to, t: 'idle', tone: 'grey', dash: true });
export default {
  engine: 'lanes',
  card: {
    emoji: '🛎️',
    hook: 'Each Postgres connection is a dedicated clerk (a process) at a desk. A pooler is a receptionist who lends a few clerks to many visitors.',
    facts: [
      'Connections are expensive (process + memory) and capped by <code>max_connections</code>. Most app connections sit <b>idle</b>.',
      '<b>Transaction pooling</b> (RDS Proxy, PgBouncer) lends a real connection only for one transaction, so many clients share a few connections.',
      'Total = <b>instances × pool size</b> (30 pods × 10 = 300). Size pools from what the DB can handle. In Lambda: create the pool outside the handler, max 1–2, behind RDS Proxy.',
    ],
    trap: 'Session state (<code>SET</code>, temp tables, advisory locks, LISTEN) <b>pins</b> a client to one connection and silently breaks multiplexing.',
  },
  scenarios: [
    {
      name: 'Without a pooler',
      cfg: { max: 10, unit: 's', tick: 2, lanes: [...conns(5), { id: 'new', label: 'new Lambda env', tone: 'red' }] },
      steps: [
        { text: 'A lunch-time spike: Lambda scales to hundreds of environments, and each opens <b>its own direct connection</b> to Postgres.', bars: [1, 2, 3, 4, 5].map((i) => ({ lane: `c${i}`, from: i * 0.3, to: i * 0.3 + 0.4, t: `λ${i}` })) },
        { text: 'Each connection is a backend <b>process</b> with its own memory. It\'s busy for a few ms per invocation, then <b>idle</b>, but it still holds its slot.', '+bars': [1, 2, 3, 4, 5].flatMap((i) => [idle(`c${i}`, i * 0.3 + 0.4, 10), { lane: `c${i}`, from: 4 + i * 0.5, to: 4.3 + i * 0.5, t: '', id: `b${i}` }]) },
        { text: 'Slots run out at <code>max_connections</code>. New environments fail with <b>FATAL: sorry, too many clients already</b>, even though the database is mostly idle.', '+bars': [{ lane: 'new', from: 6, to: 10, t: 'FATAL: too many clients', tone: 'red' }], total: '!errors with CPU at 20%' },
      ],
    },
    {
      name: 'With RDS Proxy',
      cfg: { max: 10, unit: 's', tick: 2, lanes: [{ id: 'cl', label: '500 clients → proxy', tone: 'grey' }, ...conns(2)] },
      steps: [
        { text: 'All functions connect to <b>RDS Proxy</b> instead. Client connections to the proxy are cheap.', bars: [{ lane: 'cl', from: 0, to: 10, t: '500 cheap client connections', tone: 'grey' }] },
        { text: 'The proxy keeps a <b>small pool</b> of real connections and lends one to a client <b>only for the duration of a transaction</b> (multiplexing).', '+bars': [['c1', 0.2, 0.9, 'λ1'], ['c2', 0.4, 1.0, 'λ7'], ['c1', 1.0, 1.6, 'λ3'], ['c2', 1.2, 1.9, 'λ12'], ['c1', 1.8, 2.3, 'λ5'], ['c2', 2.1, 2.9, 'λ40'], ['c1', 2.5, 3.2, 'λ2'], ['c2', 3.1, 3.6, 'λ9'], ['c1', 3.4, 4.0, 'λ77'], ['c2', 3.9, 4.6, 'λ3']].map(([lane, from, to, t]) => ({ lane, from, to, t, tone: 'green' })), total: '+500 clients on 2 connections' },
        { text: 'Bonus: during a failover, the proxy keeps client connections open and reconnects to the new primary, so the app sees fewer errors. It can also use IAM auth and Secrets Manager.', marks: [{ at: 6, t: '~failover', tone: 'amber' }], '+bars': [['c1', 6.8, 7.4, 'λ8'], ['c2', 7.0, 7.7, 'λ15']].map(([lane, from, to, t]) => ({ lane, from, to, t, tone: 'green' })) },
      ],
    },
    {
      name: 'Pinning trap',
      cfg: { max: 10, unit: 's', tick: 2, lanes: [{ id: 'cl', label: 'clients → proxy', tone: 'grey' }, ...conns(2)] },
      code: `await client.query("SET search_path = tenant_42");   // ❌ session state → pinned
await client.query("SET LOCAL search_path = tenant_42"); // ✅ transaction-scoped
// also pin: temp tables, session advisory locks, LISTEN, (older poolers) named prepared statements`,
      steps: [
        { text: 'Transaction pooling only works if a client doesn\'t rely on <b>session state</b> between transactions.', bars: [{ lane: 'cl', from: 0, to: 10, t: 'many clients', tone: 'grey' }, { lane: 'c1', from: 0.2, to: 0.8, t: 'λ1', tone: 'green' }, { lane: 'c2', from: 0.3, to: 0.9, t: 'λ2', tone: 'green' }] },
        { text: 'λ3 runs a session-level <code>SET</code>. The proxy must <b>pin</b> λ3 to that connection until it disconnects.', line: 1, '+bars': [{ lane: 'c1', from: 1, to: 10, t: 'PINNED to λ3 (mostly idle)', tone: 'red' }] },
        { text: 'Pinned connections can\'t be shared, so everyone else squeezes into the rest. Add one more pinned client and multiplexing collapses.', '+bars': [['c2', 1.1, 1.8, 'λ4'], ['c2', 1.8, 2.6, 'λ5'], ['c2', 2.6, 3.5, 'λ6'], ['c2', 3.5, 4.4, 'λ7']].map(([lane, from, to, t]) => ({ lane, from, to, t, tone: 'amber' })), '+marks': [], total: '!queueing behind 1 connection' },
        { text: 'Fix: use transaction-scoped settings (<code>SET LOCAL</code>), avoid session features, and watch the proxy\'s pinning metrics.', line: 2, bars: [{ lane: 'cl', from: 0, to: 10, t: 'many clients', tone: 'grey' }, ...[['c1', 0.2, 0.8, 'λ1'], ['c2', 0.3, 0.9, 'λ2'], ['c1', 1, 1.6, 'λ3'], ['c2', 1.1, 1.8, 'λ4'], ['c1', 1.7, 2.4, 'λ5'], ['c2', 1.9, 2.6, 'λ6'], ['c1', 2.5, 3.1, 'λ7']].map(([lane, from, to, t]) => ({ lane, from, to, t, tone: 'green' }))], total: '+shared again', note: '^Long-lived services: pg.Pool per instance; pods × max ≤ what the DB can take.' },
      ],
    },
  ],
};
