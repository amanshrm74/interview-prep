// Locking: who holds which row, who waits for whom.
const TRAYS = [{ id: 't', name: 'trays', cols: ['id', 'status', 'version'], tone: 'green' }];
const AB = [{ id: 'A', label: 'Worker A', tone: 'blue' }, { id: 'B', label: 'Worker B', tone: 'purple' }];
const rows3 = (o = {}) => ({ t: [
  { c: ['42', 'AVAILABLE', '7'], id: '42', ...(o[42] || {}) },
  { c: ['43', 'AVAILABLE', '7'], id: '43', ...(o[43] || {}) },
  { c: ['44', 'AVAILABLE', '7'], id: '44', ...(o[44] || {}) },
] });
export default {
  engine: 'swim',
  cfg: { sessions: AB, tables: TRAYS },
  card: {
    emoji: '🔐',
    hook: 'Signing out a surgical tray: a row lock. Two people each holding one tray and waiting for the other\'s: a deadlock.',
    facts: [
      '<code>FOR UPDATE</code> locks rows until the transaction ends. Plain <code>SELECT</code>s are <b>never blocked</b> (MVCC).',
      'Deadlocks: Postgres detects the cycle after <code>deadlock_timeout</code> (1 s) and aborts one (40P01). Prevent them by locking in a <b>consistent order</b>.',
      '<b>Pessimistic</b> (FOR UPDATE) for hot rows; <b>optimistic</b> (version column) for rare conflicts; <b>SKIP LOCKED</b> for job queues.',
    ],
    trap: 'Holding a row lock while calling an external API: every other worker queues behind your slow HTTP call.',
  },
  scenarios: [
    {
      name: 'Row lock wait',
      steps: [
        { text: 'Worker A takes a <b>row lock</b> on tray 42.', log: [['A', 'BEGIN'], ['A', 'SELECT * FROM trays WHERE id = 42 FOR UPDATE', 'ok']], rows: rows3({ 42: { lock: 'A', hl: true } }) },
        { text: 'Worker B wants the same tray. Its <code>FOR UPDATE</code> <b>waits</b>. A plain SELECT from a dashboard is <b>not</b> blocked.', '+log': [['B', 'BEGIN'], ['B', 'SELECT * FROM trays WHERE id = 42 FOR UPDATE', 'wait'], ['B', '(dashboard) SELECT * FROM trays', 'ok', 'not blocked: reads a snapshot']], waits: [['B', 'A']] },
        { text: 'A checks the tray out and commits, which releases the lock.', '+log': [['A', "UPDATE trays SET status='CHECKED_OUT' WHERE id=42", 'ok'], ['A', 'COMMIT', 'done']], waits: [], rows: rows3({ 42: { c: ['42', 'CHECKED_OUT', '8'], lock: 'B', tone: 'amber' } }) },
        { text: 'B gets the lock and sees the <b>new status</b>, so it refuses to assign the tray twice. Locks last until the end of the transaction, so keep transactions short.', '+log': [['B', '→ row returned: CHECKED_OUT', 'ok', 'app: "already taken", ROLLBACK']], note: '~Never call slow external APIs while holding a lock.' },
      ],
    },
    {
      name: 'Deadlock',
      steps: [
        { text: 'A locks tray 42, and B locks tray 43.', log: [['A', 'UPDATE trays … WHERE id = 42', 'ok'], ['B', 'UPDATE trays … WHERE id = 43', 'ok']], rows: rows3({ 42: { lock: 'A' }, 43: { lock: 'B' } }) },
        { text: 'A now needs 43 (held by B), and B needs 42 (held by A). Each waits for the other, forever.', '+log': [['A', 'UPDATE trays … WHERE id = 43', 'wait'], ['B', 'UPDATE trays … WHERE id = 42', 'wait']], waits: [['A', 'B'], ['B', 'A']], cycle: 'A waits for B · B waits for A' },
        { text: 'After <code>deadlock_timeout</code> (1 s), Postgres finds the cycle and <b>aborts one transaction</b>. The other continues.', '+log': [['B', 'ERROR 40P01: deadlock detected', 'err'], ['A', '→ gets 43, COMMIT', 'done']], waits: [], victim: 'B', cycle: null, rows: rows3({ 42: { tone: 'green' }, 43: { tone: 'green' } }) },
        { text: 'Fix: always lock rows in the <b>same order</b> (<code>ORDER BY id FOR UPDATE</code>), keep transactions short, and retry on 40P01.', log: [['A', 'SELECT … WHERE id IN (42,43) ORDER BY id FOR UPDATE', 'ok'], ['B', 'SELECT … WHERE id IN (42,43) ORDER BY id FOR UPDATE', 'wait', 'waits at 42, so no cycle possible']], victim: null, waits: [['B', 'A']], rows: rows3({ 42: { lock: 'A' }, 43: { lock: 'A' } }) },
      ],
    },
    {
      name: 'SKIP LOCKED queue',
      cfg: { sessions: AB, tables: [{ id: 't', name: 'jobs', cols: ['id', 'status'], tone: 'purple' }] },
      steps: [
        { text: 'A jobs table used as a work queue. Worker A claims the oldest pending job.', log: [['A', "SELECT * FROM jobs WHERE status='PENDING' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED", 'ok', '→ #42']], rows: { t: [{ c: ['42', 'PENDING'], id: '42', lock: 'A' }, { c: ['43', 'PENDING'], id: '43' }, { c: ['44', 'PENDING'], id: '44' }] } },
        { text: 'Worker B runs the same query. Instead of waiting on #42, it <b>skips locked rows</b> and takes #43.', '+log': [['B', '… FOR UPDATE SKIP LOCKED', 'ok', '→ #43 (skipped 42)']], rows: { t: [{ c: ['42', 'PENDING'], id: '42', lock: 'A' }, { c: ['43', 'PENDING'], id: '43', lock: 'B' }, { c: ['44', 'PENDING'], id: '44' }] } },
        { text: 'Both finish and commit. Workers never block each other and never take the same job. Good for moderate volumes; for high volume or fan-out, prefer SQS.', '+log': [['A', "UPDATE jobs SET status='DONE' … ; COMMIT", 'done'], ['B', "UPDATE jobs SET status='DONE' … ; COMMIT", 'done']], rows: { t: [{ c: ['42', 'DONE'], id: '42d', tone: 'green' }, { c: ['43', 'DONE'], id: '43d', tone: 'green' }, { c: ['44', 'PENDING'], id: '44' }] } },
      ],
    },
    {
      name: 'Optimistic locking',
      steps: [
        { text: 'No lock at read time. Both workers read tray 44 with <code>version = 7</code>.', log: [['A', 'SELECT * FROM trays WHERE id = 44', 'ok', '→ v7'], ['B', 'SELECT * FROM trays WHERE id = 44', 'ok', '→ v7']], rows: rows3({ 44: { hl: true } }) },
        { text: 'A writes with a version check: 1 row updated, and the version becomes 8.', '+log': [['A', "UPDATE trays SET status='RESERVED', version=8 WHERE id=44 AND version=7", 'done', '1 row']], rows: rows3({ 44: { c: ['44', 'RESERVED', '8'], tone: 'green' } }) },
        { text: 'B\'s identical update matches <b>0 rows</b>, because the version is now 8. B reloads and retries, or shows "someone else changed this". Great for rare conflicts and HTTP ETags.', '+log': [['B', "UPDATE … WHERE id=44 AND version=7", 'err', '0 rows → conflict']], note: '^Optimistic = no waiting, but losers must retry. Pessimistic = waiting, no retries.' },
      ],
    },
  ],
};
