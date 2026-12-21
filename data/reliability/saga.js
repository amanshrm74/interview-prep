export default {
  title: 'Sagas & distributed transactions',
  brain: `Booking a <b>holiday</b> means a flight, a hotel and a car from three different companies. No single "commit" covers all three. So you book them <b>one by one</b>. If the car rental fails, you <b>cancel the hotel, then cancel the flight</b>: compensations, run in reverse. That's a saga. It's a sequence of local transactions, each with an <b>undo</b>. It's never perfectly atomic, but it's always driven to a clean end state.`,
  limits: [
    ['2PC', 'Atomic across participants but blocking, slow, coordinator SPOF; rarely supported by cloud services'],
    ['Saga', 'Sequence of local transactions + compensations; eventual consistency, no isolation'],
    ['Orchestration', 'Central coordinator (Step Functions) — explicit flow, easy to see and debug'],
    ['Choreography', 'Services react to each other\'s events (EventBridge/SNS) — loose coupling, harder to follow'],
    ['Step Functions', 'Standard workflows run up to 1 year, exactly-once state transitions; Express for short high-volume flows'],
  ],
  concepts: [
    { h: 'Why not distributed transactions', html: '<p>Two-phase commit locks resources across services while waiting for every participant; a slow or failed coordinator blocks everyone. Microservices with separate databases (and SaaS APIs) can\'t join one.</p>' },
    { h: 'Saga structure', html: '<p>T1, T2, … Tn local transactions, each with compensation C1…Cn-1. On failure at Tk: run Ck-1 … C1. Pivot step: after an irreversible step (e.g. food cooked), only forward recovery is possible.</p>' },
    { h: 'Orchestration vs choreography', html: '<p>Orchestration: one workflow tells services what to do (clear, testable, central visibility). Choreography: each service publishes events and others react (decoupled, but flow is implicit). Orchestrate complex/business-critical flows.</p>' },
    { h: 'Countermeasures for lost isolation', html: '<p>Semantic locks (PENDING states), commutative updates, versioning, re-reading before acting, ordering steps so the riskiest/most likely to fail runs first.</p>' },
    { h: 'Requirements on steps', html: '<p>Every step and compensation idempotent and retryable; events published reliably (outbox); timeouts per step; full audit trail.</p>' },
  ],
  use: [
    'Business processes across services: order → pay → fulfil',
    'Long-running workflows with human or external steps',
    'Anywhere a single DB transaction can\'t cover all the writes',
  ],
  avoid: [
    'Splitting into services when one database transaction would do',
    'Compensations that can fail silently',
    'Choreography for long, complex flows nobody can trace',
  ],
  failures: [
    { w: 'Customer charged for a cancelled order', why: 'Compensation not run or failed silently.', fix: 'Orchestrator with retries, DLQ, alerting, reconciliation job.' },
    { w: 'Double refund', why: 'Compensation retried, not idempotent.', fix: 'Idempotency key per compensation.' },
    { w: 'Other flows act on half-done data', why: 'No isolation in sagas.', fix: 'Semantic PENDING states; act only on CONFIRMED.' },
    { w: 'Nobody knows where an order is stuck', why: 'Choreography spread across services.', fix: 'Orchestration or correlation ids + tracing.' },
  ],
  qa: [
    { q: 'How do you maintain consistency across microservices?', a: '<p>Each service owns its data and commits locally. A cross-service operation is a saga: an orchestrated (or choreographed) sequence of local transactions with compensating actions on failure. Events are published reliably with an outbox, every step is idempotent, and intermediate states are explicit so others don\'t act on incomplete work.</p>' },
    { q: 'Orchestration or choreography?', a: '<p>Choreography for simple, few-step reactions where loose coupling matters. Orchestration (e.g. Step Functions) for multi-step business processes: the flow is explicit, retries/timeouts are centralised, and you can see each execution\'s state.</p>' },
    { q: 'Why not two-phase commit?', a: '<p>2PC holds locks across participants until all vote, so latency and availability are bounded by the slowest participant and the coordinator; it doesn\'t work across most managed services and APIs. Sagas trade isolation for availability.</p>' },
  ],
  pitch: `Across microservices I don't use two-phase commit. Each service commits locally, and a saga coordinates the business process. For an order, that's create pending, charge, restaurant accepts, assign rider. If a step fails, the compensations run in reverse: refund, then cancel. I prefer orchestration with Step Functions for critical flows because the state of each order is visible, and retries and catches are declarative. Every step and compensation is idempotent, events go out through an outbox, and explicit pending states make up for the missing isolation.`,
  related: ['outbox', 'idempotency', 'eventsourcing', 'aws/stepfunctions'],
  connects: [
    { s: 'aws/stepfunctions', dir: 'in', how: 'Orchestrator with Retry/Catch', why: 'Visible, durable saga state.' },
    { s: 'aws/eventbridge', dir: 'both', how: 'Choreography via domain events', why: 'Loose coupling for simple flows.' },
    { s: 'outbox', dir: 'in', how: 'Reliable event publishing per step', why: 'No lost step events.' },
    { s: 'idempotency', dir: 'in', how: 'Steps and compensations retried', why: 'Must be safe to repeat.' },
    { s: 'data/transactions', dir: 'in', how: 'Each step is a local ACID transaction', why: 'Atomic within a service.' },
    { s: 'slo', dir: 'out', how: 'Alerts on stuck/failed executions', why: 'Humans fix what automation can\'t.' },
  ],
};
