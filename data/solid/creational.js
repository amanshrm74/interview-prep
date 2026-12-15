export default {
  title: 'Creational patterns',
  brain: `Creational patterns answer one question: <b>who builds the object, and how?</b><br>A <b>Factory</b> is an order counter. You say "a payment provider for UPI" and get the right object back without knowing how it's assembled.<br>A <b>Builder</b> is a sandwich line. You add ingredients step by step, then call <code>build()</code> and get a valid sandwich, with no 12-argument constructor.<br>A <b>Singleton</b> is the one coffee machine shared by the office. In Node, that's usually just a module-level instance. It's handy for a DB pool, and dangerous when it hides global state.`,
  resume: `Creating the right provider per tenant/region, building complex LLM requests or SQL queries, and sharing one DB connection pool or SDK client across Lambda invocations are all creational decisions you've made. Expect "Factory vs Abstract Factory?", "when is Singleton an anti-pattern?" and "how do you implement Singleton in Node?"`,
  scene: {
    nodes: [
      { id: 'cli', text: 'Checkout', tone: 'purple', w: 1.3, pos: [-5.4, 0], size: 1, mpos: [0, -7.8] },
      { id: 'fac', text: 'PaymentProviderFactory\ncreate(method, region)', tone: 'amber', w: 2.3, pos: [-1.8, -1.8], size: 1, mpos: [0, -5] },
      { id: 'upi', icon: 'r-internet', label: 'UpiProvider', pos: [1.6, -3], mpos: [-2.2, -2.4], size: 1 },
      { id: 'card', icon: 'r-internet', label: 'CardProvider', pos: [3.4, -0.8], mpos: [0, -2.2], size: 1 },
      { id: 'bld', text: 'LlmRequestBuilder\n.system().examples()\n.schema().build()', tone: 'blue', w: 2.1, pos: [-1.8, 2.2], size: 1, mpos: [2.2, -2.4] },
      { id: 'pool', icon: 'r-rdsproxy', label: 'DB pool (one per process)', pos: [6, 1], mpos: [0, 1.2] },
    ],
    links: [['cli', 'fac'], ['fac', 'upi'], ['fac', 'card'], ['cli', 'bld'], ['upi', 'pool', { dashed: true }], ['card', 'pool', { dashed: true }]],
    scenarios: [
      {
        name: 'Factory',
        steps: [
          { text: 'Checkout needs a provider but shouldn\'t know construction details (keys, region endpoints, retries).', flows: [{ from: 'cli', to: 'fac', label: 'create("upi", "IN")' }] },
          { text: 'The <b>factory</b> picks and configures the right implementation; Checkout only sees the <code>PaymentProvider</code> interface.', flows: [{ from: 'fac', to: 'upi', kind: 'res', label: 'new UpiProvider(cfg)' }] },
          { text: 'Adding a provider changes the factory (or a registry), not every caller — creation logic lives in one place.', flows: [{ from: 'fac', to: 'card', kind: 'res' }] },
        ],
      },
      {
        name: 'Builder',
        steps: [
          { text: 'An LLM request has many optional parts: system prompt, examples, schema, temperature, tools, max tokens.', flows: [{ from: 'cli', to: 'bld' }] },
          { text: 'A <b>builder</b> sets them fluently and validates in <code>build()</code> (e.g. schema required for extraction) — no telescoping constructors or half-valid objects.', flows: [{ from: 'bld', to: 'cli', kind: 'res', label: 'valid request', bend: 0.6 }] },
        ],
      },
      {
        name: 'Singleton',
        steps: [
          { text: 'Each provider needs a DB connection pool. Creating one per request would exhaust connections.', flows: [{ from: 'upi', to: 'pool', kind: 'fail', label: 'new pool?' }] },
          { text: 'One pool per process — in Node, a module-level instance (modules are cached), created at Lambda init and reused while warm.', flows: [{ from: 'upi', to: 'pool', kind: 'data' }, { from: 'card', to: 'pool', kind: 'data' }], badges: { pool: 'shared' } },
          { text: 'Pass it in via DI rather than importing it everywhere — otherwise it\'s hidden global state that makes tests leak.', focus: ['pool'] },
        ],
      },
    ],
  },
  limits: [
    ['Factory Method / simple factory', 'Encapsulate which concrete class to create'],
    ['Abstract Factory', 'Create families of related objects (e.g. AWS vs GCP adapters, light vs dark UI kit)'],
    ['Builder', 'Step-by-step construction of complex objects; validate at build()'],
    ['Singleton', 'One instance per process; in Node: module scope (cached by the module system)'],
    ['Prototype', 'Clone an existing configured object (structuredClone in JS)'],
  ],
  concepts: [
    { h: 'Factory', html: `<pre><code>const providers: Record&lt;Method, (c: Cfg) =&gt; PaymentProvider&gt; = {
  upi:  (c) =&gt; new UpiProvider(c.upi),
  card: (c) =&gt; new CardProvider(c.card),
}
export const createProvider = (m: Method, c: Cfg) =&gt; providers[m](c)</code></pre>` },
    { h: 'Builder', html: `<pre><code>const req = new LlmRequestBuilder()
  .system(EXTRACT_PROMPT)
  .examples(fewShots)
  .schema(LoanSchema)
  .temperature(0)
  .build()        // throws if schema missing</code></pre>` },
    { h: 'Singleton in Node', html: `<pre><code>// db.ts — module scope: created once per process / Lambda env
export const pool = new Pool({ max: 5 })</code></pre><p>Then inject it where possible so tests can substitute it.</p>` },
    { h: 'When Singleton hurts', html: '<p>Hidden global mutable state, order-dependent tests, impossible to vary per tenant. Prefer DI of a shared instance.</p>' },
    { h: 'TypeScript-friendly alternatives', html: '<p>Object literals, factory functions and option objects (with defaults) often replace class-heavy patterns.</p>' },
  ],
  use: [
    'Factory: choosing implementations by type/config/tenant',
    'Builder: complex requests, queries, test data',
    'Singleton: expensive shared resources (pools, SDK clients)',
  ],
  avoid: [
    'Singletons holding mutable request/user state',
    'Factories for objects with one implementation',
    'Builders for objects with two fields',
  ],
  failures: [
    { w: 'Data leaks between users', why: 'Mutable singleton state across requests.', fix: 'Request-scoped objects; stateless singletons only.' },
    { w: 'DB connection exhaustion', why: 'New pool/client per request.', fix: 'One per process (module scope / init).' },
    { w: 'Tests interfere with each other', why: 'Imported global singletons.', fix: 'Inject instances; reset per test.' },
  ],
  qa: [
    { q: 'Factory vs Abstract Factory?', a: '<p>A factory (method) decides which single concrete class to instantiate. An abstract factory creates a family of related objects that must be used together (e.g. an AWS factory producing queue, storage and email adapters consistently).</p>' },
    { q: 'How do you implement a Singleton in Node, and when is it a bad idea?', a: '<p>Export an instance from a module — Node caches modules, so it\'s created once per process (once per Lambda execution environment). It\'s bad when it holds mutable shared state or is imported deep in business logic, making tests and multi-tenancy hard; inject it instead.</p>' },
    { q: 'When would you use a Builder?', a: '<p>When construction has many optional parts or ordering/validation rules — LLM requests, SQL query builders, test data builders — giving readable code and validation at build time.</p>' },
  ],
  pitch: `Creational patterns centralise how objects get built. A factory, often just a typed map of constructor functions, turns a payment method and region into the right provider, so callers only see the interface. Builders handle objects with many optional parts, like an LLM request, and validate everything in build(). For singletons in Node I use module scope: one DB pool or SDK client per process, created at Lambda init. I still inject it rather than importing it deep in business logic, and singletons never hold per-request state.`,
  related: ['dip', 'structural', 'ocp', 'architecture'],
  connects: [
    { s: 'dip', dir: 'in', how: 'Factories live at the composition root', why: 'Wiring in one place.' },
    { s: 'ocp', dir: 'out', how: 'Registry-based factories', why: 'Add variants without editing callers.' },
    { s: 'data/pooling', dir: 'out', how: 'One pool per process', why: 'Avoid connection exhaustion.' },
    { s: 'aws/lambda', dir: 'in', how: 'Init-time singletons reused when warm', why: 'Faster invocations.' },
    { s: 'ai/prompting', dir: 'out', how: 'Request builders for LLM calls', why: 'Readable, validated requests.' },
  ],
  viz: [
    { nodes: [['c', null, 'caller', 0, 0.8, { tone: 'purple' }], ['f', null, 'factory', 2.4, 0.8, { tone: 'amber' }], ['a', null, 'Upi', 4.8, 0, { tone: 'blue' }], ['b', null, 'Card', 4.8, 1.6, { tone: 'blue' }]], edges: [['c', 'f', 'req'], ['f', 'a', 'res'], ['f', 'b', 'res']] },
    { nodes: [['s', null, '.system()', 0, 0.8, { tone: 'blue' }], ['e', null, '.examples()', 1.8, 0.8, { tone: 'blue' }], ['sc', null, '.schema()', 3.6, 0.8, { tone: 'blue' }], ['b', null, '.build() ✓', 5.4, 0.8, { tone: 'green' }]], edges: [['s', 'e', 'res'], ['e', 'sc', 'res'], ['sc', 'b', 'res']], seq: true },
    { nodes: [['m', null, 'db.ts module', 0, 0.8, { tone: 'amber' }], ['a', null, 'import A', 3, 0, { tone: 'grey' }], ['b', null, 'import B', 3, 1.6, { tone: 'grey' }]], edges: [['m', 'a', 'res', 'same pool'], ['m', 'b', 'res', 'same pool']] },
    { nodes: [['s', null, 'singleton with\ncurrentUser ✗', 0, 0.8, { tone: 'red' }], ['r', null, 'request-scoped ✓', 3.2, 0.8, { tone: 'green' }]] },
    { nodes: [['o', null, '{ retries: 3, ...opts }', 0, 0.8, { tone: 'green' }]], notes: [[3.4, 0.8, 'option objects often beat classes']] },
  ],
};
