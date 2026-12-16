const A = [{ id: 'r', label: 'Rider app', tone: 'grey' }, { id: 'n1', label: 'Socket node 1', tone: 'blue' }, { id: 'redis', label: 'Redis adapter', tone: 'red' }, { id: 'n2', label: 'Socket node 2', tone: 'blue' }, { id: 'c', label: 'Customer app', tone: 'grey' }];
export default {
  engine: 'seq',
  cfg: { actors: A },
  card: {
    emoji: '☎️',
    hook: 'HTTP is sending letters. A WebSocket is a phone call that stays open. Many switchboard operators share a bulletin board (Redis) so a message reaches every caller in the room.',
    facts: [
      'One long-lived, full-duplex connection per client; authenticate in the handshake; heartbeats keep it alive.',
      'Scale out: load balancer (+ sticky sessions for Socket.io) and a <b>Redis adapter</b> to broadcast across nodes.',
      'Sockets aren\'t storage: persist events; clients <b>reconnect with backoff</b> and catch up from their last-seen id.',
    ],
    trap: 'Adding a second server without an adapter: half the users silently stop receiving room messages.',
  },
  scenarios: [
    {
      name: 'Rooms across nodes',
      code: `io.adapter(createAdapter(pubClient, subClient));          // @socket.io/redis-adapter
socket.join(\`order:\${orderId}\`);                          // after checking the user may see this order
io.to('order:42').emit('location', { lat, lng, at });      // reaches sockets on every node`,
      steps: [
        { text: 'The customer is connected to <b>node 2</b> and joins room <code>order:42</code>.', line: 2, msgs: [['c', 'n2', 'connect (wss, token) + join order:42']] },
        { text: 'The rider\'s app sends a location update to <b>node 1</b>.', '+msgs': [['r', 'n1', 'location {lat, lng}']] },
        { text: 'Node 1 emits to the room. The <b>Redis adapter</b> publishes it so every node can deliver to its local sockets.', line: 3, '+msgs': [['n1', 'redis', 'PUBLISH room order:42', 'event'], ['redis', 'n2', 'message', 'event']] },
        { text: 'Node 2 pushes it to the customer instantly. Without the adapter, it would never arrive.', '+msgs': [['n2', 'c', 'location (live)', 'res']] },
      ],
    },
    {
      name: 'Reconnect & catch up',
      cfg: { actors: [{ id: 'c', label: 'Customer app', tone: 'grey' }, { id: 'n', label: 'Socket node', tone: 'blue' }, { id: 'api', label: 'REST API', tone: 'amber' }, { id: 'db', label: 'Events store', tone: 'purple' }] },
      steps: [
        { text: 'The app goes through a tunnel. While it\'s offline, two status updates are published. <b>Pub/sub drops them.</b>', msgs: [['c', 'n', 'connection lost', 'fail'], ['n', 'c', 'PICKED_UP (dropped)', 'fail'], ['n', 'c', 'NEARBY (dropped)', 'fail']] },
        { text: 'It reconnects with <b>exponential backoff + jitter</b>, then asks for everything after its last-seen event id.', '+msgs': [['c', 'n', 'reconnect (try 3)'], ['c', 'api', 'GET /orders/42/events?after=118'], ['api', 'db', 'SELECT … id > 118'], ['api', 'c', '[119 PICKED_UP, 120 NEARBY]', 'res']] },
        { text: 'Now it\'s caught up and back on live updates. The socket is the fast path; the database is the truth.', '+msgs': [['n', 'c', '121 ARRIVED (live)', 'res']] },
      ],
    },
  ],
};
