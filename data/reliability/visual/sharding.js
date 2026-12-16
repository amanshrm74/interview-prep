// Consistent hashing: keys belong to the next node clockwise; adding a node moves only one range.
const N3 = [{ id: 'A', label: 'shard A', a: 70, tone: 'blue' }, { id: 'B', label: 'shard B', a: 190, tone: 'purple' }, { id: 'C', label: 'shard C', a: 300, tone: 'green' }];
const K = [{ id: 'r9', label: 'rest 9', a: 30 }, { id: 'r3', label: 'rest 3', a: 120 }, { id: 'r14', label: 'rest 14', a: 160 }, { id: 'r21', label: 'rest 21', a: 230 }, { id: 'r5', label: 'rest 5', a: 265 }, { id: 'r40', label: 'rest 40', a: 340 }];
export default {
  engine: 'ring',
  card: {
    emoji: '📚',
    hook: 'A crowded library opens branches; the partition key decides which books live where. A good key spreads readers evenly; "all books by the most famous author" makes one branch overflow.',
    facts: [
      'Pick the <b>shard key</b> from the dominant access pattern; queries without it become scatter-gather.',
      '<b>Consistent hashing</b>: nodes and keys on a ring; a key belongs to the next node clockwise. Adding a node moves only ~1/N of keys (virtual nodes smooth the spread).',
      '<b>Hot partitions</b>: one huge tenant or a flash sale. Fix with key salting / write sharding, caching, or splitting that tenant.',
    ],
    trap: '<code>hash(key) % N</code>: changing N remaps almost every key, so adding one shard means moving almost all data.',
  },
  scenarios: [
    {
      name: 'Route by key',
      steps: [
        { text: 'Shards and restaurant ids are placed on a <b>hash ring</b>.', nodes: N3, keys: [] },
        { text: 'Each restaurant\'s orders belong to the <b>next shard clockwise</b>, so all of restaurant 9\'s orders live together on one shard.', nodes: N3, keys: K },
        { text: '"Orders for customer 7" has no restaurant id: it needs scatter-gather across all shards, or a secondary index keyed by customer.', nodes: N3, keys: K, note: '~Shard key = your fastest query and your hardest query.' },
      ],
    },
    {
      name: 'Add a shard',
      steps: [
        { text: 'Load grows; shard D is added between A and B on the ring.', nodes: N3, keys: K },
        { text: 'Only keys in the range just before D (rest 3 and rest 14) <b>move</b>. Everything else stays put.', nodes: [...N3, { id: 'D', label: 'shard D', a: 170, tone: 'amber' }], keys: K, moved: ['r3', 'r14'], note: '+With % N, nearly every key would have moved.' },
      ],
    },
    {
      name: 'Hot partition',
      engine: 'lanes',
      cfg: { max: 100, unit: '%', tick: 25, lanes: [{ id: 'a', label: 'shard A', tone: 'blue' }, { id: 'b', label: 'shard B', tone: 'purple' }, { id: 'c', label: 'shard C', tone: 'green' }] },
      steps: [
        { text: 'A big chain runs a flash sale. All its orders hash to <b>shard B</b>, which hits 100% while the others idle.', bars: [{ lane: 'a', from: 0, to: 25, t: '25%', tone: 'blue' }, { lane: 'b', from: 0, to: 100, t: 'chain #1 flash sale · 100%', tone: 'red' }, { lane: 'c', from: 0, to: 30, t: '30%', tone: 'green' }] },
        { text: 'Fix: <b>salt the key</b> for that tenant (<code>chain1#0..7</code>) to spread writes across shards, and merge on read. Add caching for its hot reads.', bars: [{ lane: 'a', from: 0, to: 55, t: '55%', tone: 'blue' }, { lane: 'b', from: 0, to: 60, t: '60%', tone: 'purple' }, { lane: 'c', from: 0, to: 58, t: '58%', tone: 'green' }], total: '+load spread' },
      ],
    },
  ],
};
