// Event loop simulator: step through the call stack, queues, loop phases and thread pool.
export default {
  engine: 'loop',
  card: {
    emoji: '👨‍🍳',
    hook: 'One chef, an order rail, and sticky notes that always jump the queue.',
    facts: [
      'One JS thread. I/O goes to the OS or the libuv pool, and callbacks come back through the loop.',
      'Order: sync code → <code>nextTick</code> → promises → timers → poll (I/O) → check (<code>setImmediate</code>). Microtasks drain after <b>every</b> callback.',
      'Thread pool = 4 threads for fs, dns.lookup, crypto, zlib. Network sockets never use it.',
    ],
    trap: 'Any CPU-heavy callback blocks <i>every</i> user. Measure event-loop delay and offload to worker threads.',
  },
  scenarios: [
    {
      name: 'Non-blocking I/O',
      code: `app.get('/orders', async (req, res) => {
  const rows = await db.query(
    'SELECT * FROM orders WHERE user_id = $1', [req.user.id]);
  res.json(rows);
});`,
      steps: [
        { text: 'A request arrives. Its handler runs on the <b>single JS thread</b>.', line: 1, stack: ['^GET /orders handler'] },
        { text: '<code>db.query</code> writes SQL to a TCP socket. Network I/O is handed to the <b>OS kernel</b> (epoll on Linux), not to a thread.', line: '2-3', os: ['~socket → Postgres'], '+stack': ['^db.query()'] },
        { text: '<code>await</code> pauses only <i>this function</i>. The call stack empties, so the thread is free right away.', stack: [], note: '+The thread never waits for the database.' },
        { text: 'Meanwhile other requests run on the same thread, and their own queries are in flight too. This is how one process serves thousands of connections.', stack: ['^GET /menu handler'], '+os': ['~socket → Redis', '~socket → Postgres #2'] },
        { text: 'Postgres answers. The kernel marks the socket readable, and the <b>poll phase</b> picks it up and queues the callback.', stack: [], phase: 'poll', os: ['~socket → Redis', '~socket → Postgres #2'], poll: ['+rows ready'] },
        { text: 'The callback resolves the promise, and a <b>microtask</b> resumes the handler just after <code>await</code>.', poll: [], phase: 'micro', micro: ['*resume /orders'] },
        { text: 'The handler finishes: <code>res.json(rows)</code>. Total thread time was about 1 ms of a 40 ms request.', line: 4, micro: [], stack: ['^res.json(rows)'], out: ['+200 OK · 40 ms'] },
      ],
    },
    {
      name: 'Output order puzzle',
      code: `console.log('1 sync');

setTimeout(() => console.log('5 timeout'), 0);
setImmediate(() => console.log('6 immediate'));

Promise.resolve().then(() => console.log('4 promise'));
process.nextTick(() => console.log('3 nextTick'));

console.log('2 sync');`,
      steps: [
        { text: 'The interview classic: "what does this print?" The script itself is the first task, so <code>main()</code> sits on the call stack.', line: 1, stack: ['^main()'], out: ['1 sync'] },
        { text: '<code>setTimeout(…, 0)</code> doesn\'t run anything yet. It registers a timer, and its callback will wait in the <b>timers</b> queue.', line: 3, timers: ['~5 timeout'] },
        { text: '<code>setImmediate</code> goes to the <b>check</b> queue, which runs right after the poll phase.', line: 4, '+check': ['~6 immediate'] },
        { text: 'A resolved promise\'s <code>.then</code> is a <b>microtask</b>, and <code>nextTick</code> goes in its own queue, which is drained even before promises.', line: '6-7', micro: ['*4 promise'], tick: ['%3 nextTick'] },
        { text: 'The last sync line runs. Synchronous code always finishes before <i>anything</i> queued.', line: 9, '+out': ['2 sync'] },
        { text: 'The stack is empty. Before the loop may move on, Node drains <b>nextTick</b> first, then <b>promise microtasks</b>.', stack: [], phase: 'micro', tick: [], '+out': ['3 nextTick'] },
        { text: 'Then the promise microtask runs. Only when both queues are empty does the loop start its phases.', micro: [], '+out': ['4 promise'] },
        { text: '<b>Timers phase</b>: the expired 0 ms timer fires (in practice its minimum delay is 1 ms).', phase: 'timers', timers: [], '+out': ['5 timeout'] },
        { text: '<b>Poll</b> has no I/O waiting, so the loop goes on to <b>check</b>, and setImmediate fires. Final output: 1 2 3 4 5 6.', phase: 'check', check: [], '+out': ['6 immediate'], note: '~Trap: in the main module, <b>timeout vs immediate</b> order can flip depending on process start-up time. Inside an I/O callback, setImmediate <b>always</b> runs first.' },
      ],
    },
    {
      name: 'Thread pool',
      cfg: { showPool: true },
      code: `// 6 logins arrive at once
await bcrypt.hash(password, 12);   // runs in libuv's pool
// also in the pool: fs.*, dns.lookup, zlib, crypto.pbkdf2/scrypt
// default pool size: UV_THREADPOOL_SIZE = 4`,
      steps: [
        { text: 'Six logins arrive. <code>bcrypt.hash</code> has no async OS API, so libuv runs it on its <b>thread pool</b>.', line: 2, stack: ['^login ×6'] },
        { text: 'Four threads, so four hashes start and the <b>other two queue</b>. CPU isn\'t full, but logins get slow. This is a classic production mystery.', stack: [], pool: ['~hash #1', '~hash #2', '~hash #3', '~hash #4'], poolQ: ['!#5', '!#6'] },
        { text: 'Meanwhile the JS thread is free, so other requests still flow.', stack: ['^GET /menu'], os: ['~socket → Postgres'] },
        { text: 'Hash #1 finishes. Its callback goes to <b>poll</b>, and queued #5 takes the free thread.', stack: [], phase: 'poll', pool: ['~hash #5', '~hash #2', '~hash #3', '~hash #4'], poolQ: ['!#6'], poll: ['+hash #1 done'] },
        { text: 'Fixes: raise <code>UV_THREADPOOL_SIZE</code> (at start-up) or move CPU work to <b>worker threads</b>. Network sockets never touch this pool.', line: 4, poll: [], phase: null, pool: ['~hash #5', '~hash #6', null, null], poolQ: [], note: '^fs, dns.lookup, crypto and zlib share these 4 threads.' },
      ],
    },
    {
      name: 'Blocked loop',
      code: `app.post('/import', (req, res) => {
  const data = JSON.parse(hugeBody);   // 50 MB, sync, ~1.8 s
  res.json({ count: data.length });
});

// Fix: stream it, chunk it, or use a worker thread
monitorEventLoopDelay();   // alert on p99 lag`,
      steps: [
        { text: 'One request calls <code>JSON.parse</code> on a 50 MB body. It\'s synchronous CPU work.', line: 2, stack: ['^POST /import', '!JSON.parse 50 MB'], blocked: 'busy 1.8 s' },
        { text: 'While the stack is busy, the loop can\'t run <b>any</b> callback. Ready I/O piles up in poll.', poll: ['_GET /menu', '_GET /health', '_ws message'], clients: ['!user A', '!user B', '!health check'] },
        { text: 'Every user waits, even the health check, which times out. The load balancer may now kill a "healthy" task.', '+clients': ['!user C', '!user D'], lag: '1800 ms' },
        { text: 'The parse ends, the stack empties, and the backlog floods through. p99 latency for <i>everyone</i> spiked by about 2 s.', line: 3, blocked: null, stack: [], phase: 'poll', clients: [], note: '!One slow callback = slow for every user.' },
        { text: 'Fixes: limit and stream payloads, break work up with <code>setImmediate</code>, move CPU work to <b>worker threads</b>, and alert on <b>event-loop delay</b>.', line: '6-7', poll: [], phase: null, lag: '3 ms', note: '+Event-loop delay is the vital sign of a Node service.' },
      ],
    },
  ],
};
