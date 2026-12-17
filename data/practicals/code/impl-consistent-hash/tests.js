const _keys = Array.from({ length: 20000 }, (_, i) => `user:${i}`);
const _map = (r) => new Map(_keys.map((k) => [k, r.getNode(k)]));
const _ring = (nodes) => { const r = new HashRing({ vnodes: 150 }); nodes.forEach((n) => r.addNode(n)); return r; };

test('an empty ring returns null', () => {
  assert.equal(new HashRing().getNode('x'), null);
});

test('the same key always maps to the same node', () => {
  const r = _ring(['a', 'b', 'c']);
  assert.equal(r.getNode('order:42'), r.getNode('order:42'));
  assert.ok(['a', 'b', 'c'].includes(r.getNode('order:42')));
});

test('spreads keys evenly across 4 nodes (each 15%–35%)', () => {
  const m = _map(_ring(['a', 'b', 'c', 'd']));
  const counts = {}; for (const n of m.values()) counts[n] = (counts[n] || 0) + 1;
  for (const n of ['a', 'b', 'c', 'd']) assert.between((counts[n] || 0) / _keys.length, 0.15, 0.35, `node ${n} got ${counts[n]}`);
});

test('adding a node only moves keys TO the new node (about 1/5 of them)', () => {
  const r = _ring(['a', 'b', 'c', 'd']), before = _map(r);
  r.addNode('e');
  const after = _map(r);
  let moved = 0;
  for (const k of _keys) if (before.get(k) !== after.get(k)) { moved++; assert.equal(after.get(k), 'e', `${k} moved ${before.get(k)}→${after.get(k)}`); }
  assert.between(moved / _keys.length, 0.1, 0.3, `moved ${moved}`);
});

test('removing a node only moves that node\'s keys', () => {
  const r = _ring(['a', 'b', 'c', 'd']), before = _map(r);
  r.removeNode('b');
  const after = _map(r);
  for (const k of _keys) if (before.get(k) !== 'b') assert.equal(after.get(k), before.get(k), `${k} should not move`);
  assert.ok(![...after.values()].includes('b'));
});

test('lookups are fast (binary search)', () => {
  const r = _ring(Array.from({ length: 50 }, (_, i) => `n${i}`));
  const t0 = Date.now();
  for (let i = 0; i < 100000; i++) r.getNode(`k${i}`);
  assert.ok(Date.now() - t0 < 1000, `${Date.now() - t0} ms for 100k lookups`);
});
