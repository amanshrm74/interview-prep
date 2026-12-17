const _clock = () => { const c = () => c.t; c.t = 0; return c; };

test('allows a burst up to capacity, then blocks', () => {
  const c = _clock(), rl = createRateLimiter({ capacity: 3, refillPerSec: 1, now: c });
  assert.deepEqual([1, 2, 3, 4].map(() => rl.take('u').allowed), [true, true, true, false]);
});

test('reports remaining tokens', () => {
  const c = _clock(), rl = createRateLimiter({ capacity: 5, refillPerSec: 1, now: c });
  assert.equal(rl.take('u').remaining, 4);
  assert.equal(rl.take('u', 3).remaining, 1);
});

test('refills over time, never above capacity', () => {
  const c = _clock(), rl = createRateLimiter({ capacity: 2, refillPerSec: 2, now: c });
  rl.take('u'); rl.take('u');
  assert.equal(rl.take('u').allowed, false);
  c.t = 500; assert.equal(rl.take('u').allowed, true, 'one token after 0.5 s at 2/s');
  c.t = 60000; rl.take('u');
  assert.equal(rl.take('u').allowed, true); assert.equal(rl.take('u').allowed, false, 'capacity is still 2 after a long idle');
});

test('handles fractional refill rates', () => {
  const c = _clock(), rl = createRateLimiter({ capacity: 1, refillPerSec: 0.5, now: c });
  rl.take('u');
  c.t = 1999; assert.equal(rl.take('u').allowed, false);
  c.t = 4000; assert.equal(rl.take('u').allowed, true);
});

test('retryAfterMs says when to come back', () => {
  const c = _clock(), rl = createRateLimiter({ capacity: 2, refillPerSec: 4, now: c });
  rl.take('u', 2);
  const r = rl.take('u');
  assert.equal(r.allowed, false); assert.equal(r.retryAfterMs, 250);
  assert.equal(rl.take('u', 3).retryAfterMs, Infinity, 'cost above capacity can never succeed');
  c.t = 250; assert.equal(rl.take('u').retryAfterMs, 0);
});

test('keys have independent buckets', () => {
  const c = _clock(), rl = createRateLimiter({ capacity: 1, refillPerSec: 1, now: c });
  assert.equal(rl.take('alice').allowed, true);
  assert.equal(rl.take('alice').allowed, false);
  assert.equal(rl.take('bob').allowed, true);
});
