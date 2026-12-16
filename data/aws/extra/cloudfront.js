export default {
  connects: [
    { s: 's3', dir: 'out', how: 'S3 origin with Origin Access Control', why: 'Serve static sites, images and downloads from a private bucket, cached globally.' },
    { s: 'apigateway', dir: 'out', how: 'Custom origin for /api/*', why: 'One domain for site + API, edge TLS, WAF, and short caching of GETs.' },
    { icon: 'elb', name: 'ALB / custom origins', dir: 'out', how: 'HTTP(S) origin, VPC origins for private ALBs', why: 'Put containers/servers behind the CDN without exposing them publicly.' },
    { s: 'lambda', dir: 'out', how: 'Lambda@Edge on viewer/origin events', why: 'Auth checks, A/B routing, image transforms at the edge.' },
    { s: 'route53', dir: 'in', how: 'Alias A/AAAA record → distribution', why: 'Point your apex/custom domain at the CDN.' },
    { icon: 'acm', name: 'ACM certificate', dir: 'in', how: 'Certificate in us-east-1', why: 'Free managed TLS for your custom domain on the distribution.' },
    { icon: 'waf', name: 'AWS WAF', dir: 'in', how: 'Web ACL on the distribution', why: 'Block bots, rate-limit, managed rule sets — at the edge, before your origin.' },
    { icon: 'shield', name: 'AWS Shield', dir: 'in', how: 'Shield Standard (built in) / Advanced', why: 'DDoS protection for everything behind the distribution.' },
    { s: 'cloudwatch', dir: 'out', how: 'Metrics (cache hit rate, 4xx/5xx) · standard/real-time logs', why: 'Watch hit ratio and error rates; debug with access logs.' },
  ],
};
