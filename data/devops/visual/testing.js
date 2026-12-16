// Backend testing: a real integration test, and contracts between services.
export default {
  card: {
    emoji: '🏗️',
    hook: 'A layered building inspection: check each brick quickly (unit), check pipes connect to real fittings (integration), check that neighbours\' pipes line up (contract), and walk the whole building once (E2E).',
    facts: [
      '<b>Unit</b>: pure logic, milliseconds. <b>Integration</b>: real Postgres/Redis in containers (Testcontainers), HTTP through the real app (Supertest).',
      '<b>Contract tests</b> (Pact) verify a consumer\'s expectations in the provider\'s pipeline: no shared staging needed.',
      'A few <b>E2E</b> tests for critical journeys. Stub third parties at the boundary.',
    ],
    trap: 'Mocking your own database in "integration" tests: the SQL, constraints and migrations are exactly what you needed to test.',
  },
  scenarios: [
    {
      name: 'Integration test',
      engine: 'seq',
      cfg: { actors: [{ id: 't', label: 'Jest / Vitest', tone: 'purple' }, { id: 'app', label: 'app (Supertest)', tone: 'blue' }, { id: 'pg', label: 'Postgres (Testcontainers)', tone: 'green' }, { id: 'pay', label: 'payment stub', tone: 'amber' }] },
      code: `const pg = await new PostgreSqlContainer('postgres:17').start();
await migrate(pg.getConnectionUri());
const res = await request(app).post('/orders').send({ items: [{ sku: 'BIR-1', qty: 2 }] }).set('Authorization', token);
expect(res.status).toBe(201);
expect(await db.one('SELECT status FROM orders WHERE id = $1', [res.body.id])).toEqual({ status: 'PLACED' });`,
      steps: [
        { text: 'Testcontainers starts a <b>real Postgres</b> and runs the migrations.', line: '1-2', msgs: [['t', 'pg', 'start postgres:17 + migrate'], ['pg', 't', 'ready', 'res']] },
        { text: 'Supertest posts an order through the <b>real</b> middleware, service and repository. Only the payment provider is stubbed.', line: 3, '+msgs': [['t', 'app', 'POST /orders'], ['app', 'pay', 'charge (stub)'], ['pay', 'app', 'ok', 'res'], ['app', 'pg', 'INSERT order'], ['app', 't', '201', 'res']] },
        { text: 'Assert on the response <b>and</b> the database row. Real SQL, real constraints.', line: '4-5', '+msgs': [['t', 'pg', 'SELECT status'], ['pg', 't', 'PLACED ✓', 'res']] },
      ],
    },
    {
      name: 'Contracts & E2E',
      engine: 'pipe',
      cfg: { stages: [{ id: 'c', label: 'consumer tests', sub: 'web app expects GET /orders/:id shape', tone: 'blue' }, { id: 'pact', label: 'contract (Pact)', sub: 'published to broker', tone: 'purple' }, { id: 'p', label: 'provider pipeline', sub: 'orders-api verifies contract', tone: 'amber' }, { id: 'e2e', label: 'few E2E', sub: 'checkout journey', tone: 'green' }] },
      steps: [
        { text: 'The consumer records what it expects from the orders API as a <b>contract</b>.', token: 'pact', status: { c: 'ok', pact: 'ok' }, flow: ['c>pact'] },
        { text: 'The provider\'s pipeline verifies it. Renaming <code>total</code> to <code>amount</code> <b>fails here</b>, before deploy.', token: 'p', status: { c: 'ok', pact: 'ok', p: 'err' }, labels: { p: '✗ field "total" missing' } },
        { text: 'A few E2E tests cover the critical journey end to end; everything else is caught lower and faster.', token: 'e2e', status: { c: 'ok', pact: 'ok', p: 'ok', e2e: 'done' }, labels: {}, note: '+Most bugs caught by fast tests; E2E as a final smoke check.' },
      ],
    },
  ],
};
