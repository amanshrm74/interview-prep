export default {
  title: 'Clean architecture & Repository',
  brain: `Picture an <b>onion</b>. At the centre are your <b>business rules</b> (entities and use cases), written in plain TypeScript with no Express, no Postgres, no AWS SDK. Around them are <b>ports</b> (interfaces the core needs). On the outside are <b>adapters</b>: HTTP controllers, Lambda handlers, Postgres repositories, SQS publishers. The one rule is that <b>dependencies point inward</b>. The core never imports the outside. You can then swap Express for Lambda, or Postgres for DynamoDB, without touching what the business actually does.`,
  resume: `Serverless backends (Lambda handlers as thin adapters), repositories over Postgres/DynamoDB, and swapping LLM providers in the loan pipeline. Expect "how do you structure a Node backend?", "what is hexagonal architecture?", "what's the Repository pattern?" and "is this over-engineering for a small service?"`,
  scene: {
    nodes: [
      { id: 'http', icon: 'apigw', label: 'HTTP / API Gateway', pos: [-6.2, -2], mpos: [-2.3, -8] },
      { id: 'sqs', icon: 'sqs', label: 'SQS event', pos: [-6.2, 2], mpos: [2.3, -8] },
      { id: 'ctrl', text: 'adapters in:\ncontroller · Lambda handler', tone: 'grey', w: 2.1, pos: [-3.2, -1.4], size: 1, mpos: [0, -5.2] },
      { id: 'uc', text: 'use case: CancelOrder\nentities: Order (rules)', tone: 'purple', w: 2.3, pos: [0.2, 1.4], size: 1.15, mpos: [0, -2.4] },
      { id: 'ports', text: 'ports: OrderRepository\nPaymentGateway · EventPublisher', tone: 'amber', w: 2.5, pos: [3.4, -1.4], size: 1, mpos: [0, 0.4] },
      { id: 'pg', icon: 'r-postgres', label: 'PgOrderRepository', pos: [6.4, -3], mpos: [-2.3, 3.4] },
      { id: 'eb', icon: 'eventbridge', label: 'EventBridgePublisher', pos: [6.4, 2.4], mpos: [2.3, 3.4] },
    ],
    links: [['http', 'ctrl'], ['sqs', 'ctrl'], ['ctrl', 'uc'], ['uc', 'ports'], ['pg', 'ports', { dashed: true }], ['eb', 'ports', { dashed: true }]],
    scenarios: [
      {
        name: 'Request through the layers',
        steps: [
          { text: 'An HTTP request (or an SQS message) hits a thin <b>inbound adapter</b>: parse, validate, map to a command.', flows: [{ from: 'http', to: 'ctrl', label: 'DELETE /orders/42' }, { from: 'sqs', to: 'ctrl', kind: 'msg', at: 0.5 }] },
          { text: 'The <b>use case</b> loads the Order entity through the repository port and applies business rules (can\'t cancel after dispatch).', flows: [{ from: 'ctrl', to: 'uc', kind: 'req' }, { from: 'uc', to: 'ports', kind: 'req', at: 0.8 }] },
          { text: '<b>Outbound adapters</b> implement the ports: Postgres saves, EventBridge publishes OrderCancelled.', flows: [{ from: 'ports', to: 'pg', kind: 'data' }, { from: 'ports', to: 'eb', kind: 'event' }] },
          { text: 'Source dependencies point <b>inward</b>: adapters import the core; the core imports nothing from the outside.', flows: [{ from: 'pg', to: 'ports', kind: 'res', label: 'implements' }, { from: 'eb', to: 'ports', kind: 'res', label: 'implements' }] },
        ],
      },
      {
        name: 'Swap & test',
        steps: [
          { text: 'Same CancelOrder use case serves HTTP and SQS triggers — no duplicated business logic.', flows: [{ from: 'ctrl', to: 'uc', kind: 'req', count: 2, gap: 0.4 }] },
          { text: 'Tests run the use case with in-memory repositories — business rules verified in milliseconds. Moving from Postgres to DynamoDB = a new repository adapter.', badges: { uc: 'framework-free' }, focus: ['uc'] },
        ],
      },
    ],
  },
  limits: [
    ['Layered', 'Presentation → service → data access; simple, common'],
    ['Hexagonal (ports & adapters)', 'Core with ports; adapters for each technology (Cockburn)'],
    ['Clean / Onion', 'Concentric layers; dependencies point inward (Martin, Palermo)'],
    ['Repository', 'Collection-like interface for aggregates: getById, save — hides persistence'],
    ['DDD basics', 'Entities, value objects, aggregates, bounded contexts, ubiquitous language'],
  ],
  concepts: [
    { h: 'Folder shape (Node/TS)', html: `<pre><code>src/orders/
  domain/       Order.ts, OrderStatus.ts        (pure rules)
  application/  CancelOrder.ts, ports.ts        (use cases + interfaces)
  adapters/     http.ts, lambda.ts,
                PgOrderRepository.ts, EbPublisher.ts
  main.ts       composition root (wiring)</code></pre>` },
    { h: 'Repository pattern', html: '<p>Use cases talk to <code>OrderRepository.getById / save</code>, not SQL. Keep repositories per aggregate; avoid generic "BaseRepository with 40 methods" (ISP).</p>' },
    { h: 'Rich domain where it pays', html: '<p>Put invariants on entities (<code>order.cancel()</code> throws after dispatch) instead of anaemic data bags with rules spread in services.</p>' },
    { h: 'Right-sizing', html: '<p>A small CRUD Lambda doesn\'t need four layers. Use the full shape where business rules are rich or infrastructure is likely to change; keep it light elsewhere.</p>' },
    { h: 'Vertical slices', html: '<p>Organise by feature (orders, payments) first, layers inside each — easier to navigate and split into services later.</p>' },
  ],
  use: [
    'Services with real business rules and multiple entry points',
    'Systems likely to swap infrastructure or vendors',
    'Codebases where fast unit tests of rules matter',
  ],
  avoid: [
    'Full clean architecture for trivial CRUD',
    'Leaking ORM entities/SDK types into the core',
    'Generic repositories exposing query builders',
  ],
  failures: [
    { w: 'Business logic duplicated in handlers', why: 'Rules live in adapters.', fix: 'Move into use cases/entities.' },
    { w: 'Domain imports Express/AWS SDK', why: 'Dependencies point outward.', fix: 'Ports in core, adapters outside.' },
    { w: 'Endless boilerplate for simple endpoints', why: 'Over-engineering.', fix: 'Right-size per module.' },
  ],
  qa: [
    { q: 'How do you structure a Node.js backend?', a: '<p>By feature, with a hexagonal shape inside each: framework-free domain and use cases, ports for persistence/messaging/external APIs, adapters for HTTP/Lambda/SQS and for Postgres/DynamoDB/EventBridge, and one composition root wiring them. Thin handlers, rich use cases, fast unit tests, and right-sized for simple modules.</p>' },
    { q: 'What is hexagonal architecture?', a: '<p>Ports and adapters: the application core defines ports (interfaces) for what it needs and offers; adapters implement them for specific technologies (HTTP, queues, databases). The core is independent of frameworks and infrastructure, so you can test it in isolation and swap technologies.</p>' },
    { q: 'What is the Repository pattern?', a: '<p>A collection-like abstraction for loading and saving domain aggregates (getById, save) that hides persistence details, so use cases don\'t contain SQL or SDK calls and can be tested with in-memory implementations.</p>' },
  ],
  pitch: `I structure backends by feature, with a hexagonal shape inside each one. The core holds framework-free entities with their invariants and use cases like CancelOrder, plus the ports they need. Adapters on the outside handle Express routes, Lambda handlers, SQS consumers, Postgres or DynamoDB repositories and EventBridge publishers, and dependencies always point inward. The same use case then serves HTTP and queue triggers, unit tests run in milliseconds with in-memory repositories, and changing a database or LLM vendor is a new adapter. I right-size it, so a trivial CRUD Lambda stays simple.`,
  related: ['dip', 'srp', 'isp', 'refactoring'],
  connects: [
    { s: 'dip', dir: 'in', how: 'Dependencies point inward', why: 'The rule that defines it.' },
    { s: 'srp', dir: 'in', how: 'Use cases with one job', why: 'Cohesive application layer.' },
    { s: 'structural', dir: 'in', how: 'Adapters for every technology', why: 'Ports & adapters.' },
    { s: 'aws/lambda', dir: 'out', how: 'Handlers as inbound adapters', why: 'Serverless clean architecture.' },
    { s: 'data/schema', dir: 'out', how: 'Repositories map aggregates to tables', why: 'Persistence behind ports.' },
    { s: 'reliability/eventsourcing', dir: 'out', how: 'Aggregates + domain events', why: 'DDD building blocks.' },
  ],
  viz: [
    { nodes: [['a', null, 'adapters', 0, 0.8, { tone: 'grey' }], ['p', null, 'ports', 2.2, 0.8, { tone: 'amber' }], ['u', null, 'use cases', 4.2, 0.8, { tone: 'purple' }], ['e', null, 'entities', 6, 0.8, { tone: 'purple' }]], edges: [['a', 'p', 'req'], ['p', 'u', 'req'], ['u', 'e', 'req']], notes: [[3, 2, 'dependencies point inward →']] },
    { nodes: [['h', 'apigw', 'HTTP', 0, 0], ['q', 'sqs', 'SQS', 0, 1.6], ['u', null, 'CancelOrder', 3, 0.8, { tone: 'purple' }]], edges: [['h', 'u', 'req'], ['q', 'u', 'msg']] },
    { nodes: [['u', null, 'use case', 0, 0.8, { tone: 'purple' }], ['r', null, 'OrderRepository\ngetById · save', 3, 0.8, { tone: 'amber' }]], edges: [['u', 'r', 'req']] },
    { nodes: [['o', null, 'order.cancel()\nthrows if dispatched', 0, 0.8, { tone: 'green' }], ['a', null, 'service if-checks\neverywhere ✗', 3.6, 0.8, { tone: 'red' }]] },
    { nodes: [['c', null, 'CRUD Lambda:\nkeep it simple', 0, 0.8, { tone: 'blue' }], ['r', null, 'rich rules:\nfull hexagon', 3.4, 0.8, { tone: 'purple' }]] },
  ],
};
