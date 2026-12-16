export default {
  title: 'Single Responsibility Principle',
  brain: `A <b>Swiss-army knife</b> is handy until one blade breaks and the whole tool goes back for repair. SRP says a module should have <b>one reason to change</b>, meaning it answers to <b>one actor</b>: finance, ops or compliance. It doesn't mean "one function". It means "one job, one boss". When the tax rules change, only the tax module should be edited and redeployed, and the email template designer should never break invoices.`,
  resume: `Express handlers that validate, query the DB, call payment APIs, build emails and log, all in 200 lines, are the classic violation you've probably refactored. Interviewers show a "god class" and ask "what's wrong and how would you split it?"`,
  limits: [
    ['Definition', '"A module should be responsible to one, and only one, actor" (Robert C. Martin)'],
    ['Smell', 'Class name with "And"/"Manager"/"Utils", many unrelated imports, many reasons for edits'],
    ['Granularity', 'Applies to functions, classes, modules and services'],
    ['Balance', 'Don\'t split into dozens of one-line classes — cohesion matters'],
  ],
  concepts: [
    { h: 'One reason to change', html: '<p>Group things that change together for the same reason; separate things that change for different reasons. That\'s cohesion and coupling in one sentence.</p>' },
    { h: 'Before', html: `<pre><code>class OrderService {
  async place(dto) {
    if (!dto.items.length) throw …        // validation
    const tax = dto.total * 0.18          // pricing / tax
    await db.query('INSERT …')            // persistence
    await stripe.charge(…)                // payments
    await mailer.send(buildHtml(dto))     // notifications
  }
}</code></pre>` },
    { h: 'After', html: `<pre><code>class PlaceOrder {
  constructor(private validator: OrderValidator,
              private pricing: PricingService,
              private orders: OrderRepository,
              private notifier: OrderNotifier) {}
  async execute(dto: NewOrder) {
    this.validator.check(dto)
    const priced = this.pricing.price(dto)
    const order = await this.orders.save(priced)
    await this.notifier.confirmed(order)
    return order
  }
}</code></pre>` },
    { h: 'At service level', html: '<p>The same idea shapes microservices and Lambdas: one function per responsibility (resize image, send email), each deployable and scalable on its own.</p>' },
    { h: 'Testing payoff', html: '<p>Small focused units test with plain inputs and outputs; only the orchestrator needs fakes for its collaborators.</p>' },
  ],
  use: [
    'Large handlers/services touched by several teams',
    'Code where unrelated changes keep colliding',
    'Logic you want to unit test without infrastructure',
  ],
  avoid: [
    'Splitting every function into its own class',
    'Splitting by technical layer only when the real axis is business change',
  ],
  failures: [
    { w: 'Every change risks unrelated features', why: 'God class mixes responsibilities.', fix: 'Split by actor/reason to change.' },
    { w: 'Tests need the whole world mocked', why: 'Logic tangled with I/O.', fix: 'Extract pure logic; orchestrator injects I/O.' },
    { w: 'Code scattered across 40 tiny files', why: 'Over-applied SRP.', fix: 'Keep cohesive things together.' },
  ],
  qa: [
    { q: 'Explain the Single Responsibility Principle.', a: '<p>A module should have one reason to change — it should serve one actor or concern. Mixing pricing, persistence and notifications in one class means changes for different stakeholders collide and break each other. Split by reason to change, and orchestrate from a thin use case.</p>' },
    { q: 'How do you spot SRP violations?', a: '<p>Classes with generic names (Manager, Utils), long import lists spanning DB, HTTP, email and PDF, frequent edits by different teams, and tests that need many unrelated mocks.</p>' },
    { q: 'Does SRP mean a class should have only one method?', a: '<p>No. A class can have many methods as long as they serve the same responsibility (one actor, one reason to change). Splitting into one-method classes destroys cohesion; the goal is grouping what changes together.</p>' },
  ],
  pitch: `To me, SRP means one reason to change, or one actor a module answers to. A 400-line OrderService mixing validation, tax, persistence, payments and emails means a marketing email change can break checkout. I split by reason to change: a validator, a pricing service that's pure and unit-tested in milliseconds, a repository and a notifier, with a thin PlaceOrder use case that reads like the business process. I stop before it becomes dozens of one-line classes, because cohesion matters too.`,
  related: ['ocp', 'dip', 'architecture', 'refactoring'],
  connects: [
    { s: 'architecture', dir: 'out', how: 'Use cases + repositories', why: 'SRP at the architecture level.' },
    { s: 'dip', dir: 'out', how: 'Inject the split collaborators', why: 'Keep the orchestrator testable.' },
    { s: 'refactoring', dir: 'out', how: 'Extract Class / Extract Function', why: 'How to get there safely.' },
    { s: 'node/express', dir: 'in', how: 'Thin handlers → services', why: 'Common place for god handlers.' },
    { s: 'aws/lambda', dir: 'out', how: 'One function, one job', why: 'SRP for deployables.' },
  ],
};
