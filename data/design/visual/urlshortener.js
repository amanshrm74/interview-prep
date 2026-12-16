const scene = {
  nodes: [
    { id: 'u', icon: 'r-mobileclient', label: 'User', pos: [-6.2, 0] },
    { id: 'cdn', icon: 'cloudfront', label: 'CDN edge', pos: [-3.6, 0] },
    { id: 'api', icon: 'lambda', label: 'Redirect / create API', pos: [-0.8, 0] },
    { id: 'idg', text: 'ID ranges\n#1001–2000', tone: 'purple', pos: [-0.8, -2.6], w: 1.3 },
    { id: 'c', icon: 'elasticache', label: 'Redis cache', pos: [2.2, -1.6] },
    { id: 'db', icon: 'dynamodb', label: 'links (code → url)', pos: [5, 0] },
    { id: 'k', icon: 'kinesis', label: 'click stream', pos: [2.2, 2.4] },
  ],
  links: [['u', 'cdn'], ['cdn', 'api'], ['api', 'idg'], ['api', 'c'], ['c', 'db'], ['api', 'db'], ['api', 'k']],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '🎟️',
    hook: 'A cloakroom: hand in a long coat, get a short ticket that never repeats, and get the coat back instantly, millions of times a day.',
    facts: [
      'IDs: <b>range-allocated counters + base62</b> (7 chars ≈ 3.5 trillion), or random codes with a conditional insert.',
      'Read path: <b>CDN → Redis → DynamoDB</b>; redirects p99 &lt; 50 ms.',
      'Analytics go to a <b>stream</b>, never in the redirect path. 302 if you need every click counted.',
    ],
    trap: 'Writing a click counter row on every redirect: a viral link turns your database into the bottleneck.',
  },
  scenarios: [
    {
      name: 'Create',
      steps: [
        { text: 'The user submits a long URL.', flows: [{ from: 'u', to: 'cdn', label: 'POST /links' }, { from: 'cdn', to: 'api', at: 0.8 }] },
        { text: 'The API takes the next id from its <b>pre-allocated range</b> (no coordination per request) and base62-encodes it: <code>1047 → "gN"</code>, padded to 7 chars.', flows: [{ from: 'api', to: 'idg', kind: 'msg', label: 'next id' }], badges: { idg: 'no collisions' } },
        { text: 'A conditional put stores code → url; the short link is returned.', flows: [{ from: 'api', to: 'db', kind: 'data', label: 'put if not exists' }, { from: 'api', to: 'u', kind: 'res', label: 'sho.rt/aB3x9Qk', at: 1, bend: 1.2 }] },
      ],
    },
    {
      name: 'Redirect',
      steps: [
        { text: 'A click on a hot link is answered by the <b>CDN</b> edge cache: the origin isn\'t touched.', flows: [{ from: 'u', to: 'cdn', label: 'GET /aB3x9Qk' }, { from: 'cdn', to: 'u', kind: 'res', label: '302 (edge hit)', at: 0.9 }], badges: { cdn: 'hit' } },
        { text: 'A less popular link misses the CDN; the API checks <b>Redis</b>, then DynamoDB on a miss, and caches it.', flows: [{ from: 'cdn', to: 'api' }, { from: 'api', to: 'c', at: 0.8, label: 'GET code' }, { from: 'c', to: 'db', kind: 'fail', at: 1.6, label: 'miss → read' }] },
        { text: 'The click is sent to the stream <b>asynchronously</b>; aggregation happens elsewhere.', flows: [{ from: 'api', to: 'u', kind: 'res', label: '302', bend: 1.2 }, { from: 'api', to: 'k', kind: 'event', label: 'click event', at: 0.3 }] },
      ],
    },
  ],
};
