export default {
  title: 'Memory, GC & leaks',
  brain: `The V8 heap is a <b>desk</b>. New papers land in a small <b>inbox tray</b> (the young generation), which is cleaned very often and quickly: most papers are thrown away. Papers still needed after a couple of cleanings move to the <b>filing cabinet</b> (the old generation), which is cleaned rarely and slowly. A <b>leak</b> is a sticky note saying "keep this forever" (a global map, a listener, a closure), so the cabinet only grows until the desk collapses (out of memory).`,
  resume: `Long-running Express and Socket.io services, like your notification engine, are where leaks show up: per-connection listeners that never get removed, or caches without limits. Lambda hides leaks until warm environments slowly grow. Interviewers ask "memory grows over days and the pod restarts. How do you find it?"`,
  limits: [
    ['Heap limit', 'Default depends on Node version & available memory; set with <code>--max-old-space-size=MB</code>; in containers leave headroom (~75% of the limit)'],
    ['Young generation', 'Small semi-spaces, scavenged frequently (ms)'],
    ['Old generation', 'Mark-sweep-compact, mostly concurrent/incremental, still causes pauses at large sizes'],
    ['Buffers', 'Allocated outside the V8 heap (external / arrayBuffers in process.memoryUsage())'],
    ['Metrics', '<code>process.memoryUsage()</code>: rss, heapTotal, heapUsed, external, arrayBuffers'],
  ],
  concepts: [
    { h: 'Reachability', html: '<p>GC frees objects not reachable from roots (globals, the stack, active closures, handles). A leak is unwanted reachability, not "forgotten free()".</p>' },
    { h: 'Common leak sources', html: '<ul><li>Unbounded module-level caches/Maps</li><li>Event listeners never removed (MaxListenersExceededWarning is a hint)</li><li>Timers/intervals holding closures</li><li>Closures capturing large objects</li><li>Per-connection state not cleaned on disconnect</li></ul>' },
    { h: 'Tools', html: '<p>Heap snapshots in Chrome DevTools (<code>--inspect</code>), <code>v8.writeHeapSnapshot()</code>, clinic heapprofiler, <code>--trace-gc</code>, memory metrics in Datadog/CloudWatch.</p>' },
    { h: 'Safe structures', html: '<p>LRU with max size + TTL; WeakMap/WeakRef for metadata on objects you don\'t own; AbortSignal / removeListener to clean up.</p>' },
    { h: 'Containers', html: '<p>Set --max-old-space-size below the container limit, otherwise the kernel OOM-kills the process before V8 can GC aggressively.</p>' },
  ],
  use: [
    'Memory dashboards: heapUsed after GC trending up = leak',
    'Heap snapshot diffing to find the retaining path',
    'Bounded caches everywhere',
  ],
  avoid: [
    'Restart cron jobs as the "fix"',
    'Raising memory limits without finding the cause',
    'Global arrays/maps that grow per request',
  ],
  failures: [
    { w: 'Pods OOMKilled every few days', why: 'Slow leak in old generation.', fix: 'Heap snapshot diff; fix retainers; alert on post-GC heap trend.' },
    { w: 'Latency spikes every few seconds', why: 'Long GC pauses from huge heaps / big allocations.', fix: 'Stream data, reduce allocation, smaller objects, check --trace-gc.' },
    { w: 'MaxListenersExceededWarning', why: 'Adding listeners in a loop or per request.', fix: 'Register once, or remove in finally / on close.' },
    { w: 'Lambda memory grows across invocations', why: 'Module-scope caches growing in warm environments.', fix: 'Bound them; keep only reusable clients at module scope.' },
  ],
  qa: [
    { q: 'How does garbage collection work in V8?', a: '<p>Generational: new objects go to the young generation, collected frequently by a fast scavenger; survivors are promoted to the old generation, collected by mark-sweep-compact mostly concurrently and incrementally. Objects are freed when unreachable from roots.</p>' },
    { q: 'How do you debug a memory leak in Node?', a: '<p>Confirm with metrics that heapUsed after GC keeps rising. Reproduce under load, take heap snapshots at intervals, compare in DevTools to see which constructors grow, then follow the retainer chain to the code holding them. Typical fixes: remove listeners, bound caches, clean per-connection state.</p>' },
    { q: 'What\'s the difference between rss and heapUsed?', a: '<p>heapUsed is JS objects in the V8 heap. rss is total process memory: heap, code, stacks, and external memory like Buffers. A growing rss with flat heapUsed suggests Buffers/native memory.</p>' },
  ],
  pitch: `V8 uses generational GC. Short-lived objects die cheaply in the young generation, and survivors move to the old generation. A leak in Node means something is still reachable: an unbounded Map, listeners that are never removed, timers, or closures holding big objects. I watch heap-after-GC trends, reproduce under load, and diff heap snapshots to find the retaining path. Then I fix the root cause with bounded LRU caches, cleanup on disconnect or abort, and streaming instead of buffering. In containers I set max-old-space-size below the memory limit.`,
  related: ['streams', 'performance', 'eventloop', 'workers'],
  connects: [
    { s: 'streams', dir: 'out', how: 'Process data in chunks', why: 'Avoids giant allocations.' },
    { s: 'performance', dir: 'both', how: 'GC pauses show up as latency', why: 'Memory and latency are linked.' },
    { s: 'data/caching', dir: 'out', how: 'Move big caches to Redis', why: 'Keeps the process heap small and shared across replicas.' },
    { s: 'aws/cloudwatch', dir: 'out', how: 'Memory metrics + alarms', why: 'Detect growth before an OOM.' },
    { s: 'aws/lambda', dir: 'in', how: 'Warm environments reuse module scope', why: 'Leaks accumulate across invocations.' },
  ],
};
