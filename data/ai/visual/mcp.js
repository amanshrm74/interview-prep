// MCP: discover tools, call them with a scoped token; stateless servers scale horizontally.
const A = [{ id: 'host', label: 'AI app (MCP client)', tone: 'purple' }, { id: 'auth', label: 'OAuth server', tone: 'grey' }, { id: 'srv', label: 'Orders MCP server', tone: 'blue' }, { id: 'db', label: 'Orders DB', tone: 'amber' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '🔌',
    hook: 'USB-C for AI apps: wrap a tool or data source once as an MCP server, and any MCP-capable client (Claude, IDEs, your agent) can plug in.',
    facts: [
      'Servers expose <b>tools</b> (actions), <b>resources</b> (data to read) and <b>prompts</b> (templates). Clients discover them with <code>tools/list</code>.',
      'Transports: <b>stdio</b> (local) and <b>Streamable HTTP</b> (remote). Remote servers use <b>OAuth</b> with scoped tokens.',
      'The server enforces authorisation on every call; tool descriptions are untrusted input to the model.',
    ],
    trap: 'Exposing a broad "run SQL" tool. Small, specific tools with scopes are safer and easier for the model to use.',
  },
  scenarios: [
    {
      name: 'Discover & call',
      steps: [
        { text: 'The client gets an <b>OAuth token</b> scoped to <code>orders:read</code>.', msgs: [['host', 'auth', 'authorize (scope orders:read)'], ['auth', 'host', 'access token', 'res']] },
        { text: 'It lists the server\'s tools, and their names and schemas go to the model.', '+msgs': [['host', 'srv', 'tools/list'], ['srv', 'host', 'get_order, list_orders', 'res']] },
        { text: 'The model chooses <code>get_order</code>. The server checks the token\'s scope and the user, queries, and returns structured content.', '+msgs': [['host', 'srv', 'tools/call get_order {id: 42}'], ['srv', 'srv', 'check scope + owner', 'event'], ['srv', 'db', 'SELECT …'], ['db', 'srv', 'row', 'res'], ['srv', 'host', 'result', 'res']] },
      ],
    },
    {
      name: 'Stateless scaling',
      engine: 'lanes',
      cfg: { max: 6, unit: '', tick: 1, lanes: [{ id: 'a', label: 'server pod A', tone: 'blue' }, { id: 'b', label: 'server pod B', tone: 'blue' }, { id: 'c', label: 'server pod C', tone: 'blue' }] },
      steps: [
        { text: 'Each request carries its token and everything needed, so it\'s <b>self-contained</b>.', bars: [{ lane: 'a', from: 0, to: 1, t: 'call 1' }] },
        { text: 'A round-robin load balancer can send each call to <b>any</b> pod, with no sticky sessions.', '+bars': [{ lane: 'b', from: 1, to: 2, t: 'call 2' }, { lane: 'c', from: 2, to: 3, t: 'call 3' }, { lane: 'a', from: 3, to: 4, t: 'call 4' }, { lane: 'b', from: 4, to: 5, t: 'call 5' }], total: '+scale by adding pods' },
      ],
    },
  ],
};
