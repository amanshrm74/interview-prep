export default {
  title: 'GraphQL',
  brain: `REST is a <b>set menu</b>: each endpoint returns a fixed plate, so a screen may need several plates (under-fetching) or gets food it didn't want (over-fetching). GraphQL is <b>à la carte</b>: the client writes exactly what it wants in one order (a query against a typed <b>schema</b>), and the kitchen assembles it with small cooks called <b>resolvers</b>, one per field. The danger: if each cook fetches ingredients one at a time, a list of 50 orders triggers 50 separate customer lookups (the <b>N+1 problem</b>), so you add a helper that batches them (<b>DataLoader</b>).`,
  limits: [
    ['Transport', 'Usually one endpoint: POST /graphql (GET for cacheable persisted queries)'],
    ['Errors', 'HTTP 200 with an <code>errors</code> array, often alongside partial <code>data</code>'],
    ['N+1 fix', 'DataLoader: batch + per-request cache'],
    ['Abuse limits', 'Depth limit, query cost/complexity limit, persisted queries, timeouts'],
  ],
  concepts: [
    { h: 'Schema & types', html: '<p>Strongly typed SDL: <code>type Order { id: ID!, status: Status!, customer: Customer! }</code>. Queries (read), mutations (write), subscriptions (push). Codegen gives typed clients.</p>' },
    { h: 'Resolvers & N+1', html: '<p>Each field has a resolver. <code>orders { customer { name } }</code> naively calls the customer resolver once per order. DataLoader collects ids in one tick and runs one <code>WHERE id = ANY($1)</code>.</p>' },
    { h: 'Security & performance', html: '<ul><li>Field-level authorization in resolvers (or directives).</li><li>Depth/cost limits and persisted (allow-listed) queries.</li><li>HTTP caching is harder: use persisted GET queries or a normalized client cache.</li></ul>' },
    { h: 'Federation / BFF', html: '<p>A gateway composes subgraphs from several services (Apollo Federation, AppSync merged APIs). GraphQL shines as a backend-for-frontend over many services.</p>' },
  ],
  use: ['Rich UIs needing nested data from several sources in one round trip', 'Many clients (web, mobile) with different data needs', 'A BFF over microservices'],
  avoid: ['Simple CRUD APIs or public APIs needing HTTP caching', 'File uploads/downloads and streaming bulk data', 'Teams without capacity for query cost controls'],
  failures: [
    { w: 'List query makes hundreds of DB calls', why: 'N+1 resolvers.', fix: 'DataLoader per request, or join-aware resolvers.' },
    { w: 'One query takes the API down', why: 'Deeply nested or huge queries (friends of friends of friends).', fix: 'Depth and cost limits, pagination on lists, persisted queries, timeouts.' },
    { w: 'Data leak through a nested field', why: 'Auth only checked on the top-level query.', fix: 'Authorize in each resolver or with schema directives.' },
  ],
  qa: [
    { q: 'What is the N+1 problem and how do you fix it?', a: '<p>A list field returns N parents; a child resolver then runs one query per parent, so 1 + N queries. DataLoader batches the child keys collected in the same tick into one query and caches per request. Result: 2 queries instead of 51.</p>' },
    { q: 'GraphQL vs REST?', a: '<p>GraphQL lets clients fetch exactly what a screen needs in one request with a typed schema, which is great for complex UIs and multiple clients. REST is simpler, cache-friendly and better for public APIs and files. GraphQL needs cost limits, resolver-level auth and N+1 care.</p>' },
    { q: 'How do you protect a GraphQL API from expensive queries?', a: '<p>Depth limits, query cost analysis with a budget per request, mandatory pagination on lists, persisted queries (only allow-listed operations in production), timeouts and rate limits per client.</p>' },
  ],
  pitch: `GraphQL gives clients a typed schema and lets each screen fetch exactly the data it needs in one request, which is ideal as a backend-for-frontend over several services. The costs are N+1 resolvers, which I fix with a per-request DataLoader, and expensive queries, which I control with depth and cost limits and persisted queries. I authorise at field level. For simple CRUD or public cacheable APIs I still prefer REST.`,
  related: ['rest', 'node/performance', 'apisecurity'],
  connects: [{ icon: 'appsync', name: 'AWS AppSync', dir: 'both', how: 'Managed GraphQL + subscriptions', why: 'Hosted resolvers to DynamoDB/Lambda with real-time subscriptions.' }],
};
