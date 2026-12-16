// Consistency: replicas that lag, partitions that force a choice, quorums that overlap.
export default {
  engine: 'seq',
  card: {
    emoji: '🏪',
    hook: 'Three shop branches share one stock list. When the phone line is cut, each branch must choose: stop selling (consistency) or keep selling and reconcile later (availability).',
    facts: [
      '<b>Strong</b>: every read sees the latest write. <b>Eventual</b>: replicas converge later. Useful middle: <b>read-your-writes</b>, monotonic reads.',
      '<b>CAP</b>: during a partition, choose C or A. <b>PACELC</b>: else (no partition), choose latency or consistency.',
      '<b>Quorums</b>: with N replicas, W + R > N means every read overlaps the latest write (e.g. N=3, W=2, R=2).',
    ],
    trap: 'Saying "we chose AP" for the whole system. Choose per operation: payments need C, a "likes" counter can be eventual.',
  },
  scenarios: [
    {
      name: 'Read-your-writes',
      cfg: { actors: [{ id: 'u', label: 'User', tone: 'grey' }, { id: 'p', label: 'Primary', tone: 'blue' }, { id: 'r', label: 'Replica', tone: 'green' }] },
      steps: [
        { text: 'The user updates their address on the primary. Replication is <b>asynchronous</b>.', msgs: [['u', 'p', 'UPDATE address'], ['p', 'u', 'ok', 'res'], ['p', 'r', 'replicate (async)…', 'data']] },
        { text: 'The next screen reads from a <b>lagging replica</b> and shows the old address.', '+msgs': [['u', 'r', 'GET profile'], ['r', 'u', 'old address!', 'fail']], badges: { r: '!300 ms behind' } },
        { text: 'Fix: <b>read-your-writes</b>. After a write, send that user\'s reads to the primary for a short window (or until the replica\'s LSN catches up).', '+msgs': [['—', 'with read-your-writes'], ['u', 'p', 'GET profile (recent writer)'], ['p', 'u', 'new address ✓', 'res']] },
      ],
    },
    {
      name: 'Partition: C or A',
      cfg: { actors: [{ id: 'd', label: 'Delhi branch', tone: 'blue' }, { id: 'm', label: 'Mumbai branch', tone: 'purple' }] },
      steps: [
        { text: 'The network between the two branches is <b>cut</b>. One biryani is left in stock.', msgs: [['d', 'm', 'sync stock', 'fail']] },
        { text: '<b>CP</b> choice: refuse to sell until the link is back. Correct, but some customers get errors.', '+msgs': [['d', 'd', 'sale? → "try later" (C)', 'fail']] },
        { text: '<b>AP</b> choice: both keep selling and <b>reconcile</b> later. Available, but they may oversell the last item and need an apology flow.', '+msgs': [['d', 'd', 'sold 1 (A)', 'res'], ['m', 'm', 'sold 1 (A)', 'res'], ['—', 'link restored'], ['d', 'm', 'merge: oversold by 1 → refund', 'event']] },
      ],
    },
    {
      name: 'Quorums',
      engine: 'table',
      cfg: { tables: [{ id: 'n', name: 'N = 3 replicas · W = 2 · R = 2', cols: ['replica', 'value', 'version'], tone: 'blue' }] },
      steps: [
        { text: 'A write must be acknowledged by <b>W = 2</b> of 3 replicas.', rows: { n: [{ c: ['A', 'addr = new', 'v8'], id: 'a', tone: 'green' }, { c: ['B', 'addr = new', 'v8'], id: 'b', tone: 'green' }, { c: ['C', 'addr = old', 'v7'], id: 'c', tag: '~lagging' }] } },
        { text: 'A read asks <b>R = 2</b> replicas. Because W + R = 4 > 3, at least one of them has v8, and the highest version wins.', rows: { n: [{ c: ['A', 'addr = new', 'v8'], id: 'a', tone: 'green', hl: true, tag: '+read' }, { c: ['B', 'addr = new', 'v8'], id: 'b' }, { c: ['C', 'addr = old', 'v7'], id: 'c', hl: true, tag: '+read' }] }, note: '+W + R > N ⇒ reads overlap the latest write. DynamoDB strong reads and Cassandra QUORUM use this idea.' },
      ],
    },
  ],
};
