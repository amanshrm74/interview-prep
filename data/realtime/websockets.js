export default {
  title: 'WebSockets & Socket.io at scale',
  brain: `HTTP is <b>sending letters</b>: every message needs a new envelope and the server can't write first. A WebSocket is a <b>phone call</b> that stays open: either side can talk at any time, with tiny overhead. The catch: each call is tied to <b>one switchboard operator</b> (server). When you have many operators, a message for "room order-42" must reach whichever operators hold those callers, so they share a <b>bulletin board</b> (Redis pub/sub adapter). And calls drop, so clients must redial and catch up on what they missed.`,
  resume: `Your real-time notification engine (Socket.io + Redis pub/sub) is the reference story here. Be ready for "how does it scale to many servers?", "what happens on deploy?", "how do clients catch up after disconnecting?" and "why sticky sessions?".`,
  limits: [
    ['Connection cost', 'One TCP connection per client; ~10–50 KB memory each; tens of thousands per Node process is common'],
    ['ALB idle timeout', '60 s default: send heartbeats (ping/pong) more often'],
    ['API Gateway WebSocket', '2 h max connection, 10 min idle, 128 KB message (32 KB frames)'],
    ['Socket.io + multiple nodes', 'Sticky sessions (for HTTP long-polling fallback) + Redis adapter'],
  ],
  concepts: [
    { h: 'The protocol', html: '<p>HTTP <code>Upgrade: websocket</code> handshake, then full-duplex frames over one TCP connection. Use <code>wss://</code>. Authenticate during the handshake (token/cookie) and re-check authorization when joining rooms.</p>' },
    { h: 'Scaling out', html: '<p>Connections are stateful and pinned to one server. To broadcast to a room across servers, publish through Redis (Socket.io Redis/Streams adapter) or a managed service (API Gateway WebSocket, AppSync, IoT Core).</p>' },
    { h: 'Reconnects & missed messages', html: '<p>Clients reconnect with exponential backoff + jitter. Pub/sub is at-most-once, so persist important events and let clients fetch everything after their last-seen id (or use Socket.io connection state recovery for short gaps).</p>' },
    { h: 'Deploys & backpressure', html: '<p>On SIGTERM, stop accepting, tell clients to reconnect elsewhere, and drain gradually to avoid a thundering herd. Cap per-client send buffers; drop slow consumers.</p>' },
  ],
  use: ['Chat, live order tracking, collaborative editing, dashboards with frequent updates', 'Bidirectional, low-latency messaging', 'Many small messages per second per client'],
  avoid: ['One-way server updates (SSE is simpler)', 'Rare updates (polling or push notifications)', 'Using the socket as the only copy of important data'],
  failures: [
    { w: 'Users on server B miss room messages', why: 'Multiple nodes without a shared adapter.', fix: 'Redis adapter (or managed fan-out) so emits reach every node.' },
    { w: 'Missed updates after a network blip', why: 'Pub/sub doesn\'t store messages.', fix: 'Persist events; client catches up from its last-seen id on reconnect.' },
    { w: 'Reconnect storm after a deploy', why: 'All clients reconnect at once to the remaining nodes.', fix: 'Graceful drain, jittered backoff, connection rate limits.' },
  ],
  qa: [
    { q: 'How do you scale Socket.io across multiple servers?', a: '<p>Run several nodes behind a load balancer with sticky sessions (needed for the long-polling fallback), and add the Redis adapter so <code>io.to(room).emit()</code> is published to all nodes, each delivering to its local sockets. Store presence and room membership in Redis if other services need it.</p>' },
    { q: 'How do clients avoid missing messages?', a: '<p>Treat the socket as a fast notification channel, not storage. Persist events with increasing ids; on reconnect the client sends its last-seen id and fetches what it missed via REST (or the server replays from a stream), then resumes live updates.</p>' },
    { q: 'WebSocket vs SSE?', a: '<p>WebSockets are bidirectional and good for chat and collaboration. SSE is one-way server → client over plain HTTP, with built-in reconnect and last-event-id, which is simpler for live feeds and LLM streaming. If clients only receive, SSE is usually enough.</p>' },
  ],
  pitch: `WebSockets keep a full-duplex connection open, which is ideal for chat and live tracking. Connections are stateful, so to scale out I put the nodes behind a load balancer with sticky sessions and use the Socket.io Redis adapter to broadcast to rooms across nodes. Sockets are not storage: events are persisted, clients reconnect with jittered backoff and catch up from their last-seen id. Deploys drain gracefully to avoid reconnect storms.`,
  related: ['sse', 'data/streams', 'design/chat'],
  connects: [{ s: 'data/streams', dir: 'out', how: 'Redis pub/sub adapter', why: 'Fans out room messages to every Socket.io node.' }, { s: 'aws/apigateway', dir: 'both', how: 'API Gateway WebSocket APIs', why: 'Managed connections with Lambda handlers.' }],
};
