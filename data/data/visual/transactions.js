// Transactions & isolation as two sessions side by side (time flows down), next to the rows they touch.
const WALLETS = [{ id: 'w', name: 'wallets', cols: ['id', 'balance'], tone: 'amber' }];
const STOCK = [{ id: 's', name: 'dishes', cols: ['name', 'stock'], tone: 'green' }];
const AB = [{ id: 'A', label: 'Tx A', tone: 'blue' }, { id: 'B', label: 'Tx B', tone: 'purple' }];
export default {
  engine: 'swim',
  card: {
    emoji: '✉️',
    hook: 'A transaction is a sealed envelope: delivered whole (COMMIT) or burned (ROLLBACK). Isolation = how much you may peek at other open envelopes.',
    facts: [
      '<b>ACID</b>: Atomic, Consistent (constraints hold), Isolated, Durable (WAL flushed on commit).',
      'Postgres default is <b>Read Committed</b>: each <i>statement</i> gets a fresh snapshot. <b>Repeatable Read</b>: one snapshot per transaction. <b>Serializable</b>: as if run one at a time, or error 40001.',
      'Anomalies to name: dirty read (never in PG), <b>non-repeatable read</b>, phantom, <b>lost update</b>, write skew.',
    ],
    trap: 'Read-modify-write in app code (<code>SELECT</code> then <code>UPDATE … SET stock = 4</code>) loses updates under Read Committed.',
  },
  scenarios: [
    {
      name: 'Atomic transfer',
      cfg: { sessions: [{ id: 'A', label: 'Tx A · transfer ₹300', tone: 'blue' }], tables: WALLETS },
      steps: [
        { text: '<code>BEGIN</code>. Move ₹300 of wallet credit from X to Y: first, debit X.', log: [['A', 'BEGIN'], ['A', "UPDATE wallets SET balance = balance - 300 WHERE id = 'X'", 'ok']], rows: { w: [{ c: ['X', '<s>1000</s> 700'], tone: 'amber', tag: '~uncommitted', id: 'x' }, { c: ['Y', '200'], id: 'y' }] } },
        { text: 'The app crashes before crediting Y. Without a transaction, ₹300 would simply vanish.', '+log': [['A', '💥 process crashes', 'err']] },
        { text: 'Postgres <b>rolls back</b> the whole transaction: X is ₹1000 again. Nobody else ever saw ₹700. That\'s <b>atomicity</b>.', '+log': [['A', 'ROLLBACK (automatic)', 'warn']], rows: { w: [{ c: ['X', '1000'], id: 'x', tone: 'green' }, { c: ['Y', '200'], id: 'y' }] } },
        { text: 'Retried properly: both updates, then <code>COMMIT</code>. Once committed, the change is <b>durable</b> (WAL flushed) and visible to others.', log: [['A', 'BEGIN'], ['A', "UPDATE … X: -300", 'ok'], ['A', "UPDATE … Y: +300", 'ok'], ['A', 'COMMIT', 'done']], rows: { w: [{ c: ['X', '700'], id: 'x2', tone: 'green' }, { c: ['Y', '500'], id: 'y2', tone: 'green' }] }, note: '+Money is conserved: 1000 + 200 = 700 + 500.' },
      ],
    },
    {
      name: 'Lost update',
      cfg: { sessions: AB, tables: STOCK },
      steps: [
        { text: 'Read Committed (default). Two orders for the last biryanis arrive at once. Both read <code>stock = 5</code>.', log: [['A', "SELECT stock FROM dishes WHERE name='biryani'", 'ok', '→ 5'], ['B', "SELECT stock … 'biryani'", 'ok', '→ 5']], rows: { s: [{ c: ['biryani', '5'], id: 'b', hl: true }] } },
        { text: 'Both compute 5 − 1 = 4 <b>in application code</b> and write it back.', '+log': [['A', 'UPDATE dishes SET stock = 4 …', 'ok']], rows: { s: [{ c: ['biryani', '4'], id: 'b4', tag: '~A' }] } },
        { text: 'B\'s update waits for A\'s row lock, then runs <b>with its stale value</b>: it also writes 4.', '+log': [['A', 'COMMIT', 'done'], ['B', 'UPDATE dishes SET stock = 4 …', 'ok'], ['B', 'COMMIT', 'done']] },
        { text: 'Two sold, but stock says 4 instead of 3: a <b>lost update</b>. Read Committed doesn\'t stop read-modify-write races.', rows: { s: [{ c: ['biryani', '4 (should be 3)'], id: 'bad', tone: 'red' }] }, note: '!Each statement was correct. The race is between them.' },
        { text: 'Fix: let the database do the maths atomically: <code>SET stock = stock - 1 WHERE stock &gt; 0</code>. Or use <code>SELECT … FOR UPDATE</code>, a version check, or Serializable + retry.', log: [['A', 'UPDATE dishes SET stock = stock - 1 WHERE … AND stock > 0', 'done', '5 → 4'], ['B', 'UPDATE dishes SET stock = stock - 1 WHERE … AND stock > 0', 'done', 'waits, re-reads 4 → 3']], rows: { s: [{ c: ['biryani', '3'], id: 'ok3', tone: 'green' }] } },
      ],
    },
    {
      name: 'Non-repeatable read',
      cfg: { sessions: [{ id: 'A', label: 'Tx A · report', tone: 'blue' }, { id: 'B', label: 'Tx B · update', tone: 'purple' }], tables: WALLETS },
      steps: [
        { text: 'Tx A (Read Committed) builds a settlement report and reads wallet X: ₹1000.', log: [['A', 'BEGIN'], ['A', "SELECT balance WHERE id='X'", 'ok', '→ 1000']], rows: { w: [{ c: ['X', '1000'], id: 'x' }] } },
        { text: 'Tx B updates X to ₹500 and commits.', '+log': [['B', "UPDATE wallets SET balance = 500 WHERE id='X'", 'ok'], ['B', 'COMMIT', 'done']], rows: { w: [{ c: ['X', '500'], id: 'x5', tone: 'purple', tag: '*B committed' }] } },
        { text: 'A reads X again <b>in the same transaction</b> and gets ₹500. Each statement takes a fresh snapshot, so the report\'s totals disagree.', '+log': [['A', "SELECT balance WHERE id='X'", 'warn', '→ 500 ⚠ changed!']] },
        { text: 'Run reports at <b>Repeatable Read</b>: one snapshot for the whole transaction, so A keeps seeing ₹1000 while B commits freely.', log: [['A', 'BEGIN ISOLATION LEVEL REPEATABLE READ'], ['A', "SELECT … X", 'ok', '→ 1000'], ['B', 'UPDATE … X = 500; COMMIT', 'done'], ['A', "SELECT … X", 'ok', '→ 1000 (same snapshot)']], note: '+Readers never block writers (MVCC). Each transaction just looks at a different version.' },
      ],
    },
    {
      name: 'Serializable',
      cfg: { sessions: [{ id: 'A', label: 'Tx A · Dr. Rao off-call', tone: 'blue' }, { id: 'B', label: 'Tx B · Dr. Iyer off-call', tone: 'purple' }], tables: [{ id: 'd', name: 'on_call', cols: ['doctor', 'on_call'], tone: 'pink' }] },
      steps: [
        { text: 'Rule: at least one doctor must be on call. Both doctors check at the same time: "2 on call, so I can leave".', log: [['A', 'BEGIN ISOLATION LEVEL SERIALIZABLE'], ['B', 'BEGIN ISOLATION LEVEL SERIALIZABLE'], ['A', 'SELECT count(*) WHERE on_call', 'ok', '→ 2'], ['B', 'SELECT count(*) WHERE on_call', 'ok', '→ 2']], rows: { d: [{ c: ['Rao', 'true'], id: 'r' }, { c: ['Iyer', 'true'], id: 'i' }] } },
        { text: 'Each updates a <b>different</b> row, so no row lock conflicts. Under Repeatable Read both would commit, leaving <b>zero</b> doctors on call (<b>write skew</b>).', '+log': [['A', "UPDATE … SET on_call=false WHERE doctor='Rao'", 'ok'], ['B', "UPDATE … SET on_call=false WHERE doctor='Iyer'", 'ok']], rows: { d: [{ c: ['Rao', 'false'], id: 'r2', tone: 'amber' }, { c: ['Iyer', 'false'], id: 'i2', tone: 'amber' }] } },
        { text: 'Serializable (SSI) tracks read/write dependencies. No one-at-a-time order could produce this, so the second commit fails with <b>40001</b>.', '+log': [['A', 'COMMIT', 'done'], ['B', 'COMMIT', 'err', 'ERROR 40001: could not serialize access']], rows: { d: [{ c: ['Rao', 'false'], id: 'r3' }, { c: ['Iyer', 'true'], id: 'i3', tone: 'green' }] } },
        { text: 'The app <b>retries the whole transaction</b>. B now sees 1 doctor on call and refuses. Correct, at the price of retries under contention.', '+log': [['B', 'retry: SELECT count(*) …', 'ok', '→ 1, so refuse ✓']], note: '^Serializable = correctness by default, but every caller must handle retries.' },
      ],
    },
  ],
};
