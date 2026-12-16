// Creational patterns: who builds the object, and how.
export default {
  engine: 'types',
  card: {
    emoji: '🏭',
    hook: 'Factory = an order counter ("a UPI provider, please"). Builder = a sandwich line, step by step. Singleton = the one shared espresso machine.',
    facts: [
      '<b>Factory</b>: hide which class you get and how it\'s configured. The caller asks by need, not by class.',
      '<b>Builder</b>: assemble complex objects step by step with validation at <code>build()</code>; readable, no 10-argument constructors.',
      '<b>Singleton</b>: one instance per process (DB pool, SDK client). In Node a module-level instance is enough, and you still inject it.',
    ],
    trap: 'Singletons as hidden globals: they make tests share state. Create once, then pass it in.',
  },
  scenarios: [
    {
      name: 'Factory',
      code: `function paymentProviderFor(method: 'UPI' | 'CARD' | 'COD', region: Region): PaymentProvider {
  switch (method) {
    case 'UPI':  return new RazorpayUpi(cfg.razorpay[region]);
    case 'CARD': return new StripeCard(cfg.stripe, { threeDS: region === 'IN' });
    case 'COD':  return new CashOnDelivery();
  }
}
const provider = paymentProviderFor('UPI', 'IN');   // checkout never says "new"`,
      steps: [
        { text: 'Checkout asks the factory for "a UPI provider in India". It doesn\'t know which class that is.', line: 8, cards: [{ id: 'c', name: 'Checkout', props: ["paymentProviderFor('UPI', 'IN')"], tone: 'blue' }, { id: 'f', name: 'paymentProviderFor()', props: ['picks class', 'applies region config'], tone: 'purple', via: 'asks' }] },
        { text: 'The factory picks and configures the right object and returns it as the <code>PaymentProvider</code> interface.', line: '2-6', '+cards': [{ id: 'r', name: 'RazorpayUpi', props: ['configured for IN'], tone: 'green', via: 'returns', tag: '+as PaymentProvider' }], on: ['r'], note: '^Adding a provider changes the factory, never the checkout code.' },
      ],
    },
    {
      name: 'Builder',
      code: `const req = new LlmRequestBuilder()
  .model('claude-sonnet')
  .system('Extract invoice fields as JSON.')
  .user(pdfText)
  .jsonSchema(InvoiceSchema)
  .maxTokens(1024)
  .build();          // validates: model set, messages present, tokens within limits`,
      outLabel: 'build()',
      steps: [
        { text: 'An LLM request has many optional parts. A constructor with 10 positional arguments is unreadable and error-prone.', cards: [{ id: 'bad', name: 'new LlmRequest(m, s, u, null, 1024, …)', props: ['which arg is which?'], tone: 'red' }] },
        { text: 'The builder assembles it <b>step by step</b> with named methods.', line: '1-6', cards: [{ id: 'b', name: 'LlmRequestBuilder', props: ['.model()', '.system()', '.user()', '.jsonSchema()', '.maxTokens()'], tone: 'purple' }], hl: { b: ['.model()', '.system()', '.user()', '.jsonSchema()', '.maxTokens()'] } },
        { text: '<code>build()</code> validates once and returns an immutable request.', line: 7, '+cards': [{ id: 'r', name: 'LlmRequest (readonly)', props: ['model', 'messages[2]', 'schema', 'maxTokens: 1024'], tone: 'green', via: 'build()' }], tsc: ['+validated', '+immutable'] },
      ],
    },
    {
      name: 'Singleton',
      code: `// ❌ a new pool per request → hundreds of connections
app.get('/x', async () => { const pool = new Pool(cfg); … });

// ✅ db.ts: one pool per process (module scope)
export const pool = new Pool({ max: 10 });
// …and still inject it, so tests can pass a fake
new OrderRepo(pool);`,
      outLabel: 'connections',
      steps: [
        { text: 'Creating a DB pool <b>per request</b> opens new connections every time, until Postgres refuses them.', line: 2, cards: [{ id: 'r1', name: 'request 1', props: ['new Pool()'], tone: 'red' }, { id: 'r2', name: 'request 2', props: ['new Pool()'], tone: 'red' }, { id: 'r3', name: 'request 3…500', props: ['new Pool()'], tone: 'red' }], tsc: ['!too many clients'] },
        { text: 'One module-level pool per process is shared by everyone. Node\'s module cache makes it a natural singleton.', line: 5, cards: [{ id: 'p', name: 'pool (db.ts)', props: ['max: 10', 'created once'], tone: 'green' }, { id: 'u', name: 'all requests', props: ['reuse pool'], tone: 'blue', via: 'shared' }], tsc: ['+10 connections'] },
        { text: 'Still <b>inject</b> it (<code>new OrderRepo(pool)</code>) rather than importing it deep inside, so tests can pass a fake.', line: 7, note: '~A singleton is about lifetime, not about global access.' },
      ],
    },
  ],
};
