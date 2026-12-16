// LLM APIs: the tool-calling loop, and streaming tokens to the browser.
const A = [{ id: 'u', label: 'User', tone: 'grey' }, { id: 'api', label: 'Node API', tone: 'amber' }, { id: 'm', label: 'LLM', tone: 'purple' }, { id: 'db', label: 'Orders DB', tone: 'blue' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '☎️',
    hook: 'Phoning an expert: wait for the full answer, or listen as they talk (streaming). Tool calling is the expert saying "please look up the order status for me".',
    facts: [
      'The model never runs tools. It returns a <b>tool call</b> (name + JSON args); <b>your code</b> checks permissions, executes, and sends the result back.',
      '<b>Streaming</b> (SSE) cuts time-to-first-token from seconds to ~300 ms; forward chunks to the browser and support cancel.',
      'Treat calls like any flaky dependency: timeouts, retries with backoff on 429/5xx, token budgets.',
    ],
    trap: 'Trusting tool arguments: the model may ask for order 43 that belongs to someone else. Authorise every call in code.',
  },
  scenarios: [
    {
      name: 'Tool call loop',
      code: `tools: [{ type: 'function', name: 'get_order_status', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } }]

if (call.name === 'get_order_status') {
  const { orderId } = JSON.parse(call.arguments);
  await assertOwns(user, orderId);                 // your code authorises, not the model
  const result = await orders.status(orderId);
  input.push({ type: 'function_call_output', call_id: call.call_id, output: JSON.stringify(result) });
}`,
      steps: [
        { text: '"Where is my order 42?" The API sends the messages <b>plus tool definitions</b>.', line: 1, msgs: [['u', 'api', 'Where is order 42?'], ['api', 'm', 'messages + tools']] },
        { text: 'The model doesn\'t answer yet. It returns a <b>tool call</b>: <code>get_order_status({orderId: "42"})</code>.', '+msgs': [['m', 'api', 'tool_call get_order_status(42)', 'msg']] },
        { text: 'Your code <b>checks the user owns order 42</b>, runs the query, and sends the result back.', line: '4-7', '+msgs': [['api', 'api', 'assertOwns(user, 42)', 'event'], ['api', 'db', 'SELECT status'], ['db', 'api', 'OUT_FOR_DELIVERY', 'res'], ['api', 'm', 'tool result']] },
        { text: 'Now the model writes the final answer from real data.', '+msgs': [['m', 'api', '"Out for delivery, ETA 20 min"', 'res'], ['api', 'u', 'answer', 'res']] },
      ],
    },
    {
      name: 'Streaming',
      engine: 'lanes',
      cfg: { max: 4000, tick: 1000, lanes: [{ id: 'nos', label: 'no streaming', tone: 'red' }, { id: 's', label: 'streaming (SSE)', tone: 'green' }] },
      code: `const stream = await client.responses.create({ model, input, stream: true });
res.setHeader('Content-Type', 'text/event-stream');
for await (const ev of stream) if (ev.type === 'response.output_text.delta') res.write(\`data: \${ev.delta}\\n\\n\`);
req.on('close', () => stream.controller.abort());   // user left → stop paying`,
      steps: [
        { text: 'Without streaming, the user stares at a spinner until the <b>last</b> token is generated.', bars: [{ lane: 'nos', from: 0, to: 3600, t: 'waiting… full answer at 3.6 s', tone: 'red', dash: true }] },
        { text: 'With streaming, tokens are forwarded as they\'re generated: the first words appear in about <b>300 ms</b>.', line: '1-3', '+bars': [{ lane: 's', from: 0, to: 300, t: 'TTFT', tone: 'grey' }, { lane: 's', from: 300, to: 3600, t: 'words appear as generated…', tone: 'green' }], marks: [{ at: 300, t: '+first token' }] },
        { text: 'If the user navigates away, <b>abort</b> the upstream request so you stop paying for tokens nobody reads.', line: 4, total: '+same total time, feels 10× faster' },
      ],
    },
  ],
};
