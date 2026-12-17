const _parse = (chunks) => { const out = []; const p = createSSEParser((e) => out.push(e)); chunks.forEach((c) => p.push(c)); return out; };

test('parses a simple event', () => {
  assert.deepEqual(_parse(['data: hello\n\n']), [{ type: 'message', data: 'hello', id: '' }]);
});

test('joins multi-line data and reads event + id', () => {
  assert.deepEqual(_parse(['event: delta\nid: 7\ndata: line 1\ndata: line 2\n\n']), [{ type: 'delta', data: 'line 1\nline 2', id: '7' }]);
});

test('handles chunks split anywhere', () => {
  const s = 'event: token\ndata: {"t":"Hel"}\n\ndata: {"t":"lo"}\n\n';
  const whole = _parse([s]);
  for (let cut = 1; cut < s.length; cut++) assert.deepEqual(_parse([s.slice(0, cut), s.slice(cut)]), whole, `split at ${cut}`);
  assert.deepEqual(_parse([...s]), whole, 'one character per chunk');
});

test('supports \\r\\n and \\r line endings, even split between chunks', () => {
  assert.deepEqual(_parse(['data: a\r\n\r\ndata: b\r\r']).map((e) => e.data), ['a', 'b']);
  assert.deepEqual(_parse(['data: a\r', '\n\r', '\n']).map((e) => e.data), ['a']);
});

test('ignores comments and events without data', () => {
  assert.deepEqual(_parse([': keep-alive\n\nevent: ping\n\ndata: x\n\n']).map((e) => e.data), ['x']);
});

test('id persists until changed; type resets each event', () => {
  const ev = _parse(['id: 1\nevent: a\ndata: x\n\ndata: y\n\nid: 2\ndata: z\n\n']);
  assert.deepEqual(ev.map((e) => [e.type, e.id]), [['a', '1'], ['message', '1'], ['message', '2']]);
});

test('field rules: no-colon field, only one leading space removed', () => {
  assert.deepEqual(_parse(['data\ndata:  two\n\n']).map((e) => e.data), ['\n two']);
});

test('waits for the blank line before dispatching', () => {
  assert.equal(_parse(['data: incomplete\n']).length, 0);
});
