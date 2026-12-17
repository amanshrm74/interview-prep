export default {
  ticket: 'CACHE-31 · Scaling',
  brief: `Our cache client picks a node with <code>hash(key) % N</code>. Adding a 5th cache node moved <b>80% of keys</b> and the DB melted under the misses. Replace it with a consistent-hash ring with virtual nodes.`,
  requirements: ['<code>addNode</code>, <code>removeNode</code>, <code>getNode(key)</code> (null when empty)', 'Each node gets <code>vnodes</code> points on the ring', 'A key goes to the first point clockwise (wrap around)', 'Even spread (each of 4 nodes gets 15–35%)', 'Adding a node moves keys only TO it; removing one only moves ITS keys; lookups O(log n)'],
  hints: ['Keep a sorted array of <code>{ h, node }</code> points.', 'Binary search for the first point with <code>h &gt;= hash(key)</code>; if none, wrap to index 0.', 'More virtual nodes → smoother distribution.'],
  explain: `With modulo hashing, changing N remaps almost every key. On a ring only the keys between the new node's points and their predecessors move (about 1/N). Virtual nodes even out the load and let you weight bigger machines with more points.`,
  followups: [
    { q: 'Where is this used?', a: 'Dynamo/Cassandra partitioning, memcached clients (ketama), load balancers with session affinity, sharded rate limiters.' },
    { q: 'Redis Cluster uses hash slots instead: why?', a: '16,384 fixed slots assigned to nodes: moving slots is explicit and resharding is controlled, the same idea made operational.' },
    { q: 'What about hot keys?', a: 'Consistent hashing doesn\'t fix a single hot key: replicate it, add a local cache, or split it (key#shardN).' },
  ],
};
