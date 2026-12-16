// Event patterns: who announces, who listens, who stops the request.
export default {
  card: {
    emoji: '📣',
    hook: 'Observer = a newsletter. Pub/Sub = a newsletter through a post office. Mediator = an air-traffic controller. Chain of responsibility = a line of checkpoints.',
    facts: [
      '<b>Observer / Pub-Sub</b>: the publisher doesn\'t know its listeners. Add features by adding subscribers. A broker adds durability and decoupling across services.',
      '<b>Chain of responsibility</b>: each handler processes or passes on (Express middleware).',
      '<b>Mediator</b>: components talk via one coordinator instead of to each other (form state, workflows).',
    ],
    trap: 'Hidden control flow: with many subscribers, "what happens when an order is paid?" becomes hard to answer. Document events and trace them.',
  },
  scenarios: [
    {
      name: 'Observer / Pub-Sub',
      engine: 'seq',
      cfg: { actors: [{ id: 'o', label: 'Order service', tone: 'amber' }, { id: 'b', label: 'Event bus', tone: 'pink' }, { id: 'n', label: 'Notifications', tone: 'blue' }, { id: 'l', label: 'Loyalty', tone: 'green' }, { id: 'f', label: 'Fraud check', tone: 'red' }] },
      steps: [
        { text: 'The order service publishes <code>OrderPaid</code>. It doesn\'t know who listens.', msgs: [['o', 'b', 'OrderPaid {id: 42}', 'event']] },
        { text: 'Notifications and loyalty points react independently, so neither knows about the other.', '+msgs': [['b', 'n', 'OrderPaid', 'event'], ['b', 'l', 'OrderPaid', 'event']] },
        { text: 'Adding fraud checks is <b>just another subscriber</b>. The order service doesn\'t change.', '+msgs': [['b', 'f', 'OrderPaid', 'event']], badges: { f: '+new subscriber' } },
      ],
    },
    {
      name: 'Chain of responsibility',
      engine: 'pipe',
      cfg: { okLabel: '✓ next()', stages: [{ id: 'log', label: 'logger', tone: 'grey' }, { id: 'auth', label: 'auth', tone: 'amber' }, { id: 'rl', label: 'rate limit', tone: 'pink' }, { id: 'h', label: 'handler', tone: 'green' }] },
      steps: [
        { text: 'A request walks a chain of handlers. Each one handles it or passes it on.', token: 'log', status: { log: 'ok' } },
        { text: 'No token: auth <b>stops the chain</b> with 401. Later handlers never run.', token: 'auth', status: { log: 'ok', auth: 'stop', rl: 'skip', h: 'skip' }, out: ['~401 Unauthorized'] },
      ],
    },
    {
      name: 'Mediator',
      engine: 'seq',
      cfg: { actors: [{ id: 'c', label: 'Country select', tone: 'blue' }, { id: 'm', label: 'Form (mediator)', tone: 'purple' }, { id: 's', label: 'State select', tone: 'blue' }, { id: 't', label: 'Tax field', tone: 'blue' }] },
      steps: [
        { text: 'Fields don\'t talk to each other. The country select only tells the <b>mediator</b> it changed.', msgs: [['c', 'm', 'changed: IN']] },
        { text: 'The mediator coordinates the rest: reload states, show the GSTIN field. Each field stays simple and reusable.', '+msgs': [['m', 's', 'load Indian states', 'msg'], ['m', 't', 'show GSTIN', 'msg']] },
      ],
    },
  ],
};
