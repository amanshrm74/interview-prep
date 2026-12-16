export default {
  engine: 'seq',
  cfg: { actors: [{ id: 'c', label: 'Client', tone: 'grey' }, { id: 'g', label: 'GraphQL server', tone: 'pink' }, { id: 'o', label: 'orders DB', tone: 'blue' }, { id: 'u', label: 'customers DB', tone: 'purple' }] },
  card: {
    emoji: '🍽️',
    hook: 'REST is a set menu; GraphQL is à la carte. The client orders exactly the fields it wants, and resolvers cook each field.',
    facts: [
      'Typed schema; queries, mutations, subscriptions; one endpoint; clients choose fields.',
      '<b>N+1</b>: a list of 50 orders triggers 50 customer lookups. <b>DataLoader</b> batches them into one query.',
      'Protect it: depth and cost limits, persisted queries, field-level authorization.',
    ],
    trap: 'Checking auth only on the top-level query: nested fields can leak data.',
  },
  scenarios: [
    {
      name: 'N+1 problem',
      code: `query { orders(first: 50) { id total customer { name } } }

// naive resolver: one query per order
Order: { customer: (o) => db.customers.findById(o.customerId) }`,
      steps: [
        { text: 'One query asks for 50 orders <b>with</b> each customer\'s name: one round trip from the client.', line: 1, msgs: [['c', 'g', 'query orders { customer { name } }'], ['g', 'o', 'SELECT 50 orders']] },
        { text: 'The naive <code>customer</code> resolver runs <b>once per order</b>: 50 separate queries.', line: 4, '+msgs': [['g', 'u', 'SELECT customer 7'], ['g', 'u', 'SELECT customer 9'], ['g', 'u', 'SELECT customer 12'], ['g', 'u', '… ×47 more', 'fail']], badges: { u: '!51 queries' } },
      ],
    },
    {
      name: 'DataLoader',
      code: `const customerLoader = new DataLoader(async (ids) => {
  const rows = await db.query('SELECT * FROM customers WHERE id = ANY($1)', [ids]);
  return ids.map((id) => rows.find((r) => r.id === id));
});
Order: { customer: (o, _, ctx) => ctx.loaders.customer.load(o.customerId) }   // one loader per request`,
      steps: [
        { text: 'Each resolver calls <code>loader.load(id)</code>. DataLoader collects all ids requested in the same tick.', line: 5, msgs: [['c', 'g', 'query orders { customer { name } }'], ['g', 'o', 'SELECT 50 orders'], ['g', 'g', 'collect 50 customer ids', 'event']] },
        { text: 'Then it runs <b>one batched query</b> and maps rows back to each resolver. 2 queries instead of 51.', line: '1-3', '+msgs': [['g', 'u', 'SELECT … WHERE id = ANY([7, 9, 12, …])'], ['u', 'g', '38 rows', 'res'], ['g', 'c', '{ data: { orders: [...] } }', 'res']], badges: { u: '+1 query' }, note: '+Create loaders per request, so caching never leaks between users.' },
      ],
    },
  ],
};
