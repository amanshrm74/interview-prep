export default {
  title: 'Dependency Inversion & DI',
  brain: `A lamp doesn't care which <b>power station</b> makes its electricity. It depends on the <b>socket standard</b>, and the power company adapts to that standard. DIP says <b>high-level business logic shouldn't depend on low-level details</b> (Postgres, Stripe, SES). Both depend on an <b>abstraction owned by the business side</b>. <b>Dependency injection</b> is simply who plugs things in: the use case receives its collaborators from outside instead of <code>new</code>-ing them itself, so tests can plug in fakes and production can plug in real adapters.`,
  resume: `Swapping OpenAI for Bedrock, SES for another email provider, or Postgres for DynamoDB without rewriting business logic, and unit-testing Lambdas without AWS, are all DIP plus DI. Interviewers ask "difference between DIP, DI and IoC?" and "how do you make a Lambda handler testable?"`,
  scene: {
    nodes: [
      { id: 'uc', text: 'ApproveLoan use case\n(business rules)', tone: 'purple', w: 2.1, pos: [-4, 0], size: 1.1, mpos: [0, -7.2] },
      { id: 'port1', text: 'port: DocumentExtractor', tone: 'amber', w: 2, pos: [-0.4, -1.8], size: 0.95, mpos: [-1.7, -4.2] },
      { id: 'port2', text: 'port: LoanRepository', tone: 'amber', w: 1.9, pos: [-0.4, 1.8], size: 0.95, mpos: [1.7, -4.2] },
      { id: 'oa', icon: 'bedrock', label: 'BedrockExtractor', pos: [3.4, -2.8], mpos: [-2.4, -1.2] },
      { id: 'fake', text: 'FakeExtractor\n(tests)', tone: 'green', w: 1.4, pos: [5.2, -0.8], size: 0.9, mpos: [-0.6, -0.6] },
      { id: 'pg', icon: 'r-postgres', label: 'PgLoanRepository', pos: [3.4, 2.6], mpos: [1.8, -0.8] },
      { id: 'root', text: 'composition root\n(handler / main)', tone: 'grey', w: 1.9, pos: [-4, 3], size: 0.95, mpos: [0, 2.4] },
    ],
    links: [['uc', 'port1'], ['uc', 'port2'], ['oa', 'port1', { dashed: true }], ['fake', 'port1', { dashed: true }], ['pg', 'port2', { dashed: true }], ['root', 'uc']],
    scenarios: [
      {
        name: 'Inverted dependencies',
        steps: [
          { text: 'Without DIP: the use case imports the OpenAI SDK and <code>pg</code> directly — business rules are welded to vendors.', flows: [{ from: 'uc', to: 'oa', kind: 'fail', label: 'import sdk', bend: -0.5 }, { from: 'uc', to: 'pg', kind: 'fail', label: 'import pg', bend: 0.5 }] },
          { text: 'With DIP: the use case defines what it needs as <b>ports</b> (interfaces) in business language.', flows: [{ from: 'uc', to: 'port1', kind: 'req' }, { from: 'uc', to: 'port2', kind: 'req' }] },
          { text: 'Infrastructure <b>implements</b> the ports — arrows of source-code dependency now point <b>toward</b> the business logic.', flows: [{ from: 'oa', to: 'port1', kind: 'res', label: 'implements' }, { from: 'pg', to: 'port2', kind: 'res', label: 'implements' }] },
          { text: 'The <b>composition root</b> (Lambda handler / app bootstrap) wires real adapters into the use case: that\'s dependency injection.', flows: [{ from: 'root', to: 'uc', kind: 'event', label: 'new ApproveLoan(bedrock, pg)' }] },
        ],
      },
      {
        name: 'Swap & test',
        steps: [
          { text: 'Unit tests inject <code>FakeExtractor</code> and an in-memory repository — the business rules run in milliseconds with no network.', flows: [{ from: 'fake', to: 'port1', kind: 'res', label: 'fake' }], badges: { fake: 'ms tests' } },
          { text: 'Switching providers (OpenAI → Bedrock) means writing one new adapter; ApproveLoan is untouched.', flows: [{ from: 'oa', to: 'port1', kind: 'res', label: 'new adapter' }], badges: { uc: 'unchanged' } },
        ],
      },
    ],
  },
  limits: [
    ['DIP', 'High-level modules shouldn\'t depend on low-level modules; both depend on abstractions; abstractions shouldn\'t depend on details'],
    ['DI', 'Technique: pass dependencies in (constructor/parameters) rather than creating them inside'],
    ['IoC', 'General idea: framework/container controls creation and flow (DI is one form)'],
    ['In Node/TS', 'Constructor injection + a composition root; containers optional (tsyringe, InversifyJS, NestJS DI, awilix)'],
    ['Lambda', 'Build dependencies outside the handler (reused across warm invocations), inject into the use case'],
  ],
  concepts: [
    { h: 'Who owns the interface', html: '<p>The abstraction belongs to the business layer and is named in its terms (LoanRepository, DocumentExtractor), not mirrored from a vendor SDK.</p>' },
    { h: 'Constructor injection', html: `<pre><code>class ApproveLoan {
  constructor(private extractor: DocumentExtractor,
              private loans: LoanRepository) {}
  async execute(id: string) { … }
}

// composition root (Lambda)
const useCase = new ApproveLoan(new BedrockExtractor(client),
                                new PgLoanRepository(pool))
export const handler = (e) =&gt; useCase.execute(e.id)</code></pre>` },
    { h: 'Testing', html: '<p>Inject fakes/in-memory implementations for fast unit tests; reserve real adapters for a few integration tests.</p>' },
    { h: 'Containers are optional', html: '<p>Manual wiring in one composition root is often enough in Node. Containers help in large apps (NestJS) but add magic; avoid service-locator calls scattered through code.</p>' },
    { h: 'Don\'t abstract everything', html: '<p>Invert dependencies on volatile/external things (DB, APIs, clock, randomness), not on stable language utilities.</p>' },
  ],
  use: [
    'External services: databases, LLM providers, email, payments, queues',
    'Time and randomness (inject a clock for testable expiry logic)',
    'Anything you want to swap or fake',
  ],
  avoid: [
    'Interfaces mirroring a vendor SDK one-to-one',
    'Global singletons imported deep inside business logic',
    'Service locator calls (container.get) inside domain code',
  ],
  failures: [
    { w: 'Unit tests need AWS credentials', why: 'Business logic creates SDK clients itself.', fix: 'Inject ports; fake them in tests.' },
    { w: 'Vendor switch = rewrite', why: 'Rules coupled to SDK types.', fix: 'Business-owned ports + adapters.' },
    { w: 'Flaky time-based tests', why: 'Date.now() inside logic.', fix: 'Inject a Clock.' },
  ],
  qa: [
    { q: 'DIP vs DI vs IoC?', a: '<p>DIP is a design principle: high-level policy and low-level details both depend on abstractions owned by the policy. DI is a technique: supply dependencies from outside (constructor/parameters). IoC is the broader idea that control of creation/flow is handed to a framework or container; DI containers are one implementation.</p>' },
    { q: 'How do you make a Lambda handler testable?', a: '<p>Keep the handler thin: it parses the event and calls a use case. The use case receives its dependencies (repositories, clients) via its constructor; the handler module wires real implementations once at init. Tests construct the use case with fakes and never touch AWS.</p>' },
    { q: 'Do you need a DI container in Node?', a: '<p>Usually not: constructor injection plus one composition root is simple, explicit and type-safe. Containers (NestJS, tsyringe, awilix) help in large apps with many modules and lifecycles, at the cost of some magic.</p>' },
  ],
  pitch: `Dependency Inversion means business rules don't import vendors. The ApproveLoan use case defines the ports it needs in business language, like DocumentExtractor and LoanRepository. Bedrock and Postgres adapters implement them, so source dependencies point inward. Dependency injection is how the two meet: a composition root, which for Lambda is module init, wires real adapters into the use case, and tests inject fakes and run in milliseconds. Moving from OpenAI to Bedrock was a new adapter, not a rewrite.`,
  related: ['architecture', 'isp', 'srp', 'creational'],
  connects: [
    { s: 'architecture', dir: 'out', how: 'Ports & adapters / clean architecture', why: 'DIP applied system-wide.' },
    { s: 'isp', dir: 'in', how: 'Small client-owned ports', why: 'Inject exactly what\'s needed.' },
    { s: 'creational', dir: 'out', how: 'Factories build adapters at the composition root', why: 'Centralised wiring.' },
    { s: 'aws/lambda', dir: 'in', how: 'Init outside handler, inject into use case', why: 'Fast and testable.' },
    { s: 'ai/apis', dir: 'out', how: 'LLM provider behind a port', why: 'Swap models/providers.' },
    { s: 'react/testing', dir: 'out', how: 'Inject fakes instead of module mocks', why: 'Simpler tests.' },
  ],
  viz: [
    { nodes: [['u', null, 'use case', 0, 0, { tone: 'purple' }], ['d', 'r-postgres', 'pg driver', 0, 1.7]], edges: [['u', 'd', 'fail', 'imports ✗']] },
    { nodes: [['u', null, 'use case', 0, 0.8, { tone: 'purple' }], ['p', null, 'port (owned by\nbusiness)', 2.6, 0.8, { tone: 'amber' }], ['a', 'r-postgres', 'adapter', 5.2, 0.8]], edges: [['u', 'p', 'req'], ['a', 'p', 'res', 'implements']] },
    { nodes: [['r', null, 'composition root', 0, 0.8, { tone: 'grey' }], ['u', null, 'new UseCase(a, b)', 3.2, 0.8, { tone: 'purple' }]], edges: [['r', 'u', 'event', 'inject']] },
    { nodes: [['t', null, 'unit test', 0, 0.8, { tone: 'green' }], ['f', null, 'fakes', 2.6, 0.8, { tone: 'green' }], ['u', null, 'use case', 5.2, 0.8, { tone: 'purple' }]], edges: [['t', 'f', 'req'], ['f', 'u', 'data']] },
    { nodes: [['c', null, 'container.get() in domain ✗', 0, 0.3, { tone: 'red' }], ['k', null, 'inject Clock, Random ✓', 0, 1.5, { tone: 'green' }]] },
  ],
};
