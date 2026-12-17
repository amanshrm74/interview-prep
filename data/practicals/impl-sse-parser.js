export default {
  ticket: 'AI-57 · Feature',
  brief: `We stream LLM answers to the browser and from upstream providers over <b>Server-Sent Events</b>. The current parser does <code>chunk.split("\\n\\n")</code> and drops tokens whenever a network chunk ends mid-line. Write a proper incremental parser.`,
  requirements: ['Handle chunks split anywhere, including between <code>\\r</code> and <code>\\n</code>', 'Line endings \\n, \\r\\n, \\r; a blank line dispatches', 'Join multiple <code>data:</code> lines with \\n; <code>event:</code> sets the type (default "message")', '<code>id:</code> persists across events; <code>:</code> comment lines are ignored', 'Strip exactly one space after the colon; no data → no event'],
  hints: ['Keep a buffer for the partial line, and process character by character (or by line once a terminator arrives).', 'Remember "last char was \\r" across chunks so a following \\n isn\'t treated as a blank line.', 'Build the event in state (data lines, type) and reset on dispatch, but keep lastId.'],
  explain: `Streams have no message boundaries: TCP chunks split arbitrarily, so a parser must be incremental and stateful. The same lesson applies to NDJSON, multipart, and WebSocket fragment reassembly. The browser's EventSource does this for you; server-side and fetch() streaming do not.`,
  followups: [
    { q: 'SSE vs WebSockets for LLM streaming?', a: 'SSE: one-way, plain HTTP, auto-reconnect with Last-Event-ID, proxy friendly; that is enough for token streams. WebSockets for bidirectional, high-frequency messaging.' },
    { q: 'What breaks SSE in production?', a: 'Proxy buffering (nginx: X-Accel-Buffering: no), idle timeouts (send comment heartbeats), HTTP/1.1 limit of 6 connections per domain (use HTTP/2).' },
    { q: 'How does resume work?', a: 'The client sends Last-Event-ID on reconnect; the server replays from that id (needs a buffer or log).' },
  ],
};
