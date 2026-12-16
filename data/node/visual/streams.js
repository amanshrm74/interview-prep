// Streams as a pipe of stages with buffers between them. Watch the memory gauge and the buffer tanks.
const S = [
  { id: 's3', label: 'S3 GetObject', sub: 'Readable · 64 KB chunks', tone: 'blue' },
  { id: 'csv', label: 'parse CSV', sub: 'Transform', tone: 'purple' },
  { id: 'filter', label: 'filter rows', sub: 'Transform', tone: 'purple' },
  { id: 'gz', label: 'gzip', sub: 'Transform', tone: 'amber' },
  { id: 'up', label: 'S3 upload', sub: 'Writable · multipart', tone: 'green' },
];
export default {
  engine: 'pipe',
  card: {
    emoji: '🚿',
    hook: 'A fire hose, a bucket and a slow drain: when the bucket is full, shout "stop!" (backpressure).',
    facts: [
      'Four types: Readable, Writable, Duplex, Transform. Data moves in <b>chunks</b>, so memory stays flat whatever the file size.',
      '<code>write()</code> returns <b>false</b> past <code>highWaterMark</code>. Stop until <b>drain</b>.',
      'Use <code>pipeline()</code> from <code>stream/promises</code>: it handles backpressure, errors and clean-up of every stream.',
    ],
    trap: '<code>.pipe()</code> does not forward errors, and ignoring <code>write()</code>\'s return value silently buffers everything in memory.',
  },
  scenarios: [
    {
      name: 'Buffer everything',
      cfg: { stages: [S[0], { id: 'str', label: '.transformToString()', sub: 'whole file in RAM', tone: 'red' }, { id: 'split', label: "body.split('\\n')", sub: '+ array of lines', tone: 'red' }, { id: 'out', label: 'build output', sub: '+ another copy', tone: 'red' }] },
      code: `const obj = await s3.send(new GetObjectCommand({ Bucket, Key }));
const body = await obj.Body.transformToString();   // 2 GB string
const lines = body.split('\\n');                     // + 2 GB array
const out = lines.filter(isPaid).join('\\n');        // + more`,
      steps: [
        { text: 'Naive code downloads a 2 GB CSV into <b>one string</b>.', line: '1-2', status: { s3: 'busy', str: 'busy' }, flow: ['s3>str'], mem: { v: 0.45, t: '1.1 GB' } },
        { text: '<code>split</code> creates a second copy as an array of millions of small strings. GC works harder and harder.', line: 3, status: { s3: 'done', str: 'ok', split: 'busy' }, flow: ['str>split'], mem: { v: 0.82, t: '2.6 GB' } },
        { text: 'The third copy tips it over: <b>OOM-killed</b>. A Lambda with 3 GB of memory dies on a file that was "only" 2 GB.', line: 4, status: { s3: 'done', str: 'ok', split: 'ok', out: 'err' }, flow: [], mem: { v: 1, t: 'OOM · killed', tone: 'red' }, note: '!Memory grows with file size, so this breaks as soon as a bigger file arrives.' },
      ],
    },
    {
      name: 'Stream pipeline',
      cfg: { stages: S },
      code: `import { pipeline } from 'node:stream/promises';

await pipeline(
  obj.Body,              // Readable
  parse({ columns: true }),
  filterPaid,            // Transform (objectMode)
  createGzip(),
  uploadToS3(Key),       // Writable, multipart upload
);`,
      steps: [
        { text: '<code>pipeline(…)</code> connects the stages. Data moves in <b>small chunks</b>, never the whole file.', line: '3-9', status: { s3: 'busy' }, flow: ['s3>csv'], buf: { csv: 0.2 }, mem: { v: 0.04, t: '48 MB' } },
        { text: 'While chunk 2 is being read, chunk 1 is already being parsed and filtered: the stages <b>overlap</b>.', status: { s3: 'busy', csv: 'busy', filter: 'busy' }, flow: ['s3>csv', 'csv>filter', 'filter>gz'], buf: { csv: 0.25, filter: 0.2, gz: 0.15 }, mem: { v: 0.05, t: '52 MB' } },
        { text: 'Every stage is busy at once: read, parse, filter, compress, upload. Throughput is set by the slowest stage.', status: { s3: 'busy', csv: 'busy', filter: 'busy', gz: 'busy', up: 'busy' }, flow: ['s3>csv', 'csv>filter', 'filter>gz', 'gz>up'], buf: { csv: 0.3, filter: 0.2, gz: 0.25, up: 0.3 }, mem: { v: 0.05, t: '51 MB' } },
        { text: 'Memory stays around <b>50 MB</b> whether the file is 2 MB or 200 GB. When the last chunk is written, the promise resolves.', status: { s3: 'done', csv: 'done', filter: 'done', gz: 'done', up: 'done' }, flow: [], buf: { csv: 0, filter: 0, gz: 0, up: 0 }, mem: { v: 0.05, t: '50 MB · flat' }, note: '+Memory is set by chunk size × number of stages, not by file size.' },
      ],
    },
    {
      name: 'Backpressure',
      cfg: { stages: S, hwm: 0.6 },
      code: `// What pipeline() does for you under the hood:
const ok = writable.write(chunk);
if (!ok) {
  readable.pause();                       // stop reading
  writable.once('drain', () => readable.resume());
}`,
      steps: [
        { text: 'The upload is slower than the download. Chunks pile up in the writable\'s <b>buffer</b>.', line: 2, status: { s3: 'busy', csv: 'busy', filter: 'busy', gz: 'busy', up: 'slow' }, flow: ['s3>csv', 'csv>filter', 'filter>gz', 'gz>up'], buf: { csv: 0.3, filter: 0.3, gz: 0.4, up: 0.5 }, mem: { v: 0.06, t: '60 MB' } },
        { text: 'The buffer passes the <b>highWaterMark</b> (dashed line), and <code>write()</code> returns <b>false</b>.', line: 2, buf: { csv: 0.4, filter: 0.45, gz: 0.55, up: 0.72 }, labels: { up: 'write() → false' }, mem: { v: 0.07, t: '70 MB' } },
        { text: 'The signal travels back up the pipe: each stage stops pulling, and the source <b>pauses</b>. Nothing new is read, so memory stops growing.', line: '3-4', status: { s3: 'paused', csv: 'paused', filter: 'paused', gz: 'paused', up: 'busy' }, flow: ['gz>up'], labels: { up: 'draining…' } },
        { text: 'The upload catches up and emits <b>drain</b>. Reading resumes, and memory stayed capped the whole time.', line: 5, status: { s3: 'busy', csv: 'busy', filter: 'busy', gz: 'busy', up: 'busy' }, flow: ['s3>csv', 'csv>filter', 'filter>gz', 'gz>up'], buf: { csv: 0.25, filter: 0.2, gz: 0.2, up: 0.25 }, labels: { up: "'drain' → resume" }, mem: { v: 0.05, t: '55 MB' } },
        { text: 'If one stage throws, <code>pipeline</code> <b>destroys every stream</b> and rejects, so no leaked file handles or half-open sockets. Plain <code>.pipe()</code> doesn\'t do this.', status: { s3: 'skip', csv: 'err', filter: 'skip', gz: 'skip', up: 'skip' }, failEdge: ['s3>csv'], flow: [], labels: { csv: 'bad row → throw' }, buf: {}, note: '!pipeline() rejects once and closes everything.' },
      ],
    },
  ],
};
