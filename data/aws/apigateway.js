export default {
  title: 'Amazon API Gateway',
  brain: `Picture the <b>reception desk of an office building</b>. Every visitor stops there first. The receptionist checks their badge (<b>authorizer</b>), makes sure the form is filled in correctly (<b>request validation</b>), turns people away when the lobby is full (<b>throttling</b>), then sends them to the right floor (<b>integration</b>: Lambda, HTTP service, or straight to SQS/DynamoDB). Your backend never deals with strangers, floods or malformed requests.`,
  resume: `Your <b>Redis token-bucket rate limiter</b> at EPAM is the same algorithm API Gateway uses for throttling (rate = refill speed, burst = bucket size), so you can compare the two in the "Throttling" scenario. At Publicis Sapient you wrote Express middleware for auth, validation and consistent errors; API Gateway can do much of that <b>before your code even runs</b>.`,
  scene: {
    nodes: [
      { id: 'cli', icon: 'r-users', label: 'Clients', pos: [-6, 0] },
      { id: 'gw', icon: 'apigw', label: 'API Gateway', pos: [-2.4, 0] },
      { id: 'auth', icon: 'cognito', label: 'Cognito / JWT authorizer', pos: [-2.4, -2.9] },
      { id: 'fn', icon: 'lambda', label: 'Order Lambda', pos: [1.6, -1.6] },
      { id: 'ddb', icon: 'dynamodb', label: 'DynamoDB', pos: [5, -1.6] },
      { id: 'sqs', icon: 'sqs', label: 'SQS (direct integration)', pos: [1.6, 2.1] },
      { id: 'cw', icon: 'cloudwatch', label: 'Access logs / metrics', pos: [-2.4, 2.9], size: 1.1 },
      { id: 'wrk', icon: 'lambda', label: 'Report worker', pos: [5, 2.1] },
    ],
    links: [['cli', 'gw'], ['gw', 'auth'], ['gw', 'fn'], ['fn', 'ddb'], ['gw', 'sqs'], ['sqs', 'wrk'], ['gw', 'cw']],
    scenarios: [
      {
        name: 'Request journey',
        steps: [
          { text: 'The app calls <code>POST /orders</code> with a JWT in the <code>Authorization</code> header. TLS ends at API Gateway.', flows: [{ from: 'cli', to: 'gw', label: 'POST /orders + JWT' }] },
          { text: '<b>Authorizer</b>: JWT/Cognito authorizers validate the token signature, expiry and scopes. Results can be <b>cached</b> so the next call doesn\'t re-check.', flows: [{ from: 'gw', to: 'auth', label: 'verify token' }, { from: 'auth', to: 'gw', kind: 'res', label: 'allow · sub=user7', at: 1.3 }] },
          { text: '<b>Validation & throttling</b>: request body checked against a JSON schema (REST APIs), usage plan/throttle limits applied. Bad requests stop here with 400 — Lambda isn\'t invoked or billed.', focus: ['gw'], badges: { gw: 'schema ✓ · quota ✓' } },
          { text: 'Lambda proxy integration: the whole HTTP request becomes the event. Lambda writes to DynamoDB.', flows: [{ from: 'gw', to: 'fn', label: 'event' }, { from: 'fn', to: 'ddb', kind: 'data', label: 'PutItem', at: 1.3 }] },
          { text: 'Response goes back through the gateway, which logs latency, status and request ID to CloudWatch.', flows: [{ from: 'fn', to: 'gw', kind: 'res', label: '201 Created' }, { from: 'gw', to: 'cli', kind: 'res', label: '201', at: 1.3 }, { from: 'gw', to: 'cw', kind: 'log', at: 1.3 }] },
        ],
      },
      {
        name: 'Throttling',
        steps: [
          { text: 'A buggy client (or a bot) floods the API.', flows: [{ from: 'cli', to: 'gw', count: 8, gap: 0.12 }] },
          { text: 'API Gateway uses a <b>token bucket</b>: tokens refill at the <i>rate</i> (req/s), the bucket holds <i>burst</i> tokens. Requests within the bucket go through…', flows: [{ from: 'gw', to: 'fn', count: 3, gap: 0.25 }], badges: { gw: 'rate 100/s · burst 200' } },
          { text: '…the rest get <b>429 Too Many Requests</b> immediately — your Lambda and database are protected. Clients should retry with exponential backoff + jitter.', flows: [{ from: 'gw', to: 'cli', kind: 'fail', label: '429', count: 4, gap: 0.2 }] },
          { text: 'Limits stack: account-level per region → stage/method throttles → per-client <b>usage plans</b> with API keys (good for partner quotas, not for auth).', focus: ['gw'] },
        ],
      },
      {
        name: '29-second timeout',
        steps: [
          { text: 'A user requests a monthly sales report that takes ~40 s to build.', flows: [{ from: 'cli', to: 'gw', label: 'GET /report' }, { from: 'gw', to: 'fn', at: 1.3 }], badges: { fn: 'running 40 s…' } },
          { text: 'REST API integrations time out at <b>29 s by default</b> (HTTP APIs: 30 s max). The client gets <b>504</b> while Lambda keeps running — wasted work.', flows: [{ from: 'gw', to: 'cli', kind: 'fail', label: '504 timeout' }] },
          { text: '<b>Fix — async request/response:</b> API Gateway writes the job straight to SQS (no Lambda in between) and returns <b>202 Accepted + jobId</b>.', flows: [{ from: 'cli', to: 'gw', label: 'POST /reports' }, { from: 'gw', to: 'sqs', kind: 'msg', label: 'job', at: 1.2 }, { from: 'gw', to: 'cli', kind: 'res', label: '202 · jobId', at: 1.2 }] },
          { text: 'A worker builds the report, saves it to S3; the client polls <code>GET /reports/{id}</code> or gets a WebSocket/notification when done.', flows: [{ from: 'sqs', to: 'wrk', kind: 'msg' }], badges: { wrk: 'report.pdf → S3' } },
        ],
      },
      {
        name: 'Unauthorized',
        steps: [
          { text: 'A request arrives with an expired token.', flows: [{ from: 'cli', to: 'gw', label: 'expired JWT' }] },
          { text: 'The authorizer rejects it: <b>401 Unauthorized</b> (or 403 if the token is valid but lacks the scope). Lambda is never invoked, so attackers can\'t run up your compute bill.', flows: [{ from: 'gw', to: 'auth', kind: 'fail', label: 'invalid' }, { from: 'gw', to: 'cli', kind: 'fail', label: '401', at: 1.3 }] },
        ],
      },
    ],
  },
  limits: [
    ['Integration timeout', 'REST: 50 ms – 29 s default; Regional/private REST APIs can request more (may lower throttle quota). HTTP API: max 30 s'],
    ['Payload size', '10 MB request/response'],
    ['Default throttle', '10,000 requests/s steady with 5,000 burst, per account per region (shared across APIs)'],
    ['API types', 'REST API (most features), HTTP API (cheaper, faster, fewer features), WebSocket API'],
    ['Caching', 'REST API stage cache, TTL 0–3600 s (default 300 s)'],
    ['WebSocket', 'Connection up to 2 h, idle timeout 10 min'],
  ],
  concepts: [
    { h: 'REST vs HTTP API', html: '<ul><li><b>HTTP API</b>: lower cost and latency, JWT authorizers, CORS, Lambda/HTTP integrations</li><li><b>REST API</b>: request validation, usage plans/API keys, caching, WAF, mapping templates, private endpoints, X-Ray</li></ul>' },
    { h: 'Integrations', html: '<p><b>Lambda proxy</b> (most common), <b>HTTP</b> (forward to a service/ALB), <b>AWS service</b> (SQS, DynamoDB, Step Functions directly — no Lambda), <b>Mock</b>, and <b>VPC link</b> to private services.</p>' },
    { h: 'Authorization options', html: '<ul><li>Cognito user pool / JWT authorizer</li><li>Lambda authorizer (custom logic, any token)</li><li>IAM (SigV4) for service-to-service</li><li>Resource policies (IP/VPC restrictions)</li></ul>' },
    { h: 'Stages & deployments', html: '<p>Deploy snapshots to stages (dev, prod) with stage variables; canary releases on REST APIs; custom domains with base-path mappings for versioning (<code>/v1</code>, <code>/v2</code>).</p>' },
    { h: 'Endpoint types', html: '<p><b>Edge-optimized</b> (via CloudFront), <b>Regional</b> (put your own CloudFront in front), <b>Private</b> (only from your VPC via an interface endpoint).</p>' },
    { h: 'Observability', html: '<p>Access logs with request IDs, CloudWatch metrics (Count, 4XXError, 5XXError, Latency, IntegrationLatency), X-Ray tracing. Latency minus IntegrationLatency = gateway overhead.</p>' },
  ],
  use: [
    'Public or partner APIs in front of Lambda/serverless backends',
    'Central auth, throttling, validation and quotas without writing middleware',
    'Direct service integrations (API → SQS/Step Functions) to skip glue Lambdas',
    'Serverless WebSocket APIs for real-time notifications',
  ],
  avoid: [
    'Work longer than ~29–30 s in the request path → async pattern',
    'Very high steady throughput where an ALB in front of containers is cheaper',
    'Large file uploads (>10 MB) → S3 presigned URLs',
    'Streaming/gRPC workloads with special protocol needs',
  ],
  failures: [
    { w: '504 Gateway Timeout', why: 'Backend exceeded the integration timeout.', fix: 'Async request/response (202 + poll), faster backend, or a timeout increase on Regional REST APIs.' },
    { w: '502 Bad Gateway', why: 'Lambda proxy returned a malformed response (missing statusCode/body string) or crashed.', fix: 'Return the correct proxy shape; catch errors and map to 4xx/5xx.' },
    { w: '429 storms', why: 'Shared account-level throttle consumed by one noisy API/client.', fix: 'Per-stage/method limits, usage plans, client backoff with jitter, quota increase.' },
    { w: 'CORS errors in browser', why: 'Preflight OPTIONS not configured, or Lambda proxy doesn\'t return CORS headers.', fix: 'Configure CORS on the API and return headers from the integration.' },
    { w: 'Authorizer cache surprises', why: 'Cached policy allows/denies based on an old decision.', fix: 'Tune TTL; key the cache on the right identity sources.' },
  ],
  qa: [
    { q: 'REST API vs HTTP API — which do you pick?', a: '<p>HTTP API by default for Lambda/HTTP backends with JWT auth: cheaper and lower latency. REST API when I need request validation, usage plans and API keys, caching, WAF, private endpoints or direct AWS service integrations with mapping templates.</p>' },
    { q: 'How does API Gateway throttling work?', a: '<p>Token bucket. The rate is the steady refill per second; burst is the bucket capacity for short spikes. Limits apply at account/region, stage/method and per-client (usage plans). Exceeding them returns 429 without calling the backend; clients retry with exponential backoff and jitter.</p>' },
    { q: 'A request needs 2 minutes to process. How do you expose it?', a: '<p>Asynchronously: <code>POST</code> enqueues the job (API Gateway → SQS or Step Functions directly) and returns 202 with a job ID. A worker processes it and stores the result. The client polls <code>GET /jobs/{id}</code>, or is notified via WebSocket/SNS. This removes the timeout problem and smooths load.</p>' },
    { q: 'How do you secure an API on API Gateway?', a: '<p>Authorizers (Cognito/JWT, Lambda, or IAM SigV4 for internal services), least-privilege resource policies, WAF on REST APIs for common attacks/bots, throttling and usage plans, request validation, TLS-only custom domains, and logging with request IDs. API keys are for quotas, not authentication.</p>' },
    { q: 'How do you version APIs?', a: '<p>Path-based (<code>/v1</code>, <code>/v2</code>) via custom-domain base-path mappings to different APIs/stages, keeping old versions until clients migrate. Make additive, backward-compatible changes within a version.</p>' },
  ],
  pitch: `API Gateway is the managed front door for my APIs. It terminates TLS, authenticates with JWT/Cognito, Lambda or IAM authorizers, validates requests, throttles with a token bucket, and routes to Lambda, HTTP services or AWS services directly. I pick HTTP APIs for simple, cheaper Lambda backends and REST APIs when I need validation, usage plans, caching or WAF. I keep in mind the ~29-second integration timeout and 10 MB payload: long work goes async with 202 + job ID, and large files go via S3 presigned URLs.`,
  related: ['lambda', 'cloudfront', 'sqs', 'cloudwatch', 'xray'],
};
