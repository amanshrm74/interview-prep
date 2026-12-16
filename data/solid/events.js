export default {
  title: 'Event patterns',
  brain: `These patterns are about <b>how parts talk without knowing each other</b>.<br><b>Observer</b> is a newsletter. Subscribers sign up, and the publisher just announces.<br><b>Pub/Sub</b> is the same through a post office (a broker), so publishers and subscribers never meet and can even live in different services.<br><b>Mediator</b> is an air-traffic controller. Planes don't talk to each other, only to the tower.<br><b>Chain of Responsibility</b> is a complaint passed up the desks (agent, supervisor, manager). Each one handles it or passes it on, which is exactly how <b>Express middleware</b> works.`,
  resume: `Your Socket.io notification engine (observers per connection), Node EventEmitter, SNS/EventBridge fan-out (pub/sub), Redux store subscriptions, and the Express middleware chain you built at Publicis Sapient (chain of responsibility). Expect "Observer vs Pub/Sub?" and "what pattern is Express middleware?"`,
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
};
