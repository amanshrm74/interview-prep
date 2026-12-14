export default {
  connects: [
    { s: 'cloudfront', dir: 'out', how: 'Alias record → distribution', why: 'Apex domain (brewithaman.in) to your CDN — free alias queries.' },
    { icon: 'elb', name: 'ALB / NLB', dir: 'out', how: 'Alias record (follows the LB\'s changing IPs)', why: 'Route users to load-balanced apps; combine with latency/failover policies.' },
    { s: 'apigateway', dir: 'out', how: 'Alias → custom domain name', why: 'Friendly API hostnames (api.yourdomain.com).' },
    { s: 's3', dir: 'out', how: 'Alias → S3 website endpoint', why: 'Simple static site hosting (usually CloudFront in front).' },
    { s: 'vpc', dir: 'both', how: 'Private hosted zones · Resolver endpoints', why: 'Internal names (db.internal) only resolvable inside VPCs; hybrid DNS with on-prem.' },
    { s: 'cloudwatch', dir: 'both', how: 'Health checks can watch alarms; health check metrics → alarms', why: 'Fail over on application-level signals, and get paged when an endpoint goes unhealthy.' },
    { icon: 'acm', name: 'ACM', dir: 'in', how: 'DNS validation CNAME records', why: 'Prove domain ownership to issue and auto-renew TLS certificates.' },
    { icon: 'ses', name: 'SES (email)', dir: 'in', how: 'MX, SPF/DKIM TXT records', why: 'Send/receive email for your domain with good deliverability.' },
  ],
  viz: [
    { nodes: [['n', 'r-internet', 'Internet resolver', 0, 0], ['p', 'route53', 'public zone\nbrewithaman.in', 3, 0], ['v', 'vpc', 'VPC resolver', 0, 1.8], ['pr', 'route53', 'private zone\ndb.internal', 3, 1.8]],
      edges: [['n', 'p', 'req'], ['v', 'pr', 'req'], ['n', 'pr', 'fail', 'not visible']] },
    { nodes: [['ap', null, 'brewithaman.in (apex)', 0, 0, { tone: 'blue' }], ['cf', 'cloudfront', 'Alias A → CloudFront', 3.4, 0], ['w', null, 'www', 0, 1.3, { tone: 'grey' }], ['mx', null, 'MX', 0, 2.5, { tone: 'grey' }], ['m', 'ses', 'mail servers', 3.4, 2.5]],
      edges: [['ap', 'cf', 'res'], ['w', 'ap', 'req', 'CNAME'], ['mx', 'm', 'data']] },
    { nodes: [['r', 'route53', 'Route 53', 0, 1.2], ['w', null, 'Weighted\n90% v1 · 10% v2', 3, 0, { tone: 'purple' }], ['l', null, 'Latency\nnearest region', 3, 1.2, { tone: 'blue' }], ['f', null, 'Failover\nprimary if healthy', 3, 2.4, { tone: 'green' }]],
      edges: [['r', 'w', 'res'], ['r', 'l', 'res'], ['r', 'f', 'res']], notes: [[5.4, 1.3, '+ geo · multivalue · IP-based']] },
    { nodes: [['r', 'route53', 'Route 53', 0, 0.8], ['c', 'r-internet', 'Resolver cache', 2.5, 0.8], ['u', 'r-users', 'Users', 5, 0.8]],
      edges: [['r', 'c', 'res', 'answer · TTL 60'], ['c', 'u', 'res', 'cached']], seq: true, notes: [[2.5, 1.95, 'long TTL: fewer queries, slow changes', 'amber'], [2.5, 2.3, 'short TTL: fast failover, more queries', 'green']] },
  ],
};
