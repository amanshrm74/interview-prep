export default {
  engine: 'pipe',
  cfg: { stages: [{ id: 'req', label: '1. Requirements', sub: 'functional + non-functional', tone: 'blue' }, { id: 'est', label: '2. Estimates', sub: 'QPS · storage · bandwidth', tone: 'purple' }, { id: 'api', label: '3. API & data', sub: 'endpoints · entities · access patterns', tone: 'pink' }, { id: 'hld', label: '4. High-level design', sub: 'walk one request', tone: 'amber' }, { id: 'deep', label: '5. Deep dives', sub: 'bottlenecks · failures · trade-offs', tone: 'green' }] },
  card: {
    emoji: '🏠',
    hook: 'Building a house with the client in the room: ask what they need, how big the family is, agree the rooms, sketch the plan, then walk into the rooms that matter.',
    facts: [
      'Requirements → estimates → API & data → high-level design → deep dives. Time-box each.',
      'Ask the non-functional questions first: scale, latency, availability, consistency, durability, cost.',
      'Every component needs a reason. Say the alternative you rejected and why.',
    ],
    trap: 'Drawing Kafka, Kubernetes and five microservices before asking how many users there are.',
  },
  scenarios: [
    {
      name: '45 minutes',
      steps: [
        { text: '<b>~5 min: requirements.</b> "Users create short links and get redirected. Custom aliases? Analytics? 100M links/month, redirects must be &lt; 50 ms." Write them down.', token: 'req', status: { req: 'busy' } },
        { text: '<b>~5 min: estimates.</b> Writes ~40/s, reads ~4,000/s (100:1), ~5 TB over 5 years. So: read-heavy, so cache hard.', token: 'est', status: { req: 'ok', est: 'busy' }, labels: { est: 'reads ≫ writes' } },
        { text: '<b>~5 min: API & data.</b> <code>POST /links</code>, <code>GET /:code → 301/302</code>. Entity: code → url, owner, expiry. Key-value access → DynamoDB is a good fit.', token: 'api', status: { req: 'ok', est: 'ok', api: 'busy' } },
        { text: '<b>~15 min: high-level design.</b> CDN → API → cache → DB; ID generator. Walk one redirect end to end.', token: 'hld', status: { req: 'ok', est: 'ok', api: 'ok', hld: 'busy' } },
        { text: '<b>~15 min: deep dives</b> the interviewer cares about: unique IDs without collisions, hot links, analytics without slowing redirects, abuse. State trade-offs; finish with what changes at 10×.', token: 'deep', status: { req: 'ok', est: 'ok', api: 'ok', hld: 'ok', deep: 'done' }, note: '+A complete simple design beats a perfect half-design.' },
      ],
    },
  ],
};
