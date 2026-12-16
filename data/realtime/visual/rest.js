export default {
  engine: 'seq',
  cfg: { actors: [{ id: 'c', label: 'Mobile app', tone: 'grey' }, { id: 'api', label: 'Orders API', tone: 'amber' }, { id: 'db', label: 'Database', tone: 'blue' }] },
  card: {
    emoji: '📚',
    hook: 'A library: every book has an address (URL), everyone uses the same few verbs (GET, POST, PUT, PATCH, DELETE), and the answers come on standard slips (status codes).',
    facts: [
      'Nouns in URLs, verbs from HTTP. <code>POST /orders</code>, <code>GET /orders/42</code>, <code>POST /orders/42/cancellation</code>.',
      'Status codes: 201 created, 202 accepted (async), 400/422 bad input, 401 vs 403, 404, 409 conflict, 429 slow down.',
      'Retries are normal: PUT/DELETE are idempotent; make POST safe with an <b>Idempotency-Key</b>.',
    ],
    trap: 'Returning 200 for everything with <code>{ success: false }</code>: clients, caches and alerts can\'t tell failures apart.',
  },
  scenarios: [
    {
      name: 'Create & read',
      code: `POST /orders            Idempotency-Key: 7c1e…   → 201 Created  Location: /orders/42
GET  /orders/42                                    → 200 { id: 42, status: "PLACED", total: { amount: 62000, currency: "INR" } }
POST /orders/42/cancellation                       → 409 { type: "/problems/already-shipped", title: "Order already shipped" }`,
      steps: [
        { text: '<code>POST /orders</code> creates a resource. The server assigns the id and returns <b>201</b> with a <code>Location</code> header.', line: 1, msgs: [['c', 'api', 'POST /orders'], ['api', 'db', 'INSERT'], ['api', 'c', '201 · Location /orders/42', 'res']] },
        { text: '<code>GET</code> is safe and cacheable. An <code>ETag</code> lets the next request get <b>304 Not Modified</b>.', line: 2, '+msgs': [['c', 'api', 'GET /orders/42'], ['api', 'c', '200 · ETag "v3"', 'res'], ['c', 'api', 'GET … If-None-Match: "v3"'], ['api', 'c', '304 Not Modified', 'res']] },
        { text: 'An action that isn\'t CRUD becomes a sub-resource. If the state doesn\'t allow it, answer <b>409</b> with a Problem Details body.', line: 3, '+msgs': [['c', 'api', 'POST /orders/42/cancellation'], ['api', 'c', '409 already shipped', 'fail']] },
      ],
    },
    {
      name: 'Safe retry',
      steps: [
        { text: 'The app sends <code>POST /orders</code> with <code>Idempotency-Key: 7c1e</code>. The order is created…', msgs: [['c', 'api', 'POST /orders (key 7c1e)'], ['api', 'db', 'INSERT order + key 7c1e'], ['api', 'c', '201', 'fail']] },
        { text: '…but the response is lost on a flaky network. The app <b>retries with the same key</b>.', '+msgs': [['c', 'api', 'POST /orders (key 7c1e) retry']] },
        { text: 'The API finds the key and <b>replays the stored response</b>. One order, not two.', '+msgs': [['api', 'db', 'key 7c1e exists'], ['api', 'c', '201 (replayed) · /orders/42', 'res']], note: '+Idempotency keys turn "retry" from risky into routine.' },
      ],
    },
  ],
};
