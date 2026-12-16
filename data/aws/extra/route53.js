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
};
