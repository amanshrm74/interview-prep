// Distributed locks: leases that expire, and fencing tokens that stop a paused worker.
export default {
  engine: 'lanes',
  card: {
    emoji: '🚪',
    hook: 'A meeting-room booking with an expiry: keep renewing it. If you faint, the booking lapses and someone else gets the room. If you wake up and walk back in, the door must check your ticket number.',
    facts: [
      '<b>Lease</b>: <code>SET lock:job owner NX PX 30000</code>; renew while working; release only if you\'re still the owner (compare-and-delete).',
      'GC pauses, network stalls and clock jumps mean a holder can <b>think</b> it still has the lock after it expired.',
      '<b>Fencing token</b>: a number that grows on every acquisition; storage rejects writes with an older token. Leader election = a lock for the "leader" role.',
    ],
    trap: 'Using a Redis lock for correctness without fencing. It\'s fine for efficiency (avoid duplicate work), not for safety.',
  },
  scenarios: [
    {
      name: 'Lease lock',
      cfg: { max: 40, unit: 's', tick: 10, lanes: [{ id: 'a', label: 'worker A', tone: 'blue' }, { id: 'b', label: 'worker B', tone: 'purple' }, { id: 'l', label: 'lock:report', tone: 'amber' }] },
      code: `const ok = await redis.set('lock:report', me, { NX: true, PX: 30_000 });
if (!ok) return;                                   // someone else has it
// … work, renewing the lease every 10 s …
await redis.eval(\`if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end\`, 1, 'lock:report', me);`,
      steps: [
        { text: 'Worker A takes the lock with a 30 s lease.', line: 1, bars: [{ lane: 'l', from: 0, to: 12, t: 'held by A', tone: 'blue' }, { lane: 'a', from: 0, to: 12, t: 'generating report' }] },
        { text: 'Worker B tries and is <b>refused</b>, so it skips this run.', line: 2, '+bars': [{ lane: 'b', from: 4, to: 5, t: 'NX fail', tone: 'red' }] },
        { text: 'A finishes and releases the lock <b>only if it\'s still the owner</b> (atomic compare-and-delete).', line: 4, '+bars': [{ lane: 'l', from: 12, to: 40, t: 'free', tone: 'grey', dash: true }], total: '+one report, not two' },
      ],
    },
    {
      name: 'Pause → fencing',
      cfg: { max: 60, unit: 's', tick: 10, lanes: [{ id: 'a', label: 'worker A (token 33)', tone: 'blue' }, { id: 'b', label: 'worker B (token 34)', tone: 'purple' }, { id: 's', label: 'storage', tone: 'green' }] },
      steps: [
        { text: 'A holds the lock with <b>fencing token 33</b>, then freezes in a 40-second GC pause.', bars: [{ lane: 'a', from: 0, to: 5, t: 'working', tone: 'blue' }, { lane: 'a', from: 5, to: 45, t: '⏸ GC pause (thinks it holds the lock)', tone: 'grey', dash: true }] },
        { text: 'The lease expires at 30 s. B takes the lock with <b>token 34</b> and writes.', '+bars': [{ lane: 'b', from: 31, to: 42, t: 'write (token 34)', tone: 'purple' }, { lane: 's', from: 40, to: 42, t: 'max = 34', tone: 'green' }], marks: [{ at: 30, t: '~lease expired' }] },
        { text: 'A wakes up and writes with token 33. Storage sees 33 < 34 and <b>rejects</b> it. No corruption.', '+bars': [{ lane: 'a', from: 45, to: 48, t: 'write (33)', tone: 'red' }, { lane: 's', from: 46, to: 48, t: '✕ stale token', tone: 'red' }], total: '+fencing makes the lock safe' },
      ],
    },
  ],
};
