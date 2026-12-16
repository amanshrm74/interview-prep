export default {
  engine: 'seq',
  cfg: { actors: [{ id: 'a', label: 'Attacker (valid login)', tone: 'red' }, { id: 'api', label: 'Orders API', tone: 'amber' }, { id: 'db', label: 'Database', tone: 'blue' }] },
  card: {
    emoji: '🏢',
    hook: 'A building with many doors: the badge check at the entrance isn\'t enough. Check which rooms each badge opens, at every door.',
    facts: [
      '<b>BOLA</b> (object-level authorization) is the #1 API risk: always check this user may access this object.',
      'Allow-listed input schemas stop <b>mass assignment</b>; parameterised queries stop injection.',
      'CORS is a browser rule, not authorization. Add rate limits/WAF on login, OTP and reset endpoints.',
    ],
    trap: 'Relying on unguessable UUIDs instead of authorization checks: ids leak through URLs, logs and shared links.',
  },
  scenarios: [
    {
      name: 'BOLA',
      code: `// ❌ authenticated, but not authorized
app.get('/orders/:id', auth, async (req, res) => res.json(await db.orders.findById(req.params.id)));

// ✅ scope every lookup to the caller
app.get('/orders/:id', auth, async (req, res) => {
  const o = await db.orders.findOne({ id: req.params.id, customerId: req.user.id });
  if (!o) return res.status(404).end();      // don't reveal that it exists
  res.json(o);
});`,
      steps: [
        { text: 'A logged-in user requests their own order. Fine.', line: 2, msgs: [['a', 'api', 'GET /orders/501 (own)'], ['api', 'db', 'findById(501)'], ['api', 'a', '200', 'res']] },
        { text: 'They change the id to 502, someone else\'s order. The API only checked <b>authentication</b>, so it returns the data.', line: 2, '+msgs': [['a', 'api', 'GET /orders/502 (not theirs)'], ['api', 'db', 'findById(502)'], ['api', 'a', '200 · another customer\'s address!', 'fail']], badges: { api: '!BOLA' } },
        { text: 'Fix: <b>scope every lookup</b> to the caller (or a policy check). Someone else\'s order returns 404.', line: '5-8', '+msgs': [['—', 'fixed'], ['a', 'api', 'GET /orders/502'], ['api', 'db', 'findOne(id 502, customer = me)'], ['api', 'a', '404', 'res']] },
      ],
    },
    {
      name: 'Mass assignment',
      engine: 'types',
      code: `// ❌ saves whatever the client sends
await db.users.update(req.user.id, req.body);          // { name: "A", role: "admin" }

// ✅ allow-list per endpoint
const UpdateProfile = z.object({ name: z.string().max(80), phone: z.string().optional() }).strict();
await db.users.update(req.user.id, UpdateProfile.parse(req.body));`,
      steps: [
        { text: 'The profile endpoint saves the <b>whole request body</b>. The attacker adds <code>role: "admin"</code>.', line: 2, cards: [{ id: 'b', name: 'request body', props: ['name: "Aman"', 'role: "admin"'], tone: 'red' }, { id: 'u', name: 'users row', props: ['name: "Aman"', 'role: "admin"'], tone: 'red', via: 'saved as-is', tag: '!escalated' }], bad: { b: ['role'], u: ['role'] } },
        { text: 'An <b>allow-listed</b> schema per endpoint rejects unknown fields; role changes have their own admin-only endpoint.', line: '5-6', cards: [{ id: 'b', name: 'request body', props: ['name: "Aman"', 'role: "admin"'], tone: 'amber' }, { id: 's', name: 'UpdateProfile.strict()', props: ['name', 'phone?'], tone: 'purple', via: 'parsed by' }, { id: 'r', name: '400 Bad Request', props: ['unrecognized key "role"'], tone: 'green', via: 'result' }], bad: { b: ['role'] }, hl: {} },
      ],
    },
  ],
};
