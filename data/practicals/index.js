// Practicals catalog. Content lives in data/practicals/<id>.js; runnable code in data/practicals/code/<id>/.
// type: fix | build | design | lab | debug     diff: 1 easy · 2 medium · 3 hard     min: rough time
export const TYPES = {
  fix: { label: 'Fix the bug', icon: '🐞', how: 'Broken code + failing tests. Make every test pass, in the browser.' },
  build: { label: 'Implement', icon: '🛠️', how: 'Write it from an empty skeleton until the tests pass.' },
  design: { label: 'Design it', icon: '📐', how: 'Write your own design, then score it against the rubric and compare with a reference.' },
  lab: { label: 'Build & deploy', icon: '🚀', how: 'Hands-on project on your machine or cloud account, milestone by milestone.' },
  debug: { label: 'Debug the incident', icon: '🔍', how: 'Read the logs, metrics and code; find the root cause; plan the fix.' },
};

export const practicals = [
  // ---- fix the bug ----
  { id: 'fix-async-foreach', type: 'fix', title: 'Bulk notifications report "0 sent"', topic: 'node', diff: 1, min: 20, related: ['node/async', 'node/eventloop'], blurb: 'async inside forEach, ordering, bounded concurrency.' },
  { id: 'fix-retry', type: 'fix', title: 'Retries got us banned by the provider', topic: 'reliability', diff: 2, min: 25, related: ['reliability/resilience', 'reliability/ratelimit'], blurb: 'Retry only transient errors, exponential backoff, jitter, Retry-After.' },
  { id: 'fix-pagination', type: 'fix', title: 'Partner sync is missing orders', topic: 'realtime', diff: 2, min: 25, related: ['realtime/pagination', 'data/indexing'], blurb: 'Keyset pagination with a tie-breaker and opaque cursors.' },
  { id: 'fix-idempotency', type: 'fix', title: 'Customers charged twice on retry', topic: 'reliability', diff: 3, min: 30, related: ['reliability/idempotency', 'design/payments'], blurb: 'Race-free idempotency keys: reserve, replay, 409, 422.' },
  { id: 'fix-sql-injection', type: 'fix', title: 'Pen-test: SQL injection in user search', topic: 'realtime', diff: 2, min: 25, related: ['realtime/apisecurity', 'data/postgres'], blurb: 'Parameters, allowlisted identifiers, LIKE escaping.' },
  { id: 'fix-money', type: 'fix', title: 'Split bills that add up to ₹10.01', topic: 'design', diff: 1, min: 20, related: ['design/payments'], blurb: 'Integer paise, largest-remainder splits, INR formatting.' },
  { id: 'fix-webhook-verify', type: 'fix', title: 'Webhook signatures fail and can be replayed', topic: 'realtime', diff: 2, min: 30, related: ['realtime/webhooks', 'realtime/apisecurity'], blurb: 'HMAC over the raw body, timestamp tolerance, rotation, constant-time compare.' },
  // ---- implement ----
  { id: 'impl-token-bucket', type: 'build', title: 'Token-bucket rate limiter', topic: 'reliability', diff: 2, min: 30, related: ['reliability/ratelimit', 'design/ratelimiter'], blurb: 'Bursts, lazy refill and Retry-After, per API key.' },
  { id: 'impl-lru-ttl', type: 'build', title: 'LRU cache with TTL', topic: 'data', diff: 2, min: 30, related: ['data/caching', 'node/memory'], blurb: 'O(1) get/set with eviction and expiry.' },
  { id: 'impl-circuit-breaker', type: 'build', title: 'Circuit breaker', topic: 'reliability', diff: 2, min: 35, related: ['reliability/resilience'], blurb: 'Closed → open → half-open, with one trial call.' },
  { id: 'impl-singleflight', type: 'build', title: 'Stampede-proof cache-aside', topic: 'data', diff: 2, min: 30, related: ['data/caching', 'data/redis'], blurb: 'Coalesce concurrent misses into one load.' },
  { id: 'impl-batch-loader', type: 'build', title: 'DataLoader to kill N+1 queries', topic: 'realtime', diff: 3, min: 40, related: ['realtime/graphql', 'data/postgres'], blurb: 'Batch loads per tick, dedupe, per-key errors.' },
  { id: 'impl-job-queue', type: 'build', title: 'A queue with SQS semantics', topic: 'aws', diff: 3, min: 45, related: ['aws/sqs', 'reliability/idempotency'], blurb: 'Visibility timeout, receipts, redelivery, DLQ.' },
  { id: 'impl-consistent-hash', type: 'build', title: 'Consistent hashing ring', topic: 'reliability', diff: 3, min: 40, related: ['reliability/sharding', 'data/redis'], blurb: 'Virtual nodes, binary search, minimal key movement.' },
  { id: 'impl-sse-parser', type: 'build', title: 'Streaming SSE parser', topic: 'realtime', diff: 2, min: 35, related: ['realtime/sse', 'ai/apis'], blurb: 'Incremental parsing of chunks split anywhere.' },
  { id: 'impl-rag-retrieval', type: 'build', title: 'RAG retrieval from scratch', topic: 'ai', diff: 2, min: 40, related: ['ai/rag', 'ai/embeddings'], blurb: 'Chunking with overlap, cosine top-k, grounded prompt.' },
  { id: 'impl-agent-loop', type: 'build', title: 'Tool-using agent loop with approvals', topic: 'ai', diff: 2, min: 35, related: ['ai/agents', 'ai/guardrails'], blurb: 'Tool calls, error feedback, approvals, step budget.' },
  { id: 'impl-strategy-pricing', type: 'build', title: 'Refactor promos to pluggable strategies', topic: 'solid', diff: 1, min: 25, related: ['solid/ocp', 'solid/behavioral'], blurb: 'Open/closed principle with a strategy registry.' },
  { id: 'impl-event-emitter', type: 'build', title: 'EventEmitter with Node\'s edge cases', topic: 'node', diff: 1, min: 25, related: ['node/eventloop', 'solid/events'], blurb: 'once, removal during emit, unhandled error events.' },
  // ---- design ----
  { id: 'design-orders-api', type: 'design', title: 'Design the Orders API contract', topic: 'realtime', diff: 2, min: 45, related: ['realtime/rest', 'realtime/versioning', 'realtime/pagination'], blurb: 'Resources, errors, idempotency, pagination, versioning, security.' },
  { id: 'design-multitenant-schema', type: 'design', title: 'Multi-tenant invoicing schema', topic: 'data', diff: 3, min: 50, related: ['data/schema', 'data/indexing', 'data/partitioning'], blurb: 'Tenant isolation with RLS, constraints, indexes for real queries.' },
  { id: 'design-outgoing-webhooks', type: 'design', title: 'Outgoing webhook delivery system', topic: 'design', diff: 3, min: 50, related: ['realtime/webhooks', 'reliability/outbox', 'aws/sqs'], blurb: 'Outbox, retries over days, per-endpoint isolation, SSRF.' },
  { id: 'design-file-upload', type: 'design', title: 'Large file upload & processing on AWS', topic: 'aws', diff: 2, min: 45, related: ['aws/s3', 'aws/stepfunctions', 'design/docpipeline'], blurb: 'Presigned multipart, quarantine scan, event-driven pipeline.' },
  { id: 'design-booking', type: 'design', title: 'Seat booking without double booking', topic: 'design', diff: 3, min: 50, related: ['data/locking', 'data/transactions', 'reliability/saga'], blurb: 'Holds with TTL, conditional updates, payment races, spikes.' },
  { id: 'design-support-rag', type: 'design', title: 'AI support assistant (multi-tenant RAG)', topic: 'ai', diff: 3, min: 50, related: ['ai/rag', 'ai/evals', 'ai/guardrails'], blurb: 'Ingestion, hybrid search, isolation, evals, cost.' },
  // ---- labs ----
  { id: 'lab-docker-compose', type: 'lab', title: 'Containerise API + Postgres + Redis', topic: 'devops', diff: 1, min: 120, related: ['devops/docker', 'devops/config'], blurb: 'Multi-stage image, health checks, migrations, graceful shutdown.' },
  { id: 'lab-postgres-layer', type: 'lab', title: 'Production-grade Postgres access layer', topic: 'data', diff: 2, min: 120, related: ['data/pooling', 'data/transactions', 'data/migrations'], blurb: 'Pool math, transactions, no overselling, no N+1.' },
  { id: 'lab-serverless-api', type: 'lab', title: 'Serverless URL shortener with IaC', topic: 'aws', diff: 2, min: 180, related: ['aws/lambda', 'aws/apigateway', 'aws/dynamodb', 'devops/iac'], blurb: 'API Gateway + Lambda + DynamoDB, least privilege, alarms.' },
  { id: 'lab-s3-sqs-pipeline', type: 'lab', title: 'S3 → SQS → worker CSV pipeline', topic: 'aws', diff: 2, min: 180, related: ['aws/s3', 'aws/sqs', 'aws/lambda'], blurb: 'Streaming, idempotency, partial failures, DLQ redrive.' },
  { id: 'lab-cicd', type: 'lab', title: 'CI/CD with GitHub Actions + OIDC', topic: 'devops', diff: 2, min: 120, related: ['devops/cicd', 'devops/deploy', 'devops/testing'], blurb: 'PR gates, service containers, build once, approvals, rollback.' },
  { id: 'lab-observability', type: 'lab', title: 'Logs, metrics, traces and an SLO', topic: 'devops', diff: 2, min: 150, related: ['devops/logging', 'devops/metrics', 'devops/tracing', 'reliability/slo'], blurb: 'pino + Prometheus + OpenTelemetry + burn-rate alert.' },
  { id: 'lab-websocket-scale', type: 'lab', title: 'Chat over WebSockets on 2 instances', topic: 'realtime', diff: 3, min: 150, related: ['realtime/websockets', 'data/redis', 'design/chat'], blurb: 'Redis fan-out, reconnect without loss, presence, backpressure.' },
  { id: 'lab-auth-refresh', type: 'lab', title: 'JWT + rotating refresh tokens', topic: 'realtime', diff: 3, min: 150, related: ['realtime/authn', 'realtime/oauth', 'realtime/apisecurity'], blurb: 'Short access tokens, rotation, reuse detection, logout everywhere.' },
  { id: 'lab-rag-app', type: 'lab', title: '"Chat with your docs" with evals', topic: 'ai', diff: 3, min: 180, related: ['ai/rag', 'ai/embeddings', 'ai/evals'], blurb: 'pgvector + hybrid search + streamed citations + eval script.' },
  { id: 'lab-react-table', type: 'lab', title: 'Admin table: URL state, optimistic updates', topic: 'react', diff: 2, min: 150, related: ['react/data', 'react/perf', 'react/a11y'], blurb: 'TanStack Query, URL state, rollback, memo, a11y, tests.' },
  // ---- debug ----
  { id: 'debug-p99-spike', type: 'debug', title: 'Every endpoint stalls for 4 seconds', topic: 'node', diff: 1, min: 15, related: ['node/eventloop', 'node/streams', 'node/performance'], blurb: 'Event-loop blocking hiding behind "the API is slow".' },
  { id: 'debug-lambda-db', type: 'debug', title: 'Flash sale: "too many clients"', topic: 'aws', diff: 2, min: 15, related: ['aws/lambda', 'data/pooling'], blurb: 'Lambda concurrency vs Postgres connections.' },
  { id: 'debug-duplicate-charges', type: 'debug', title: '214 customers charged twice', topic: 'design', diff: 2, min: 15, related: ['reliability/idempotency', 'design/payments', 'reliability/resilience'], blurb: 'Ambiguous timeouts + retries without idempotency keys.' },
  { id: 'debug-slow-query', type: 'debug', title: 'Login lookup takes 1.8 s despite an index', topic: 'data', diff: 1, min: 15, related: ['data/indexing', 'data/postgres'], blurb: 'Reading EXPLAIN; expression indexes.' },
  { id: 'debug-memory-leak', type: 'debug', title: 'Pods OOMKilled every 6 hours', topic: 'node', diff: 2, min: 20, related: ['node/memory', 'data/caching'], blurb: 'Heap snapshots, unbounded maps, per-request listeners.' },
  { id: 'debug-react-rerenders', type: 'debug', title: 'Typing in search lags 300 ms', topic: 'react', diff: 2, min: 15, related: ['react/rendering', 'react/perf', 'react/state'], blurb: 'Context value churn defeating React.memo.' },
];
