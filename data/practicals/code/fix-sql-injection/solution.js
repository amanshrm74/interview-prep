// Values go in as $n parameters. Identifiers (column, direction) can't be parameters,
// so they come from an allowlist. LIKE wildcards in user input are escaped.
const SORTABLE = { name: 'name', email: 'email', created_at: 'created_at' };
const STATUSES = new Set(['active', 'invited', 'disabled']);
const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c);

function buildUserSearch({ name, status, sort = 'created_at', order = 'desc', limit = 20 } = {}) {
  const where = [], values = [];
  const param = (v) => { values.push(v); return `$${values.length}`; };

  if (name) where.push(`name ILIKE ${param(`%${escapeLike(String(name))}%`)}`);
  if (status) {
    if (!STATUSES.has(status)) throw new Error('Invalid status');
    where.push(`status = ${param(status)}`);
  }
  const col = SORTABLE[sort];
  if (!col) throw new Error('Invalid sort');
  const dir = String(order).toLowerCase();
  if (dir !== 'asc' && dir !== 'desc') throw new Error('Invalid order');
  const lim = Math.min(100, Math.max(1, Math.trunc(Number(limit)) || 20));

  const text = `SELECT id, name, email FROM users${where.length ? ` WHERE ${where.join(' AND ')}` : ''}`
    + ` ORDER BY ${col} ${dir.toUpperCase()}, id ${dir.toUpperCase()} LIMIT ${param(lim)}`;
  return { text, values };
}
