export default {
  title: 'Event patterns',
  brain: `These patterns are about <b>how parts talk without knowing each other</b>.<br><b>Observer</b> is a newsletter. Subscribers sign up, and the publisher just announces.<br><b>Pub/Sub</b> is the same through a post office (a broker), so publishers and subscribers never meet and can even live in different services.<br><b>Mediator</b> is an air-traffic controller. Planes don't talk to each other, only to the tower.<br><b>Chain of Responsibility</b> is a complaint passed up the desks (agent, supervisor, manager). Each one handles it or passes it on, which is exactly how <b>Express middleware</b> works.`,
  resume: `Your Socket.io notification engine (observers per connection), Node EventEmitter, SNS/EventBridge fan-out (pub/sub), Redux store subscriptions, and the Express middleware chain you built at Publicis Sapient (chain of responsibility). Expect "Observer vs Pub/Sub?" and "what pattern is Express middleware?"`,
  scene: {
    nodes: [
      { id: 'pub', text: 'OrderService\nemit("order.paid")', tone: 'purple', w: 2, pos: [-5, 0], size: 1.05, mpos: [0, -7.8] },
      { id: 'bus', icon: 'eventbridge', label: 'Event bus / broker', pos: [-1.4, 0], mpos: [0, -5] },
      { id: 's1', icon: 'lambda', label: 'Notifications', pos: [2.2, -2.8], mpos: [-2.3, -2.4] },
      { id: 's2', icon: 'lambda', label: 'Loyalty points', pos: [3.4, 0], mpos: [0, -2.2] },
      { id: 's3', icon: 'lambda', label: 'Analytics', pos: [2.2, 2.8], mpos: [2.3, -2.4] },
      { id: 'mw', text: 'auth → rateLimit →\nvalidate → handler', tone: 'amber', w: 2.1, pos: [-1.4, 3], size: 0.95, mpos: [0, 1] },
      { id: 'med', text: 'Mediator: CheckoutForm\ncoordinates widgets', tone: 'blue', w: 2.2, pos: [6.4, 0.4], size: 0.95, mpos: [0, 3.8] },
    ],
    links: [['pub', 'bus'], ['bus', 's1'], ['bus', 's2'], ['bus', 's3'], ['pub', 'mw', { dashed: true }]],
    scenarios: [
      {
        name: 'Observer / Pub-Sub',
        steps: [
          { text: 'OrderService announces <code>order.paid</code>. It doesn\'t know who cares — no imports of notification, loyalty or analytics code.', flows: [{ from: 'pub', to: 'bus', kind: 'event', label: 'order.paid' }] },
          { text: 'Subscribers react independently. In-process: EventEmitter (Observer). Across services: SNS/EventBridge (Pub/Sub) with retries and DLQs.', flows: [{ from: 'bus', to: 's1', kind: 'event' }, { from: 'bus', to: 's2', kind: 'event' }, { from: 'bus', to: 's3', kind: 'event' }] },
          { text: 'Adding fraud checks = a new subscriber; OrderService is untouched (OCP). Trade-off: the overall flow is harder to see — document events and trace them.', flows: [{ from: 'bus', to: 's2', kind: 'fail', label: 'one fails → retry/DLQ' }] },
        ],
      },
      {
        name: 'Chain of Responsibility',
        steps: [
          { text: 'An HTTP request passes a <b>chain</b> of handlers: auth, rate limit, validation, then the route handler.', flows: [{ from: 'pub', to: 'mw', kind: 'req', bend: -0.4 }] },
          { text: 'Each link either handles (responds 401/429/400 and stops) or calls <code>next()</code>. Links are independent and reorderable — that\'s Express middleware.', flows: [{ from: 'mw', to: 'pub', kind: 'fail', label: '401 stop', bend: 0.4 }] },
        ],
      },
      {
        name: 'Mediator',
        steps: [
          { text: 'A checkout form: changing the address changes delivery slots, which changes fees, which changes the pay button. Widgets calling each other = spaghetti.', focus: ['med'] },
          { text: 'A <b>mediator</b> (the form component, a reducer, or a store) receives events and updates the others — widgets only talk to the mediator.', badges: { med: 'one hub' }, focus: ['med'] },
        ],
      },
    ],
  },
  limits: [
    ['Observer', 'Subject keeps a list of observers and notifies them (EventEmitter, RxJS, store.subscribe)'],
    ['Pub/Sub', 'Broker decouples publishers/subscribers by topic (SNS, EventBridge, Redis pub/sub, Kafka)'],
    ['Mediator', 'Central object coordinates interactions between components'],
    ['Chain of Responsibility', 'Request passes along handlers until one handles it (middleware, validators, approval chains)'],
    ['EventEmitter caveats', 'Synchronous by default; errors in listeners throw; remove listeners to avoid leaks'],
  ],
  concepts: [
    { h: 'Observer vs Pub/Sub', html: '<p>Observer: subscribers register directly with the subject, usually in-process and synchronous. Pub/Sub: a broker in between, subscribers by topic, often async and cross-service, with delivery guarantees.</p>' },
    { h: 'Domain events', html: '<p>Name events in the past tense (OrderPaid), include ids and needed data, version them, and publish reliably (outbox).</p>' },
    { h: 'Chain of Responsibility in Node', html: `<pre><code>app.use(auth)        // may stop: 401
app.use(rateLimit)   // may stop: 429
app.use(validate)    // may stop: 400
app.post('/orders', placeOrder)</code></pre>` },
    { h: 'Mediator in UI', html: '<p>Form containers, reducers and stores coordinate sibling widgets; in back ends, an orchestrator (Step Functions) mediates services.</p>' },
    { h: 'Costs', html: '<p>Indirect flows are harder to follow and debug: document event catalogues, use correlation ids and tracing, and watch for event chains that loop.</p>' },
  ],
  use: [
    'Fan-out side effects after a state change',
    'Plugin hooks and extension points',
    'Request pipelines (middleware)',
    'Coordinating many interacting UI parts',
  ],
  avoid: [
    'Events for request/response that needs an answer now',
    'Hidden event chains triggering each other endlessly',
    'Listeners never removed (memory leaks)',
  ],
  failures: [
    { w: 'Memory leak warnings', why: 'Listeners added per request.', fix: 'Remove listeners; scope subscriptions.' },
    { w: 'One subscriber failure blocks others', why: 'Synchronous in-process observers.', fix: 'Isolate errors; async broker with DLQs.' },
    { w: 'Nobody knows what happens on OrderPaid', why: 'Undocumented events.', fix: 'Event catalogue, schemas, tracing.' },
  ],
  qa: [
    { q: 'Observer vs Pub/Sub?', a: '<p>In Observer, observers subscribe directly to the subject, which calls them — typically in-process and synchronous (EventEmitter). In Pub/Sub, a broker sits between publishers and subscribers who only know topics — typically asynchronous and cross-service (SNS, EventBridge), with retries and durability.</p>' },
    { q: 'Which pattern is Express middleware?', a: '<p>Chain of Responsibility: each middleware can handle the request (respond and stop) or pass it on with next(). Handlers are independent and composable; order matters.</p>' },
    { q: 'When would you use a Mediator?', a: '<p>When many components interact in complex ways — a form with dependent fields, a chat room, or several services in a workflow — routing communication through one coordinator keeps components decoupled.</p>' },
  ],
  pitch: `Event patterns decouple who acts from who reacts. Inside a process I use observers, like EventEmitter or store subscriptions, with listeners always cleaned up. Across services I use pub/sub through SNS or EventBridge with past-tense domain events published via an outbox, idempotent subscribers and DLQs, which is how my Socket.io notification engine fanned out. Express middleware is Chain of Responsibility: each link handles the request or calls next. Complex UIs or workflows get a mediator so components don't talk to each other directly. I document events and trace them, because indirect flows are harder to follow.`,
  related: ['behavioral', 'ocp', 'architecture', 'reliability/outbox'],
  connects: [
    { s: 'aws/eventbridge', dir: 'out', how: 'Pub/Sub across services', why: 'Managed fan-out with rules.' },
    { s: 'aws/sns', dir: 'out', how: 'Topic fan-out', why: 'Simple pub/sub.' },
    { s: 'reliability/outbox', dir: 'in', how: 'Publish events reliably', why: 'No lost events.' },
    { s: 'node/express', dir: 'in', how: 'Middleware chain', why: 'Chain of Responsibility daily.' },
    { s: 'node/memory', dir: 'in', how: 'Listener leaks', why: 'Observer pitfalls.' },
    { s: 'react/state', dir: 'out', how: 'Store subscriptions & reducers', why: 'Observer + mediator in UI.' },
  ],
  viz: [
    { nodes: [['s', null, 'subject', 0, 0.8, { tone: 'purple' }], ['a', null, 'observer', 3, 0, { tone: 'blue' }], ['b', null, 'observer', 3, 1.6, { tone: 'blue' }]], edges: [['s', 'a', 'event'], ['s', 'b', 'event']] },
    { nodes: [['p', null, 'publisher', 0, 0.8, { tone: 'purple' }], ['b', 'eventbridge', 'broker', 2.6, 0.8], ['s', 'lambda', 'subscribers', 5.2, 0.8]], edges: [['p', 'b', 'event'], ['b', 's', 'event']] },
    { nodes: [['e', null, 'OrderPaid v1\n{ orderId, amount }', 0, 0.8, { tone: 'green' }]], notes: [[3.4, 0.8, 'past tense · versioned · outbox']] },
    { nodes: [['a', null, 'auth', 0, 0.8, { tone: 'amber' }], ['r', null, 'rateLimit', 1.8, 0.8, { tone: 'amber' }], ['v', null, 'validate', 3.6, 0.8, { tone: 'amber' }], ['h', null, 'handler', 5.4, 0.8, { tone: 'purple' }]], edges: [['a', 'r', 'req', 'next'], ['r', 'v', 'req', 'next'], ['v', 'h', 'req', 'next']], seq: true },
    { nodes: [['m', null, 'mediator', 2.4, 0.8, { tone: 'blue' }], ['a', null, 'address', 0, 0, { tone: 'grey' }], ['s', null, 'slots', 0, 1.6, { tone: 'grey' }], ['f', null, 'fees', 4.8, 0, { tone: 'grey' }], ['b', null, 'pay button', 4.8, 1.6, { tone: 'grey' }]], edges: [['a', 'm', 'event'], ['m', 's', 'res'], ['m', 'f', 'res'], ['m', 'b', 'res']] },
  ],
};
