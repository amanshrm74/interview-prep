export default {
  engine: 'lanes',
  cfg: { max: 30, unit: 's', tick: 5, lanes: [{ id: 'poll', label: 'short polling (5 s)', tone: 'grey' }, { id: 'long', label: 'long polling', tone: 'amber' }, { id: 'sse', label: 'SSE stream', tone: 'green' }, { id: 'ev', label: 'server events', tone: 'pink' }] },
  card: {
    emoji: '📻',
    hook: 'Polling is phoning every 10 seconds; long polling is staying on hold; SSE is a radio station over HTTP; WebSockets are a two-way call.',
    facts: [
      '<b>SSE</b>: one-way server → client over HTTP, auto-reconnect, resume with <code>Last-Event-ID</code>. Great for status feeds and LLM streaming.',
      '<b>WebSockets</b> when the client also talks (chat). <b>Push</b> (APNs/FCM) when the app is closed.',
      'For streams: disable proxy buffering and send heartbeats.',
    ],
    trap: 'Reaching for WebSockets for one-way updates: more infrastructure for no benefit.',
  },
  scenarios: [
    {
      name: 'Same events, three ways',
      steps: [
        { text: 'The server has three events (order picked up, nearby, delivered) at 7 s, 16 s and 24 s.', bars: [{ lane: 'ev', from: 7, to: 7.6, t: '', tone: 'pink' }, { lane: 'ev', from: 16, to: 16.6, t: '', tone: 'pink' }, { lane: 'ev', from: 24, to: 24.6, t: '', tone: 'pink' }] },
        { text: '<b>Short polling</b> every 5 s: 6 requests, mostly empty, and each event arrives up to 5 s late.', '+bars': [0, 5, 10, 15, 20, 25].map((t) => ({ lane: 'poll', from: t, to: t + 0.6, t: '', tone: [10, 20, 25].includes(t) ? 'green' : 'grey' })) },
        { text: '<b>Long polling</b>: each request waits until an event (or timeout), then re-polls. Near real-time, one request per event.', '+bars': [{ lane: 'long', from: 0, to: 7, t: 'held…', tone: 'amber' }, { lane: 'long', from: 7.2, to: 16, t: 'held…', tone: 'amber' }, { lane: 'long', from: 16.2, to: 24, t: 'held…', tone: 'amber' }] },
        { text: '<b>SSE</b>: one long response; events are written the moment they happen, and EventSource reconnects automatically.', '+bars': [{ lane: 'sse', from: 0, to: 30, t: 'one open stream · events at 7, 16, 24 s', tone: 'green' }], total: '+lowest latency, fewest requests' },
      ],
    },
  ],
};
