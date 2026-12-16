// Express as a security line: the request token walks the middleware chain in registration order.
const M = [
  { id: 'g', label: 'helmet · cors · requestId · logger', sub: 'app.use(...) global', tone: 'grey' },
  { id: 'auth', label: 'auth (JWT)', sub: 'sets req.user', tone: 'amber' },
  { id: 'rl', label: 'rate limit', sub: 'Redis token bucket', tone: 'pink' },
  { id: 'val', label: 'validate', sub: 'zod schema', tone: 'blue' },
  { id: 'h', label: 'route handler', sub: 'GET /orders/:id', tone: 'green' },
  { id: 'err', label: 'error middleware', sub: '(err, req, res, next)', tone: 'red' },
];
const CODE = `app.use(helmet(), cors(), requestId(), logger());
app.use(authJwt);                  // 401 if no valid token
app.use(rateLimit);                // 429 if over the limit

app.get('/orders/:id', validate(Params), async (req, res) => {
  const order = await orders.get(req.params.id);
  if (!order) throw new NotFound('order');   // Express 5 forwards it
  res.json(order);
});

app.use((err, req, res, next) => {   // 4 args = error handler, LAST
  log.error({ err, reqId: req.id });
  res.status(err.status ?? 500).json({ error: err.publicMessage });
});`;
export default {
  engine: 'pipe',
  cfg: { stages: M, okLabel: '✓ next()' },
  card: {
    emoji: '🛂',
    hook: 'An airport security line: every request passes the checkpoints in the order you registered them.',
    facts: [
      'Middleware = <code>(req, res, next)</code>. Call <code>next()</code> to continue, send a response to stop, or <code>next(err)</code> to jump to the error handler.',
      '<b>Order matters</b>: global → auth → rate limit → validate → routes → 404 → error handler (4 args, registered last).',
      'Express 5 forwards rejected promises from async handlers. In Express 4 you need a wrapper, or the request hangs.',
    ],
    trap: 'Registering the error handler before the routes (it never runs), or sending a response and then calling <code>next()</code> ("headers already sent").',
  },
  scenarios: [
    {
      name: 'Happy path',
      code: CODE,
      steps: [
        { text: '<code>GET /orders/42</code> enters the chain. Global middleware adds security headers, a request id and a logger.', line: 1, token: 'g', status: { g: 'ok' } },
        { text: 'Auth verifies the JWT and sets <code>req.user</code>, then calls <code>next()</code>.', line: 2, token: 'auth', status: { g: 'ok', auth: 'ok' }, labels: { auth: 'req.user = {id: 7}' } },
        { text: 'The rate limiter checks the user\'s token bucket in Redis. There are tokens left, so it calls <code>next()</code>.', line: 3, token: 'rl', status: { g: 'ok', auth: 'ok', rl: 'ok' }, labels: { auth: 'req.user = {id: 7}', rl: '41/60 left' } },
        { text: 'The route-level <code>validate</code> parses params with a schema, so the handler only ever sees <b>typed, trusted input</b>.', line: 5, token: 'val', status: { g: 'ok', auth: 'ok', rl: 'ok', val: 'ok' }, labels: { auth: 'req.user = {id: 7}', rl: '41/60 left', val: 'id: number ✓' } },
        { text: 'The handler loads the order and sends JSON. The error middleware never runs, because nothing failed.', line: '6-8', token: 'h', status: { g: 'ok', auth: 'ok', rl: 'ok', val: 'ok', h: 'done', err: 'skip' }, out: ['+200 OK {id: 42, …}'] },
      ],
    },
    {
      name: 'Short-circuit',
      code: CODE,
      steps: [
        { text: 'A request arrives with an <b>expired token</b>.', line: 1, token: 'g', status: { g: 'ok' } },
        { text: 'Auth responds <b>401</b> itself and does <i>not</i> call <code>next()</code>. The passenger is sent back at the ID check.', line: 2, token: 'auth', status: { g: 'ok', auth: 'stop', rl: 'skip', val: 'skip', h: 'skip', err: 'skip' }, labels: { auth: 'res.status(401)' }, out: ['~401 Unauthorized'] },
        { text: 'Nothing after it runs: no Redis call, no DB query. Cheap checks belong <b>early</b> in the chain.', note: '^Put cheap rejections (auth, rate limit, size limits) before expensive work.' },
      ],
    },
    {
      name: 'Async error',
      code: CODE,
      steps: [
        { text: 'Order 999 doesn\'t exist, so the async handler <b>throws</b> <code>NotFound</code>.', line: '6-7', token: 'h', status: { g: 'ok', auth: 'ok', rl: 'ok', val: 'ok', h: 'err' }, labels: { h: 'throw NotFound' } },
        { text: 'Express 5 catches the rejected promise and jumps straight to the <b>error middleware</b>, skipping any normal middleware still left in the chain.', line: 11, token: 'err', status: { g: 'ok', auth: 'ok', rl: 'ok', val: 'ok', h: 'err', err: 'busy' } },
        { text: 'The error handler logs the full error with the request id, and returns a safe body: <b>404</b>, no stack trace.', line: '12-13', status: { g: 'ok', auth: 'ok', rl: 'ok', val: 'ok', h: 'err', err: 'done' }, out: ['~404 {error: "order not found"}'] },
        { text: 'In <b>Express 4</b> the same <code>throw</code> inside an async handler is an unhandled rejection: the request <b>hangs</b> until the client times out. Wrap handlers (express-async-errors) or upgrade.', status: { g: 'ok', auth: 'ok', rl: 'ok', val: 'ok', h: 'err', err: 'skip' }, out: ['!Express 4: request hangs…'], note: '!Classic interview question: why does my async error not reach the error handler?' },
      ],
    },
    {
      name: 'Order bug',
      cfg: { okLabel: '✓ next()', stages: [M[0], { ...M[5], label: 'error middleware', sub: 'registered too early!' }, M[1], M[2], M[3], M[4]] },
      code: `app.use(logger());
app.use((err, req, res, next) => { ... });   // ❌ before the routes
app.use(authJwt);
app.get('/orders/:id', handler);`,
      steps: [
        { text: 'The error handler was registered <b>before</b> the routes. Express runs middleware strictly in registration order.', line: 2, token: 'g', status: { g: 'ok', err: 'skip' } },
        { text: 'A request passes it (no error yet), and the handler throws further down…', line: 4, token: 'h', status: { g: 'ok', err: 'skip', auth: 'ok', rl: 'ok', val: 'ok', h: 'err' } },
        { text: '…and there\'s <b>no error handler after it</b>, so Express\'s default handler prints an HTML stack trace (in dev) or a bare 500. Error handlers always go <b>last</b>.', out: ['!500 default handler'], note: '+Order: global → auth → limits → routes → 404 handler → error handler.' },
      ],
    },
  ],
};
