// SQL vs NoSQL: a well-indexed library (ask anything later) vs a vending machine (decide the buttons up front).
export default {
  engine: 'table',
  card: {
    emoji: '🏛️',
    hook: 'Relational = a library: store facts once, ask new questions later with JOINs. Key-value / document = a vending machine: you design the buttons (access patterns) up front.',
    facts: [
      '<b>PostgreSQL</b>: ad-hoc queries, JOINs, constraints, multi-row ACID. Scaling writes past one primary is the hard part.',
      '<b>DynamoDB</b>: model from access patterns (PK/SK, GSIs); single-digit ms at any scale, no connection pool. New questions = redesign, GSI or export.',
      'Many systems are <b>polyglot</b>: one source of truth + CDC/outbox into search, cache and analytics stores.',
    ],
    trap: 'Choosing NoSQL "for scale" before knowing the access patterns, then running Scans for every new report.',
  },
  scenarios: [
    {
      name: 'Flexible questions → SQL',
      cfg: { tables: [{ id: 'o', name: 'orders', cols: ['id', 'restaurant_id', 'total', 'created_at'], tone: 'amber' }, { id: 'r', name: 'restaurants', cols: ['id', 'city', 'cuisine'], tone: 'blue' }, { id: 'res', name: 'revenue by city (new question)', cols: ['city', 'revenue'], tone: 'green' }] },
      code: `SELECT r.city, sum(o.total) AS revenue
FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
WHERE o.created_at >= date_trunc('month', now())
GROUP BY r.city ORDER BY revenue DESC;`,
      init: { rows: { o: [['501', '9', '680', 'Dec 2'], ['502', '3', '240', 'Dec 5'], ['503', '9', '410', 'Dec 9'], ['504', '5', '900', 'Dec 11']].map((c) => ({ c, id: c[0] })), r: [['9', 'Gurgaon', 'Mughlai'], ['3', 'Pune', 'South Indian'], ['5', 'Gurgaon', 'Chinese']].map((c) => ({ c, id: c[0] })), res: [] } },
      steps: [
        { text: 'Finance asks a new question every week: revenue by city, by cuisine, by hour.' },
        { text: 'In Postgres the data is <b>normalised</b>, and the planner combines tables with JOINs and aggregates.', line: '1-4', rows: { o: [['501', '9', '680', 'Dec 2'], ['502', '3', '240', 'Dec 5'], ['503', '9', '410', 'Dec 9'], ['504', '5', '900', 'Dec 11']].map((c) => ({ c, id: c[0], tone: c[1] === '3' ? 'purple' : 'amber' })), r: [['9', 'Gurgaon', 'Mughlai'], ['3', 'Pune', 'South Indian'], ['5', 'Gurgaon', 'Chinese']].map((c) => ({ c, id: c[0], tone: c[1] === 'Pune' ? 'purple' : 'amber' })), res: [] } },
        { text: '<b>No redesign</b> needed for a new question, maybe just a new index. Constraints and multi-row transactions come built in.', rows: { o: [['501', '9', '680', 'Dec 2'], ['502', '3', '240', 'Dec 5'], ['503', '9', '410', 'Dec 9'], ['504', '5', '900', 'Dec 11']].map((c) => ({ c, id: c[0] })), r: [['9', 'Gurgaon', 'Mughlai'], ['3', 'Pune', 'South Indian'], ['5', 'Gurgaon', 'Chinese']].map((c) => ({ c, id: c[0] })), res: [{ c: ['Gurgaon', '1,990'], id: 'g', tone: 'amber' }, { c: ['Pune', '240'], id: 'p', tone: 'purple' }] }, on: ['res'] },
      ],
    },
    {
      name: 'Known patterns → NoSQL',
      cfg: { tables: [{ id: 'd', name: 'DynamoDB single table: AppTable', cols: ['PK', 'SK', 'attributes'], tone: 'blue' }] },
      init: { rows: { d: [['CUSTOMER#7', 'PROFILE', 'name=Aman, city=Gurgaon'], ['CUSTOMER#7', 'ORDER#2026-12-02#501', 'total=680, status=PAID'], ['CUSTOMER#7', 'ORDER#2026-12-16#509', 'total=320, status=NEW'], ['CUSTOMER#9', 'PROFILE', 'name=Riya, city=Pune'], ['CUSTOMER#9', 'ORDER#2026-12-05#502', 'total=240, status=PAID'], ['ORDER#501', 'ORDER#501', 'customer=7, items=[…]']].map((c, i) => ({ c, id: String(i) })) } },
      code: `// access pattern: "recent orders for a customer"
Query({ KeyConditionExpression: 'PK = :c AND begins_with(SK, :o)',
        ExpressionAttributeValues: { ':c': 'CUSTOMER#7', ':o': 'ORDER#' },
        ScanIndexForward: false, Limit: 20 })`,
      steps: [
        { text: 'The customer app does the same few lookups millions of times: profile, recent orders, order by ID. They\'re designed in as <b>keys</b>.' },
        { text: '"Recent orders for customer 7" is <b>one Query on one partition</b>: items sorted by SK, single-digit ms at any scale.', line: '2-5', rows: { d: [['CUSTOMER#7', 'PROFILE', 'name=Aman, city=Gurgaon'], ['CUSTOMER#7', 'ORDER#2026-12-02#501', 'total=680, status=PAID'], ['CUSTOMER#7', 'ORDER#2026-12-16#509', 'total=320, status=NEW'], ['CUSTOMER#9', 'PROFILE', 'name=Riya, city=Pune'], ['CUSTOMER#9', 'ORDER#2026-12-05#502', 'total=240, status=PAID'], ['ORDER#501', 'ORDER#501', 'customer=7, items=[…]']].map((c, i) => ({ c, id: String(i), tone: c[0] === 'CUSTOMER#7' && c[1].startsWith('ORDER#') ? 'green' : undefined, dim: !(c[0] === 'CUSTOMER#7' && c[1].startsWith('ORDER#')) })) }, ttag: { d: '+Query: 1 partition' } },
        { text: 'But "revenue by city" has no key. It needs a full <b>Scan</b> (slow, costly), a new GSI, or an export to analytics. <b>New questions cost redesign.</b>', rows: { d: [['CUSTOMER#7', 'PROFILE', 'name=Aman, city=Gurgaon'], ['CUSTOMER#7', 'ORDER#2026-12-02#501', 'total=680, status=PAID'], ['CUSTOMER#7', 'ORDER#2026-12-16#509', 'total=320, status=NEW'], ['CUSTOMER#9', 'PROFILE', 'name=Riya, city=Pune'], ['CUSTOMER#9', 'ORDER#2026-12-05#502', 'total=240, status=PAID'], ['ORDER#501', 'ORDER#501', 'customer=7, items=[…]']].map((c, i) => ({ c, id: String(i), tone: 'amber' })) }, ttag: { d: '!Scan: every item' }, note: '^Single-table design: list access patterns first, then choose PK/SK and GSIs to serve each one.' },
      ],
    },
    {
      name: 'Polyglot',
      engine: 'pipe',
      cfg: { stages: [{ id: 'pg', label: 'PostgreSQL', sub: 'source of truth', tone: 'blue' }, { id: 'cdc', label: 'outbox / CDC', sub: 'Debezium · DMS · streams', tone: 'pink' }, { id: 'ddb', label: 'DynamoDB', sub: 'hot lookups', tone: 'amber' }, { id: 'os', label: 'OpenSearch', sub: 'search', tone: 'green' }, { id: 'rd', label: 'Redis / S3', sub: 'cache · analytics', tone: 'red' }] },
      steps: [
        { text: 'Many systems keep <b>one source of truth</b> (often Postgres) and project read models into other stores.', token: 'pg', status: { pg: 'ok' } },
        { text: 'Committed changes flow out through <b>CDC or an outbox</b>, so no change is lost between the write and the event.', token: 'cdc', status: { pg: 'ok', cdc: 'busy' }, flow: ['pg>cdc'] },
        { text: '…into DynamoDB (hot lookups), OpenSearch (search), Redis (cache) and S3 (analytics). Each store does what it\'s best at.', token: null, status: { pg: 'ok', cdc: 'ok', ddb: 'done', os: 'done', rd: 'done' }, flow: ['pg>cdc', 'cdc>ddb', 'ddb>os', 'os>rd'] },
        { text: 'The cost: <b>eventual consistency</b> (projections lag by seconds) and more moving parts to monitor.', note: '~Reads from projections can be slightly stale. Design the UI for it.' },
      ],
    },
  ],
};
