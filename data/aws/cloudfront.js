export default {
  title: 'Amazon CloudFront',
  brain: `Picture a <b>chain of convenience stores in every neighbourhood</b>, all stocked from one central warehouse (your origin). The first customer in Gurgaon who asks for something waits while the local store fetches it from the warehouse (<b>MISS</b>). After that, everyone nearby gets it <b>off the local shelf</b> instantly (<b>HIT</b>) until it expires (<b>TTL</b>). The store's guard (WAF) also stops troublemakers before they ever reach the warehouse.`,
  resume: `Useful for your own projects: brewithaman.in, this interview site, and the food-delivery example all fit <b>CloudFront in front of S3 for static files and in front of API Gateway for <code>/api/*</code></b>. That one-domain, two-origin setup comes up a lot in system design rounds.`,
  scene: {
    nodes: [
      { id: 'u1', icon: 'r-users', label: 'Users · Gurgaon', pos: [-6, -2] },
      { id: 'u2', icon: 'r-users', label: 'Users · Bangalore', pos: [-6, 1.8] },
      { id: 'e1', icon: 'cloudfront', label: 'Edge · Delhi', pos: [-2.6, -2] },
      { id: 'e2', icon: 'cloudfront', label: 'Edge · Bangalore', pos: [-2.6, 1.8] },
      { id: 'rec', icon: 'cloudfront', label: 'Regional edge cache', pos: [0.8, 0], size: 1.1 },
      { id: 's3', icon: 's3', label: 'S3 origin (static)', pos: [4.4, -2] },
      { id: 'api', icon: 'apigw', label: 'API origin', pos: [4.4, 1.8] },
      { id: 'waf', icon: 'waf', label: 'AWS WAF', pos: [-2.6, -0.1], size: 1 },
    ],
    zones: [{ label: 'AWS edge network', rect: [-3.8, -3.2, 2, 3.2], color: '#8c4fff' }],
    links: [['u1', 'e1'], ['u2', 'e2'], ['e1', 'rec'], ['e2', 'rec'], ['rec', 's3'], ['rec', 'api'], ['e1', 'api', { bend: 1.2 }]],
    scenarios: [
      {
        name: 'Miss → Hit',
        steps: [
          { text: 'A user in Gurgaon opens the menu. DNS sends them to the <b>nearest edge location</b> (Delhi), not to your region.', flows: [{ from: 'u1', to: 'e1', label: 'GET /img/biryani.jpg' }] },
          { text: 'Not in cache → <b>MISS</b>. The edge asks the bigger <b>regional edge cache</b>; also a miss, so it goes to the origin over AWS\'s backbone.', flows: [{ from: 'e1', to: 'rec' }, { from: 'rec', to: 's3', at: 1.2, label: 'origin fetch (OAC)' }], badges: { e1: 'MISS' } },
          { text: 'S3 returns the object with <code>Cache-Control: max-age=31536000</code>. Both caches store it.', flows: [{ from: 's3', to: 'rec', kind: 'data' }, { from: 'rec', to: 'e1', kind: 'data', at: 1.2 }, { from: 'e1', to: 'u1', kind: 'res', at: 2.4 }] },
          { text: 'Everyone else nearby now gets a <b>HIT</b>: served from the edge in a few ms, zero load on S3.', flows: [{ from: 'e1', to: 'u1', kind: 'res', label: 'HIT', count: 4, gap: 0.3 }], badges: { e1: 'HIT' } },
          { text: 'Bangalore misses its own edge but <b>hits the regional cache</b> — the origin still isn\'t called (Origin Shield can add one more layer).', flows: [{ from: 'u2', to: 'e2' }, { from: 'e2', to: 'rec', at: 1.2 }, { from: 'rec', to: 'e2', kind: 'res', label: 'regional HIT', at: 2.4 }] },
        ],
      },
      {
        name: 'Two origins',
        steps: [
          { text: 'One domain, many <b>cache behaviors</b> by path: <code>/img/*</code> and <code>/static/*</code> → S3 (long TTL), <code>/api/*</code> → API Gateway (no caching).', focus: ['e1'], badges: { e1: 'path → behavior' } },
          { text: 'An API call goes straight through to the API origin with headers/cookies/query forwarded per the <b>origin request policy</b>. Same domain means no CORS headaches.', flows: [{ from: 'u1', to: 'e1', label: 'POST /api/orders' }, { from: 'e1', to: 'api', at: 1.2 }, { from: 'api', to: 'e1', kind: 'res', at: 2.4 }] },
          { text: 'Even uncached, API traffic benefits: TLS handshake ends near the user and the request rides AWS\'s network instead of the public internet.', flows: [{ from: 'e1', to: 'u1', kind: 'res', label: '201' }] },
        ],
      },
      {
        name: 'Deploys & invalidation',
        steps: [
          { text: 'You deploy a new <code>app.js</code>, but edges still serve the old one until the TTL expires.', flows: [{ from: 'e1', to: 'u1', kind: 'fail', label: 'stale app.js' }] },
          { text: 'Option 1: <b>invalidation</b> <code>/app.js</code> — removes it from all edges (first 1,000 paths/month free, then charged; takes a little time).', flows: [{ from: 'rec', to: 'e1', kind: 'event', label: 'invalidate' }, { from: 'rec', to: 'e2', kind: 'event' }] },
          { text: 'Better: <b>versioned file names</b> (<code>app.3f9a1c.js</code>) with a 1-year TTL, and a short TTL only on <code>index.html</code>. New deploy = new URL = instant, no invalidation needed.', flows: [{ from: 'e1', to: 'u1', kind: 'res', label: 'app.3f9a1c.js' }] },
        ],
      },
      {
        name: 'Security at the edge',
        steps: [
          { text: 'A bot floods <code>/api/login</code>. <b>AWS WAF</b> on the distribution applies rate-based and managed rules at the edge.', flows: [{ from: 'u1', to: 'e1', kind: 'fail', count: 5, gap: 0.15 }, { from: 'e1', to: 'waf', label: 'inspect', at: 0.6 }] },
          { text: 'Blocked requests get <b>403</b> at the edge — the origin never sees them. CloudFront also includes <b>Shield Standard</b> DDoS protection.', flows: [{ from: 'e1', to: 'u1', kind: 'fail', label: '403 blocked' }], badges: { waf: 'rate rule hit' } },
          { text: 'Origins are locked down: S3 via <b>OAC</b> (bucket policy trusts only this distribution), API via a secret header or WAF on the API, so nobody can bypass the CDN.', focus: ['s3', 'api'] },
        ],
      },
    ],
  },
  limits: [
    ['Default TTL', '24 hours if the origin sends no Cache-Control (configurable via cache policy)'],
    ['Invalidations', 'First 1,000 paths/month free; wildcards allowed'],
    ['Certificates', 'ACM certificate must be in us-east-1 for CloudFront'],
    ['Edge compute', 'CloudFront Functions (JS, sub-ms, viewer events, very cheap) vs Lambda@Edge (Node/Python, viewer + origin events, network access, more time)'],
    ['Protocols', 'HTTP/1.1, HTTP/2, HTTP/3 (QUIC), WebSocket, TLS 1.2+'],
  ],
  concepts: [
    { h: 'Distribution, origins, behaviors', html: '<p>A distribution has one or more <b>origins</b> (S3, ALB, API Gateway, any HTTP server) and ordered <b>behaviors</b> that map path patterns to an origin with cache/origin-request policies.</p>' },
    { h: 'Cache key', html: '<p>What makes two requests "the same": URL + any headers/cookies/query strings you include. Include as little as possible for a high hit ratio; vary only on what changes the response.</p>' },
    { h: 'Origin Access Control (OAC)', html: '<p>CloudFront signs requests to S3; the bucket stays private and its policy allows only that distribution. Replaces the legacy OAI and supports SSE-KMS.</p>' },
    { h: 'Signed URLs / cookies', html: '<p>Serve private content (paid videos, invoices) only to authorised users with expiring signatures.</p>' },
    { h: 'Edge functions', html: '<p>CloudFront Functions for header rewrites, redirects, URL normalisation, simple auth. Lambda@Edge for heavier logic like calling services or generating responses.</p>' },
  ],
  use: [
    'Static sites/SPAs and media with S3 as origin',
    'Global latency reduction and TLS termination for APIs',
    'Offloading traffic and cost from origins (high cache hit ratio)',
    'Edge security: WAF, geo-restriction, DDoS protection',
  ],
  avoid: [
    'Highly personalised responses that can\'t be cached (still OK for TLS/latency, but no cache benefit)',
    'Expecting instant global purge for every deploy → use versioned assets',
  ],
  failures: [
    { w: 'Users see old content', why: 'Long TTL on non-versioned files.', fix: 'Hashed filenames, short TTL on HTML, invalidate when needed.' },
    { w: 'Low cache hit ratio', why: 'Cache key includes all cookies/headers/query strings.', fix: 'Minimal cache policy; normalise query strings with a CloudFront Function.' },
    { w: '403 from S3 origin', why: 'Bucket policy missing the OAC permission, or KMS key not allowing CloudFront.', fix: 'Add the distribution ARN condition to the bucket policy and KMS key policy.' },
    { w: 'SPA deep links return 403/404', why: 'S3 has no object for /orders/123.', fix: 'Custom error response → /index.html with 200, or a CloudFront Function rewrite.' },
    { w: 'Origin bypass', why: 'Origin is publicly reachable without CloudFront.', fix: 'OAC for S3; secret custom header or WAF on ALB/API.' },
  ],
  qa: [
    { q: 'How do you cache-bust on deploy?', a: '<p>Content-hashed filenames for JS/CSS/images with a 1-year immutable TTL, and short or no caching for <code>index.html</code>. Each deploy references new URLs, so caches never serve mixed versions. Invalidation is the fallback for non-versioned files.</p>' },
    { q: 'How do you serve private files via CloudFront?', a: '<p>Keep S3 private with OAC. Authorise users in the app, then issue CloudFront <b>signed URLs</b> (one file) or <b>signed cookies</b> (many files) with short expiry, using a trusted key group.</p>' },
    { q: 'CloudFront Functions vs Lambda@Edge?', a: '<p>CloudFront Functions: lightweight JS on viewer request/response, sub-millisecond, massive scale, very cheap — redirects, header manipulation, URL rewrites, simple token checks. Lambda@Edge: full Node/Python, runs on origin events too, longer execution and network calls — auth against external services, dynamic content, image transforms.</p>' },
    { q: 'Why put CloudFront in front of an API that can\'t be cached?', a: '<p>TLS termination close to users, AWS backbone routing (lower latency), WAF and Shield at the edge, one domain for site + API (no CORS), and you can still cache some GETs (menus, config) for seconds.</p>' },
  ],
  pitch: `CloudFront is AWS's global CDN. Users connect to the nearest edge location, which serves cached content or fetches it from the origin (S3, API Gateway, ALB) over the AWS backbone, with a regional edge cache in between. I use cache behaviors to route <code>/static</code> to S3 with long TTLs and hashed filenames, and <code>/api</code> to the API uncached. Buckets stay private with OAC, WAF and Shield protect the edge, and edge functions handle redirects and headers. The result is lower latency, less origin load, and fewer security worries.`,
  related: ['s3', 'apigateway', 'route53', 'lambda'],
};
