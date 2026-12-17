// Sort by a UNIQUE key: (createdAt desc, id desc). The cursor carries both values,
// so rows that share a timestamp are neither skipped nor repeated at a page boundary.
const byNewest = (a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);

const encodeCursor = (row) => btoa(JSON.stringify([row.createdAt, row.id]));
function decodeCursor(c) {
  try {
    const [createdAt, id] = JSON.parse(atob(c));
    if (typeof createdAt !== 'number' || typeof id !== 'string') throw 0;
    return { createdAt, id };
  } catch { throw new Error('Invalid cursor'); }
}

function listOrders(rows, { limit = 20, cursor } = {}) {
  limit = Math.min(100, Math.max(1, Math.trunc(Number(limit)) || 1));
  const sorted = [...rows].sort(byNewest);
  const after = cursor ? decodeCursor(cursor) : null;
  const rest = after ? sorted.filter((r) => byNewest(r, after) > 0) : sorted;  // SQL: WHERE (created_at, id) < ($1, $2)
  const page = rest.slice(0, limit + 1);  // fetch one extra row to know if another page exists
  const items = page.slice(0, limit);
  return { items, nextCursor: page.length > limit ? encodeCursor(items[items.length - 1]) : null };
}
