const _clock = () => { const c = () => c.t; c.t = 0; return c; };

test('send then receive, oldest first', () => {
  const q = new Queue({ now: _clock() });
  q.send('a'); q.send('b'); q.send('c');
  assert.deepEqual(q.receive(2).map((m) => m.body), ['a', 'b']);
});

test('received messages are invisible until visibilityMs passes', () => {
  const clk = _clock(), q = new Queue({ visibilityMs: 1000, now: clk });
  q.send('job');
  assert.equal(q.receive().length, 1);
  assert.equal(q.receive().length, 0, 'another consumer must not see it');
  clk.t = 1000;
  const [m] = q.receive();
  assert.equal(m.body, 'job'); assert.equal(m.receiveCount, 2, 'redelivered after the consumer "crashed"');
});

test('delete removes the message for good', () => {
  const clk = _clock(), q = new Queue({ visibilityMs: 1000, now: clk });
  q.send('job'); const [m] = q.receive();
  assert.equal(q.delete(m.receipt), true);
  clk.t = 5000; assert.equal(q.receive().length, 0); assert.equal(q.size, 0);
});

test('a stale receipt cannot delete a redelivered message', () => {
  const clk = _clock(), q = new Queue({ visibilityMs: 100, now: clk });
  q.send('job');
  const [slow] = q.receive();
  clk.t = 100; const [fast] = q.receive();
  assert.equal(q.delete(slow.receipt), false, 'the slow consumer lost its lease');
  assert.equal(q.delete(fast.receipt), true);
});

test('moves a message to the DLQ after maxReceives', () => {
  const clk = _clock(), q = new Queue({ visibilityMs: 10, maxReceives: 3, now: clk });
  q.send('poison'); q.send('ok');
  for (let i = 0; i < 3; i++) { const got = q.receive(10); assert.ok(got.some((m) => m.body === 'poison')); q.delete(got.find((m) => m.body === 'ok')?.receipt); clk.t += 10; }
  assert.equal(q.receive(10).length, 0);
  assert.deepEqual(q.dlq.map((m) => [m.body, m.receiveCount]), [['poison', 3]]);
  assert.equal(q.size, 0);
});

test('changeVisibility extends or releases a lease', () => {
  const clk = _clock(), q = new Queue({ visibilityMs: 100, now: clk });
  q.send('long job'); const [m] = q.receive();
  clk.t = 90; assert.equal(q.changeVisibility(m.receipt, 500), true);   // heartbeat
  clk.t = 400; assert.equal(q.receive().length, 0);
  assert.equal(q.changeVisibility(m.receipt, 0), true);                  // give it back now
  assert.equal(q.receive().length, 1);
});
