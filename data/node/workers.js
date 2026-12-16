export default {
  title: 'Worker threads & scaling',
  brain: `One Node process is <b>one chef</b>. There are three ways to grow the kitchen:<br>1. Hire <b>prep cooks inside the kitchen</b> (worker threads) for heavy chopping. They share the building and pass plates through a hatch (messages).<br>2. Open <b>more kitchens</b> on the same machine (cluster or PM2: one process per CPU core).<br>3. Open <b>more restaurants</b> (containers or Lambdas behind a load balancer).<br>The question is always: is the bottleneck <b>CPU</b>, or <b>I/O and the number of requests</b>?`,
  resume: `Your PDF and document work (loan pipelines, report generation) is CPU-heavy: parsing, hashing, image resizing. On AWS you scale horizontally with Lambda concurrency or ECS tasks. Interviewers like "how would you use all 8 cores?" and "worker threads vs cluster vs more pods?".`,
  limits: [
    ['worker_threads', 'Separate V8 isolate + event loop per worker; communicate via postMessage, MessageChannel, SharedArrayBuffer + Atomics'],
    ['Startup cost', 'Tens of ms and several MB per worker — use a pool (piscina), don\'t spawn per request'],
    ['cluster', 'Forks processes that share a server port; the primary distributes connections'],
    ['child_process', 'Run other programs (ffmpeg, Python) — spawn for streams, exec for small outputs'],
    ['Lambda', 'One request per execution environment; scale = concurrency; more memory = more vCPU (up to 6 vCPU at 10 GB)'],
  ],
  concepts: [
    { h: 'CPU-bound vs I/O-bound', html: '<p>I/O-bound: scale with more concurrency (the loop already handles it) and more processes. CPU-bound: needs parallel cores — worker threads or separate services.</p>' },
    { h: 'Worker threads', html: '<p>For CPU work inside one service. Keep a fixed pool sized to cores; pass data by message or transfer ArrayBuffers; avoid sharing complex objects.</p>' },
    { h: 'Cluster vs containers', html: '<p>cluster/PM2 uses all cores on one VM. In Kubernetes/ECS, prefer one process per container and scale replicas — simpler health checks, restarts and metrics.</p>' },
    { h: 'Stateless processes', html: '<p>Every replica must be interchangeable: sessions, caches, locks, rate limits in Redis/DynamoDB; files in S3.</p>' },
    { h: 'When to leave Node', html: '<p>Heavy numerical/ML/media work may be better in a dedicated service (Python, Go, Rust, managed AI) called via a queue.</p>' },
  ],
  use: [
    'Image/PDF processing, compression, hashing, parsing large documents',
    'Using all cores on a VM with cluster/PM2',
    'Horizontal scaling with ECS/EKS replicas or Lambda concurrency',
  ],
  avoid: [
    'Worker threads for I/O — the event loop already does that better',
    'Spawning a worker per request',
    'In-memory state when you run more than one process',
  ],
  failures: [
    { w: 'High latency, one core at 100%', why: 'CPU work on the main thread.', fix: 'Worker pool or a separate service.' },
    { w: 'Users logged out randomly', why: 'Sessions held in process memory behind a load balancer.', fix: 'Store sessions in Redis or use stateless JWTs.' },
    { w: 'Memory explosion', why: 'Worker per request, each with its own heap.', fix: 'Fixed-size pool with a queue.' },
    { w: 'Rate limit not enforced', why: 'Counter per process, N processes → N× the limit.', fix: 'Central Redis token bucket.' },
  ],
  qa: [
    { q: 'Worker threads vs child processes vs cluster?', a: '<p><b>Worker threads</b>: parallel JS in the same process, cheap messaging, can share memory — for CPU-heavy tasks. <b>child_process</b>: run a separate program, full isolation. <b>cluster</b>: multiple copies of your server sharing a port to use all cores. In containers I usually skip cluster and scale replicas.</p>' },
    { q: 'How do you use all CPU cores in Node?', a: '<p>Run one process per core (cluster/PM2 or one container per vCPU behind a load balancer) for request throughput, and worker threads for CPU-heavy tasks inside a request. Make processes stateless so any one can serve any request.</p>' },
    { q: 'A report endpoint takes 4 s of CPU. How do you design it?', a: '<p>Don\'t do it in the request: enqueue a job (SQS), return 202 with a job id, process in a worker service (or worker threads), store the file in S3, notify via WebSocket/polling with a pre-signed URL.</p>' },
  ],
  pitch: `Node runs JavaScript on one thread, so I separate two problems. For request throughput, I run multiple stateless processes: one container per vCPU behind a load balancer, or Lambda concurrency, with shared state in Redis. For CPU-heavy work like PDF or image processing, I use a fixed worker-thread pool or, better, a queue and a separate worker service. Either way the main event loop stays free to answer requests quickly.`,
  related: ['eventloop', 'performance', 'memory', 'aws/sqs'],
  connects: [
    { s: 'eventloop', dir: 'in', how: 'Keep the main loop free', why: 'Workers absorb CPU work.' },
    { s: 'data/redis', dir: 'out', how: 'Shared sessions, caches, counters', why: 'Processes share no memory.' },
    { s: 'aws/sqs', dir: 'out', how: 'Queue heavy jobs for worker services', why: 'Durable, scalable, retryable background processing.' },
    { s: 'aws/lambda', dir: 'out', how: 'Concurrency = scaling unit', why: 'Each environment handles one request; more memory = more CPU.' },
    { icon: 'ecs', name: 'ECS / Fargate', dir: 'out', how: 'Replicas behind an ALB, autoscaled on CPU', why: 'Horizontal scaling for long-running Node services.' },
  ],
};
