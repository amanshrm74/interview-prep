export default {
  title: 'News feed',
  brain: `Two ways to deliver a newspaper. <b>Fan-out on write</b>: when a writer publishes, copies are dropped into every subscriber's letterbox right away, so reading is instant, but a celebrity with 10 million followers means 10 million deliveries. <b>Fan-out on read</b>: subscribers walk to each writer's shelf when they open the app, which is cheap to publish and slow to read. Real systems mix them: letterbox delivery for normal writers, shelf visits for celebrities, then <b>rank</b> what's collected.`,
  limits: [
    ['Read:write', 'Feeds are read far more than written'],
    ['Feed cache', 'Store only post ids per user (e.g. last 500) in Redis/sorted sets'],
    ['Celebrity threshold', 'e.g. > 10k–100k followers → pull at read time'],
    ['Page load target', 'Feed in < 200 ms: precomputed ids + batched post hydration'],
  ],
  concepts: [
    { h: 'Fan-out on write (push)', html: '<p>On post, async workers append the post id to each follower\'s feed list. Fast reads; heavy writes; wasted work for inactive users.</p>' },
    { h: 'Fan-out on read (pull)', html: '<p>At read time, fetch recent posts from everyone you follow and merge. Cheap writes; expensive, slower reads.</p>' },
    { h: 'Hybrid', html: '<p>Push for normal accounts, pull for celebrities, merge at read time. Skip fan-out to inactive users; rebuild their feed when they return.</p>' },
    { h: 'Ranking & hydration', html: '<p>Candidate ids → ranking (recency, affinity, engagement, ML) → hydrate posts and authors in batches from caches. Cursor pagination over the ranked list.</p>' },
  ],
  use: ['Social feeds, activity streams, "what\'s new" pages, restaurant updates for followers'],
  avoid: ['Pure push with celebrity accounts', 'Pure pull at large scale', 'Storing full post copies in every feed'],
  failures: [
    { w: 'A celebrity post takes hours to fan out', why: 'Push to 10M followers.', fix: 'Pull for celebrities; hybrid merge at read time.' },
    { w: 'Feed load is slow', why: 'Pull + N+1 hydration.', fix: 'Precomputed id lists, batched multi-get from cache.' },
  ],
  qa: [
    { q: 'Fan-out on write vs read?', a: '<p>Write fan-out precomputes each user\'s feed so reads are cheap, at the cost of heavy writes for popular authors. Read fan-out keeps writes cheap but makes every read merge many sources. I\'d use a hybrid: push for most authors, pull for celebrities, merged and ranked at read time.</p>' },
  ],
  pitch: `A feed is read-heavy, so I precompute: when someone posts, async workers push the post id into followers' feed lists in Redis. That breaks for celebrities, so their posts are pulled at read time and merged. At read time I take candidate ids, rank them, hydrate posts in batches from cache, and paginate with cursors. Inactive users are skipped during fan-out and rebuilt on return.`,
  related: ['framework', 'data/caching', 'realtime/pagination'],
};
