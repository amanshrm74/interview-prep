// Caching as sequence diagrams: who asks whom, in what order, and what happens when the cache is wrong or empty.
const A = [{ id: 'u', label: 'Client', tone: 'grey' }, { id: 'api', label: 'API', tone: 'amber' }, { id: 'c', label: 'Redis cache', tone: 'red' }, { id: 'db', label: 'PostgreSQL', tone: 'blue' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '📝',
    hook: 'A waiter with a notepad: check the notepad first; if it\'s not there, ask the kitchen and jot it down "valid until 2 pm".',
    facts: [
      '<b>Cache-aside</b>: read cache → on miss read DB → set with TTL. On write: update DB, then <b>DEL</b> the key (don\'t update it).',
      'TTL is the safety net for missed invalidations. Watch the <b>hit ratio</b>, memory and evictions.',
      'Hot key expiring = <b>stampede</b>. Fix with a single-flight lock, jittered TTLs, or stale-while-revalidate.',
    ],
    trap: 'Caching without a plan for invalidation, or writing to the cache before the DB transaction commits.',
  },
  scenarios: [
    {
      name: 'Cache-aside',
      code: `async function getMenu(id) {
  const hit = await redis.get(\`menu:\${id}\`);
  if (hit) return JSON.parse(hit);                       // hit: ~0.5 ms
  const menu = await db.query('SELECT … WHERE restaurant_id = $1', [id]);
  await redis.set(\`menu:\${id}\`, JSON.stringify(menu), { EX: 300 });
  return menu;
}`,
      steps: [
        { text: 'A customer opens restaurant 9\'s menu. The API checks Redis first: <code>GET menu:9</code> is a <b>miss</b>.', line: 2, msgs: [['u', 'api', 'GET /menu/9'], ['api', 'c', 'GET menu:9'], ['c', 'api', '(nil) miss', 'fail']] },
        { text: 'It loads from PostgreSQL, the source of truth…', line: 4, '+msgs': [['api', 'db', 'SELECT menu …'], ['db', 'api', 'rows · 40 ms', 'res']] },
        { text: '…and stores it with a TTL: <code>SET menu:9 … EX 300</code>. The app owns the caching logic, which is what <b>cache-aside</b> (lazy loading) means.', line: 5, '+msgs': [['api', 'c', 'SET menu:9 EX 300', 'data'], ['api', 'u', '200 · 45 ms', 'res']] },
        { text: 'Next requests are <b>hits</b>: sub-millisecond, and the database isn\'t touched. Hit ratio is the metric to watch.', line: 3, '+msgs': [['—', 'next request'], ['u', 'api', 'GET /menu/9'], ['api', 'c', 'GET menu:9'], ['c', 'api', 'hit ✓', 'res'], ['api', 'u', '200 · 2 ms', 'res']], badges: { db: '+idle' } },
      ],
    },
    {
      name: 'Invalidation',
      cfg: { actors: [{ id: 'adm', label: 'Owner app', tone: 'purple' }, ...A.slice(1), { id: 'u', label: 'Client', tone: 'grey' }] },
      code: `// on update
await db.query('UPDATE dishes SET price = $1 WHERE id = $2', [p, id]);   // commit first
await redis.del(\`menu:\${restaurantId}\`);                                  // then delete, not set`,
      steps: [
        { text: 'The restaurant raises a price. The write goes to PostgreSQL and commits.', line: 2, msgs: [['adm', 'api', 'PATCH price'], ['api', 'db', 'UPDATE price · COMMIT', 'data']] },
        { text: 'Without invalidation, readers keep getting the <b>old price</b> until the TTL expires: up to 5 minutes of stale data.', '+msgs': [['u', 'c', 'GET menu:9'], ['c', 'u', 'old price ⚠', 'fail']], badges: { c: '!stale' } },
        { text: 'After a successful commit, <b>delete the key</b> instead of updating it. The next read repopulates fresh data, and there\'s no race where an older value overwrites a newer one.', line: 3, '+msgs': [['api', 'c', 'DEL menu:9', 'data'], ['—', 'next read'], ['u', 'c', 'GET menu:9'], ['c', 'u', 'miss', 'fail'], ['api', 'db', 'SELECT', 'req'], ['api', 'c', 'SET fresh EX 300', 'data']], badges: { c: '+fresh' } },
        { text: 'The TTL remains the safety net if an invalidation is ever missed. Across services, event-driven invalidation (outbox/CDC → DEL) scales better.', note: '^Order matters: commit to the DB first, then delete from the cache.' },
      ],
    },
    {
      name: 'Stampede',
      cfg: { actors: [{ id: 'u1', label: 'request 1', tone: 'grey' }, { id: 'u2', label: 'requests 2…500', tone: 'grey' }, { id: 'c', label: 'Redis', tone: 'red' }, { id: 'db', label: 'PostgreSQL', tone: 'blue' }] },
      code: `// single-flight: only one request rebuilds
const got = await redis.set('lock:menu:home', '1', { NX: true, EX: 10 });
if (got) { const v = await rebuild(); await redis.set('menu:home', v, { EX: 300 + rand(60) }); }
else     { return staleCopy ?? (await sleep(50), getMenu('home')); }`,
      steps: [
        { text: 'A very hot key, the home-page menu, expires in the middle of the dinner rush.', msgs: [['—', '19:30:00 · menu:home TTL expires']], badges: { c: '!expired' } },
        { text: 'Hundreds of concurrent requests all <b>miss</b>, and all run the same expensive query at the same moment: the <b>thundering herd</b>.', '+msgs': [['u1', 'c', 'GET → miss', 'fail'], ['u2', 'c', 'GET → miss ×499', 'fail'], ['u1', 'db', 'heavy SELECT'], ['u2', 'db', 'heavy SELECT ×499', 'fail']], badges: { c: '!expired', db: '!CPU 100%' }, down: ['db'] },
        { text: 'Fix: a <b>single-flight lock</b>. Only the request that wins <code>SET … NX</code> rebuilds, and the others wait briefly or serve the stale copy.', line: '2-4', msgs: [['—', 'with single-flight'], ['u1', 'c', 'SET lock NX → OK'], ['u2', 'c', 'SET lock NX → nil', 'fail'], ['u1', 'db', 'one SELECT'], ['u1', 'c', 'SET menu:home EX 300+rand', 'data'], ['u2', 'c', 'GET → hit', 'res']], badges: { db: '+1 query' }, down: [] },
        { text: 'Also: <b>jitter TTLs</b> so keys don\'t expire together, refresh hot keys in the background before they expire, and cap DB concurrency.', line: 3, note: '+One rebuild instead of 500.' },
      ],
    },
  ],
};
