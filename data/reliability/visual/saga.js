// Sagas: a chain of local transactions, with compensations when a later step fails.
const A = [{ id: 'o', label: 'Order saga (orchestrator)', tone: 'purple' }, { id: 'ord', label: 'Orders', tone: 'amber' }, { id: 'pay', label: 'Payments', tone: 'blue' }, { id: 'rest', label: 'Restaurant', tone: 'green' }, { id: 'rid', label: 'Riders', tone: 'pink' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '✈️',
    hook: 'Booking a holiday from three companies: book flight, hotel, car one by one. If the car fails, cancel the hotel, then the flight. Those undo steps are compensations.',
    facts: [
      'No distributed ACID (2PC doesn\'t fit microservices/HTTP). Each step is a <b>local transaction</b>; failures trigger <b>compensating actions</b> in reverse.',
      '<b>Orchestration</b> (Step Functions / a saga service) is easier to follow than <b>choreography</b> (services reacting to events).',
      'Compensations must be <b>idempotent and retried</b>; intermediate states are visible (PENDING), so design the UI for them.',
    ],
    trap: 'A compensation that can fail silently (refund throws once and gives up): money is taken, order cancelled. Retry with a DLQ and alerts.',
  },
  scenarios: [
    {
      name: 'Happy path',
      steps: [
        { text: 'Create the order as <b>PENDING</b> (a local transaction).', msgs: [['o', 'ord', 'create PENDING'], ['ord', 'o', 'ok', 'res']] },
        { text: 'Charge the payment.', '+msgs': [['o', 'pay', 'charge ₹620'], ['pay', 'o', 'charged', 'res']] },
        { text: 'The restaurant accepts, and a rider is assigned.', '+msgs': [['o', 'rest', 'accept?'], ['rest', 'o', 'accepted', 'res'], ['o', 'rid', 'assign rider'], ['rid', 'o', 'assigned', 'res']] },
        { text: 'The order is <b>CONFIRMED</b>. Each step committed locally; no global lock was ever held.', '+msgs': [['o', 'ord', 'mark CONFIRMED', 'data']] },
      ],
    },
    {
      name: 'Failure → compensate',
      steps: [
        { text: 'Pending order created and payment charged, as before.', msgs: [['o', 'ord', 'create PENDING'], ['o', 'pay', 'charge ₹620'], ['pay', 'o', 'charged', 'res']] },
        { text: 'The restaurant <b>rejects</b> (kitchen closed). Later steps can\'t continue.', '+msgs': [['o', 'rest', 'accept?'], ['rest', 'o', 'REJECTED', 'fail']] },
        { text: 'The orchestrator runs <b>compensations in reverse</b>: refund the payment, cancel the order.', '+msgs': [['o', 'pay', 'refund ₹620 (compensate)', 'event'], ['pay', 'o', '503', 'fail'], ['o', 'pay', 'retry refund (idempotent key)', 'event'], ['pay', 'o', 'refunded', 'res'], ['o', 'ord', 'mark CANCELLED', 'event']] },
        { text: 'If the refund keeps failing, it goes to a <b>dead-letter queue</b> with an alert. Never silently give up on money.', note: '!Compensations need retries, idempotency keys and a DLQ.' },
      ],
    },
  ],
};
