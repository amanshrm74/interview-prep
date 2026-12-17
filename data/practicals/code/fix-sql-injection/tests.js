const _placeholders = (text) => (text.match(/\$\d+/g) || []).length;

test('user input never appears in the SQL text', () => {
  const evil = "x'; DROP TABLE users; --";
  const q = buildUserSearch({ name: evil, status: 'active' });
  assert.ok(!q.text.includes('DROP'), `SQL text: ${q.text}`);
  assert.ok(q.values.some((v) => String(v).includes(evil)), 'the name should be passed as a value');
});

test('every value has a $n placeholder', () => {
  const q = buildUserSearch({ name: 'ana', status: 'invited', limit: 10 });
  assert.equal(_placeholders(q.text), q.values.length, q.text);
  assert.ok(q.values.includes(10) || q.values.includes('10'), 'limit should be a parameter too');
});

test('LIKE wildcards in the search are escaped', () => {
  const q = buildUserSearch({ name: '50%_off' });
  assert.ok(q.values.includes('%50\\%\\_off%'), `values: ${JSON.stringify(q.values)}`);
});

test('status must be one of active | invited | disabled', () => {
  assert.throws(() => buildUserSearch({ status: "active' OR '1'='1" }), 'Invalid status');
});

test('sort and order come from an allowlist', () => {
  assert.throws(() => buildUserSearch({ sort: 'password_hash' }), 'Invalid sort');
  assert.throws(() => buildUserSearch({ sort: '(SELECT 1)' }), 'Invalid sort');
  assert.throws(() => buildUserSearch({ order: 'desc; DELETE FROM users' }), 'Invalid order');
  assert.ok(/ORDER BY name ASC/.test(buildUserSearch({ sort: 'name', order: 'ASC' }).text));
});

test('limit is clamped to 1..100', () => {
  assert.ok(buildUserSearch({ limit: 100000 }).values.includes(100));
  assert.ok(buildUserSearch({ limit: -5 }).values.includes(1));
});

test('no filters gives a valid query', () => {
  const q = buildUserSearch();
  assert.ok(/^SELECT id, name, email FROM users/.test(q.text));
  assert.equal(_placeholders(q.text), q.values.length);
});
