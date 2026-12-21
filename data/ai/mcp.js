export default {
  title: 'Model Context Protocol',
  brain: `Before USB, every device needed its own special cable. <b>MCP is USB-C for AI apps</b>. A tool or data source is wrapped once as an <b>MCP server</b> that exposes <b>tools</b> (actions), <b>resources</b> (data to read) and <b>prompts</b> (templates). Any MCP-capable <b>client</b> (Claude, an IDE, your own agent) can plug in and use it without custom integration code. You build it once and use it everywhere. Like any cable into your systems, it needs proper <b>authentication</b> and limits.`,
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
};
