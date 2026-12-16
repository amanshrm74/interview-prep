const scene = {
  nodes: [
    { id: 'cust', icon: 'r-mobileclient', label: 'Customer app', pos: [-6.2, -1.8] },
    { id: 'api', icon: 'apigw', label: 'API', pos: [-3.6, -1.8] },
    { id: 'ord', icon: 'stepfunctions', label: 'Order saga', pos: [-0.8, -1.8] },
    { id: 'odb', icon: 'rds', label: 'orders (Postgres)', pos: [-0.8, -4.2] },
    { id: 'pay', text: 'Payments\n(idempotent)', tone: 'blue', pos: [2.2, -3.6] },
    { id: 'rest', icon: 'r-server', label: 'Restaurant tablet', pos: [2.2, -1.2] },
    { id: 'disp', icon: 'lambda', label: 'Dispatch / matching', pos: [2.2, 1.6] },
    { id: 'geo', icon: 'elasticache', label: 'Redis GEO (rider positions)', pos: [-0.8, 2.4] },
    { id: 'rider', icon: 'r-mobileclient', label: 'Rider app', pos: [5.2, 1.6] },
    { id: 'ws', icon: 'ecs', label: 'Live tracking (WebSocket)', pos: [-3.6, 2] },
  ],
  links: [['cust', 'api'], ['api', 'ord'], ['ord', 'odb'], ['ord', 'pay'], ['ord', 'rest'], ['ord', 'disp'], ['disp', 'geo'], ['disp', 'rider'], ['rider', 'geo', { bend: -1.4 }], ['geo', 'ws'], ['ws', 'cust']],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '🛵',
    hook: 'A city-wide dispatcher: menus are a catalogue (cache it), an order is a relay race with tracked hand-offs (a saga), and riders are moving dots on a map (a geo index).',
    facts: [
      'Order lifecycle = <b>saga</b> (Step Functions): pay → restaurant accepts → assign rider → deliver; compensations on failure.',
      'Rider GPS ≈ <b>50k writes/s</b>: latest positions in Redis GEO, history to a stream/S3. Not in the orders DB.',
      'Matching: nearby riders → score by ETA/load → offer with timeout → <b>conditional assignment</b>.',
    ],
    trap: 'Assigning riders without a conditional write: two riders arrive for the same order.',
  },
  scenarios: [
    {
      name: 'Place an order',
      steps: [
        { text: 'The customer places an order with an <b>idempotency key</b>. The saga creates it as PENDING in Postgres.', flows: [{ from: 'cust', to: 'api', label: 'POST /orders (key)' }, { from: 'api', to: 'ord', at: 0.8 }, { from: 'ord', to: 'odb', kind: 'data', label: 'PENDING', at: 1.6 }] },
        { text: 'Payment is charged idempotently, then the restaurant is asked to accept.', flows: [{ from: 'ord', to: 'pay', label: 'charge' }, { from: 'pay', to: 'ord', kind: 'res', at: 1 }, { from: 'ord', to: 'rest', kind: 'msg', label: 'new order', at: 1.6 }, { from: 'rest', to: 'ord', kind: 'res', label: 'accepted · 15 min', at: 2.6 }] },
        { text: 'If the restaurant rejected, the saga would refund and cancel (compensations). Here it moves on to dispatch.', flows: [{ from: 'ord', to: 'disp', kind: 'event', label: 'ready for rider' }], badges: { ord: 'ACCEPTED' } },
      ],
    },
    {
      name: 'Match a rider',
      steps: [
        { text: 'Dispatch queries <b>Redis GEO</b> for available riders within 3 km of the restaurant.', flows: [{ from: 'disp', to: 'geo', kind: 'data', label: 'GEOSEARCH 3 km' }, { from: 'geo', to: 'disp', kind: 'res', label: '12 riders', at: 1 }] },
        { text: 'It scores them (ETA, current load, rating) and <b>offers</b> the order to the best one, with a 30 s timeout.', flows: [{ from: 'disp', to: 'rider', kind: 'msg', label: 'offer (30 s)' }] },
        { text: 'The rider accepts; a <b>conditional update</b> (<code>rider_id IS NULL</code>) makes sure only one rider can win.', flows: [{ from: 'rider', to: 'disp', kind: 'res', label: 'accept' }, { from: 'disp', to: 'ord', kind: 'data', label: 'assign if unassigned', at: 0.9 }], badges: { rider: 'assigned' } },
      ],
    },
    {
      name: 'Live tracking',
      steps: [
        { text: 'The rider app sends GPS every 4 s. Only the <b>latest position</b> is kept, in Redis.', flows: [{ from: 'rider', to: 'geo', kind: 'data', count: 3, gap: 0.5, label: 'GEOADD', bend: -1.4 }] },
        { text: 'The tracking service pushes positions to the customer\'s order room over <b>WebSocket</b> (Redis adapter across nodes).', flows: [{ from: 'geo', to: 'ws', kind: 'event' }, { from: 'ws', to: 'cust', kind: 'res', label: 'rider 600 m away', at: 0.9 }] },
      ],
    },
  ],
};
