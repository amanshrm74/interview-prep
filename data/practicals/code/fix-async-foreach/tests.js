const _users = (n) => Array.from({ length: n }, (_, i) => ({ id: `u${i + 1}` }));

test('waits until every send has finished', async () => {
  const r = await notifyAll(_users(3), () => sleep(20));
  assert.equal(r.sent.length, 3, 'all 3 should be reported as sent');
});

test('reports sent ids in input order, even when later sends finish first', async () => {
  const r = await notifyAll(_users(4), (u) => sleep({ u1: 40, u2: 5, u3: 25, u4: 1 }[u.id]));
  assert.deepEqual(r.sent, ['u1', 'u2', 'u3', 'u4']);
});

test('collects failures without rejecting', async () => {
  const r = await notifyAll(_users(4), async (u) => { await sleep(5); if (u.id === 'u2' || u.id === 'u4') throw new Error('bounced'); });
  assert.deepEqual(r.sent, ['u1', 'u3']);
  assert.deepEqual(r.failed, [{ id: 'u2', error: 'bounced' }, { id: 'u4', error: 'bounced' }]);
});

test('never has more than 5 sends in flight', async () => {
  let inflight = 0, max = 0;
  await notifyAll(_users(13), async () => { inflight++; max = Math.max(max, inflight); await sleep(10); inflight--; });
  assert.ok(max <= 5, `saw ${max} sends in flight at once`);
});

test('runs sends in parallel, not one by one', async () => {
  const t0 = Date.now();
  await notifyAll(_users(10), () => sleep(30));
  const ms = Date.now() - t0;
  assert.ok(ms < 200, `took ${ms} ms; one by one would take 300 ms, 5 at a time about 60 ms`);
});

test('handles an empty list', async () => {
  assert.deepEqual(await notifyAll([], () => sleep(1)), { sent: [], failed: [] });
});
