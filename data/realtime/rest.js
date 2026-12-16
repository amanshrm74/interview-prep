export default {
  title: 'REST API design',
  brain: `Think of a well-run <b>library</b>. Every book has a fixed shelf address (<b>a resource URL</b>: <code>/orders/42</code>). You don't shout "do the thing"; you use a small set of standard verbs: look at it (<b>GET</b>), add a new one (<b>POST</b>), replace it (<b>PUT</b>), change part of it (<b>PATCH</b>), remove it (<b>DELETE</b>). The librarian answers with a standard slip: found (200), created (201), not here (404), not allowed (403), "you sent nonsense" (400), "we're overloaded, come back later" (429/503). Because everyone knows the verbs and slips, any client can use any library.`,
  resume: `You've built Express and serverless APIs at Publicis Sapient, EPAM and Algoworks. Expect "design the endpoints for orders", "PUT vs PATCH", "which status code when…?", and "how do you make POST safe to retry?" (idempotency keys, which you used for the GDPR deletion pipeline).`,
  limits: [
    ['Safe methods (no side effects)', 'GET, HEAD, OPTIONS'],
    ['Idempotent methods', 'GET, PUT, DELETE (+ safe ones). POST and PATCH are not by default'],
    ['Common success codes', '200 OK · 201 Created (+ Location) · 202 Accepted (async) · 204 No Content'],
    ['Common client errors', '400 bad input · 401 not authenticated · 403 not allowed · 404 · 409 conflict · 422 validation · 429 rate limited'],
    ['Error body standard', 'RFC 9457 Problem Details: <code>application/problem+json</code>'],
  ],
  concepts: [
    { h: 'Resources, not actions', html: '<p>Nouns in URLs, verbs from HTTP: <code>POST /orders</code>, <code>GET /orders/42</code>, <code>POST /orders/42/cancellation</code> for actions that don\'t map to CRUD. Plural collections, nested only one level (<code>/customers/7/orders</code>).</p>' },
    { h: 'Status codes carry meaning', html: '<ul><li>401 = who are you? 403 = I know you, and no.</li><li>409 = state conflict (already cancelled), 422 = valid JSON, invalid content.</li><li>202 + job URL for long work; 5xx only for server faults.</li></ul>' },
    { h: 'Idempotency', html: '<p>Clients retry on timeouts. Make POST safe with an <code>Idempotency-Key</code> header stored with the result; PUT/DELETE are idempotent by design. Use ETags + <code>If-Match</code> for optimistic concurrency.</p>' },
    { h: 'Consistent contracts', html: '<p>One error shape (Problem Details with a code and field errors), consistent naming (camelCase), ISO-8601 UTC dates, money as integer minor units + currency, an OpenAPI spec as the source of truth.</p>' },
    { h: 'Caching & conditional requests', html: '<p><code>Cache-Control</code>, <code>ETag</code> → <code>If-None-Match</code> → 304 saves bandwidth. Only for GET; never cache personalised responses in shared caches.</p>' },
  ],
  use: ['Public and partner APIs: universal tooling, caching, easy debugging', 'CRUD-shaped domains with clear resources', 'Mobile/web backends where HTTP caching helps'],
  avoid: ['Very chatty UIs needing many nested resources per screen (consider GraphQL or a BFF)', 'High-throughput internal service calls where gRPC fits better', 'Real-time push (use WebSockets/SSE)'],
  failures: [
    { w: 'Double orders on retry', why: 'Client timed out after the server created the order and retried the POST.', fix: 'Idempotency-Key header stored with the response; return the stored result on retry.' },
    { w: 'Everything returns 200 with an error flag', why: 'Clients, caches and monitoring can\'t tell failures apart.', fix: 'Use proper status codes and a Problem Details body.' },
    { w: 'Breaking clients with a "small" change', why: 'Renamed a field or made an optional field required.', fix: 'Additive changes only; contract tests; versioning for breaking changes.' },
  ],
  qa: [
    { q: 'PUT vs PATCH vs POST?', a: '<p>POST creates (server assigns the id) or triggers an action; not idempotent. PUT replaces the whole resource at a known URL; idempotent. PATCH changes part of it (JSON Merge Patch or JSON Patch); not idempotent in general. For "cancel order" I\'d use <code>POST /orders/42/cancellation</code> or PATCH status, with a 409 if it\'s already shipped.</p>' },
    { q: 'How do you make a POST payment endpoint safe to retry?', a: '<p>Require an <code>Idempotency-Key</code>. Insert the key in the same transaction as the effect (unique constraint), store the response, and replay it for repeats. Concurrent duplicates hit the unique constraint; return 409 or wait. Keys expire after ~24 hours.</p>' },
    { q: '401 vs 403? 400 vs 422?', a: '<p>401: missing/invalid credentials (send <code>WWW-Authenticate</code>). 403: authenticated but not permitted. 400: malformed request (bad JSON, wrong types). 422: well-formed but fails business validation. Many APIs use 400 for both; consistency matters most.</p>' },
    { q: 'How would you design the API for a long-running export?', a: '<p><code>POST /exports</code> → 202 Accepted with <code>Location: /exports/abc</code>. The client polls <code>GET /exports/abc</code> (status PENDING/DONE, with a presigned download URL when done), or receives a webhook. Never hold an HTTP request open for minutes.</p>' },
  ],
  pitch: `I design REST APIs around resources with standard HTTP semantics: nouns in URLs, the right verbs, and meaningful status codes with a consistent Problem Details error body. Anything that can be retried is idempotent: PUT and DELETE by design, and POST with an Idempotency-Key. Long work returns 202 with a status resource. The contract lives in OpenAPI, changes are additive, and contract tests stop breaking changes from shipping.`,
  related: ['pagination', 'versioning', 'apisecurity', 'reliability/idempotency'],
  connects: [
    { s: 'aws/apigateway', dir: 'in', how: 'Front door: routing, auth, throttling', why: 'API Gateway enforces limits and auth before your code runs.' },
    { s: 'reliability/idempotency', dir: 'both', how: 'Idempotency-Key + stored response', why: 'Makes retries of POST safe.' },
    { s: 'node/express', dir: 'both', how: 'Routes + middleware', why: 'Where the contract is implemented and validated.' },
  ],
};
