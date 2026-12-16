// Worker threads & scaling as timelines: watch who is busy and who is waiting.
export default {
  engine: 'lanes',
  card: {
    emoji: '🍳',
    hook: 'One chef. For heavy chopping, hire prep cooks (worker threads). For more customers, open more kitchens (processes).',
    facts: [
      '<b>Worker threads</b> = separate V8 isolate + event loop in the same process, for CPU-bound work. They talk by <code>postMessage</code> (transfer buffers to avoid copies).',
      '<b>cluster / PM2 / more containers</b> = more processes to use more cores for I/O-bound APIs. No shared memory, so keep state in Redis/DB.',
      'Don\'t use workers for I/O: the event loop already does that concurrently.',
    ],
    trap: 'In containers, prefer 1 process per container and scale tasks horizontally, rather than running cluster inside each container.',
  },
  scenarios: [
    {
      name: 'Offload CPU work',
      cfg: { max: 3500, tick: 500, lanes: [{ id: 'main', label: 'main thread', tone: 'amber' }, { id: 'w1', label: 'worker 1', tone: 'blue' }, { id: 'w2', label: 'worker 2', tone: 'blue' }, { id: 'w3', label: 'worker 3', tone: 'blue' }, { id: 'other', label: 'other users', tone: 'grey' }] },
      code: `// ❌ on the main thread
app.post('/thumbnails', (req, res) => res.json(resizeAll(req.body.images)));

// ✅ worker pool (piscina)
const pool = new Piscina({ filename: './resize.worker.js' });
app.post('/thumbnails', async (req, res) => {
  const out = await Promise.all(req.body.images.map((img) => pool.run(img)));
  res.json(out);
});`,
      steps: [
        { text: 'Resizing 20 images takes <b>3 s of CPU</b>. Run on the main thread, it blocks the event loop the whole time.', line: 2, bars: [{ lane: 'main', from: 0, to: 3000, t: 'resizeAll() · 3 s CPU', tone: 'red' }], focus: ['main', 'other'] },
        { text: 'Other users\' requests queue behind it, so a 5 ms request now takes 3 s.', '+bars': [{ lane: 'other', from: 200, to: 3000, t: 'waiting… waiting…', tone: 'red', dash: true }], total: '!everyone +3 s' },
        { text: 'With a <b>worker pool</b>, the main thread only sends messages (<code>pool.run</code>), and the jobs run on other cores <b>in parallel</b>.', line: '5-8', bars: [{ lane: 'main', from: 0, to: 60, t: 'post', tone: 'amber' }, { lane: 'w1', from: 60, to: 1100, t: 'imgs 1–7' }, { lane: 'w2', from: 60, to: 1050, t: 'imgs 8–14' }, { lane: 'w3', from: 60, to: 1000, t: 'imgs 15–20' }], focus: null, total: null, max: 1400, tick: 200 },
        { text: 'Meanwhile the main thread keeps serving everyone else in milliseconds. The results come back as messages, and the response is sent.', '+bars': [{ lane: 'other', from: 100, to: 110, t: '', tone: 'green' }, { lane: 'other', from: 400, to: 410, t: '', tone: 'green' }, { lane: 'other', from: 800, to: 810, t: '', tone: 'green' }, { lane: 'main', from: 300, to: 320, t: '', tone: 'green' }, { lane: 'main', from: 700, to: 720, t: '', tone: 'green' }, { lane: 'main', from: 1100, to: 1160, t: 'reply', tone: 'green' }], total: '+1.1 s total, nobody blocked', note: '^Big buffers can be transferred (moved), not copied: postMessage(buf, [buf]).' },
      ],
    },
    {
      name: 'Scale processes',
      cfg: { max: 100, unit: '%', tick: 25, lanes: [{ id: 'c1', label: 'core 1' }, { id: 'c2', label: 'core 2' }, { id: 'c3', label: 'core 3' }, { id: 'c4', label: 'core 4' }] },
      code: `# one Node process uses ~one core for JS
node server.js            # core 1 at 100%, cores 2-4 idle

# options: cluster / PM2 (n processes), or (better in containers)
# 1 process per container + more ECS tasks / pods behind the ALB`,
      steps: [
        { text: 'An I/O-bound API hits <b>100% CPU on one core</b>, while three cores sit idle. A single process runs JS on one thread.', line: 2, bars: [{ lane: 'c1', from: 0, to: 100, t: 'process 1 · 100%', tone: 'red' }], total: '!p99 rising' },
        { text: 'Run <b>one process per core</b> (cluster, PM2), or better, more containers behind the load balancer. The load spreads out.', line: '4-5', bars: [{ lane: 'c1', from: 0, to: 45, t: 'proc 1 · 45%', tone: 'green' }, { lane: 'c2', from: 0, to: 42, t: 'proc 2', tone: 'green' }, { lane: 'c3', from: 0, to: 47, t: 'proc 3', tone: 'green' }, { lane: 'c4', from: 0, to: 44, t: 'proc 4', tone: 'green' }], total: '+4× throughput' },
        { text: 'But processes <b>don\'t share memory</b>: in-memory sessions, caches, rate limits and WebSocket rooms now differ per process. Move that state to Redis or the DB.', note: '!Shared state must live outside the process (Redis, DB).' },
      ],
    },
  ],
};
