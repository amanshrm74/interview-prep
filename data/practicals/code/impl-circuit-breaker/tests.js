const _clock = () => { const c = () => c.t; c.t = 0; return c; };
const _dep = () => { const d = async (x) => { d.calls++; await sleep(d.delay); if (d.failing) throw new Error('dep down'); return x * 2; }; d.calls = 0; d.failing = false; d.delay = 0; return d; };

test('passes calls through while closed', async () => {
  const b = createBreaker(_dep(), { failureThreshold: 3, now: _clock() });
  assert.equal(await b.call(21), 42); assert.equal(b.state, 'closed');
});

test('opens after N consecutive failures and then fails fast', async () => {
  const d = _dep(); d.failing = true;
  const b = createBreaker(d, { failureThreshold: 3, now: _clock() });
  for (let i = 0; i < 3; i++) await assert.rejects(b.call(1), 'dep down');
  assert.equal(b.state, 'open');
  const e = await assert.rejects(b.call(1));
  assert.equal(e.code, 'EOPEN'); assert.equal(d.calls, 3, 'the dependency must not be called while open');
});

test('a success resets the consecutive-failure count', async () => {
  const d = _dep(), b = createBreaker(d, { failureThreshold: 3, now: _clock() });
  d.failing = true; await assert.rejects(b.call(1)); await assert.rejects(b.call(1));
  d.failing = false; await b.call(1);
  d.failing = true; await assert.rejects(b.call(1)); await assert.rejects(b.call(1));
  assert.equal(b.state, 'closed');
});

test('goes half-open after resetMs; a successful trial closes it', async () => {
  const clk = _clock(), d = _dep(); d.failing = true;
  const b = createBreaker(d, { failureThreshold: 1, resetMs: 5000, now: clk });
  await assert.rejects(b.call(1));
  clk.t = 4999; assert.equal(b.state, 'open');
  clk.t = 5000; assert.equal(b.state, 'half_open');
  d.failing = false; assert.equal(await b.call(2), 4); assert.equal(b.state, 'closed');
});

test('a failed trial re-opens for another resetMs', async () => {
  const clk = _clock(), d = _dep(); d.failing = true;
  const b = createBreaker(d, { failureThreshold: 1, resetMs: 1000, now: clk });
  await assert.rejects(b.call(1));
  clk.t = 1000; await assert.rejects(b.call(1), 'dep down');
  assert.equal(b.state, 'open');
  clk.t = 1999; assert.equal(b.state, 'open');
  clk.t = 2000; assert.equal(b.state, 'half_open');
});

test('half-open lets only ONE trial through at a time', async () => {
  const clk = _clock(), d = _dep(); d.failing = true;
  const b = createBreaker(d, { failureThreshold: 1, resetMs: 100, now: clk });
  await assert.rejects(b.call(1));
  clk.t = 100; d.failing = false; d.delay = 20;
  const res = await Promise.allSettled([b.call(1), b.call(1), b.call(1)]);
  assert.equal(res.filter((r) => r.status === 'fulfilled').length, 1);
  assert.ok(res.filter((r) => r.status === 'rejected').every((r) => r.reason.code === 'EOPEN'));
  assert.equal(d.calls, 2, 'initial failure + one trial');
});
