export default {
  title: 'Backend testing strategy',
  brain: `Testing a backend is a <b>layered inspection of a building</b>. Check each brick quickly and often (<b>unit tests</b> on pure logic). Check that pipes actually connect to real fittings (<b>integration tests</b> against a real Postgres in a container). Check that your building's doors match the neighbours' keys (<b>contract tests</b> between services). And walk through the finished building a few times (<b>E2E tests</b>). Most confidence per rupee comes from integration tests in the middle, so mock the outside world at the boundary, not your own code.`,
  resume: `Jest and Supertest are on your resume. Interviewers ask "how do you test an Express/Lambda service?", "what do you mock?", "how do you test against a database?", "what are contract tests?" and "how do you deal with flaky tests?"`,
  limits: [
    ['Runners', 'Vitest or Jest (Node), node:test built-in; Supertest for HTTP'],
    ['Real dependencies', 'Testcontainers (Postgres, Redis), LocalStack (AWS services), DynamoDB Local'],
    ['HTTP stubs', 'nock, MSW (Node), WireMock'],
    ['Contract testing', 'Pact (consumer-driven), schema checks with OpenAPI'],
    ['Coverage', 'Useful as a signal (find untested areas), harmful as a target'],
  ],
  concepts: [
    { h: 'Testing trophy for backends', html: '<p>Static checks (TS, lint) → many fast unit tests for pure logic → the bulk of confidence from integration tests through real HTTP and a real DB → a few E2E tests.</p>' },
    { h: 'Supertest example', html: `<pre><code>it('creates an order', async () =&gt; {
  nock('https://payments.example').post('/charge').reply(200, { id: 'ch_1' })
  const res = await request(app)
    .post('/orders')
    .set('Authorization', \`Bearer \${token}\`)
    .send({ items: [{ sku: 'A1', qty: 2 }] })
  expect(res.status).toBe(201)
  expect(await db.order.count()).toBe(1)
})</code></pre>` },
    { h: 'What to mock', html: '<p>Mock things you don\'t own at the network boundary (third-party APIs, LLM providers) and time/randomness. Don\'t mock your own repositories in integration tests — that\'s where SQL bugs hide.</p>' },
    { h: 'Testing async & Lambda', html: '<p>Test handlers as thin adapters calling use cases; test use cases with fakes; integration-test consumers by publishing to LocalStack SQS or invoking the handler with a sample event.</p>' },
    { h: 'Flaky tests', html: '<p>Isolate state, avoid sleeps (poll with timeouts), control time with fake timers, quarantine and fix flakes quickly — a flaky suite trains people to ignore red.</p>' },
  ],
  use: [
    'Unit tests for business rules and mappers',
    'Integration tests through HTTP + real DB in containers',
    'Contract tests between independently deployed services',
  ],
  avoid: [
    'Mocking everything (green tests, broken prod)',
    'Hundreds of slow E2E tests',
    'Coverage percentage as the goal',
  ],
  failures: [
    { w: 'SQL bug reached production', why: 'Repositories mocked in all tests.', fix: 'Integration tests with real Postgres.' },
    { w: 'Provider change broke consumer', why: 'No contract tests.', fix: 'Pact / schema verification in provider CI.' },
    { w: 'Flaky suite ignored', why: 'Shared state, sleeps.', fix: 'Isolation, polling, quarantine.' },
    { w: 'Slow CI', why: 'Everything is E2E.', fix: 'Shift down to integration/unit; parallelise.' },
  ],
  qa: [
    { q: 'How do you test a Node/Express API?', a: '<p>Unit tests for pure business logic; integration tests that call the real app via Supertest with a real Postgres/Redis in Testcontainers and third-party HTTP stubbed with nock/MSW, asserting on responses and DB state; contract tests for inter-service APIs; a few E2E tests against staging. All gate CI.</p>' },
    { q: 'What are contract tests?', a: '<p>Tests that verify two independently deployed services agree on their API: the consumer specifies the requests and responses it relies on, and the provider verifies it satisfies them in its own pipeline, catching breaking changes without full end-to-end environments.</p>' },
    { q: 'How do you handle flaky tests?', a: '<p>Treat them as bugs: find shared state, timing assumptions or external dependencies; replace sleeps with polling, use fake timers, isolate data per test; quarantine temporarily with an owner, and track flake rates.</p>' },
  ],
  pitch: `For backends I put most confidence in integration tests. Supertest drives the real Express app, Testcontainers provides real Postgres and Redis, and LocalStack covers SQS and S3, so SQL and wiring bugs surface. Only third-party APIs like payments or LLM providers are stubbed, at the network boundary with nock or MSW. Pure business rules get fast unit tests, services that deploy independently get contract tests, and a handful of E2E journeys run against staging. Everything gates CI, and flaky tests are treated as bugs, never ignored.`,
  related: ['cicd', 'docker', 'react/testing', 'node/express'],
  connects: [
    { s: 'react/testing', dir: 'both', how: 'Same philosophy: test behaviour, mock at the boundary', why: 'Full-stack consistency.' },
    { s: 'node/express', dir: 'in', how: 'Export app without listen() for Supertest', why: 'Testable server.' },
    { s: 'docker', dir: 'in', how: 'Testcontainers runs real dependencies', why: 'Realistic tests.' },
    { s: 'cicd', dir: 'out', how: 'Tests as required checks', why: 'Gate merges and deploys.' },
    { s: 'solid/dip', dir: 'in', how: 'Inject fakes into use cases', why: 'Fast unit tests.' },
    { s: 'ai/evals', dir: 'out', how: 'Evals for non-deterministic AI parts', why: 'Tests for LLM features.' },
  ],
};
