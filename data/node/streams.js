export default {
  title: 'Streams & backpressure',
  brain: `Picture filling a bucket from a fire hose and carrying it to a slow drain. If you keep the hose fully open, the bucket overflows (<b>memory blows up</b>). Streams move data in <b>small chunks</b> through a pipe of stages (read → transform → write). When the slow end is full it shouts "stop!" (<code>write()</code> returns false), and the hose pauses until "drain". That's <b>backpressure</b>.`,
  resume: `Document pipelines like your loan-processing work move big files: PDFs from S3, CSV exports, report generation. Streaming a 2 GB S3 object through a transform into another S3 object with constant ~50 MB memory is a great answer to "how would you process a file bigger than your Lambda's memory?".`,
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
};
