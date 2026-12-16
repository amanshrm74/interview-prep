// Zero-downtime migrations: renovate the kitchen while it stays open.
export default {
  card: {
    emoji: '🏗️',
    hook: 'Renovate the kitchen while it stays open: install the new stove next to the old one (expand), move over gradually, remove the old one later (contract).',
    facts: [
      '<b>Expand → migrate → contract</b> across releases, so old and new app versions both work during a rolling deploy.',
      'Backfill in <b>small batches</b>. Add columns nullable (no table rewrite). Add constraints <code>NOT VALID</code>, then <code>VALIDATE</code>.',
      'Indexes: <code>CREATE INDEX CONCURRENTLY</code>. All DDL: set <code>lock_timeout</code> and retry.',
    ],
    trap: 'An ALTER waiting behind one long query blocks <i>every</i> query queued after it: a full outage from a millisecond-long change.',
  },
  scenarios: [
    {
      name: 'Expand → contract',
      engine: 'lanes',
      cfg: { max: 5, unit: '', tick: 1, lanes: [{ id: 'old', label: 'column phone', tone: 'grey' }, { id: 'new', label: 'column phone_e164', tone: 'green' }, { id: 'app', label: 'app version', tone: 'amber' }, { id: 'bf', label: 'backfill job', tone: 'purple' }] },
      code: `-- release 1: expand (metadata-only, instant)
ALTER TABLE customers ADD COLUMN phone_e164 text;
-- app v2 writes BOTH columns, still reads phone
-- backfill in batches of 5,000 with pauses
UPDATE customers SET phone_e164 = normalize(phone)
WHERE id IN (SELECT id FROM customers WHERE phone_e164 IS NULL LIMIT 5000);
-- release 3: read new column; release 4: contract
ALTER TABLE customers DROP COLUMN phone;`,
      steps: [
        { text: '<b>Expand</b>: add the new column as nullable with no default rewrite. It\'s metadata-only, so instant.', line: 2, bars: [{ lane: 'old', from: 0, to: 1, t: 'read + write', tone: 'grey' }, { lane: 'app', from: 0, to: 1, t: 'v1', tone: 'amber' }, { lane: 'new', from: 0.9, to: 1, t: '', tone: 'green' }], marks: [{ at: 1, t: 'release 1' }] },
        { text: 'Deploy <b>app v2</b>: it writes both columns but still reads the old one. v1 and v2 run side by side during the rolling deploy without errors.', line: 3, '+bars': [{ lane: 'old', from: 1, to: 3, t: 'read + write' , tone: 'grey' }, { lane: 'new', from: 1, to: 2, t: 'write only', tone: 'green' }, { lane: 'app', from: 1, to: 1.3, t: 'v1+v2', tone: 'amber' }, { lane: 'app', from: 1.3, to: 3, t: 'v2', tone: 'amber' }], marks: [{ at: 1, t: 'release 1' }, { at: 1.3, t: 'release 2' }] },
        { text: '<b>Backfill</b> existing rows in small batches (e.g. 5,000 per transaction, with pauses), so locks stay short and replicas keep up.', line: '5-6', '+bars': [{ lane: 'bf', from: 1.4, to: 2.8, t: 'batches of 5,000…', tone: 'purple' }] },
        { text: 'Switch reads to the new column, then stop writing the old one. <b>Contract</b> in a later release: drop <code>phone</code> once nothing uses it.', line: '7-8', '+bars': [{ lane: 'new', from: 2, to: 5, t: 'read + write', tone: 'green' }, { lane: 'app', from: 3, to: 5, t: 'v3 → v4', tone: 'amber' }, { lane: 'old', from: 3, to: 4, t: 'unused', tone: 'grey', dash: true }], marks: [{ at: 1, t: 'release 1' }, { at: 3, t: 'release 3' }, { at: 4, t: '!DROP' }], total: '+zero downtime, rollback-safe at every step' },
      ],
    },
    {
      name: 'Lock queue outage',
      engine: 'swim',
      cfg: { sessions: [{ id: 'Q', label: 'analytics query', tone: 'grey' }, { id: 'M', label: 'migration', tone: 'red' }, { id: 'A', label: 'app requests', tone: 'blue' }] },
      steps: [
        { text: 'A 10-minute analytics query is reading <code>customers</code> (it holds a light ACCESS SHARE lock).', log: [['Q', 'SELECT … FROM customers JOIN … (10 min)', 'ok', 'running…']] },
        { text: 'The migration runs <code>ALTER TABLE customers …</code>, which needs <b>ACCESS EXCLUSIVE</b>. It can\'t get it, so it <b>waits in the lock queue</b>.', '+log': [['M', 'ALTER TABLE customers ADD COLUMN …', 'wait', 'needs ACCESS EXCLUSIVE']], waits: [['M', 'Q']] },
        { text: 'Every <b>new</b> query on customers now queues <b>behind the waiting ALTER</b>, even simple SELECTs. The table is effectively down, though the ALTER itself would take milliseconds.', '+log': [['A', 'SELECT * FROM customers WHERE id = 7', 'wait'], ['A', 'UPDATE customers SET …', 'wait'], ['A', 'SELECT … (×2,000)', 'wait', 'pool exhausted, 5xx']], waits: [['M', 'Q'], ['A', 'M']], note: '!A queued ACCESS EXCLUSIVE blocks everyone behind it.' },
        { text: 'Fix: <code>SET lock_timeout = \'3s\'</code> before DDL, so the ALTER gives up quickly and retries with backoff. Run DDL off-peak, and kill or avoid long queries on the primary.', log: [['Q', 'SELECT … (10 min)', 'ok', 'running…'], ['M', "SET lock_timeout = '3s'; ALTER TABLE …", 'err', 'gave up after 3 s, retry later'], ['A', 'SELECT * FROM customers WHERE id = 7', 'ok', 'not blocked']], waits: [], note: '+Fail fast and retry, instead of queueing and blocking.' },
      ],
    },
    {
      name: 'Big index safely',
      engine: 'lanes',
      cfg: { max: 60, unit: 'min', tick: 10, lanes: [{ id: 'ix', label: 'index build', tone: 'purple' }, { id: 'w', label: 'app writes', tone: 'blue' }] },
      code: `CREATE INDEX orders_customer_idx ON orders (customer_id);            -- ❌ blocks writes
CREATE INDEX CONCURRENTLY orders_customer_idx ON orders (customer_id); -- ✅ writes continue
-- if it fails: index is INVALID → DROP INDEX CONCURRENTLY …; retry
ALTER TABLE orders ADD CONSTRAINT fk_c FOREIGN KEY (customer_id) REFERENCES customers NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT fk_c;   -- scans without blocking writes`,
      steps: [
        { text: 'A plain <code>CREATE INDEX</code> on a 500 M-row table <b>blocks writes</b> for the whole build: 40 minutes of failed inserts.', line: 1, bars: [{ lane: 'ix', from: 0, to: 40, t: 'CREATE INDEX (SHARE lock)', tone: 'purple' }, { lane: 'w', from: 0, to: 40, t: 'INSERT/UPDATE blocked', tone: 'red' }, { lane: 'w', from: 40, to: 60, t: 'ok', tone: 'green' }], total: '!40 min write outage' },
        { text: '<code>CONCURRENTLY</code> builds while writes continue (two passes over the table, so slower). It can\'t run inside a transaction block.', line: 2, bars: [{ lane: 'ix', from: 0, to: 55, t: 'CREATE INDEX CONCURRENTLY · 2 passes', tone: 'purple' }, { lane: 'w', from: 0, to: 60, t: 'writes keep flowing', tone: 'green' }], total: '+no write outage' },
        { text: 'If it fails, it leaves an <b>INVALID</b> index: check <code>pg_index.indisvalid</code>, drop it and retry. Same idea for constraints: add <code>NOT VALID</code>, then <code>VALIDATE</code>.', line: '3-5', note: '^Migrations tools (and CI checks like squawk) catch unsafe DDL before production.' },
      ],
    },
  ],
};
