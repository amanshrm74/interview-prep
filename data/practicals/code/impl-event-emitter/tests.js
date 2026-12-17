test('on + emit passes arguments in order', () => {
  const e = new Emitter(), got = [];
  e.on('order', (id, amt) => got.push(['a', id, amt])).on('order', (id) => got.push(['b', id]));
  assert.equal(e.emit('order', 'o1', 500), true);
  assert.deepEqual(got, [['a', 'o1', 500], ['b', 'o1']]);
  assert.equal(e.emit('nobody'), false);
});

test('once fires a single time', () => {
  const e = new Emitter(); let n = 0;
  e.once('ready', () => n++);
  e.emit('ready'); e.emit('ready');
  assert.equal(n, 1); assert.equal(e.listenerCount('ready'), 0);
});

test('off removes a listener (also a once listener by its original fn)', () => {
  const e = new Emitter(); let n = 0; const f = () => n++;
  e.on('x', f).off('x', f).emit('x');
  e.once('y', f).off('y', f).emit('y');
  assert.equal(n, 0);
});

test('the same function twice is called twice; off removes one', () => {
  const e = new Emitter(); let n = 0; const f = () => n++;
  e.on('x', f).on('x', f).emit('x');
  assert.equal(n, 2); e.off('x', f); assert.equal(e.listenerCount('x'), 1);
});

test('unhandled error events throw', () => {
  const e = new Emitter();
  assert.throws(() => e.emit('error', new Error('disk full')), 'disk full');
  assert.throws(() => e.emit('error', 'oops'));
  let caught; e.on('error', (err) => (caught = err)); e.emit('error', new Error('handled'));
  assert.equal(caught.message, 'handled');
});

test('changes during emit only affect later emits', () => {
  const e = new Emitter(), got = [];
  const b = () => got.push('b');
  e.on('t', () => { got.push('a'); e.off('t', b); e.on('t', () => got.push('late')); });
  e.on('t', b);
  e.emit('t');
  assert.deepEqual(got, ['a', 'b'], 'b still runs; late does not');
  got.length = 0; e.emit('t');
  assert.ok(got.includes('late') && !got.includes('b'));
});

test('`this` inside a listener is the emitter', () => {
  const e = new Emitter(); let self;
  e.on('x', function () { self = this; }).emit('x');
  assert.equal(self, e);
});
