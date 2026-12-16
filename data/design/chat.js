export default {
  title: 'Chat / messaging',
  brain: `A chat system is a <b>post office plus phone lines</b>. When both people are online, messages travel over open lines (WebSockets) in milliseconds. But every message is first <b>written in the ledger</b> (stored with an ordered id per conversation), so a phone that was off can catch up later, and a push notification nudges it awake. Ticks (sent ✓, delivered ✓✓, read 🔵) are just small receipts travelling back the same way.`,
  resume: `Your Socket.io + Redis notification engine gives you the connection layer. Also relevant: rider–customer chat in the food-delivery example. Expect ordering, offline delivery, receipts, group chat fan-out and presence.`,
  limits: [
    ['Ordering', 'Per conversation: a monotonically increasing sequence (server-assigned)'],
    ['Storage pattern', 'Partition by conversation_id, sort by sequence (Cassandra/DynamoDB/Postgres partitions)'],
    ['Delivery', 'At-least-once to devices + client-side dedupe by message id'],
    ['Group fan-out', 'Small groups: fan-out on write; very large channels: fan-out on read'],
  ],
  concepts: [
    { h: 'Send path', html: '<p>Client sends over WebSocket with a client-generated id (for dedupe). The chat service assigns the conversation sequence, persists, acks the sender (✓), then fans out to recipients\' connections (via a connection registry + pub/sub).</p>' },
    { h: 'Offline & sync', html: '<p>Each device tracks its last-seen sequence per conversation. On reconnect it pulls everything after that. Offline users get a push notification (APNs/FCM).</p>' },
    { h: 'Receipts & presence', html: '<p>Delivered/read receipts are tiny messages back to the sender (batched). Presence is a heartbeat with a TTL in Redis; fan it out lazily (only to people viewing).</p>' },
    { h: 'Media & search', html: '<p>Media goes to S3 with presigned uploads; messages carry references. Search via an async index (OpenSearch). End-to-end encryption changes what the server can index.</p>' },
  ],
  use: ['1:1 and group chat, support chat, rider–customer chat', 'Any real-time collaboration with history'],
  avoid: ['Relying on the socket for delivery guarantees', 'Global ordering across all chats (only per conversation is needed)', 'Fan-out on write for 100k-member channels'],
  failures: [
    { w: 'Messages appear out of order', why: 'Client timestamps, or parallel writes without a sequence.', fix: 'Server-assigned per-conversation sequence; clients sort by it.' },
    { w: 'Duplicate messages after retry', why: 'Client resent after a lost ack.', fix: 'Client message id + idempotent insert.' },
    { w: 'Messages lost while offline', why: 'Only pushed over the socket.', fix: 'Persist first; sync from last-seen sequence; push notification to wake the app.' },
  ],
  qa: [
    { q: 'How do you guarantee ordering in chat?', a: '<p>Only within a conversation: the chat service assigns an increasing sequence number per conversation (atomic counter or the partition\'s ordered log) when persisting. Clients render by sequence and request gaps. Client clocks are never trusted.</p>' },
    { q: 'How does a message reach a user on another server or offline?', a: '<p>A connection registry (Redis: user → gateway node) tells the service which node holds the recipient\'s socket; it publishes to that node. If there\'s no connection, it sends a push notification; when the app opens, it syncs from its last-seen sequence.</p>' },
  ],
  pitch: `Clients keep a WebSocket to a gateway layer. A message carries a client id for dedupe; the chat service assigns a per-conversation sequence, persists it in a store partitioned by conversation, acks the sender, and fans out to recipients through a connection registry and pub/sub. Offline devices get a push and sync from their last-seen sequence on reconnect. Receipts and presence are lightweight messages, media lives in S3, and big channels switch to fan-out on read.`,
  related: ['realtime/websockets', 'notifications', 'data/streams'],
};
