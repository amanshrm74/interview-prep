const _clock = () => { const c = () => c.t; c.t = 0; return c; };

test('stores and returns values', () => {
  const c = new LRUCache({ max: 2 });
  c.set('a', 1);
  assert.equal(c.get('a'), 1); assert.equal(c.get('zz'), undefined); assert.equal(c.size, 1);
});

test('evicts the least recently used entry', () => {
  const c = new LRUCache({ max: 2 });
  c.set('a', 1); c.set('b', 2); c.get('a'); c.set('c', 3);
  assert.equal(c.has('b'), false, 'b was least recently used');
  assert.equal(c.get('a'), 1); assert.equal(c.get('c'), 3); assert.equal(c.size, 2);
});

test('updating a key makes it most recent and keeps size', () => {
  const c = new LRUCache({ max: 2 });
  c.set('a', 1); c.set('b', 2); c.set('a', 10); c.set('c', 3);
  assert.equal(c.get('a'), 10); assert.equal(c.has('b'), false); assert.equal(c.size, 2);
});

test('has() does not change recency', () => {
  const c = new LRUCache({ max: 2 });
  c.set('a', 1); c.set('b', 2); c.has('a'); c.set('c', 3);
  assert.equal(c.has('a'), false);
});

test('entries expire after ttlMs', () => {
  const clk = _clock(), c = new LRUCache({ max: 10, ttlMs: 1000, now: clk });
  c.set('a', 1);
  clk.t = 999; assert.equal(c.get('a'), 1);
  clk.t = 1000; assert.equal(c.get('a'), undefined); assert.equal(c.size, 0, 'expired entry is removed on read');
});

test('delete and falsy values', () => {
  const c = new LRUCache({ max: 3 });
  c.set('z', 0); c.set('e', '');
  assert.equal(c.get('z'), 0); assert.equal(c.has('e'), true);
  assert.equal(c.delete('z'), true); assert.equal(c.delete('z'), false);
});

test('is fast (O(1)) with 100k operations', () => {
  const c = new LRUCache({ max: 1000 });
  const t0 = Date.now();
  for (let i = 0; i < 100000; i++) { c.set(i, i); c.get(i - 500); }
  assert.ok(Date.now() - t0 < 1500, `took ${Date.now() - t0} ms`);
  assert.equal(c.size, 1000);
});
