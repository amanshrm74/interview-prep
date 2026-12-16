// Replication as sequence diagrams: one writer, copies that lag, and a twin that takes over.
const A = [{ id: 'app', label: 'App', tone: 'amber' }, { id: 'p', label: 'Primary (writer)', tone: 'blue' }, { id: 'r1', label: 'Replica 1', tone: 'green' }, { id: 'r2', label: 'Replica 2', tone: 'green' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '👨‍🍳',
    hook: 'One head chef takes all orders (writes); apprentices copy the chef\'s notebook (WAL) and answer menu questions (reads), a few seconds behind.',
    facts: [
      '<b>Read replicas</b> scale reads only. They are <b>async</b>, so there\'s replica lag. Writes still go to one primary.',
      '<b>Multi-AZ standby</b> is synchronous and for <b>failover</b>, not reads. Failover = promote + DNS flip (about 1–2 min for RDS, faster for Aurora).',
      'Aurora: compute separated from a shared storage volume with <b>6 copies across 3 AZs</b>. Replicas read the same storage, so lag is usually milliseconds.',
    ],
    trap: 'Read-your-own-writes: the user saves, the page reloads from a lagging replica, and the change "disappears".',
  },
  scenarios: [
    {
      name: 'Read scaling',
      steps: [
        { text: 'Writes go to the <b>writer endpoint</b>, which is the primary.', msgs: [['app', 'p', 'INSERT order'], ['p', 'app', 'COMMIT ok', 'res']] },
        { text: 'The primary streams its <b>WAL</b> to the replicas, which replay it asynchronously.', '+msgs': [['p', 'r1', 'WAL stream', 'data'], ['p', 'r2', 'WAL stream', 'data']] },
        { text: 'Read-heavy endpoints (menus, history, dashboards) use the <b>reader endpoint</b>, which load-balances across replicas.', '+msgs': [['app', 'r1', 'SELECT menu'], ['r1', 'app', 'rows', 'res'], ['app', 'r2', 'SELECT history'], ['r2', 'app', 'rows', 'res']] },
        { text: 'Replicas scale <b>reads only</b>. Write throughput is still a single primary: scale it with a bigger instance, batching, partitioning or sharding.', badges: { p: '~all writes here' } },
      ],
    },
    {
      name: 'Replica lag',
      steps: [
        { text: 'A user updates their delivery address. The write goes to the primary and commits.', msgs: [['app', 'p', 'UPDATE address'], ['p', 'app', 'COMMIT ok', 'res']] },
        { text: 'The page reloads and reads from a replica that <b>hasn\'t replayed that WAL yet</b>.', '+msgs': [['app', 'r1', 'SELECT profile'], ['r1', 'app', 'old address!', 'fail'], ['p', 'r1', 'WAL … (300 ms late)', 'data']], badges: { r1: '!lag 300 ms' } },
        { text: 'Fixes: read your own writes from the primary for a short window (or per session), route critical reads to the writer, or wait for a minimum LSN. Monitor <b>ReplicaLag</b>.', '+msgs': [['—', 'fixed'], ['app', 'p', 'SELECT profile (just wrote → primary)'], ['p', 'app', 'new address ✓', 'res']], badges: { r1: '~lagging' } },
      ],
    },
    {
      name: 'Failover',
      cfg: { actors: [{ id: 'app', label: 'App', tone: 'amber' }, { id: 'dns', label: 'Writer endpoint (DNS)', tone: 'grey' }, { id: 'p', label: 'Primary · AZ-a', tone: 'blue' }, { id: 'sb', label: 'Standby · AZ-b', tone: 'purple' }] },
      steps: [
        { text: 'Multi-AZ keeps a <b>synchronous standby</b> in another AZ: a commit is acknowledged only after the standby has it, so failover loses no data.', msgs: [['app', 'dns', 'INSERT'], ['dns', 'p', 'INSERT'], ['p', 'sb', 'sync WAL', 'data'], ['sb', 'p', 'ack', 'res'], ['p', 'app', 'COMMIT ok', 'res']] },
        { text: 'AZ-a fails, and the primary is gone. In-flight connections break.', '+msgs': [['—', 'AZ-a outage'], ['app', 'p', 'query', 'fail']], down: ['p'], badges: { p: '!down' } },
        { text: 'RDS <b>promotes the standby</b> and flips the endpoint\'s DNS to it (about 1–2 minutes for Multi-AZ instances; Aurora is usually faster).', '+msgs': [['sb', 'sb', 'promote to primary', 'event'], ['dns', 'sb', 'DNS → AZ-b', 'event']], badges: { p: '!down', sb: '+new primary' } },
        { text: 'Apps must <b>reconnect and retry</b>: short DNS caching, backoff on connection errors, idempotent writes. RDS Proxy holds client connections during the switch.', '+msgs': [['app', 'dns', 'reconnect + retry'], ['dns', 'sb', 'INSERT'], ['sb', 'app', 'COMMIT ok', 'res']] },
      ],
    },
  ],
};
