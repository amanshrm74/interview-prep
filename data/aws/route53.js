export default {
  title: 'Amazon Route 53',
  brain: `Picture the <b>phone's contacts app for the internet</b>. You type a name (<code>api.brewithaman.in</code>), and before anything else happens the device asks "what number is that?". Route 53 is the authority that answers, and it can be clever about it: give the number of the <b>nearest office</b> (latency routing), stop giving out an office's number when it's <b>closed</b> (health-check failover), or send 10% of callers to the new office (weighted). Answers get <b>remembered for a while</b> (TTL), so changes don't show up instantly.`,
  scene: {
    nodes: [
      { id: 'user', icon: 'r-users', label: 'User (Gurgaon)', pos: [-6, 0] },
      { id: 'res', icon: 'r-internet', label: 'DNS resolver (ISP)', pos: [-2.8, 0], size: 1.1 },
      { id: 'r53', icon: 'route53', label: 'Route 53', pos: [0.6, -2.4] },
      { id: 'hc', icon: 'r-amazoncloudwatchalarm', label: 'Health checks', pos: [0.6, 1], size: 1 },
      { id: 'mum', icon: 'elb', label: 'ap-south-1 (Mumbai)', pos: [4.4, -1.6] },
      { id: 'sgp', icon: 'elb', label: 'ap-southeast-1 (Singapore)', pos: [4.4, 1.9] },
    ],
    links: [['user', 'res'], ['res', 'r53'], ['res', 'mum', { bend: 0.6 }], ['res', 'sgp', { bend: -0.6 }], ['hc', 'mum'], ['hc', 'sgp']],
    scenarios: [
      {
        name: 'DNS lookup',
        steps: [
          { text: 'The browser needs an IP for <code>api.brewithaman.in</code>. It asks the configured <b>recursive resolver</b> (ISP / 8.8.8.8).', flows: [{ from: 'user', to: 'res', label: 'api.brewithaman.in ?' }] },
          { text: 'Not cached → the resolver walks root → <code>.in</code> TLD → the domain\'s <b>NS records</b>, which point to Route 53\'s name servers for your hosted zone.', flows: [{ from: 'res', to: 'r53', label: 'query A record' }] },
          { text: 'Route 53 answers with the record. An <b>Alias</b> record to an ALB/CloudFront/API Gateway resolves to its current IPs automatically (and is free to query).', flows: [{ from: 'r53', to: 'res', kind: 'res', label: 'A → 13.x.x.x · TTL 60' }] },
          { text: 'The resolver <b>caches the answer for the TTL</b>, and the user connects to the load balancer. DNS is only the lookup — your traffic never flows through Route 53.', flows: [{ from: 'res', to: 'user', kind: 'res' }, { from: 'user', to: 'mum', label: 'HTTPS', at: 1.3, bend: 0.4 }], badges: { res: 'cached 60 s' } },
        ],
      },
      {
        name: 'Latency routing',
        steps: [
          { text: 'You run the API in Mumbai and Singapore, with a <b>latency-based</b> record per region.', focus: ['mum', 'sgp'] },
          { text: 'Route 53 knows the measured latency from the resolver\'s network to each AWS region and returns the <b>lowest-latency</b> one — Mumbai for a user in Gurgaon.', flows: [{ from: 'res', to: 'r53', label: 'query' }, { from: 'r53', to: 'res', kind: 'res', label: 'Mumbai IP', at: 1.3 }] },
        ],
      },
      {
        name: 'Health-check failover',
        steps: [
          { text: 'Route 53 <b>health checkers</b> probe <code>/health</code> in each region from multiple locations every 10–30 s.', flows: [{ from: 'hc', to: 'mum', kind: 'log', label: 'GET /health' }, { from: 'hc', to: 'sgp', kind: 'log' }] },
          { text: 'Mumbai fails the threshold (e.g. 3 failures in a row) and is marked <b>unhealthy</b>.', flows: [{ from: 'hc', to: 'mum', kind: 'fail', label: '5xx / timeout' }], badges: { mum: '!unhealthy' } },
          { text: 'Route 53 stops returning Mumbai; queries get Singapore. Clients switch <b>after their cached TTL expires</b> — keep TTLs short (30–60 s) on failover records.', flows: [{ from: 'r53', to: 'res', kind: 'res', label: 'Singapore IP' }, { from: 'res', to: 'sgp', at: 1.3, label: 'traffic' }] },
        ],
      },
      {
        name: 'Weighted canary',
        steps: [
          { text: 'Two weighted records for the same name: <b>v1 weight 90</b>, <b>v2 weight 10</b>. Route 53 answers proportionally.', flows: [{ from: 'res', to: 'mum', count: 5, gap: 0.25, label: 'v1 (90%)' }, { from: 'res', to: 'sgp', label: 'v2 (10%)', at: 0.6 }] },
          { text: 'Shift weights gradually as metrics stay healthy. Note it\'s per <b>resolver answer</b>, not per request, so the split is approximate because of caching.', focus: ['r53'] },
        ],
      },
    ],
  },
  limits: [
    ['SLA', '100% availability for DNS queries'],
    ['Alias records', 'Point to AWS resources (CloudFront, ALB, API Gateway, S3 website), allowed at the zone apex, no charge for alias queries to AWS resources'],
    ['CNAME', 'Not allowed at the zone apex (example.com) — use Alias'],
    ['Health checks', 'Standard interval 30 s, fast 10 s; can monitor endpoints, other checks, or CloudWatch alarms'],
    ['Default quotas', '500 hosted zones per account, 10,000 records per hosted zone (raisable)'],
  ],
  concepts: [
    { h: 'Hosted zones', html: '<p><b>Public</b> hosted zone answers the internet; <b>private</b> hosted zone answers only inside associated VPCs (e.g. <code>db.internal</code>).</p>' },
    { h: 'Record types', html: '<p>A/AAAA (IPv4/IPv6), CNAME (alias name), Alias (AWS-specific), MX (mail), TXT (verification, SPF/DKIM), NS, SOA, CAA.</p>' },
    { h: 'Routing policies', html: '<ul><li>Simple</li><li>Weighted (canary, A/B)</li><li>Latency-based (multi-region)</li><li>Failover (active-passive)</li><li>Geolocation / Geoproximity (compliance, regional content)</li><li>Multivalue answer (up to 8 healthy IPs)</li><li>IP-based</li></ul>' },
    { h: 'TTL trade-off', html: '<p>Long TTL = fewer queries, lower cost, slower changes. Short TTL = fast failover and migrations. Lower TTL a day before a planned cutover.</p>' },
  ],
  use: [
    'Domain DNS for apps, APIs and email (MX/TXT)',
    'Multi-region routing and DR failover',
    'Weighted canary/blue-green at DNS level',
    'Private service discovery inside VPCs',
  ],
  avoid: [
    'Fast, per-request traffic shifting → load balancer weights or CloudFront',
    'Expecting instant failover — clients cache DNS for the TTL (and some ignore it)',
  ],
  failures: [
    { w: 'Failover takes minutes', why: 'Long TTLs and clients caching DNS.', fix: 'Short TTL on failover records, health checks with fast interval, retries in clients.' },
    { w: 'Apex domain can\'t point to ALB', why: 'CNAME not allowed at the apex.', fix: 'Alias A/AAAA record.' },
    { w: 'Domain resolves nowhere after migration', why: 'Registrar NS records don\'t match the hosted zone\'s name servers.', fix: 'Update NS at the registrar; verify with dig +trace.' },
    { w: 'Flapping health check', why: 'Health endpoint checks heavy dependencies or thresholds too sensitive.', fix: 'Shallow, fast health endpoint; tune failure threshold.' },
  ],
  qa: [
    { q: 'What happens when I type a URL in the browser (DNS part)?', a: '<p>Browser/OS cache → recursive resolver → root servers → TLD servers (.in) → authoritative name servers (Route 53) → record returned with a TTL → cached at each layer → TCP/TLS connection to that IP. Route 53 only answers the lookup; traffic then goes straight to the endpoint.</p>' },
    { q: 'Alias vs CNAME?', a: '<p>CNAME maps a name to another name, isn\'t allowed at the zone apex, and costs an extra lookup. Alias is Route 53-specific: it returns the target AWS resource\'s IPs directly, works at the apex, follows IP changes automatically, and alias queries to AWS resources are free.</p>' },
    { q: 'How would you set up multi-region DR with Route 53?', a: '<p>Active-passive: failover records with health checks on the primary; the secondary is served only when the primary is unhealthy. Active-active: latency or weighted records with health checks on both. Keep TTLs short, replicate data (DynamoDB global tables, Aurora Global Database), and test failover regularly.</p>' },
  ],
  pitch: `Route 53 is AWS's managed DNS with a 100% SLA. It hosts public and private zones, and Alias records point the apex domain at CloudFront, ALBs or API Gateway. Routing policies go beyond plain DNS: latency-based for multi-region, failover with health checks for DR, and weighted for canaries. I always keep TTL in mind, because clients cache answers. So failover records get short TTLs, and fast per-request traffic shifting belongs in the load balancer rather than DNS.`,
  related: ['cloudfront', 'vpc', 'apigateway', 'cloudwatch'],
};
