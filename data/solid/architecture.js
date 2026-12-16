export default {
  title: 'Clean architecture & Repository',
  brain: `Picture an <b>onion</b>. At the centre are your <b>business rules</b> (entities and use cases), written in plain TypeScript with no Express, no Postgres, no AWS SDK. Around them are <b>ports</b> (interfaces the core needs). On the outside are <b>adapters</b>: HTTP controllers, Lambda handlers, Postgres repositories, SQS publishers. The one rule is that <b>dependencies point inward</b>. The core never imports the outside. You can then swap Express for Lambda, or Postgres for DynamoDB, without touching what the business actually does.`,
  resume: `Serverless backends (Lambda handlers as thin adapters), repositories over Postgres/DynamoDB, and swapping LLM providers in the loan pipeline. Expect "how do you structure a Node backend?", "what is hexagonal architecture?", "what's the Repository pattern?" and "is this over-engineering for a small service?"`,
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
};
