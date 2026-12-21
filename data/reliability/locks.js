export default {
  title: 'Distributed locks & leader election',
  brain: `A distributed lock is a <b>meeting-room booking with an expiry</b>. You book the room for 30 seconds and must keep renewing. If you faint (crash), the booking lapses and someone else gets the room. That's a <b>lease</b>. The danger is that you might only be <b>sleeping</b> (a GC pause or network stall), wake up after your booking expired, and walk back in while someone else is presenting. The fix is a <b>numbered ticket</b> (fencing token). The room only accepts the <b>highest number</b> it has seen.`,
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
};
