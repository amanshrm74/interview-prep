export default {
  title: 'Deployment strategies',
  brain: `Releasing software is like <b>changing a restaurant's menu during service</b>.<br><b>Rolling</b>: swap tables one by one.<br><b>Blue/green</b>: set up a second dining room with the new menu, then move everyone across at once. The old room stays ready if anything goes wrong.<br><b>Canary</b>: give the new dish to 5% of diners first and watch their faces (metrics) before serving everyone.<br><b>Feature flags</b>: the dish is already in the kitchen, but only some tables can order it.<br>Deploying (code is live) and releasing (users see it) become <b>two separate switches</b>.`,
  limits: [
    ['Rolling', 'Replace instances in batches; simple; mixed versions during rollout'],
    ['Blue/green', 'Full parallel environment, switch traffic at once; fast rollback; double capacity briefly'],
    ['Canary', 'Small % first, watch metrics, then expand; automatic rollback on alarms'],
    ['Feature flags', 'Decouple release from deploy; gradual rollout by user/tenant; kill switch'],
    ['AWS', 'CodeDeploy for Lambda (Canary10Percent5Minutes, Linear…) and ECS blue/green; ECS rolling with circuit breaker'],
  ],
  concepts: [
    { h: 'Zero downtime basics', html: '<p>Health checks, connection draining/graceful shutdown, backward-compatible APIs and schemas, and at least two instances during rollout.</p>' },
    { h: 'Expand / contract migrations', html: '<p>1) Expand: add new column/table (old code ignores it). 2) Deploy code writing both / reading new. 3) Backfill. 4) Contract: remove old column in a later release. Every step is rollback-safe.</p>' },
    { h: 'Automated rollback', html: '<p>Tie deployments to alarms on error rate and latency; roll back automatically rather than waiting for a human at 2 a.m.</p>' },
    { h: 'Feature flags', html: '<p>Ship dark, enable for internal users, then 5%, 50%, 100%. Flags are also kill switches during incidents. Clean up old flags.</p>' },
    { h: 'Choosing', html: '<p>Rolling for low-risk stateless services; canary for user-facing APIs with good metrics; blue/green when you need instant switch-back or full-environment testing.</p>' },
  ],
  use: [
    'Canary + auto-rollback for APIs and Lambdas',
    'Blue/green for risky platform changes',
    'Flags for product launches and experiments',
  ],
  avoid: [
    'Big-bang releases on Friday evening',
    'Destructive migrations in the same release as code changes',
    'Flags that live forever',
  ],
  failures: [
    { w: 'Errors during every deploy', why: 'No draining / health checks.', fix: 'Graceful shutdown, readiness probes.' },
    { w: 'Rollback breaks the app', why: 'Migration not backward compatible.', fix: 'Expand/contract.' },
    { w: 'Bad release reached everyone', why: 'No canary or alarms.', fix: 'Canary with alarm-based rollback.' },
    { w: 'Flag debt', why: 'Hundreds of stale flags.', fix: 'Owners + expiry dates; remove after rollout.' },
  ],
  qa: [
    { q: 'Blue/green vs canary?', a: '<p>Blue/green runs two full environments and switches all traffic at once, giving instant rollback by switching back. Canary sends a small percentage to the new version and expands gradually while monitoring, limiting blast radius. Canary needs good metrics; blue/green needs double capacity briefly.</p>' },
    { q: 'How do you deploy with zero downtime?', a: '<p>Multiple instances behind a load balancer, health/readiness checks, graceful shutdown with connection draining, rolling/canary/blue-green traffic shifting, backward-compatible API and schema changes (expand/contract), and automatic rollback on alarms.</p>' },
    { q: 'How do you roll back a release with a DB migration?', a: '<p>Design so you don\'t need to roll back the schema: expand/contract migrations keep the schema compatible with both old and new code, so you can roll back the application alone. Destructive changes happen only in a later release once the new code is proven.</p>' },
  ],
  pitch: `I separate deploying from releasing. Code ships continuously through canaries, for example CodeDeploy shifting 10% of a Lambda alias or ECS service, with alarms on error rate and p99 that roll back automatically. Feature flags then release features gradually and work as kill switches. Zero downtime depends on health checks, graceful shutdown and backward-compatible changes. Database migrations use expand/contract, so the schema always works for both versions and rolling back is just moving traffic.`,
  related: ['cicd', 'config', 'metrics', 'data/migrations'],
  connects: [
    { s: 'data/migrations', dir: 'in', how: 'Expand/contract schema changes', why: 'Rollback-safe releases.' },
    { s: 'metrics', dir: 'in', how: 'Alarms gate traffic shifting', why: 'Automatic rollback.' },
    { s: 'config', dir: 'out', how: 'Feature flags release features', why: 'Deploy ≠ release.' },
    { s: 'node/errors', dir: 'in', how: 'Graceful shutdown on SIGTERM', why: 'No dropped requests.' },
    { s: 'aws/lambda', dir: 'out', how: 'Alias weighted routing', why: 'Serverless canaries.' },
    { s: 'reliability/slo', dir: 'in', how: 'Error budget decides release pace', why: 'Risk management.' },
  ],
};
