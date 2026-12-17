// A scripted "LLM": returns the next scripted reply; a function reply can look at the messages.
const _llm = (script) => { const f = async (msgs) => { f.seen.push(msgs.length); const s = script[f.i++]; return typeof s === 'function' ? s(msgs) : s; }; f.i = 0; f.seen = []; return f; };
const _tools = () => ({
  getOrder: { run: async ({ id }) => ({ id, status: 'shipped' }) },
  refund: { requiresApproval: true, run: async ({ id }) => ({ refunded: id }) },
  flaky: { run: async () => { throw new Error('warehouse API timeout'); } },
});

test('returns the final answer straight away when no tool is needed', async () => {
  const r = await runAgent({ llm: _llm([{ type: 'final', text: 'Hi!' }]), tools: _tools(), input: 'hello' });
  assert.deepEqual([r.text, r.steps, r.stopped], ['Hi!', 1, 'final']);
});

test('runs a tool and feeds the result back', async () => {
  const llm = _llm([{ type: 'tool_call', id: 'c1', name: 'getOrder', args: { id: 'o9' } }, (m) => ({ type: 'final', text: `Status: ${JSON.parse(m.at(-1).content).status}` })]);
  const r = await runAgent({ llm, tools: _tools(), input: 'where is o9?' });
  assert.equal(r.text, 'Status: shipped'); assert.equal(r.steps, 2);
  assert.deepEqual(r.messages[1], { role: 'assistant', toolCall: { id: 'c1', name: 'getOrder', args: { id: 'o9' } } });
  assert.deepEqual(r.messages[2], { role: 'tool', id: 'c1', content: JSON.stringify({ id: 'o9', status: 'shipped' }) });
});

test('unknown tools and tool errors are returned to the model, not thrown', async () => {
  const llm = _llm([{ type: 'tool_call', id: 'a', name: 'deleteDb', args: {} }, { type: 'tool_call', id: 'b', name: 'flaky', args: {} }, { type: 'final', text: 'Sorry' }]);
  const r = await runAgent({ llm, tools: _tools(), input: 'x' });
  assert.equal(r.text, 'Sorry');
  assert.deepEqual(JSON.parse(r.messages[2].content), { error: 'Unknown tool: deleteDb' });
  assert.deepEqual(JSON.parse(r.messages[4].content), { error: 'warehouse API timeout' });
});

test('asks for approval before risky tools', async () => {
  const asked = [];
  let refunded = false;
  const tools = { ..._tools(), refund: { requiresApproval: true, run: async () => { refunded = true; return { ok: true }; } } };
  const call = { type: 'tool_call', id: 'r', name: 'refund', args: { id: 'o9' } };
  let r = await runAgent({ llm: _llm([call, { type: 'final', text: 'done' }]), tools, input: 'refund', approve: async (n, a) => { asked.push([n, a.id]); return false; } });
  assert.deepEqual(asked, [['refund', 'o9']]); assert.equal(refunded, false);
  assert.deepEqual(JSON.parse(r.messages[2].content), { error: 'Denied by user' });
  r = await runAgent({ llm: _llm([call, { type: 'final', text: 'done' }]), tools, input: 'refund', approve: async () => true });
  assert.equal(refunded, true);
});

test('stops after maxSteps', async () => {
  const llm = _llm(Array(10).fill({ type: 'tool_call', id: 'x', name: 'getOrder', args: { id: '1' } }));
  const r = await runAgent({ llm, tools: _tools(), input: 'loop forever', maxSteps: 3 });
  assert.deepEqual([r.text, r.steps, r.stopped], [null, 3, 'max_steps']);
  assert.equal(llm.i, 3, 'the model was called exactly 3 times');
});

test('tool names are not looked up on the prototype', async () => {
  const r = await runAgent({ llm: _llm([{ type: 'tool_call', id: 'p', name: 'toString', args: {} }, { type: 'final', text: 'ok' }]), tools: _tools(), input: 'x' });
  assert.deepEqual(JSON.parse(r.messages[2].content), { error: 'Unknown tool: toString' });
});
