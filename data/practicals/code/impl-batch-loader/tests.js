const _db = () => { const f = async (ids) => { f.calls.push([...ids]); await sleep(5); return ids.map((id) => (id === 'missing' ? new Error(`User ${id} not found`) : { id, name: `User ${id}` })); }; f.calls = []; return f; };

test('loads made in the same tick become one batch call', async () => {
  const db = _db(), l = createLoader(db);
  const users = await Promise.all(['1', '2', '3'].map((id) => l.load(id)));
  assert.deepEqual(users.map((u) => u.id), ['1', '2', '3']);
  assert.equal(db.calls.length, 1, `batchFn called ${db.calls.length} times`);
});

test('duplicate keys are fetched once', async () => {
  const db = _db(), l = createLoader(db);
  await Promise.all(['1', '2', '1', '1'].map((id) => l.load(id)));
  assert.deepEqual(db.calls, [['1', '2']]);
});

test('results are cached for later loads', async () => {
  const db = _db(), l = createLoader(db);
  await l.load('7'); const u = await l.load('7');
  assert.equal(u.name, 'User 7'); assert.equal(db.calls.length, 1);
});

test('an Error for one key rejects only that load', async () => {
  const l = createLoader(_db());
  const [a, b] = await Promise.allSettled([l.load('1'), l.load('missing')]);
  assert.equal(a.status, 'fulfilled'); assert.equal(b.status, 'rejected'); assert.equal(b.reason.message, 'User missing not found');
});

test('if batchFn throws, the whole batch rejects', async () => {
  const l = createLoader(async () => { throw new Error('db down'); });
  const r = await Promise.allSettled([l.load('1'), l.load('2')]);
  assert.ok(r.every((x) => x.status === 'rejected' && x.reason.message === 'db down'));
});

test('splits into batches of at most maxBatch', async () => {
  const db = _db(), l = createLoader(db, { maxBatch: 3 });
  await Promise.all(Array.from({ length: 8 }, (_, i) => l.load(String(i))));
  assert.deepEqual(db.calls.map((c) => c.length), [3, 3, 2]);
});

test('loads in separate ticks are separate batches', async () => {
  const db = _db(), l = createLoader(db);
  await l.load('a'); await l.load('b');
  assert.equal(db.calls.length, 2);
});
