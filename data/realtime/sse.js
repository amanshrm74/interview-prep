export default {
  title: 'SSE, polling & choosing a push method',
  brain: `Four ways to hear news from a server. <b>Short polling</b>: phoning every 10 seconds to ask "anything new?" (wasteful). <b>Long polling</b>: phoning and staying on hold until there is news, then calling again. <b>Server-Sent Events</b>: tuning into a <b>radio station</b> over normal HTTP; the server talks, you listen, and the radio re-tunes itself after static (auto-reconnect with the last event id). <b>WebSockets</b>: a two-way phone call. And for phones that are asleep: <b>push notifications</b> through Apple/Google.`,
  resume: `Streaming LLM answers in your AI work is SSE, and order tracking in the food-delivery example fits SSE or WebSockets. Interviewers ask you to justify the choice.`,
  limits: [
    ['SSE format', '<code>text/event-stream</code>; lines <code>id:</code>, <code>event:</code>, <code>data:</code>; blank line ends an event'],
    ['Auto-reconnect', 'Browser EventSource reconnects and sends <code>Last-Event-ID</code>'],
    ['HTTP/1.1 limit', '~6 connections per domain per browser; HTTP/2 multiplexes many streams'],
    ['Proxies', 'Disable buffering; send a comment heartbeat (<code>: ping</code>) every ~15 s'],
  ],
  concepts: [
    { h: 'Short & long polling', html: '<p>Short polling is simple and stateless but wastes requests and adds latency. Long polling holds the request until data arrives or ~30 s pass; it works everywhere but costs a request per message.</p>' },
    { h: 'Server-Sent Events', html: '<p>One HTTP response that stays open; the server writes events. Plain HTTP (works with auth headers via fetch, proxies, HTTP/2), automatic reconnect, resume via <code>Last-Event-ID</code>. One-way only.</p>' },
    { h: 'WebSockets', html: '<p>Bidirectional, lowest overhead per message; needs its own scaling and auth story; some corporate proxies interfere.</p>' },
    { h: 'Mobile push', html: '<p>APNs/FCM wake apps that are closed or backgrounded. Use for alerts, with the app fetching details when opened.</p>' },
  ],
  use: ['SSE: LLM token streaming, live dashboards, notifications, order status', 'Long polling: legacy clients or when nothing else is allowed', 'WebSockets: chat, collaboration, games', 'Push: users not in the app'],
  avoid: ['WebSockets for one-way updates (more infrastructure than needed)', 'Short polling every second at scale', 'SSE over HTTP/1.1 with many tabs (connection limit)'],
  failures: [
    { w: 'SSE events arrive in one burst at the end', why: 'A proxy or compression buffers the response.', fix: 'Disable buffering (e.g. <code>X-Accel-Buffering: no</code>), flush per event, avoid compressing the stream.' },
    { w: 'Connections drop every 60 s', why: 'Load balancer idle timeout.', fix: 'Heartbeat comments; raise idle timeouts.' },
    { w: 'Polling melts the database', why: 'Thousands of clients polling every second.', fix: 'Push (SSE/WebSocket) or conditional requests (ETag/304) with backoff.' },
  ],
  qa: [
    { q: 'How would you push order status updates to a web app?', a: '<p>SSE: the client opens <code>/orders/42/events</code>; the server streams status changes with ids; EventSource reconnects automatically and resumes with Last-Event-ID. Behind several servers, each SSE connection subscribes to a Redis channel or stream for that order. If the user needs to send messages too (chat with the rider), WebSockets.</p>' },
    { q: 'Polling vs long polling vs SSE vs WebSockets?', a: '<p>Polling: simplest, wasteful, latency = interval. Long polling: near real-time, one request per message. SSE: one-way stream over HTTP with built-in reconnect. WebSockets: two-way, lowest per-message overhead, most infrastructure. Pick the simplest that meets the latency and direction needs.</p>' },
  ],
  pitch: `I pick the simplest push method that fits. Rare updates: polling with ETags. One-way live updates such as order status, dashboards or LLM token streaming: Server-Sent Events, which run over plain HTTP, reconnect automatically and resume from the last event id. Two-way interaction such as chat: WebSockets. Users outside the app: mobile push. For SSE I disable proxy buffering and send heartbeats.`,
  related: ['websockets', 'ai/apis', 'design/fooddelivery'],
};
