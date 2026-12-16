// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🌍',
    hook: 'Copies of your shop placed in hundreds of cities: customers are served from the nearest one, and only misses travel to the main warehouse.',
    facts: [
      'CDN with 600+ edge locations; caches by <b>cache policy</b> (TTL, keys: path, headers, cookies, query).',
      'Origins: S3 (with <b>OAC</b>), ALB, API Gateway; HTTPS, HTTP/3, WAF, signed URLs/cookies, CloudFront Functions / Lambda@Edge.',
      'Fingerprinted assets cached for a year; invalidate only <code>index.html</code>.',
    ],
    trap: 'Forwarding all headers/cookies to the origin: the cache key explodes and the hit ratio drops to near zero.',
  },
};
