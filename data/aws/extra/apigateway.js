export default {
  connects: [
    { s: 'lambda', dir: 'out', how: 'Lambda proxy integration (sync)', why: 'Run your business logic per request — the standard serverless API.' },
    { s: 'sqs', dir: 'out', how: 'AWS service integration: SendMessage', why: 'Accept work and return 202 instantly (async jobs, webhooks) with no Lambda in between.' },
    { s: 'stepfunctions', dir: 'out', how: 'StartExecution / StartSyncExecution', why: 'Kick off a multi-step workflow (order, onboarding) directly from an endpoint.' },
    { s: 'dynamodb', dir: 'out', how: 'AWS service integration with mapping templates', why: 'Simple reads/writes without compute.' },
    { icon: 'cognito', name: 'Cognito', dir: 'out', how: 'JWT / user-pool authorizer', why: 'Validate user tokens and scopes before your code runs.' },
    { icon: 'elb', name: 'ALB / NLB (VPC link)', dir: 'out', how: 'Private integration via VPC link', why: 'Expose containers or services in private subnets through a managed public API.' },
    { icon: 'waf', name: 'AWS WAF', dir: 'in', how: 'Web ACL attached to REST API stage', why: 'Block SQL injection, bots and abusive IPs before they cost you anything.' },
    { s: 'cloudfront', dir: 'in', how: 'CloudFront origin (Regional endpoint)', why: 'Same domain as the website, edge TLS, caching for cacheable GETs.' },
    { s: 'route53', dir: 'in', how: 'Alias record → custom domain', why: 'api.yourdomain.com instead of the random execute-api URL.' },
    { s: 'cloudwatch', dir: 'out', how: 'Access logs + metrics (Latency, 4XX, 5XX)', why: 'Monitor and alarm on API health; request IDs for debugging.' },
    { s: 'xray', dir: 'out', how: 'Tracing enabled on stage', why: 'Starts the trace that follows the request through your backend.' },
  ],
};
