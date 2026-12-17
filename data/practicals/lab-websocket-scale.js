export default {
  ticket: 'Lab · local, ~2–3 h',
  brief: `Build a <b>real-time chat</b> with rooms over WebSockets that keeps working when you run <b>two server instances</b> behind a load balancer: messages, presence ("3 online"), typing indicators and reconnect without losing messages.`,
  choices: [{ h: 'Library', options: ['ws (raw)', 'Socket.IO + Redis adapter', 'uWebSockets.js'] }, { h: 'Fan-out', options: ['Redis pub/sub', 'Redis Streams', 'NATS'] }],
  milestones: [
    { h: 'Single instance', goal: 'Join a room, send and receive messages, authenticate on connect (JWT in the first message or a cookie, not a query string that gets logged).', hints: ['Validate every incoming message (zod); max payload size.'], check: 'Two browser tabs chat in a room.' },
    { h: 'Scale to two instances', goal: 'Run 2 servers on different ports behind nginx; users on different instances see each other\'s messages.', hints: ['Publish each message to Redis channel room:{id}; every instance subscribes and forwards to its local sockets.'], check: 'Tab A on :3001 and tab B on :3002 chat.' },
    { h: 'Persistence & reconnect', goal: 'Messages stored with increasing ids; on reconnect the client sends its last id and gets what it missed.', hints: ['Redis Stream per room (XADD / XRANGE), or Postgres.', 'Exponential backoff with jitter on the client.'], check: 'Kill one server: its clients reconnect to the other and miss nothing.' },
    { h: 'Presence', goal: 'Accurate "N online" across instances, which survives a crashed instance.', hints: ['Per-user key with TTL refreshed by heartbeat (SET presence:room:user 1 EX 30).'], check: 'Killing an instance drops its users from presence within 30 s.' },
    { h: 'Backpressure & limits', goal: 'Rate limit messages per user; drop or disconnect slow consumers whose send buffer grows.', hints: ['ws.bufferedAmount; ping/pong to detect dead connections.'], check: 'A script flooding 1,000 msg/s gets throttled; the server stays responsive.' },
  ],
  files: [],
  pitfalls: ['Sticky sessions assumed but not configured (Socket.IO long-polling needs them).', 'Load balancer idle timeout (60 s) silently killing quiet sockets: send heartbeats.', 'Broadcasting to all instances for every message without room-level channels.', 'Trusting the client\'s userId field.'],
  followups: [
    { q: 'WebSockets vs SSE vs long polling?', a: 'WS: bidirectional and low-latency. SSE: server → client only, plain HTTP, auto-reconnect. Long polling: fallback, high overhead.' },
    { q: 'How do you scale to 1M connections?', a: 'Many connection-gateway nodes (~50–100k each, tuned file descriptors), a fan-out layer (Redis/NATS/Kafka), stateless gateways, presence in a TTL store.' },
    { q: 'Ordering guarantees?', a: 'Per room, assign ids at a single writer (stream / sequence); clients order by id and dedupe on reconnect.' },
  ],
};
