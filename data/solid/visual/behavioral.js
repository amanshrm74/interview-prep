// Behavioral patterns: a state machine instead of scattered ifs; strategies and commands as swappable objects.
export default {
  engine: 'types',
  card: {
    emoji: '🚦',
    hook: 'Strategy = cab, metro or bike to the airport. Command = a ticket that can be queued and replayed. State = a traffic light that only allows legal changes.',
    facts: [
      '<b>State</b>: explicit states + allowed transitions; illegal moves are impossible, not just "checked somewhere".',
      '<b>Strategy</b>: interchangeable algorithms behind one interface, chosen at runtime (pricing, discounts, routing).',
      '<b>Command</b>: a request as an object, so it can be queued, retried, logged, undone. <b>Template method</b>: fixed steps, overridable hooks.',
    ],
    trap: 'Status checks sprinkled across services (<code>if (order.status !== "CANCELLED")</code>): someone forgets one.',
  },
  scenarios: [
    {
      name: 'State',
      outLabel: 'result',
      code: `const transitions = {
  PLACED:    ['PAID', 'CANCELLED'],
  PAID:      ['SHIPPED', 'REFUNDED'],
  SHIPPED:   ['DELIVERED'],
  CANCELLED: [], DELIVERED: [], REFUNDED: [],
} as const;

function transition(o: Order, to: Status) {
  if (!transitions[o.status].includes(to)) throw new IllegalTransition(o.status, to);
  return { ...o, status: to };
}`,
      steps: [
        { text: 'Status checks are scattered across services. One forgot to check, and a <b>cancelled order shipped</b>.', cards: [{ id: 'a', name: 'ShippingService', props: ["if (status === 'PAID') ship()"], tone: 'amber' }, { id: 'b', name: 'AdminTool', props: ['ship() // no check'], tone: 'red', tag: '!bug' }], tsc: ['!CANCELLED → SHIPPED'] },
        { text: 'A <b>state machine</b> lists every legal transition in one place.', line: '1-6', cards: [{ id: 'p', name: 'PLACED', props: ['→ PAID', '→ CANCELLED'], tone: 'blue' }, { id: 'pd', name: 'PAID', props: ['→ SHIPPED', '→ REFUNDED'], tone: 'green', via: 'pay' }, { id: 's', name: 'SHIPPED', props: ['→ DELIVERED'], tone: 'purple', via: 'ship' }, { id: 'c', name: 'CANCELLED', props: ['(final)'], tone: 'grey' }], tsc: [] },
        { text: 'Shipping a cancelled order is now <b>impossible</b>: <code>transition()</code> throws, wherever it\'s called from.', line: '8-10', on: ['c'], tsc: ['+IllegalTransition: CANCELLED → SHIPPED'] },
      ],
    },
    {
      name: 'Strategy & Command',
      code: `interface DiscountStrategy { apply(cart: Cart): Money }
const strategies = { NONE: noDiscount, FIRST_ORDER: firstOrder20, HAPPY_HOUR: happyHour };
const total = strategies[user.segment].apply(cart);        // chosen at runtime

// command: the request as data
await queue.send({ type: 'RefundOrder', orderId, amount, requestedBy, idempotencyKey });`,
      steps: [
        { text: '<b>Strategy</b>: discounts behind one interface, picked at runtime by segment or campaign. New campaign = new strategy.', line: '1-3', cards: [{ id: 'i', name: 'DiscountStrategy', props: ['apply(cart): Money'], tone: 'purple' }, { id: 'a', name: 'FirstOrder20', props: ['apply()'], tone: 'green', via: 'implemented by' }, { id: 'b', name: 'HappyHour', props: ['apply()'], tone: 'green' }] },
        { text: '<b>Command</b>: a refund becomes an object on a queue. It can be retried, audited, delayed or undone.', line: 6, cards: [{ id: 'cmd', name: 'RefundOrder (command)', props: ['orderId', 'amount', 'requestedBy', 'idempotencyKey'], tone: 'amber' }, { id: 'q', name: 'SQS queue', props: ['retry', 'DLQ', 'audit log'], tone: 'blue', via: 'sent to' }], note: '^Commands + an idempotency key = safe retries.' },
      ],
    },
  ],
};
