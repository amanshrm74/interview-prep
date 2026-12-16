export default {
  title: 'Behavioral patterns',
  brain: `Behavioral patterns are about <b>who decides what to do, and when</b>.<br><b>Strategy</b>: same goal, interchangeable methods. Get to the airport by cab, metro or bike, picked at runtime.<br><b>Command</b>: write the request on a ticket so it can be queued, retried, logged or undone.<br><b>State</b>: an order behaves differently when Placed, Paid, Shipped or Cancelled. Each state knows its own allowed moves.<br><b>Template Method</b>: a fixed recipe with blanks to fill in. "Process document: load → <i>extract (varies)</i> → validate → save."`,
  resume: `Pricing and discount rules (Strategy), background jobs on SQS and undoable admin actions (Command), order and instrument-tray lifecycles in Pivot Smartflow (State), and per-document-type pipelines in the loan project (Template Method). Expect "Strategy vs State?" and "model an order lifecycle".`,
  limits: [
    ['Strategy', 'Interchangeable algorithms behind one interface, chosen at runtime'],
    ['State', 'Behaviour changes with internal state; explicit transitions'],
    ['Command', 'Request as an object: queue, log, retry, undo'],
    ['Template Method', 'Base algorithm with overridable steps (or pass step functions)'],
    ['Others', 'Iterator (for...of / async generators), Visitor, Memento, Interpreter'],
  ],
  concepts: [
    { h: 'Strategy in TS', html: `<pre><code>type Discount = (o: Order) =&gt; number
const discounts: Record&lt;Promo, Discount&gt; = {
  festival: (o) =&gt; o.total * 0.1,
  loyalty:  (o) =&gt; o.user.tier === 'gold' ? 50 : 0,
  none:     () =&gt; 0,
}</code></pre><p>Functions are often enough — no class hierarchy needed.</p>` },
    { h: 'State machine', html: `<pre><code>const transitions = {
  PLACED:  { pay: 'PAID', cancel: 'CANCELLED' },
  PAID:    { ship: 'SHIPPED', cancel: 'CANCELLED' },
  SHIPPED: { deliver: 'DELIVERED' },
} as const
function next(s: State, e: Event) {
  const to = transitions[s]?.[e]
  if (!to) throw new IllegalTransition(s, e)
  return to
}</code></pre>` },
    { h: 'Command', html: '<p>Serialisable request objects map naturally onto queues (SQS), job systems and audit logs; handlers must be idempotent because commands may be delivered twice.</p>' },
    { h: 'Strategy vs State', html: '<p>Both delegate to interchangeable objects. Strategy is chosen by the client for one task; State objects change themselves as the context moves through its lifecycle.</p>' },
    { h: 'Template Method vs composition', html: '<p>Classic version uses inheritance; in TS a pipeline function taking step functions (or Step Functions workflows) achieves the same with less coupling.</p>' },
  ],
  use: [
    'Strategy: pricing, discounts, routing, provider selection',
    'State: order/payment/device lifecycles',
    'Command: jobs, undo, audit trails, saga steps',
  ],
  avoid: [
    'Status if-chains spread across services',
    'Class hierarchies where a map of functions suffices',
  ],
  failures: [
    { w: 'Orders in impossible states', why: 'No central transition rules.', fix: 'Explicit state machine + DB constraint.' },
    { w: 'Promotion logic everywhere', why: 'Discount rules inline.', fix: 'Strategy registry.' },
    { w: 'Lost or double-run jobs', why: 'Commands not durable/idempotent.', fix: 'Queue + idempotent handlers.' },
  ],
  qa: [
    { q: 'Strategy vs State pattern?', a: '<p>Both delegate behaviour to interchangeable objects. In Strategy, the client selects the algorithm (discount type) and it doesn\'t change by itself. In State, the object\'s behaviour depends on its current state and states trigger transitions (Placed → Paid → Shipped), enforcing which actions are legal.</p>' },
    { q: 'How would you model an order lifecycle?', a: '<p>As an explicit state machine: states, events and allowed transitions in one table; a single function applies events, rejects illegal transitions, records history, and persists state with a version for optimistic concurrency. Side effects (refund, notify) are triggered from transitions, often as commands/events.</p>' },
    { q: 'What is the Command pattern used for?', a: '<p>Representing a request as an object so it can be queued, logged, retried, scheduled or undone — e.g. jobs on SQS, audit logs of admin actions, or saga steps with compensations.</p>' },
  ],
  pitch: `I use behavioral patterns mostly in their lightweight TypeScript forms. Strategy is often just a typed map of functions for discounts or provider choice. Lifecycles like orders or instrument trays get an explicit state machine, with one table of allowed transitions and one function that applies events and rejects illegal moves, persisted with a version. Requests that must be queued, audited or retried become command objects on SQS with idempotent handlers. For pipelines with fixed steps and variable parts, I pass step functions rather than building inheritance-based template methods.`,
  related: ['ocp', 'events', 'creational', 'reliability/saga'],
  connects: [
    { s: 'ocp', dir: 'in', how: 'Strategy enables extension', why: 'New behaviour = new strategy.' },
    { s: 'reliability/saga', dir: 'out', how: 'Commands with compensations', why: 'Undo across services.' },
    { s: 'aws/sqs', dir: 'out', how: 'Commands as queue messages', why: 'Durable, retryable work.' },
    { s: 'aws/stepfunctions', dir: 'out', how: 'State machines as a service', why: 'Lifecycles & templates in infra.' },
    { s: 'node/tstypes', dir: 'in', how: 'Discriminated unions for states/events', why: 'Compiler-checked transitions.' },
    { s: 'events', dir: 'out', how: 'Transitions emit domain events', why: 'Others react to state changes.' },
  ],
};
