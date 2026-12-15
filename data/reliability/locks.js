export default {
  title: 'Distributed locks & leader election',
  brain: `A distributed lock is a <b>meeting-room booking with an expiry</b>. You book the room for 30 seconds and must keep renewing. If you faint (crash), the booking lapses and someone else gets the room. That's a <b>lease</b>. The danger is that you might only be <b>sleeping</b> (a GC pause or network stall), wake up after your booking expired, and walk back in while someone else is presenting. The fix is a <b>numbered ticket</b> (fencing token). The room only accepts the <b>highest number</b> it has seen.`,
  resume: `Cron jobs and pollers on multiple instances (your SQS poller before the Lambda migration), and the "only one worker sends the daily digest" problem. Interviewers like "implement a distributed lock with Redis. What can go wrong?" and "how do you make sure only one instance runs a scheduled job?"`,
  scene: {
    nodes: [
      { id: 'a', text: 'Worker A', tone: 'blue', w: 1.1, pos: [-5.4, -2], size: 1, mpos: [-2.2, -6.6] },
      { id: 'b', text: 'Worker B', tone: 'green', w: 1.1, pos: [-5.4, 2], size: 1, mpos: [2.2, -6.6] },
      { id: 'lock', icon: 'r-redis', label: 'Lock: SET key NX PX 30000', pos: [-1.2, 0], mpos: [0, -3.4] },
      { id: 'tok', text: 'fencing token\n33 → 34', tone: 'amber', w: 1.4, pos: [2.2, 0], size: 0.95, mpos: [0, -0.4] },
      { id: 'st', icon: 'r-postgres', label: 'Storage: reject token < last', pos: [5.6, 0], mpos: [0, 2.8] },
    ],
    links: [['a', 'lock'], ['b', 'lock'], ['lock', 'tok'], ['a', 'st', { bend: -0.5, dashed: true }], ['b', 'st', { bend: 0.5, dashed: true }]],
    scenarios: [
      {
        name: 'Lease lock',
        steps: [
          { text: 'Worker A acquires the lock atomically: <code>SET lock:digest &lt;A-uuid&gt; NX PX 30000</code> — only if absent, with a 30 s TTL.', flows: [{ from: 'a', to: 'lock', label: 'SET NX PX' }, { from: 'lock', to: 'a', kind: 'res', label: 'OK', at: 1 }] },
          { text: 'Worker B tries the same command and gets nil — someone holds it.', flows: [{ from: 'b', to: 'lock', label: 'SET NX' }, { from: 'lock', to: 'b', kind: 'fail', label: 'nil', at: 1 }] },
          { text: 'When done, A releases <b>only if it still owns it</b> (Lua: compare value, then DEL) — never delete someone else\'s lock.', flows: [{ from: 'a', to: 'lock', kind: 'res', label: 'release if value = A' }] },
          { text: 'If A crashes, the TTL expires and B can take over — no lock held forever.', flows: [{ from: 'b', to: 'lock', label: 'retry later' }, { from: 'lock', to: 'b', kind: 'res', label: 'OK', at: 1 }] },
        ],
      },
      {
        name: 'Pause → fencing',
        steps: [
          { text: 'A holds the lock (token <b>33</b>) and then freezes for 40 s — a long GC pause or network stall.', flows: [{ from: 'lock', to: 'tok' }], badges: { a: '!paused 40 s' } },
          { text: 'The lease expires; B acquires the lock and gets token <b>34</b>, then writes to storage with token 34.', flows: [{ from: 'b', to: 'lock' }, { from: 'b', to: 'st', kind: 'data', label: 'write (34)', at: 1, bend: 0.5 }] },
          { text: 'A wakes up, still believing it holds the lock, and writes with token 33. Storage has seen 34, so it <b>rejects 33</b>. Without fencing, both writes would land.', flows: [{ from: 'a', to: 'st', kind: 'fail', label: 'write (33) rejected', bend: -0.5 }] },
          { text: 'Takeaway: TTL locks are fine for <b>efficiency</b> (avoid duplicate work). For <b>correctness</b>, the resource must check fencing tokens / versions, or use a consensus store.', focus: ['tok', 'st'] },
        ],
      },
    ],
  },
  limits: [
    ['Redis lock', 'SET key value NX PX ttl; release with compare-and-delete in Lua'],
    ['Redlock', 'Multi-node Redis algorithm; debated for correctness — no fencing tokens'],
    ['Consensus stores', 'etcd / ZooKeeper / Consul: leases + monotonically increasing revisions usable as fencing tokens'],
    ['DynamoDB', 'Conditional writes for locks/leases with expiry attribute and version'],
    ['Postgres', 'Advisory locks (session/transaction scoped); SELECT … FOR UPDATE SKIP LOCKED for job queues'],
  ],
  concepts: [
    { h: 'Efficiency vs correctness', html: '<p>Efficiency lock: occasional double work is OK (e.g. cache rebuild) → simple Redis lease. Correctness lock: double execution corrupts data → fencing tokens, conditional writes, or consensus.</p>' },
    { h: 'Leases', html: '<p>Locks must expire so crashes don\'t block forever; long tasks renew the lease (heartbeat) and must stop if renewal fails.</p>' },
    { h: 'Fencing tokens', html: '<p>Monotonic number issued with each lock grant; storage rejects writes with a token lower than the highest seen. Protects against paused/zombie holders.</p>' },
    { h: 'Leader election', html: '<p>A lock that names one instance the leader (for schedulers, singleton consumers). Raft (etcd) provides majority-agreed leadership; Kubernetes Lease objects are built on this.</p>' },
    { h: 'Avoid locks when you can', html: '<p>Often better: partition work by key (one consumer per partition), conditional/optimistic updates, SQS FIFO message groups, idempotent jobs, or a managed scheduler (EventBridge Scheduler) that invokes once.</p>' },
  ],
  use: [
    'Singleton scheduled jobs, cache stampede prevention',
    'Leader for a component that must have exactly one active instance',
    'Job queues with row locks (SKIP LOCKED)',
  ],
  avoid: [
    'Locks with no TTL',
    'Releasing without checking ownership',
    'Redis-only locks guarding money or inventory without fencing/conditional writes',
  ],
  failures: [
    { w: 'Job runs twice', why: 'Lease expired during a long pause.', fix: 'Fencing tokens; idempotent job; renew leases.' },
    { w: 'Lock stuck forever', why: 'No TTL and holder crashed.', fix: 'Always lease with expiry.' },
    { w: 'Worker deletes another\'s lock', why: 'Plain DEL after its own lease expired.', fix: 'Compare-and-delete with owner value.' },
    { w: 'Two leaders (split brain)', why: 'Clock/network partition with naive election.', fix: 'Consensus-based leases (etcd), fencing.' },
  ],
  qa: [
    { q: 'Implement a distributed lock with Redis.', a: '<p>Acquire with <code>SET key uuid NX PX 30000</code>; if OK you own it. Renew for long work. Release with a Lua script that deletes only if the value matches your uuid. Know the limits: it\'s a lease — after a pause another holder may exist, so for correctness use fencing tokens or conditional writes at the resource.</p>' },
    { q: 'What is a fencing token?', a: '<p>An increasing number returned with each successful lock acquisition. The protected resource stores the highest token seen and rejects older ones, so a stale holder that wakes up after losing its lease can\'t corrupt data.</p>' },
    { q: 'How do you run a cron job exactly once across many instances?', a: '<p>Prefer a managed scheduler that triggers one invocation (EventBridge Scheduler → Lambda/ECS task). Otherwise use a lease lock or leader election, and make the job idempotent with a run id so a rare double run is harmless.</p>' },
  ],
  pitch: `First I ask whether I need a lock at all. Partitioning work by key, conditional writes or a managed scheduler often remove the need. When I do need one, it's a lease that always expires: in Redis, SET NX PX with an owner token, and compare-and-delete to release. Leases can't protect against a paused holder, so for correctness the resource checks a fencing token or version, or I use a consensus store like etcd. For singleton cron jobs I use EventBridge Scheduler and make the job idempotent.`,
  related: ['consistency', 'idempotency', 'data/locking', 'data/redis'],
  connects: [
    { s: 'data/redis', dir: 'in', how: 'SET NX PX + Lua release', why: 'Fast, simple leases.' },
    { s: 'data/locking', dir: 'out', how: 'Row locks, advisory locks, SKIP LOCKED', why: 'Single-DB locking is stronger and simpler.' },
    { s: 'aws/dynamodb', dir: 'out', how: 'Conditional write with version / expiry', why: 'Serverless-friendly leases and fencing.' },
    { s: 'aws/eventbridge', dir: 'out', how: 'Scheduler triggers once', why: 'Avoid DIY cron locks.' },
    { s: 'idempotency', dir: 'out', how: 'Make guarded work safe to repeat', why: 'Defence in depth.' },
    { s: 'sharding', dir: 'out', how: 'One owner per partition', why: 'Partitioning replaces locking.' },
  ],
  viz: [
    { nodes: [['e', null, 'efficiency lock\n(double work tolerable)', 0, 0.8, { tone: 'green' }], ['c', null, 'correctness lock\n(must never overlap)', 3.6, 0.8, { tone: 'red' }]], notes: [[0, 2.1, 'Redis lease'], [3.6, 2.1, 'fencing / consensus']] },
    { nodes: [['h', null, 'holder', 0, 0.8, { tone: 'blue' }], ['l', 'r-redis', 'lease 30 s', 3, 0.8]], edges: [['h', 'l', 'req', 'renew every 10 s'], ['l', 'h', 'res', 'ok', { curve: 0.35 }]] },
    { nodes: [['a', null, 'A (token 33)\nwoke up late', 0, 0, { tone: 'red' }], ['b', null, 'B (token 34)', 0, 1.6, { tone: 'green' }], ['s', 'r-postgres', 'max seen = 34', 3.4, 0.8]], edges: [['a', 's', 'fail', 'rejected'], ['b', 's', 'data', 'accepted']] },
    { nodes: [['n1', null, 'node 1 (leader)', 0, 0.8, { tone: 'amber' }], ['n2', null, 'node 2', 3, 0, { tone: 'grey' }], ['n3', null, 'node 3', 3, 1.6, { tone: 'grey' }]], edges: [['n1', 'n2', 'event', 'heartbeat'], ['n1', 'n3', 'event', 'heartbeat']], notes: [[1.5, 2.6, 'majority agrees (Raft)']] },
    { nodes: [['s', 'eventbridge', 'Scheduler', 0, 0.8], ['l', 'lambda', 'runs once', 3, 0.8]], edges: [['s', 'l', 'event', 'cron']] },
  ],
};
