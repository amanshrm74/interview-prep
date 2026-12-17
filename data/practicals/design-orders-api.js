export default {
  ticket: 'API design review',
  brief: `You own the <b>Orders API</b> for a marketplace: buyers place orders with several items from one seller, pay, can cancel before dispatch, and track status. Partners will integrate against it for years, so design the contract before any code.`,
  constraints: ['Mobile clients on flaky networks retry requests', 'Partners sync all orders nightly (millions of rows)', 'Must evolve without breaking existing partners', 'Money in INR; amounts must be exact'],
  sections: [
    { h: 'Resources & endpoints', prompt: 'List the endpoints (method + path) and what each does. Include cancel and status tracking.' },
    { h: 'Request / response shapes', prompt: 'Sketch the JSON for creating an order and for an order resource.' },
    { h: 'Errors & status codes', prompt: 'Which status codes, and what does an error body look like?' },
    { h: 'Retries & idempotency', prompt: 'How do you stop duplicate orders when clients retry?' },
    { h: 'Listing, filtering, pagination', prompt: 'How do partners page through and sync orders?' },
    { h: 'Versioning & evolution', prompt: 'How will you add fields and make breaking changes?' },
    { h: 'Security', prompt: 'Auth, authorisation, rate limits.' },
  ],
  rubric: [
    { item: 'Nouns as resources (/orders, /orders/{id}), HTTP methods for actions', why: 'Predictable for consumers.' },
    { item: 'Cancel modelled as a state transition (POST /orders/{id}/cancel or PATCH status), with rules on when it is allowed', why: 'Business rules live in the API, and 409 is returned when the transition is invalid.' },
    { item: 'Idempotency-Key on POST /orders (stored with the response, 422 on payload mismatch)', why: 'Flaky mobile networks → retries → duplicate orders.' },
    { item: 'Money as integer minor units plus a currency code', why: 'No floats in money.' },
    { item: 'Consistent error format (RFC 9457 problem+json) with machine-readable codes', why: 'Clients branch on codes, not on message text.' },
    { item: 'Correct codes: 201 + Location, 400 vs 422, 401 vs 403, 404, 409, 429', why: 'Status codes are part of the contract.' },
    { item: 'Cursor pagination with a stable sort, plus updated_since for incremental sync', why: 'Offset breaks on millions of changing rows.' },
    { item: 'Additive changes are non-breaking; clients must ignore unknown fields; a versioning strategy (URL /v1 or header) with deprecation (Sunset header)', why: 'Years of partner integrations.' },
    { item: 'OAuth2 client credentials / scoped API keys, object-level authorisation (a buyer sees only their orders)', why: 'BOLA is the #1 API vulnerability.' },
    { item: 'Rate limiting with 429 + Retry-After and RateLimit-* headers', why: 'Protects the platform from one noisy partner.' },
    { item: 'Status change notifications via webhooks (or an events feed) instead of tight polling', why: 'Polling millions of orders is wasteful.' },
    { item: 'ETag / If-Match for safe concurrent updates', why: 'Prevents lost updates.' },
  ],
  reference: `<h4>Endpoints</h4><pre>POST   /v1/orders                     Idempotency-Key required → 201 + Location
GET    /v1/orders/{id}
GET    /v1/orders?status=&amp;updated_since=&amp;limit=&amp;cursor=
POST   /v1/orders/{id}/cancel          409 if already dispatched
GET    /v1/orders/{id}/events          status history (or webhooks: order.paid, order.dispatched…)</pre>
<h4>Order resource</h4><pre>{ "id": "ord_9f2", "status": "paid",            // created → paid → dispatched → delivered | cancelled
  "buyer_id": "usr_1", "seller_id": "sel_7",
  "items": [{ "sku": "TSHIRT-M", "qty": 2, "unit_price": { "amount": 49900, "currency": "INR" } }],
  "total": { "amount": 99800, "currency": "INR" },
  "created_at": "2026-12-17T10:00:00Z", "updated_at": "…" }</pre>
<h4>Errors</h4><pre>409 application/problem+json
{ "type": "https://api.example.com/errors/order-not-cancellable",
  "title": "Order can no longer be cancelled", "status": 409,
  "code": "ORDER_NOT_CANCELLABLE", "detail": "Order ord_9f2 was dispatched", "trace_id": "…" }</pre>
<p><b>Sync:</b> <code>GET /v1/orders?updated_since=…&amp;limit=500</code>, sorted by (updated_at, id), opaque cursor; partners store the last cursor. <b>Evolution:</b> add optional fields freely; breaking changes go in /v2 with a 6–12 month overlap, Deprecation + Sunset headers and changelog emails. <b>Security:</b> OAuth2 client credentials per partner with scopes (orders:read, orders:write); always filter by the caller's tenant; per-client token-bucket limits.</p>`,
  followups: [
    { q: 'PUT vs PATCH for updating an order address?', a: 'PATCH (partial) with If-Match. PUT replaces the whole resource and is easy to misuse.' },
    { q: 'Would you use GraphQL here?', a: 'For partner integrations, REST + webhooks is simpler to cache, rate-limit and version. GraphQL fits flexible first-party UIs.' },
    { q: 'How do you return 202 for slow operations?', a: '202 Accepted + Location of a status resource (or a webhook) when processing is async, e.g. bulk order import.' },
  ],
};
