export default {
  title: 'Model Context Protocol',
  brain: `Before USB, every device needed its own special cable. <b>MCP is USB-C for AI apps</b>. A tool or data source is wrapped once as an <b>MCP server</b> that exposes <b>tools</b> (actions), <b>resources</b> (data to read) and <b>prompts</b> (templates). Any MCP-capable <b>client</b> (Claude, an IDE, your own agent) can plug in and use it without custom integration code. You build it once and use it everywhere. Like any cable into your systems, it needs proper <b>authentication</b> and limits.`,
  resume: `Exposing internal systems (order lookup, document status from your pipeline) to AI assistants and agents is now often done through MCP servers. Your Node/TypeScript and AWS experience maps directly: an MCP server is just a well-designed API. Expect "what is MCP?", "MCP vs plain function calling?" and "how do you secure an MCP server?"`,
  scene: {
    nodes: [
      { id: 'host', icon: 'r-mobileclient', label: 'MCP client', pos: [-6, 0], mpos: [0, -8.6] },
      { id: 'lb', icon: 'elb', label: 'Load balancer', pos: [-2.6, 0], mpos: [0, -5.4] },
      { id: 's1', text: 'MCP server: orders\ntools: getOrder, refund', tone: 'purple', w: 2.2, pos: [1, -2.4], size: 1, mpos: [-1.4, -2.6] },
      { id: 's2', text: 'MCP server: docs\nresources: policies', tone: 'blue', w: 2, pos: [1, 2.4], size: 1, mpos: [1.6, -0.2] },
      { id: 'auth', icon: 'cognito', label: 'OAuth (scoped tokens)', pos: [-2.6, -3], mpos: [-2.2, 0.6] },
      { id: 'db', icon: 'r-postgres', label: 'Orders DB', pos: [4.8, -2.4], mpos: [-1.6, 3.4] },
      { id: 'kb', icon: 's3', label: 'Policy docs', pos: [4.8, 2.4], mpos: [1.8, 3] },
    ],
    links: [['host', 'lb'], ['lb', 's1'], ['lb', 's2'], ['host', 'auth', { dashed: true }], ['s1', 'db'], ['s2', 'kb']],
    scenarios: [
      {
        name: 'Discover & call',
        steps: [
          { text: 'The client signs in via <b>OAuth</b> and gets a scoped token (e.g. orders:read). MCP authorization builds on standard OAuth flows.', flows: [{ from: 'host', to: 'auth', label: 'authorize' }, { from: 'auth', to: 'host', kind: 'res', label: 'token', at: 0.9 }] },
          { text: 'It discovers capabilities: <code>tools/list</code> returns tool names, descriptions and JSON Schemas — the model sees these as callable tools.', flows: [{ from: 'host', to: 'lb', label: 'tools/list' }, { from: 'lb', to: 's1', at: 0.7 }, { from: 's1', to: 'host', kind: 'res', at: 1.4, bend: 0.5 }] },
          { text: 'The model decides to call <code>getOrder</code>; the client sends <code>tools/call</code> (JSON-RPC). The server checks the token\'s scope and runs the query.', flows: [{ from: 'host', to: 'lb', label: 'tools/call getOrder' }, { from: 'lb', to: 's1', at: 0.7 }, { from: 's1', to: 'db', kind: 'data', at: 1.3 }] },
          { text: 'Results return to the client and into the model\'s context. The same server works for any MCP client — no per-app integration.', flows: [{ from: 'db', to: 's1', kind: 'res' }, { from: 's1', to: 'host', kind: 'res', at: 0.8, bend: 0.5 }] },
        ],
      },
      {
        name: 'Stateless scaling',
        steps: [
          { text: 'In the <b>2026-07-28 spec</b>, every request is self-contained: protocol version and capabilities travel with each call (stateless core).', flows: [{ from: 'host', to: 'lb', count: 3, gap: 0.3 }] },
          { text: 'So any server instance behind a plain round-robin load balancer can handle any request — MCP servers deploy like normal HTTP services, including Lambda/containers.', flows: [{ from: 'lb', to: 's1' }, { from: 'lb', to: 's2', at: 0.3 }] },
          { text: 'Long-lived HTTP+SSE transport is deprecated in favour of Streamable HTTP; servers expose <code>server/discover</code> for versions and capabilities.', focus: ['lb'] },
        ],
      },
    ],
  },
  limits: [
    ['Current spec', '2026-07-28 (fifth release): stateless core, multi round-trip requests, header-based routing, auth hardening, extensions'],
    ['Primitives', 'Server: tools, resources, prompts. Client: sampling, elicitation, roots'],
    ['Wire format', 'JSON-RPC 2.0 over stdio (local) or Streamable HTTP (remote)'],
    ['Auth', 'OAuth 2.1-based authorization for remote servers; validate tokens per request'],
    ['Governance', 'Open protocol under the Agentic AI Foundation (Linux Foundation); broad SDK support (TypeScript, Python, Ruby, …)'],
  ],
  concepts: [
    { h: 'Why MCP', html: '<p>Without a standard, every AI app × every tool = custom integration (M×N). MCP makes it M+N: tools expose one server, apps implement one client.</p>' },
    { h: 'MCP vs function calling', html: '<p>Function calling is how a model asks to use a tool inside one API call. MCP is how tools are packaged, discovered, authorised and transported between applications. Clients turn MCP tools into function-calling definitions.</p>' },
    { h: 'Designing tools', html: '<p>Few, well-named, task-level tools with clear descriptions and strict schemas; return concise, structured results; paginate; make writes idempotent.</p>' },
    { h: 'Security', html: '<p>Scoped OAuth tokens, per-tool authorisation, input validation, rate limits, audit logs; treat tool descriptions and outputs from third-party servers as untrusted (tool poisoning, injection).</p>' },
    { h: 'Hosting', html: '<p>Stateless HTTP servers scale behind load balancers; managed gateways (e.g. Bedrock AgentCore Gateway) can turn existing APIs/Lambdas into MCP tools.</p>' },
  ],
  use: [
    'Exposing internal systems to AI assistants and agents',
    'Reusing the same tools across multiple AI apps/vendors',
    'Giving IDE/coding agents access to docs, tickets, databases safely',
  ],
  avoid: [
    'Installing unvetted third-party MCP servers with broad access',
    'One "run arbitrary SQL" tool',
    'Servers that trust the client instead of validating tokens',
  ],
  failures: [
    { w: 'Data exfiltration via a tool', why: 'Over-broad scopes; injected instructions.', fix: 'Least privilege, scoped tokens, confirmation for sensitive actions.' },
    { w: 'Model picks the wrong tool', why: 'Vague names/descriptions, too many tools.', fix: 'Fewer, clearer task-level tools.' },
    { w: 'Server can\'t scale', why: 'Sticky sessions on old stateful transport.', fix: 'Stateless Streamable HTTP per 2026-07-28.' },
    { w: 'Context bloat', why: 'Tools return huge raw payloads.', fix: 'Concise, paginated, structured results.' },
  ],
  qa: [
    { q: 'What is the Model Context Protocol?', a: '<p>An open protocol (JSON-RPC based) that standardises how AI applications connect to external tools and data. Servers expose tools, resources and prompts; clients in AI apps discover and call them, so one integration works with any MCP-capable app.</p>' },
    { q: 'MCP vs function calling?', a: '<p>Function calling is the model-level mechanism: the model emits a structured call for a tool described in the request. MCP is the integration layer: how tools are packaged as servers, discovered, authorised and invoked over a transport. An MCP client converts server tools into function definitions for the model.</p>' },
    { q: 'How would you secure an MCP server?', a: '<p>OAuth-based auth with scoped, audience-bound tokens validated on every request; per-tool authorisation and input validation; least-privilege backends; rate limits; audit logging; confirmation for destructive tools; and treating content returned to the model as untrusted.</p>' },
  ],
  pitch: `MCP standardises how AI apps connect to tools and data. You wrap a system once as an MCP server exposing tools, resources and prompts, and any MCP client can discover and call it over JSON-RPC. Function calling is the model asking for a tool, while MCP is how tools are packaged, authorised and transported. I'd build an order-lookup server in TypeScript with a few clear task-level tools and strict schemas, OAuth-scoped tokens checked on every call, and idempotent writes. The 2026-07-28 spec made the core stateless, so it deploys like any HTTP service behind a load balancer.`,
  related: ['agents', 'apis', 'guardrails', 'node/express'],
  connects: [
    { s: 'apis', dir: 'out', how: 'MCP tools become function definitions', why: 'Model-level tool calling.' },
    { s: 'agents', dir: 'out', how: 'Agents use MCP servers as tools', why: 'Plug-and-play capabilities.' },
    { s: 'guardrails', dir: 'in', how: 'Tool poisoning & injection risks', why: 'Third-party servers are untrusted.' },
    { s: 'node/express', dir: 'in', how: 'Just another HTTP/JSON-RPC service', why: 'Same API engineering skills.' },
    { s: 'aws/lambda', dir: 'out', how: 'Stateless servers on Lambda/containers', why: 'Scale like normal APIs.' },
    { icon: 'cognito', name: 'OAuth provider (Cognito)', dir: 'in', how: 'Scoped access tokens', why: 'Authorisation per tool.' },
  ],
  viz: [
    { nodes: [['a', null, '3 apps', 0, 0.8, { tone: 'blue' }], ['m', null, 'MCP', 2.6, 0.8, { tone: 'purple' }], ['t', null, '5 tools', 5.2, 0.8, { tone: 'green' }]], edges: [['a', 'm', 'req'], ['m', 't', 'req']], notes: [[2.6, 2, '3 + 5 integrations, not 3 × 5']] },
    { nodes: [['fc', null, 'function calling:\nmodel ↔ app', 0, 0.8, { tone: 'blue' }], ['mcp', null, 'MCP:\napp ↔ tool servers', 3.4, 0.8, { tone: 'purple' }]] },
    { nodes: [['g', null, 'few task-level tools', 0, 0.3, { tone: 'green' }], ['b', null, 'run_any_sql ✗', 0, 1.5, { tone: 'red' }]] },
    { nodes: [['c', 'r-mobileclient', 'client', 0, 0.8], ['o', 'cognito', 'OAuth scope', 2.6, 0.8], ['s', null, 'server checks\nscope per tool', 5.2, 0.8, { tone: 'red' }]], edges: [['c', 'o', 'req'], ['o', 's', 'res', 'token']] },
    { nodes: [['lb', 'elb', 'round-robin', 0, 0.8], ['a', 'lambda', 'instance A', 3, 0], ['b', 'lambda', 'instance B', 3, 1.6]], edges: [['lb', 'a', 'req', 'any request'], ['lb', 'b', 'req']] },
  ],
};
