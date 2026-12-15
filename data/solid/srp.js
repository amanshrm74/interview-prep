export default {
  title: 'Single Responsibility Principle',
  brain: `A <b>Swiss-army knife</b> is handy until one blade breaks and the whole tool goes back for repair. SRP says a module should have <b>one reason to change</b>, meaning it answers to <b>one actor</b>: finance, ops or compliance. It doesn't mean "one function". It means "one job, one boss". When the tax rules change, only the tax module should be edited and redeployed, and the email template designer should never break invoices.`,
  resume: `Express handlers that validate, query the DB, call payment APIs, build emails and log, all in 200 lines, are the classic violation you've probably refactored. Interviewers show a "god class" and ask "what's wrong and how would you split it?"`,
  scene: {
    nodes: [
      { id: 'req', icon: 'r-mobileclient', label: 'POST /orders', pos: [-6.2, 0], mpos: [0, -8.6] },
      { id: 'god', text: 'OrderService (400 lines)\nvalidate · price · tax · save\ncharge · email · PDF · log', tone: 'red', w: 2.6, pos: [-2.4, 0], size: 1.15, mpos: [0, -5.4] },
      { id: 'val', text: 'OrderValidator', tone: 'blue', w: 1.6, pos: [1.6, -2.8], size: 0.9, mpos: [-1.9, -2] },
      { id: 'price', text: 'PricingService\n(tax, discounts)', tone: 'amber', w: 1.7, pos: [1.6, -0.9], size: 0.9, mpos: [1.9, -2] },
      { id: 'repo', text: 'OrderRepository', tone: 'purple', w: 1.7, pos: [1.6, 1], size: 0.9, mpos: [-1.9, 0.6] },
      { id: 'notif', text: 'OrderNotifier\n(email/SMS)', tone: 'green', w: 1.6, pos: [1.6, 2.9], size: 0.9, mpos: [1.9, 0.6] },
      { id: 'uc', text: 'PlaceOrder use case\norchestrates', tone: 'grey', w: 1.9, pos: [5, 0], size: 1, mpos: [0, 3.6] },
    ],
    links: [['req', 'god'], ['god', 'val', { dashed: true }], ['god', 'price', { dashed: true }], ['god', 'repo', { dashed: true }], ['god', 'notif', { dashed: true }], ['uc', 'val'], ['uc', 'price'], ['uc', 'repo'], ['uc', 'notif']],
    scenarios: [
      {
        name: 'God class pain',
        steps: [
          { text: 'One <code>OrderService</code> does validation, pricing, tax, persistence, payments, emails, PDFs and logging.', flows: [{ from: 'req', to: 'god' }] },
          { text: 'Marketing asks to change the confirmation email. The edit touches the same file as tax logic — a merge conflict with the finance team\'s change.', flows: [{ from: 'god', to: 'notif', kind: 'fail', label: 'email change' }, { from: 'god', to: 'price', kind: 'fail', label: 'tax change', at: 0.3 }], badges: { god: '!3 teams, 1 file' } },
          { text: 'A typo in the email template breaks order creation entirely; tests need a DB, SMTP and payment mocks just to check a discount rule.', badges: { god: '!fragile, hard to test' }, focus: ['god'] },
        ],
      },
      {
        name: 'Split by reason to change',
        steps: [
          { text: 'Split by <b>actor</b>: validation rules (product), pricing &amp; tax (finance), persistence (platform), notifications (marketing).', flows: [{ from: 'god', to: 'val', kind: 'res' }, { from: 'god', to: 'price', kind: 'res' }, { from: 'god', to: 'repo', kind: 'res' }, { from: 'god', to: 'notif', kind: 'res' }] },
          { text: 'A thin <b>PlaceOrder</b> use case orchestrates them — it reads like the business process.', flows: [{ from: 'uc', to: 'val', kind: 'req' }, { from: 'uc', to: 'price', kind: 'req', at: 0.4 }, { from: 'uc', to: 'repo', kind: 'req', at: 0.8 }, { from: 'uc', to: 'notif', kind: 'req', at: 1.2 }] },
          { text: 'Now a tax change edits and tests only PricingService (pure function, unit tested in milliseconds); the email change can\'t break pricing.', focus: ['price'], badges: { price: 'isolated' } },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['a', null, 'changes for finance', 0, 0, { tone: 'amber' }], ['b', null, 'changes for marketing', 0, 1.6, { tone: 'green' }], ['m', null, 'separate modules', 3.4, 0.8, { tone: 'blue' }]], edges: [['a', 'm', 'res'], ['b', 'm', 'res']] },
    { nodes: [['g', null, 'OrderService\n(does everything)', 0, 0.8, { tone: 'red' }]], notes: [[3, 0.3, 'tax · DB · email', 'red'], [3, 1.3, 'payments · PDF · log', 'red']] },
    { nodes: [['u', null, 'PlaceOrder', 0, 0.8, { tone: 'grey' }], ['v', null, 'Validator', 2.8, 0, { tone: 'blue' }], ['p', null, 'Pricing', 2.8, 0.8, { tone: 'amber' }], ['r', null, 'Repository', 2.8, 1.6, { tone: 'purple' }], ['n', null, 'Notifier', 5.2, 0.8, { tone: 'green' }]], edges: [['u', 'v', 'req'], ['u', 'p', 'req'], ['u', 'r', 'req'], ['u', 'n', 'req']] },
    { nodes: [['l1', 'lambda', 'resize', 0, 0.8], ['l2', 'lambda', 'email', 2.2, 0.8], ['l3', 'lambda', 'invoice', 4.4, 0.8]] },
    { nodes: [['p', null, 'price(dto) → total', 0, 0.8, { tone: 'amber' }], ['t', null, 'unit test: no DB, ms', 3.4, 0.8, { tone: 'green' }]], edges: [['p', 't', 'res']] },
  ],
};
