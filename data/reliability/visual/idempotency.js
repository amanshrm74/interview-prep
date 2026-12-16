// Idempotency: retries and duplicates are normal; the second time must change nothing.
export default {
  engine: 'seq',
  card: {
    emoji: '🛗',
    hook: 'A lift call button: press it once or ten times, the lift comes once.',
    facts: [
      'Networks drop replies and queues redeliver: delivery is <b>at-least-once</b>, so handlers must be idempotent.',
      '<b>Idempotency key</b>: client sends a unique key; the server stores key → result in the same transaction as the effect, and replays the stored result on retries.',
      'For messages: dedupe table (message id, unique constraint) or naturally idempotent writes (upserts, "set status = PAID").',
    ],
    trap: 'Checking "already processed?" and then doing the work in two separate steps: two concurrent duplicates both pass the check. Use a unique constraint.',
  },
  scenarios: [
    {
      name: 'Retry without double charge',
      cfg: { actors: [{ id: 'app', label: 'App', tone: 'grey' }, { id: 'api', label: 'Payments API', tone: 'amber' }, { id: 'db', label: 'idempotency table', tone: 'blue' }, { id: 'psp', label: 'Card network', tone: 'purple' }] },
      code: `POST /payments   Idempotency-Key: abc123
INSERT INTO idempotency_keys (key, status) VALUES ('abc123', 'IN_PROGRESS');   -- unique
-- charge, then store the response under the same key
UPDATE idempotency_keys SET status = 'DONE', response = $1 WHERE key = 'abc123';`,
      steps: [
        { text: 'The app sends a payment with <code>Idempotency-Key: abc123</code>. The API records the key first.', line: '1-2', msgs: [['app', 'api', 'POST /payments (key abc123)'], ['api', 'db', 'INSERT key abc123']] },
        { text: 'It charges the card and stores the result under the key… but the <b>response is lost</b> on a flaky network.', line: 4, '+msgs': [['api', 'psp', 'charge ₹620'], ['psp', 'api', 'ok', 'res'], ['api', 'db', 'store response'], ['api', 'app', '201 Created', 'fail']] },
        { text: 'The app <b>retries with the same key</b>. The API finds it and returns the stored response: no second charge.', '+msgs': [['app', 'api', 'POST /payments (key abc123) retry'], ['api', 'db', 'key exists → stored response', 'res'], ['api', 'app', '201 Created (replayed)', 'res']], badges: { psp: '+charged once' } },
      ],
    },
    {
      name: 'Duplicate message',
      engine: 'swim',
      cfg: { sessions: [{ id: 'A', label: 'consumer (delivery 1)', tone: 'blue' }, { id: 'B', label: 'consumer (redelivery)', tone: 'purple' }], tables: [{ id: 'p', name: 'processed_messages (message_id UNIQUE)', cols: ['message_id', 'at'], tone: 'green' }] },
      steps: [
        { text: 'SQS delivers message <code>m-77</code> ("award 50 loyalty points"). The consumer inserts the id and applies the effect <b>in one transaction</b>.', log: [['A', "BEGIN; INSERT INTO processed_messages VALUES ('m-77')", 'ok'], ['A', 'UPDATE points SET balance = balance + 50; COMMIT', 'done']], rows: { p: [{ c: ['m-77', '10:00:01'], id: 'm' }] } },
        { text: 'The visibility timeout expired before the delete, so SQS delivers <code>m-77</code> <b>again</b>.', '+log': [['B', "BEGIN; INSERT INTO processed_messages VALUES ('m-77')", 'err', 'unique violation → already done']] },
        { text: 'The duplicate is detected by the <b>unique constraint</b>; the consumer rolls back, deletes the message, and points are awarded once.', '+log': [['B', 'ROLLBACK; delete message', 'ok', 'skipped duplicate']], note: '+Exactly-once effect = at-least-once delivery + idempotent handler.' },
      ],
    },
  ],
};
