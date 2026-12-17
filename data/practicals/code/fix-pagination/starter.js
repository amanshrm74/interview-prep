// GET /orders?limit=&cursor=   (newest first)
// rows: [{ id: 'o_123', createdAt: 1712345678000 }, ...]  (createdAt is NOT unique: bulk imports share it)
// Returns { items, nextCursor }; nextCursor is null on the last page.
function listOrders(rows, { limit = 20, cursor } = {}) {
  const sorted = [...rows].sort((a, b) => b.createdAt - a.createdAt);
  const start = cursor ? sorted.filter((r) => r.createdAt < Number(cursor)) : sorted;
  const items = start.slice(0, limit);
  const last = items[items.length - 1];
  return { items, nextCursor: items.length === limit ? String(last.createdAt) : null };
}
