// Redis: one fast cashier executing commands one at a time, keeping several kinds of drawers (data structures).
export default {
  engine: 'redis',
  card: {
    emoji: '⚡',
    hook: 'One super-fast cashier with everything in RAM: commands run one at a time, so each one is atomic.',
    facts: [
      'Single-threaded command execution → <code>INCR</code>, <code>SET NX</code>, Lua scripts are <b>atomic</b>. One slow command (<code>KEYS *</code>) blocks everyone.',
      'Pick the structure: <b>string</b> (cache, counter, lock), <b>hash</b> (object fields), <b>sorted set</b> (leaderboards, sliding windows), <b>list/stream</b> (queues, logs).',
      'Set <code>maxmemory</code> + <b>allkeys-lru/lfu</b> for caches. Persistence: RDB snapshots / AOF (≤ ~1 s loss). Replication is async.',
    ],
    trap: 'Treating Redis as the source of truth. Failover can lose acknowledged writes; keep the truth in the database.',
  },
  scenarios: [
    {
      name: 'Atomic commands',
      steps: [
        { text: 'Two API pods increment the same rate-limit counter at the same instant.', cmds: [['pod-1', 'INCR rate:user:7'], ['pod-2', 'INCR rate:user:7']], keys: [{ k: 'rate:user:7', type: 'string', v: '0', ttl: '60 s' }], thread: 'queue: 2 commands' },
        { text: 'Redis runs commands <b>one at a time</b> on its main thread. Both increments apply: no lost update, no locks needed.', cmds: [['pod-1', 'INCR rate:user:7', '1'], ['pod-2', 'INCR rate:user:7', '2']], keys: [{ k: 'rate:user:7', type: 'string', v: '2', ttl: '60 s', hl: true }], thread: 'idle' },
        { text: 'Multi-step logic (read tokens, refill, decrement) must be atomic too, so run it as a <b>Lua script / function</b> (or MULTI/EXEC). That\'s how a token bucket stays correct.', '+cmds': [['pod-1', 'EVALSHA tokenBucket 1 bucket:7 now=…', 'allowed, 41 left', 'green']], keys: [{ k: 'bucket:7', type: 'hash', v: [['tokens', '41'], ['ts', '1765905000']], hl: true }] },
        { text: 'The flip side: one slow command (<code>KEYS *</code> on 10 M keys, a huge <code>SMEMBERS</code>, a long Lua script) <b>blocks every client</b>. Use SCAN and keep values small.', '+cmds': [['admin', 'KEYS *', '…2.3 s…', 'red'], ['pod-2', 'GET menu:9', 'waiting…', 'amber']], thread: '!BLOCKED by KEYS *', note: '!Single-threaded = atomic, but also = one slow command freezes everyone.' },
      ],
    },
    {
      name: 'Data types',
      steps: [
        { text: '<b>String</b>: cache values, counters, flags, locks (<code>SET lock:job:9 me NX PX 30000</code>).', cmds: [['api', 'SET menu:9 "{…}" EX 300', 'OK'], ['api', 'SET lock:job:9 w1 NX PX 30000', 'OK']], keys: [{ k: 'menu:9', type: 'string', v: '"{dishes:[…]}"', ttl: '300 s' }, { k: 'lock:job:9', type: 'string', v: 'w1', ttl: '30 s' }] },
        { text: '<b>Hash</b>: an object\'s fields (session, cart). Update one field without rewriting the whole JSON.', '+cmds': [['api', 'HSET cart:7 dish:42 2 dish:17 1', '2'], ['api', 'HINCRBY cart:7 dish:42 1', '3']], '+keys': [{ k: 'cart:7', type: 'hash', v: [['dish:42', '3'], ['dish:17', '1']], tone: 'amber' }] },
        { text: '<b>Sorted set</b>: members ordered by score, for leaderboards, "top dishes this hour", sliding-window rate limits and delayed jobs.', '+cmds': [['api', 'ZINCRBY top:dishes 1 biryani', '58'], ['api', 'ZREVRANGE top:dishes 0 2 WITHSCORES', 'biryani 58, dosa 41, …']], '+keys': [{ k: 'top:dishes', type: 'zset', v: [['biryani', 58], ['dosa', 41], ['paneer tikka', 33], ['idli', 12]], tone: 'purple' }] },
        { text: '<b>List / Stream</b>: queues and event logs (streams add consumer groups and acks). Also sets, bitmaps, HyperLogLog, geo, and vector sets in Redis 8.', '+cmds': [['api', 'LPUSH emails:queue job-3', '3'], ['api', 'SADD online:users 7 9 12', '3']], '+keys': [{ k: 'emails:queue', type: 'list', v: ['job-3', 'job-2', 'job-1'], tone: 'blue' }, { k: 'online:users', type: 'set', v: ['7', '9', '12'], tone: 'green' }] },
      ],
    },
    {
      name: 'TTL & eviction',
      steps: [
        { text: 'Cache keys get a <b>TTL</b>. Redis deletes them after expiry (lazily on access, plus active sampling).', cmds: [['api', 'SET menu:9 … EX 300', 'OK'], ['api', 'TTL menu:9', '287']], keys: [{ k: 'menu:9', type: 'string', v: '"{…}"', ttl: '287 s' }, { k: 'menu:12', type: 'string', v: '"{…}"', ttl: '41 s' }, { k: 'session:abc', type: 'hash', v: [['user', '7']], ttl: '30 min', tone: 'amber' }], mem: { v: 0.62, t: '620 MB / 1 GB', policy: 'noeviction' } },
        { text: 'Memory fills up to <code>maxmemory</code>. With the default <b>noeviction</b> policy, writes start <b>failing</b>.', '+cmds': [['api', 'SET menu:77 …', 'OOM command not allowed', 'red']], mem: { v: 1, t: '1 GB / 1 GB', policy: 'noeviction' }, note: '!noeviction is right for a queue or primary store, wrong for a cache.' },
        { text: 'For caches, set <b>allkeys-lru</b> or <b>allkeys-lfu</b>. Redis evicts the least-recently / least-frequently used keys and keeps serving.', '+cmds': [['ops', 'CONFIG SET maxmemory-policy allkeys-lfu', 'OK'], ['api', 'SET menu:77 …', 'OK', 'green']], keys: [{ k: 'menu:9', type: 'string', v: '"{…}"', ttl: '240 s' }, { k: 'menu:12', type: 'string', v: '"{…}"', ttl: '—', gone: 'evicted (cold)' }, { k: 'session:abc', type: 'hash', v: [['user', '7']], ttl: '29 min', tone: 'amber' }, { k: 'menu:77', type: 'string', v: '"{…}"', ttl: '300 s', hl: true }], mem: { v: 0.97, t: '0.97 GB / 1 GB', policy: 'allkeys-lfu' } },
        { text: 'Watch <b>evicted_keys</b>, hit ratio and memory. Lots of evictions means the cache is too small, or values are too big.', note: '^volatile-* policies only evict keys that have a TTL.' },
      ],
    },
    {
      name: 'Durability & replicas',
      engine: 'seq',
      cfg: { actors: [{ id: 'app', label: 'App', tone: 'amber' }, { id: 'r', label: 'Redis primary', tone: 'red' }, { id: 'aof', label: 'AOF / RDB on disk', tone: 'grey' }, { id: 'rep', label: 'Replica', tone: 'purple' }] },
      steps: [
        { text: 'Redis keeps data in memory. Persistence is optional: <b>RDB</b> snapshots (compact, may lose minutes) and/or the <b>AOF</b> append log (fsync every second by default, so you lose ≤ ~1 s).', msgs: [['app', 'r', 'SET k v'], ['r', 'app', 'OK (in memory)', 'res'], ['r', 'aof', 'append (fsync every 1 s)', 'data']] },
        { text: 'Replication is <b>asynchronous</b>: the client gets OK <i>before</i> the replica has the write.', '+msgs': [['app', 'r', 'INCR balance'], ['r', 'app', 'OK', 'res'], ['r', 'rep', 'replicate (async)…', 'data']] },
        { text: 'If the primary dies right then, failover (Sentinel / ElastiCache) promotes the replica <b>without</b> that write. It was acknowledged, and it\'s gone.', '+msgs': [['—', 'primary crashes'], ['r', 'rep', 'never arrives', 'fail'], ['rep', 'rep', 'promoted, missing last write', 'event']], down: ['r'] },
        { text: 'So treat Redis as a cache or ephemeral state, or use a durable variant (MemoryDB). Keep the <b>source of truth in the database</b>.', note: '^WAIT numreplicas narrows the window but doesn\'t make Redis strongly consistent.' },
      ],
    },
  ],
};
