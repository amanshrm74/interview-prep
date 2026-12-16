export default {
  title: 'Food delivery platform',
  brain: `Picture a <b>city-wide restaurant dispatcher</b>. Customers browse menus (read-heavy, cached). An order is a <b>journey with stages</b> (placed → paid → accepted → picked up → delivered), coordinated like a relay race (a saga) so every hand-off is tracked and reversible. Riders are <b>moving dots on a map</b> that report every few seconds; matching finds the best nearby dot, and customers watch their dot move live.`,
  resume: `This is your running example across the site: Lambda + SQS from Algoworks, Socket.io + Redis for live tracking, idempotent payments, DynamoDB/Postgres choices. Expect the full design and deep dives on rider matching, location ingestion and payment consistency.`,
  limits: [
    ['Scale (example)', '10M daily users · ~1k orders/s peak · 200k active riders'],
    ['Location updates', '200k riders ÷ 4 s ≈ 50k writes/s, short-lived data'],
    ['Matching radius', 'Geo index: geohash / Redis GEO / H3 cells, nearest N riders'],
    ['Order consistency', 'Order + payment must be correct: saga + idempotency + outbox'],
  ],
  concepts: [
    { h: 'Services & data', html: '<ul><li><b>Catalog</b>: restaurants/menus, read-heavy → cache + CDN + search (OpenSearch).</li><li><b>Orders</b>: Postgres (transactions, constraints) with an outbox.</li><li><b>Payments</b>: idempotent provider calls, webhooks.</li><li><b>Riders/location</b>: Redis GEO, streams.</li></ul>' },
    { h: 'Order lifecycle', html: '<p>A state machine orchestrated by Step Functions (or a saga service): create PENDING → charge → restaurant accepts → assign rider → pick up → deliver; compensations refund and cancel on failure.</p>' },
    { h: 'Rider matching', html: '<p>Query riders near the restaurant (Redis <code>GEOSEARCH</code>), score by distance/ETA, rating, current load; offer to one rider with a timeout, then the next. Lock the assignment (conditional write) to avoid double assignment.</p>' },
    { h: 'Live tracking', html: '<p>Rider app → location ingest (API → Kinesis/Redis) → latest position per rider in Redis; the customer\'s app subscribes over WebSocket/SSE to the order room; ETA recalculated periodically.</p>' },
  ],
  use: ['Classic domain design round', 'Shows sagas, geo-indexing, real-time and caching together'],
  avoid: ['Storing every GPS ping in the orders database', 'Synchronous chains across 5 services', 'Assigning riders without a lock'],
  failures: [
    { w: 'Two riders assigned to one order', why: 'Concurrent matching without a lock.', fix: 'Conditional write on the order (assigned_rider IS NULL) or a short lease.' },
    { w: 'Payment taken, order lost', why: 'Dual write between payment and order DB.', fix: 'Saga with idempotent steps and an outbox; reconcile with provider webhooks.' },
    { w: 'Location DB overloaded', why: '50k GPS writes/s into Postgres.', fix: 'Redis GEO for latest positions; stream history to S3 for analytics.' },
  ],
  qa: [
    { q: 'How do you match a rider to an order?', a: '<p>When the restaurant accepts, query Redis GEO for available riders within a few km of the restaurant, score them by ETA, current orders, rating and fairness, then offer to the best with a 20–30 s timeout. Acceptance does a conditional update on the order so only one rider can win; on timeout, offer the next. Batch nearby orders for one rider at peak.</p>' },
    { q: 'How does live tracking work at scale?', a: '<p>Riders send GPS every few seconds to a lightweight ingest endpoint; the latest position per rider is written to Redis (GEOADD) and events go to a stream. Customers subscribed to their order room get updates over WebSocket/SSE via the Redis adapter. History goes to S3 via Firehose for ETA models.</p>' },
  ],
  pitch: `I split it into catalog, orders, payments and dispatch. Menus are read-heavy, so they're cached at the CDN and Redis with search in OpenSearch. Orders live in Postgres, and the lifecycle runs as a saga with idempotent steps, compensations and an outbox for events. Rider locations, about 50k writes a second, go to Redis GEO rather than the orders database. Matching queries nearby riders, scores them, and assigns with a conditional write. Customers track the order live over WebSockets.`,
  related: ['reliability/saga', 'realtime/websockets', 'payments', 'reliability/outbox'],
};
