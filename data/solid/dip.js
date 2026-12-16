export default {
  title: 'Dependency Inversion & DI',
  brain: `A lamp doesn't care which <b>power station</b> makes its electricity. It depends on the <b>socket standard</b>, and the power company adapts to that standard. DIP says <b>high-level business logic shouldn't depend on low-level details</b> (Postgres, Stripe, SES). Both depend on an <b>abstraction owned by the business side</b>. <b>Dependency injection</b> is simply who plugs things in: the use case receives its collaborators from outside instead of <code>new</code>-ing them itself, so tests can plug in fakes and production can plug in real adapters.`,
  resume: `Swapping OpenAI for Bedrock, SES for another email provider, or Postgres for DynamoDB without rewriting business logic, and unit-testing Lambdas without AWS, are all DIP plus DI. Interviewers ask "difference between DIP, DI and IoC?" and "how do you make a Lambda handler testable?"`,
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
};
