const _store = () => {
  const m = new Map();
  const tick = () => sleep(1);
  return { m, get: async (k) => (await tick(), m.get(k)), set: async (k, v) => (await tick(), void m.set(k, v)),
    setIfAbsent: async (k, v) => { await tick(); if (m.has(k)) return false; m.set(k, v); return true; }, delete: async (k) => (await tick(), void m.delete(k)) };
};
const _payments = () => { const h = async (req) => { h.calls++; await sleep(20); return { status: 201, body: { id: `pay_${h.calls}`, amount: req.body.amount } }; }; h.calls = 0; return h; };

test('rejects a request without an Idempotency-Key', async () => {
  const h = _payments();
  const r = await createIdempotentHandler(_store(), h)({ body: { amount: 500 } });
  assert.equal(r.status, 400); assert.equal(h.calls, 0, 'handler must not run');
});

test('a retry with the same key replays the first response', async () => {
  const h = _payments(), f = createIdempotentHandler(_store(), h);
  const a = await f({ key: 'k1', body: { amount: 500 } });
  const b = await f({ key: 'k1', body: { amount: 500 } });
  assert.equal(h.calls, 1); assert.deepEqual(b, a);
});

test('two concurrent requests with the same key charge once', async () => {
  const h = _payments(), f = createIdempotentHandler(_store(), h);
  const [a, b] = await Promise.all([f({ key: 'k2', body: { amount: 500 } }), f({ key: 'k2', body: { amount: 500 } })]);
  assert.equal(h.calls, 1, `handler ran ${h.calls} times`);
  assert.deepEqual([a.status, b.status].sort(), [201, 409]);
});

test('same key with a different body is rejected with 422', async () => {
  const h = _payments(), f = createIdempotentHandler(_store(), h);
  await f({ key: 'k3', body: { amount: 500 } });
  const r = await f({ key: 'k3', body: { amount: 900 } });
  assert.equal(r.status, 422); assert.equal(h.calls, 1);
});

test('if the handler throws, the key is released so a retry can succeed', async () => {
  let n = 0;
  const f = createIdempotentHandler(_store(), async () => { if (++n === 1) throw new Error('provider down'); return { status: 201, body: { ok: true } }; });
  await assert.rejects(f({ key: 'k4', body: {} }), 'provider down');
  const r = await f({ key: 'k4', body: {} });
  assert.equal(r.status, 201); assert.equal(n, 2);
});

test('different keys are independent', async () => {
  const h = _payments(), f = createIdempotentHandler(_store(), h);
  await Promise.all([f({ key: 'a', body: { amount: 1 } }), f({ key: 'b', body: { amount: 1 } })]);
  assert.equal(h.calls, 2);
});
