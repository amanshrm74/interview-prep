export default {
  ticket: 'CORE-12 · Interview classic',
  brief: `A favourite live-coding question, and the core of Node streams, sockets and servers. Implement <b>EventEmitter</b> with Node's edge cases: <code>once</code>, removal during emit, and unhandled <code>error</code> events.`,
  requirements: ['<code>on</code> / <code>once</code> / <code>off</code> are chainable; <code>emit</code> returns whether there were listeners', 'An unhandled <code>error</code> event throws', 'Listeners added or removed during an emit don\'t change that emit', '<code>off(event, fn)</code> also removes a <code>once(fn)</code>', 'The same fn registered twice is called twice; <code>this</code> is the emitter'],
  hints: ['Store <code>{ fn, orig }</code> per listener, so a once-wrapper can be removed by its original fn.', 'Iterate over a copy of the listener array.', 'Throw <code>args[0]</code> for an unhandled <code>error</code> event.'],
  explain: `The "error" rule is why an unhandled stream error crashes a Node process. Snapshotting listeners during emit avoids skipped or double calls. Forgetting <code>off</code> for long-lived emitters is a classic memory leak (Node warns after 10 listeners).`,
  followups: [
    { q: 'Is emit synchronous?', a: 'Yes. Listeners run synchronously in order; a slow listener blocks the emitter. Use setImmediate or a queue for async work.' },
    { q: 'MaxListenersExceededWarning means?', a: 'Probably a leak: listeners added per request and never removed.' },
    { q: 'EventEmitter vs a message bus?', a: 'In-process, synchronous, not durable. A bus (SNS, EventBridge, Kafka) is cross-process, async and durable.' },
  ],
};
