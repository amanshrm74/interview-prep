// Consistent hashing ring with virtual nodes (how Redis Cluster clients, DynamoDB and Cassandra spread keys).
//   const ring = new HashRing({ vnodes = 100 })
//   ring.addNode('cache-a'); ring.removeNode('cache-a');
//   ring.getNode(key) → node name, or null when the ring is empty
// Each node is placed on the ring `vnodes` times (hash of `${node}#${i}`).
// A key belongs to the first point clockwise from hash(key) (wrap around at the end).
// Goals: even spread, and adding/removing a node only moves the keys that must move.
function hash(str) { // FNV-1a 32-bit, then mixed so nearby strings spread out
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}

class HashRing {
  constructor({ vnodes = 100 } = {}) {
    // TODO
  }
  addNode(node) { throw new Error('Not implemented'); }
  removeNode(node) { throw new Error('Not implemented'); }
  getNode(key) { throw new Error('Not implemented'); }
}
