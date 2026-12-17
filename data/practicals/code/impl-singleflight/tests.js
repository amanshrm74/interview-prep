const _clock = () => { const c = () => c.t; c.t = 0; return c; };
const _loader = (ms = 20) => { const l = async (k) => { l.calls++; await sleep(ms); if (l.fail) throw new Error('db timeout'); return `${k}@${l.calls}`; }; l.calls = 0; l.fail = false; return l; };

test('returns the loaded value and caches it', async () => {
  const c = createCache({ now: _clock() }), l = _loader();
  assert.equal(await c.getOrLoad('p1', l), 'p1@1');
  assert.equal(await c.getOrLoad('p1', l), 'p1@1'); assert.equal(l.calls, 1);
});

test('100 concurrent misses call the loader once', async () => {
  const c = createCache({ now: _clock() }), l = _loader(30);
  const all = await Promise.all(Array.from({ length: 100 }, () => c.getOrLoad('hot', l)));
  assert.equal(l.calls, 1, `loader ran ${l.calls} times`);
  assert.ok(all.every((v) => v === 'hot@1'));
});

test('different keys load independently', async () => {
  const c = createCache({ now: _clock() }), l = _loader();
  await Promise.all([c.getOrLoad('a', l), c.getOrLoad('b', l)]);
  assert.equal(l.calls, 2);
});

test('values expire after ttlMs', async () => {
  const clk = _clock(), c = createCache({ ttlMs: 1000, now: clk }), l = _loader(1);
  await c.getOrLoad('k', l);
  clk.t = 999; assert.equal(await c.getOrLoad('k', l), 'k@1');
  clk.t = 1000; assert.equal(await c.getOrLoad('k', l), 'k@2');
});

test('a failure reaches every waiter and is not cached', async () => {
  const c = createCache({ now: _clock() }), l = _loader(10); l.fail = true;
  const res = await Promise.allSettled([c.getOrLoad('x', l), c.getOrLoad('x', l), c.getOrLoad('x', l)]);
  assert.ok(res.every((r) => r.status === 'rejected' && r.reason.message === 'db timeout'));
  assert.equal(l.calls, 1);
  l.fail = false; assert.equal(await c.getOrLoad('x', l), 'x@2', 'next call retries');
});

test('invalidate forces a reload', async () => {
  const c = createCache({ now: _clock() }), l = _loader(1);
  await c.getOrLoad('u', l); c.invalidate('u');
  assert.equal(await c.getOrLoad('u', l), 'u@2');
});
