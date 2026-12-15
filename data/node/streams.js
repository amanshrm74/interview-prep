export default {
  title: 'Streams & backpressure',
  brain: `Picture filling a bucket from a fire hose and carrying it to a slow drain. If you keep the hose fully open, the bucket overflows (<b>memory blows up</b>). Streams move data in <b>small chunks</b> through a pipe of stages (read → transform → write). When the slow end is full it shouts "stop!" (<code>write()</code> returns false), and the hose pauses until "drain". That's <b>backpressure</b>.`,
  resume: `Document pipelines like your loan-processing work move big files: PDFs from S3, CSV exports, report generation. Streaming a 2 GB S3 object through a transform into another S3 object with constant ~50 MB memory is a great answer to "how would you process a file bigger than your Lambda's memory?".`,
  scene: {
    nodes: [
      { id: 'src', icon: 's3', label: 'S3: orders-2026.csv (2 GB)', pos: [-6, 0], mpos: [0, -8] },
      { id: 'r', text: 'Readable\n64 KB chunks', tone: 'blue', w: 1.4, pos: [-2.8, 0], size: 1.05, mpos: [0.9, -4.6] },
      { id: 't', text: 'Transform\nparse · filter · map', tone: 'purple', w: 1.6, pos: [0.2, 0], size: 1.05, mpos: [0, -1.6] },
      { id: 'z', text: 'gzip', tone: 'amber', w: 1, pos: [2.8, 0], size: 0.95, mpos: [0, 1.2] },
      { id: 'w', icon: 's3', label: 'S3 multipart upload', pos: [5.6, 0], mpos: [0, 4] },
      { id: 'mem', text: 'memory ~ constant', tone: 'green', w: 1.5, pos: [0.2, 2.6], size: 0.9, mpos: [2.5, -1.6] },
      { id: 'bad', text: 'readFile → 2 GB\nin RAM', tone: 'red', w: 1.5, pos: [0.2, -2.6], size: 0.95, mpos: [-2.4, -4.6] },
    ],
    links: [['src', 'r'], ['r', 't'], ['t', 'z'], ['z', 'w'], ['src', 'bad', { bend: 0.4 }]],
    scenarios: [
      {
        name: 'Buffer everything',
        steps: [
          { text: 'Naive: <code>const body = await s3.getObject(...).Body.transformToString()</code>, then <code>body.split("\\n")</code>.', flows: [{ from: 'src', to: 'bad', kind: 'data', label: '2 GB', count: 3, gap: 0.25 }] },
          { text: 'The whole file sits in memory (plus the array of lines, plus the output) — the Lambda or container is <b>OOM-killed</b>, or GC pauses freeze the process.', focus: ['bad'], badges: { bad: '!out of memory' } },
        ],
      },
      {
        name: 'Stream pipeline',
        steps: [
          { text: '<code>await pipeline(s3Body, parseCsv, filterOrders, createGzip(), uploadStream)</code> — data flows in small chunks.', flows: [{ from: 'src', to: 'r', kind: 'data', count: 3, gap: 0.3 }] },
          { text: 'Each chunk is parsed and transformed while the next one is being read — reading, processing and writing <b>overlap</b>.', flows: [{ from: 'r', to: 't', kind: 'data', count: 3, gap: 0.3 }, { from: 't', to: 'z', kind: 'data', count: 3, gap: 0.3, at: 0.6 }, { from: 'z', to: 'w', kind: 'data', count: 3, gap: 0.3, at: 1.2 }] },
          { text: 'Memory stays roughly constant regardless of file size — a 2 GB file in a 512 MB Lambda is fine.', focus: ['mem'], badges: { mem: '~50 MB' } },
        ],
      },
      {
        name: 'Backpressure',
        steps: [
          { text: 'The upload is slower than the read. The writable\'s buffer reaches its <b>highWaterMark</b>.', flows: [{ from: 'z', to: 'w', kind: 'data', count: 4, gap: 0.2 }], badges: { w: 'buffer full' } },
          { text: '<code>write()</code> returns <b>false</b>; <code>pipeline</code> pauses the readable — the source stops reading instead of piling data into memory.', flows: [{ from: 'w', to: 'r', kind: 'fail', label: 'pause', bend: -1.6 }], badges: { r: 'paused' } },
          { text: 'When the writable empties it emits <b>drain</b>, and reading resumes. If you hand-roll <code>.on("data")</code> + <code>write()</code> and ignore the return value, you lose this protection.', flows: [{ from: 'w', to: 'r', kind: 'res', label: 'drain → resume', bend: -1.6 }] },
          { text: '<code>pipeline</code> also <b>propagates errors and destroys all streams</b> on failure — no leaked file handles or half-open sockets.', focus: ['t'] },
        ],
      },
    ],
  },
  limits: [
    ['Stream types', 'Readable, Writable, Duplex (both), Transform (modify while passing through)'],
    ['highWaterMark', 'Buffer threshold for backpressure (bytes, or object count in objectMode); write() returns false above it'],
    ['Best API', '<code>pipeline()</code> from <code>node:stream/promises</code> — errors + cleanup handled'],
    ['Web Streams', 'Node also implements WHATWG ReadableStream (used by fetch); convert with Readable.fromWeb / toWeb'],
    ['Async iteration', 'Readables are async iterables: <code>for await (const chunk of stream)</code>'],
  ],
  concepts: [
    { h: 'Why streams', html: '<p>Constant memory, lower time-to-first-byte, overlap of I/O and CPU. Essential for big files, uploads/downloads, proxies, CSV/JSON-lines processing, compression.</p>' },
    { h: 'Backpressure', html: '<p>The consumer controls the pace. write() returning false means "stop until drain". pipe/pipeline handle it automatically; manual data handlers must respect it.</p>' },
    { h: 'pipeline()', html: '<p>Connects streams, forwards backpressure, rejects on any error and destroys every stream in the chain. Prefer it over <code>.pipe()</code>, which doesn\'t propagate errors.</p>' },
    { h: 'Transforms', html: '<p>Implement transform(chunk, enc, cb) or use async generators in pipeline: <code>async function* (source) { for await (const row of source) yield fix(row) }</code>.</p>' },
    { h: 'HTTP is streams', html: '<p><code>req</code> is a Readable and <code>res</code> a Writable. Stream S3 objects straight to the client, or uploads straight to S3, without buffering.</p>' },
  ],
  use: [
    'Large files (S3 objects, CSV/JSONL exports, logs)',
    'Proxying/transforming HTTP bodies',
    'Compression, encryption, hashing on the fly',
    'Generating big responses (reports) progressively',
  ],
  avoid: [
    'Small payloads where buffering is simpler',
    'Formats that need the whole document (a single giant JSON array) — use JSON Lines or a streaming parser',
  ],
  failures: [
    { w: 'Out-of-memory on big files', why: 'readFile / transformToString / collecting into arrays.', fix: 'Stream end-to-end with pipeline.' },
    { w: 'Memory climbs while streaming', why: 'Ignoring write() return value — no backpressure.', fix: 'pipeline / await once(stream, "drain").' },
    { w: 'Leaked handles, hung requests', why: '.pipe() doesn\'t propagate errors; one stream errors, others stay open.', fix: 'pipeline() and AbortSignal.' },
    { w: 'Corrupted multibyte text', why: 'Splitting buffers mid-character.', fix: 'setEncoding / StringDecoder or a proper line splitter.' },
  ],
  qa: [
    { q: 'What is backpressure?', a: '<p>Flow control so a fast producer doesn\'t overwhelm a slow consumer. In Node, a writable buffers up to its highWaterMark; then write() returns false and the producer should pause until "drain". pipe/pipeline do this automatically.</p>' },
    { q: 'How would you process a 5 GB CSV from S3 in Lambda?', a: '<p>Stream it: S3 GetObject body → CSV parser transform → filter/map → (gzip) → S3 multipart upload via a PassThrough, all connected with pipeline(). Memory stays constant; time is bounded by throughput. If it might exceed 15 minutes, use byte-range splits with Step Functions Distributed Map or move to Fargate.</p>' },
    { q: 'Why pipeline() instead of pipe()?', a: '<p>pipe() handles backpressure but not errors: if a middle stream fails, others aren\'t destroyed and you can leak descriptors. pipeline() propagates errors, cleans up all streams, and returns a promise.</p>' },
  ],
  pitch: `Streams process data in chunks through readable, transform and writable stages, so memory stays constant no matter how large the input is. Backpressure is the key idea: when the consumer's buffer is full, write returns false and the producer pauses until drain. I always connect streams with <code>pipeline</code> from <code>stream/promises</code>, which handles backpressure, error propagation and cleanup. That's how I'd move a multi-gigabyte CSV from S3, through transforms, back into S3 inside a small Lambda.`,
  related: ['eventloop', 'memory', 'aws/s3', 'async'],
  connects: [
    { s: 'aws/s3', dir: 'both', how: 'GetObject body stream · multipart upload stream', why: 'Process objects larger than memory.' },
    { s: 'express', dir: 'both', how: 'req is Readable, res is Writable', why: 'Stream uploads and downloads without buffering.' },
    { s: 'memory', dir: 'out', how: 'Constant memory footprint', why: 'Avoid OOM and GC pressure.' },
    { s: 'workers', dir: 'out', how: 'Transform-heavy steps in workers', why: 'CPU-heavy parsing off the main loop.' },
    { icon: 'kinesis', name: 'Kinesis / Firehose', dir: 'out', how: 'Batched writes from a stream', why: 'Feed analytics pipelines continuously.' },
  ],
  viz: [
    { nodes: [['b', null, 'buffer all: 2 GB RAM', 0, 0, { tone: 'red' }], ['s', null, 'stream: 64 KB at a time', 0, 1.4, { tone: 'green' }]], notes: [[3.4, 0.1, 'OOM risk', 'red'], [3.4, 1.5, 'constant memory', 'green']] },
    { nodes: [['p', null, 'fast producer', 0, 0.8, { tone: 'blue' }], ['w', null, 'slow writable\nbuffer ≥ highWaterMark', 3.2, 0.8, { tone: 'amber' }]],
      edges: [['p', 'w', 'data', 'write()'], ['w', 'p', 'fail', 'false → pause', { curve: 0.45 }], ['w', 'p', 'res', 'drain → resume', { curve: -0.45 }]], seq: true },
    { nodes: [['a', null, 'read', 0, 0.8, { tone: 'blue' }], ['b', null, 'parse', 2, 0.8, { tone: 'purple' }], ['c', null, 'gzip', 4, 0.8, { tone: 'amber' }], ['d', null, 'upload', 6, 0.8, { tone: 'green' }]],
      edges: [['a', 'b', 'data'], ['b', 'c', 'data'], ['c', 'd', 'data']], seq: true, notes: [[3, 1.7, 'pipeline(): errors + cleanup for all']] },
    { nodes: [['src', null, 'source', 0, 0.8, { tone: 'blue' }], ['g', null, 'async function* (rows)\n  yield fix(row)', 3, 0.8, { tone: 'purple' }], ['out', null, 'sink', 6, 0.8, { tone: 'green' }]],
      edges: [['src', 'g', 'data'], ['g', 'out', 'data']] },
    { nodes: [['c', 'r-mobileclient', 'client', 0, 0.8], ['e', null, 'Express res\n(Writable)', 2.6, 0.8, { tone: 'purple' }], ['s', 's3', 'S3 object stream', 5.2, 0.8]],
      edges: [['s', 'e', 'data', 'pipe'], ['e', 'c', 'res', 'chunked']] },
  ],
};
