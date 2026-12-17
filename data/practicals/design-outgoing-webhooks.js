export default {
  ticket: 'System design · 45 min',
  brief: `Design the system that delivers <b>outgoing webhooks</b> to customers' endpoints (like Stripe's): events such as <code>invoice.paid</code> must reach thousands of customer URLs reliably, even when their servers are slow, down or malicious.`,
  constraints: ['~20M events/day, peaks of 2,000/s', 'At-least-once delivery, retries for up to 3 days', 'A slow customer must not delay the others', 'Customers verify authenticity; can replay events from a dashboard', 'Endpoints are arbitrary customer URLs'],
  sections: [
    { h: 'Requirements & estimates', prompt: 'Functional / non-functional; storage and throughput numbers.' },
    { h: 'High-level architecture', prompt: 'Components from "event happened" to "HTTP POST delivered".' },
    { h: 'Delivery, retries, ordering', prompt: 'Retry schedule, failure handling, what about ordering?' },
    { h: 'Isolation & fairness', prompt: 'How does one bad endpoint not hurt everyone?' },
    { h: 'Security', prompt: 'Signing, SSRF, secrets.' },
    { h: 'Data model & observability', prompt: 'What do you store, and what do you show customers and on-call?' },
  ],
  rubric: [
    { item: 'Transactional outbox (or CDC) so an event is never lost between the DB commit and publishing', why: 'Dual-write problem.' },
    { item: 'Queue between producers and delivery workers; workers scale horizontally', why: 'Absorbs the 2,000/s peaks.' },
    { item: 'Exponential backoff with jitter over ~3 days, then disable the endpoint and notify the customer', why: 'Reliable without hammering.' },
    { item: 'Per-endpoint isolation: per-endpoint queues/partitions or concurrency caps, short timeouts (~10 s)', why: 'Head-of-line blocking by slow endpoints.' },
    { item: 'Unique event id + idempotency guidance for receivers (at-least-once means duplicates)', why: 'Receivers must dedupe.' },
    { item: 'Ordering not guaranteed; include created_at / version, and tell receivers to fetch current state', why: 'Retries reorder events.' },
    { item: 'HMAC-SHA256 signature over timestamp + raw body, secret per endpoint, rotation with two signatures', why: 'Authenticity plus replay protection.' },
    { item: 'SSRF protection: block private IP ranges (after DNS resolution), egress through a proxy, HTTPS only', why: 'Customer-supplied URLs are an attack vector.' },
    { item: 'Delivery attempts stored (status, latency, response snippet) with a TTL; dashboard + manual replay', why: 'Customers debug their own integrations.' },
    { item: 'Metrics: success rate per endpoint, queue lag, retry volume; alert on backlog age', why: 'On-call visibility.' },
    { item: 'Fan-out: event → subscriptions lookup (cached) → one delivery job per endpoint', why: 'Several endpoints per customer and event type.' },
  ],
  reference: `<pre>App DB tx ──► outbox table ──► relay (CDC/poller) ──► events topic (Kafka / SNS)
                                                        │
                                          fan-out: subscriptions(event_type) → delivery jobs
                                                        │
                                  per-endpoint partitioned queue (SQS FIFO group = endpoint_id / Kafka key)
                                                        │
                                    delivery workers (10 s timeout, egress proxy, sign, POST)
                                       │ 2xx → mark delivered      │ fail → schedule retry (backoff + jitter)
                                       ▼                            ▼
                                 attempts table (TTL 30 d) ◄── retry scheduler (delay queue) ──► after 3 days: DLQ + disable + email</pre>
<p><b>Numbers:</b> 20M/day ≈ 230/s average, 2k/s peak; each attempt row ~1 KB → ~20 GB/day of attempts at one try each, so keep 30 days with TTL or partition drops. <b>Isolation:</b> each endpoint gets a concurrency cap (e.g. 5) and circuit breaker; endpoints that fail a lot get moved to a "slow lane" worker pool. <b>Security:</b> header <code>Webhook-Signature: t=…,v1=…</code>; resolve DNS, reject 10/8, 172.16/12, 192.168/16, 169.254/16 and localhost, and pin the resolved IP for the connection.</p>`,
  followups: [
    { q: 'How would a customer get events in order?', a: 'Per-endpoint FIFO (one in flight per endpoint) at the cost of throughput, or sequence numbers so receivers can reorder or ignore stale ones.' },
    { q: 'Why not deliver directly from the API request?', a: 'Couples your latency and availability to customers\' servers and loses events on crashes.' },
    { q: 'How do you protect against a customer endpoint that hangs for 10 minutes?', a: 'Hard timeout, connection limits per endpoint, circuit breaker, a slow-lane pool.' },
  ],
};
