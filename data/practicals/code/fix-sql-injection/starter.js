// Builds the query behind GET /users?name=&status=&sort=&order=&limit=
// Returns { text, values } for pg's client.query(text, values).
function buildUserSearch({ name, status, sort = 'created_at', order = 'desc', limit = 20 } = {}) {
  let sql = 'SELECT id, name, email FROM users WHERE 1=1';
  if (name) sql += ` AND name ILIKE '%${name}%'`;
  if (status) sql += ` AND status = '${status}'`;
  sql += ` ORDER BY ${sort} ${order} LIMIT ${limit}`;
  return { text: sql, values: [] };
}
