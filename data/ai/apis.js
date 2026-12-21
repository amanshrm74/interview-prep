export default {
  title: 'LLM APIs: streaming & tool calling',
  brain: `Calling an LLM API is like <b>phoning an expert</b>. You can wait for the full answer (a normal request), or listen as they talk (<b>streaming</b>), which feels much faster. <b>Tool calling</b> is the expert saying "I need the order status. Please look up order 42 and tell me." The model never touches your systems itself. It <b>asks</b>, your code <b>runs the function</b> (with your permissions and checks) and reports back, and then the model finishes the answer.`,
  limits: [
    ['OpenAI', 'Responses API is the recommended interface; the Assistants API was shut down on Aug 26, 2026'],
    ['Amazon Bedrock', 'Converse / ConverseStream API: one interface across models, tool use, guardrails, IAM auth'],
    ['Rate limits', 'Requests and tokens per minute; 429s need backoff, queuing, quota increases'],
    ['Streaming', 'Server-sent events; total latency unchanged, perceived latency much lower'],
    ['Security', 'API keys only on the server; never expose them to the browser'],
  ],
  concepts: [
    { h: 'Request shape', html: '<p>Model id, input messages (system/user/assistant), tools, response format, max output tokens, sampling params. Responses return output items: text, tool calls, reasoning summaries, usage counts.</p>' },
    { h: 'Tool calling', html: '<p>You describe functions with JSON Schemas; the model chooses to call them with arguments; your code executes and returns results; loop until the model answers. The model never executes anything itself.</p>' },
    { h: 'Streaming end-to-end', html: '<p>Provider SSE → Node stream → browser (SSE or ReadableStream) → React state. Use AbortSignal to cancel upstream when the user stops or disconnects.</p>' },
    { h: 'Resilience', html: '<p>Timeouts, retries with backoff on 429/5xx, fallbacks to another model/region, idempotent downstream actions, and queues for batch workloads.</p>' },
    { h: 'Provider abstraction', html: '<p>Wrap providers behind one internal interface (or use Bedrock / a gateway) so you can switch models, route by cost, and test with fakes.</p>' },
  ],
  use: [
    'Streaming for any user-facing generation',
    'Tool calling to connect models to your data and actions',
    'A server-side gateway layer for keys, limits, logging and routing',
  ],
  avoid: [
    'Calling LLM APIs directly from the browser with secret keys',
    'Letting tool arguments hit databases unvalidated',
    'Synchronous long generations inside a 29 s API Gateway REST timeout',
  ],
  failures: [
    { w: '429 storms at peak', why: 'Token-per-minute limits.', fix: 'Backoff, queue, request limit increases, spread across models/regions.' },
    { w: 'Gateway timeouts', why: 'Long non-streamed generations.', fix: 'Stream; or async job + polling/WebSocket.' },
    { w: 'Tool deletes the wrong thing', why: 'Model-chosen args trusted blindly.', fix: 'Validate, authorise, confirm destructive actions.' },
    { w: 'Leaked API key', why: 'Key in frontend bundle.', fix: 'Server-side proxy only.' },
  ],
  qa: [
    { q: 'How does function/tool calling work?', a: '<p>You send tool definitions (name, description, argument JSON schema) with the request. The model may respond with a tool call instead of text. Your application validates the arguments, executes the function with the user\'s permissions, and sends the result back; the model then continues, possibly calling more tools, until it produces a final answer.</p>' },
    { q: 'How do you stream an LLM response to a React app?', a: '<p>The Node backend calls the provider with streaming enabled and pipes chunks to the client over SSE or a streaming fetch response; React reads the stream and appends text to state. Cancellation via AbortController propagates from the browser to the provider; errors mid-stream are surfaced gracefully.</p>' },
    { q: 'How do you make LLM API calls production-ready?', a: '<p>Server-side gateway with keys in a secrets manager, timeouts, retries with backoff for 429/5xx, fallbacks, per-user rate limits and budgets, logging of tokens/latency/prompt version, and queues for batch jobs.</p>' },
  ],
  pitch: `All LLM calls go through a server-side layer in Node, so keys never reach the browser. That layer adds timeouts, retries with backoff for 429s, per-user limits and logging of tokens and latency. I use the OpenAI Responses API or Bedrock's Converse API, and for user-facing features I stream tokens over SSE to React with cancellation passed all the way upstream. Tool calling connects the model to our data. The model only proposes a call, and my code validates the arguments, checks permissions and executes it, so the model never acts directly on our systems.`,
  related: ['llm', 'agents', 'mcp', 'llmops'],
  connects: [
    { s: 'aws/bedrock', dir: 'out', how: 'Converse / ConverseStream with IAM', why: 'Managed multi-model access on AWS.' },
    { s: 'node/streams', dir: 'in', how: 'Pipe SSE chunks without buffering', why: 'Low latency, low memory.' },
    { s: 'react/data', dir: 'out', how: 'Stream into UI state', why: 'Fast perceived response.' },
    { s: 'agents', dir: 'out', how: 'Tool-call loops become agents', why: 'Same mechanism, more autonomy.' },
    { s: 'reliability/resilience', dir: 'in', how: 'Timeouts, retries, fallbacks', why: 'LLM APIs are slow, rate-limited dependencies.' },
    { s: 'aws/apigateway', dir: 'in', how: 'Mind REST timeouts; use streaming/WebSockets', why: 'Long responses need the right transport.' },
  ],
};
