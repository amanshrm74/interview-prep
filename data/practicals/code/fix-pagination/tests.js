const _rows = () => {
  const out = []; let id = 0;
  for (let t = 0; t < 12; t++) for (let k = 0; k < 1 + (t % 4) * 2; k++) out.push({ id: `o_${String(++id).padStart(3, '0')}`, createdAt: 1700000000000 + t * 1000 });
  return out.sort(() => 0.5 - ((id = (id * 9301 + 49297) % 233280) / 233280)); // shuffled
};
const _walk = (rows, limit) => {
  const seen = []; let cursor, pages = 0;
  do { const r = listOrders(rows, { limit, cursor }); seen.push(...r.items); cursor = r.nextCursor; if (++pages > 200) throw new Error('never reached the last page'); } while (cursor);
  return { seen, pages };
};

test('first page is newest first', () => {
  const r = listOrders(_rows(), { limit: 5 });
  assert.equal(r.items.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(r.items[i - 1].createdAt >= r.items[i].createdAt, 'not sorted newest first');
});

test('walking every page returns every row exactly once (timestamps are shared)', () => {
  const rows = _rows();
  for (const limit of [1, 3, 4, 7]) {
    const { seen } = _walk(rows, limit);
    assert.equal(new Set(seen.map((r) => r.id)).size, seen.length, `limit ${limit}: duplicates`);
    assert.equal(seen.length, rows.length, `limit ${limit}: got ${seen.length} of ${rows.length} rows`);
  }
});

test('nextCursor is null on the last page (no empty extra page)', () => {
  const rows = _rows().slice(0, 10);
  const { pages } = _walk(rows, 5);
  assert.equal(pages, 2, 'exactly 10 rows at limit 5 is 2 pages');
});

test('limit is clamped to 1..100', () => {
  const many = Array.from({ length: 150 }, (_, i) => ({ id: `x${i}`, createdAt: i }));
  assert.equal(listOrders(many, { limit: 500 }).items.length, 100);
  assert.equal(listOrders(many, { limit: 0 }).items.length, 1);
});

test('cursor is opaque and a tampered cursor is rejected', () => {
  const r = listOrders(_rows(), { limit: 3 });
  assert.ok(!/^\d+$/.test(r.nextCursor), 'cursor should not be a raw timestamp');
  assert.throws(() => listOrders(_rows(), { cursor: 'not-a-cursor!!' }), 'Invalid cursor');
});
