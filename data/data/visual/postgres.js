// PostgreSQL internals: the write path through memory and WAL, row versions (MVCC), and vacuum.
const DISH = [{ id: 'd', name: 'dishes (heap tuples)', cols: ['ctid', 'id', 'price', 'xmin', 'xmax'], tone: 'blue' }];
export default {
  card: {
    emoji: '📚',
    hook: 'A library that never erases a page: corrections are new copies stamped with who replaced them (MVCC), and every change is first written in a journal (WAL).',
    facts: [
      'One <b>process per connection</b>. Changes go to <b>shared_buffers</b> (memory) + <b>WAL</b>; COMMIT = WAL fsync. Checkpoints write data files later; crash recovery replays WAL.',
      '<b>MVCC</b>: an UPDATE writes a new row version (new xmin), and the old one gets xmax. Readers see the version that matches their snapshot, so readers and writers don\'t block each other.',
      'Dead versions are reclaimed by <b>(auto)vacuum</b>, which also maintains the visibility map and prevents transaction-ID wraparound.',
    ],
    trap: 'A session left "idle in transaction" holds an old snapshot, so vacuum can\'t clean anything newer: bloat and slow queries.',
  },
  scenarios: [
    {
      name: 'Write path (WAL)',
      engine: 'pipe',
      cfg: { stages: [{ id: 'app', label: 'App', sub: 'UPDATE … ; COMMIT', tone: 'amber' }, { id: 'be', label: 'backend process', sub: 'one per connection', tone: 'purple' }, { id: 'buf', label: 'shared_buffers', sub: '8 kB pages in RAM', tone: 'blue' }, { id: 'wal', label: 'WAL on disk', sub: 'sequential, fsync on COMMIT', tone: 'green' }, { id: 'data', label: 'data files', sub: 'written at checkpoint', tone: 'grey' }] },
      code: `UPDATE dishes SET price = 280 WHERE id = 42;
COMMIT;      -- returns only after the WAL record is flushed to disk`,
      steps: [
        { text: 'Every client connection gets its <b>own backend process</b> (not a thread). The app sends the UPDATE.', line: 1, token: 'be', status: { app: 'ok', be: 'busy' }, flow: ['app>be'] },
        { text: 'The backend changes the page <b>in memory</b> (shared_buffers). Nothing is written to the table files yet.', token: 'buf', status: { app: 'ok', be: 'ok', buf: 'busy' }, flow: ['be>buf'], labels: { buf: 'page 17 dirty' } },
        { text: 'It appends a <b>WAL record</b>. On <code>COMMIT</code> the WAL is flushed (fsync). That\'s the durability guarantee, and sequential writes are fast.', line: 2, token: 'wal', status: { app: 'ok', be: 'ok', buf: 'ok', wal: 'done' }, flow: ['buf>wal'], labels: { buf: 'page 17 dirty', wal: 'LSN 0/3A1F' } },
        { text: 'Later a <b>checkpoint</b> writes dirty pages to the data files. If the server crashes before that, Postgres <b>replays the WAL</b> on restart. The same WAL feeds replicas and CDC.', token: 'data', status: { app: 'ok', be: 'ok', buf: 'ok', wal: 'done', data: 'done' }, flow: ['wal>data'], labels: { buf: 'clean', wal: 'LSN 0/3A1F', data: 'checkpoint' }, note: '^Durable = in the WAL, not necessarily in the table file yet.' },
      ],
    },
    {
      name: 'MVCC update',
      engine: 'swim',
      cfg: { sessions: [{ id: 'R', label: 'Report (snapshot @ xid 200)', tone: 'green' }, { id: 'U', label: 'Tx 205 · price change', tone: 'purple' }], tables: DISH },
      steps: [
        { text: 'Dish 42 exists as <b>version v1</b>, created by transaction 100 (<code>xmin = 100</code>).', log: [['R', 'BEGIN (REPEATABLE READ)'], ['R', 'SELECT price FROM dishes WHERE id=42', 'ok', '→ 250']], rows: { d: [{ c: ['(17,3)', '42', '250', '100', '—'], id: 'v1', hl: true, tag: '^v1' }] } },
        { text: 'Transaction 205 updates the price. Postgres doesn\'t overwrite: it <b>writes a new version v2</b> and stamps v1 with <code>xmax = 205</code>.', '+log': [['U', 'UPDATE dishes SET price = 280 WHERE id = 42', 'ok']], rows: { d: [{ c: ['(17,3)', '42', '250', '100', '205'], id: 'v1x', tag: '^v1' }, { c: ['(17,9)', '42', '280', '205', '—'], id: 'v2', tone: 'purple', tag: '*v2 · uncommitted' }] } },
        { text: 'The report started earlier, so its snapshot still sees <b>v1</b>. No waiting, no lock. Readers never block writers, and writers never block readers.', '+log': [['R', 'SELECT price … id=42', 'ok', '→ 250 (still v1)']], rows: { d: [{ c: ['(17,3)', '42', '250', '100', '205'], id: 'v1x', tag: '^v1 · visible to report', hl: true }, { c: ['(17,9)', '42', '280', '205', '—'], id: 'v2', tone: 'purple', tag: '*v2' }] } },
        { text: 'After 205 commits, new transactions see <b>v2</b>. Which version you see depends on your <b>snapshot</b>, set by the isolation level.', '+log': [['U', 'COMMIT', 'done'], ['U', '(new tx) SELECT price', 'ok', '→ 280']], rows: { d: [{ c: ['(17,3)', '42', '250', '100', '205'], id: 'v1x', tag: '_v1 · old' }, { c: ['(17,9)', '42', '280', '205', '—'], id: 'v2c', tone: 'green', tag: '+v2 · current' }] } },
      ],
    },
    {
      name: 'VACUUM & bloat',
      engine: 'table',
      cfg: { tables: DISH },
      init: { rows: { d: [{ c: ['(17,3)', '42', '250', '100', '205'], id: 'a' }, { c: ['(17,9)', '42', '280', '205', '—'], id: 'b', tone: 'green' }, { c: ['(18,1)', '43', '120', '150', '310'], id: 'c' }, { c: ['(18,4)', '43', '130', '310', '—'], id: 'd', tone: 'green' }] } },
      steps: [
        { text: 'Once no running transaction can see v1, it\'s a <b>dead tuple</b>: it still takes space in the table <i>and</i> its indexes.', rows: { d: [{ c: ['(17,3)', '42', '250', '100', '205'], id: 'a', dead: true, tag: '!dead' }, { c: ['(17,9)', '42', '280', '205', '—'], id: 'b', tone: 'green' }, { c: ['(18,1)', '43', '120', '150', '310'], id: 'c', dead: true, tag: '!dead' }, { c: ['(18,4)', '43', '130', '310', '—'], id: 'd', tone: 'green' }] } },
        { text: '<b>Autovacuum</b> marks that space as reusable (the file doesn\'t shrink) and updates the visibility map, which also enables index-only scans.', rows: { d: [{ c: ['(17,3)', '', '', '', ''], id: 'a2', tone: 'grey', tag: '_free slot' }, { c: ['(17,9)', '42', '280', '205', '—'], id: 'b', tone: 'green' }, { c: ['(18,1)', '', '', '', ''], id: 'c2', tone: 'grey', tag: '_free slot' }, { c: ['(18,4)', '43', '130', '310', '—'], id: 'd', tone: 'green' }] }, ttag: { d: '+vacuumed' } },
        { text: 'Trap: a session left <b>idle in transaction</b> for hours holds an old snapshot. Vacuum can\'t remove anything newer, so dead tuples pile up: <b>bloat</b>.', rows: { d: [{ c: ['(17,3)', '42', '250', '100', '205'], id: 'a', dead: true, tag: '!dead, kept' }, { c: ['(17,9)', '42', '280', '205', '402'], id: 'b3', dead: true, tag: '!dead, kept' }, { c: ['(17,12)', '42', '300', '402', '577'], id: 'e', dead: true, tag: '!dead, kept' }, { c: ['(19,2)', '42', '310', '577', '—'], id: 'f', tone: 'green' }] }, ttag: { d: '!bloat: old snapshot pinned' } },
        { text: 'Fix: set <code>idle_in_transaction_session_timeout</code>, keep transactions short, tune autovacuum on hot tables, and watch <code>n_dead_tup</code> and the oldest <code>xmin</code>.', note: '^VACUUM FULL / pg_repack really shrink a table, but FULL takes an exclusive lock.' },
      ],
    },
  ],
};
