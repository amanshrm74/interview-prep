export default {
  title: 'Config, secrets & feature flags',
  brain: `Your app is a <b>travelling performer</b> with one act (the same build) and a different <b>venue sheet</b> in each city (config). The sheet lists the stage size, lighting and contact numbers. The keys to the venue (<b>secrets</b>) are never written on the sheet. They're handed over at the door from a <b>locked safe</b> and changed regularly. <b>Feature flags</b> are switches on the stage manager's panel that change parts of the show <b>live</b>, without rebuilding the act.`,
  resume: `Multi-environment Node/Lambda services with DB credentials, API keys for LLM and payment providers, and gradual rollouts. Expect "how do you manage secrets?", "env vars vs Parameter Store vs Secrets Manager?", "how do you rotate a database password without downtime?" and "how do feature flags work?"`,
  scene: {
    nodes: [
      { id: 'img', text: 'same build / image\n(no secrets inside)', tone: 'purple', w: 2.1, pos: [-5, 0], size: 1.05, mpos: [0, -8] },
      { id: 'env', text: 'env config\nLOG_LEVEL · API_URL', tone: 'blue', w: 1.8, pos: [-1.6, -2.4], size: 0.95, mpos: [-1.8, -5] },
      { id: 'sm', icon: 'secretsmanager', label: 'Secrets Manager (rotation)', pos: [-1.6, 0.4], mpos: [1.8, -5] },
      { id: 'ssm', icon: 'ssm', label: 'Parameter Store', pos: [-1.6, 3], mpos: [-1.8, -2] },
      { id: 'app', icon: 'lambda', label: 'Service (validates config at boot)', pos: [2.2, 0], mpos: [0, -0.4] },
      { id: 'flags', icon: 'appconfig', label: 'AppConfig feature flags', pos: [5.6, -2], mpos: [-1.8, 3] },
      { id: 'db', icon: 'r-postgres', label: 'Database', pos: [5.6, 2.2], mpos: [1.8, 3] },
    ],
    links: [['img', 'app', { bend: 0.6 }], ['env', 'app'], ['sm', 'app'], ['ssm', 'app'], ['flags', 'app'], ['app', 'db'], ['sm', 'db', { dashed: true }]],
    scenarios: [
      {
        name: 'Boot with config',
        steps: [
          { text: 'The same build runs in every environment. Non-secret config comes from environment variables / Parameter Store.', flows: [{ from: 'img', to: 'app', bend: 0.6 }, { from: 'env', to: 'app', kind: 'data', at: 0.5 }, { from: 'ssm', to: 'app', kind: 'data', at: 0.5 }] },
          { text: 'Secrets (DB password, API keys) are fetched at startup from Secrets Manager via IAM — cached in memory, never logged, never in Git or the image.', flows: [{ from: 'sm', to: 'app', kind: 'data', label: 'GetSecretValue (IAM)' }] },
          { text: 'Config is <b>validated at boot</b> with a schema (zod): missing or malformed → fail fast, before taking traffic.', badges: { app: 'config ✓' }, focus: ['app'] },
        ],
      },
      {
        name: 'Rotate & flag',
        steps: [
          { text: 'Secrets Manager rotates the DB password: creates a new version, updates the DB user, then marks it current (dual-user or AWSPENDING stages keep it zero-downtime).', flows: [{ from: 'sm', to: 'db', kind: 'event', label: 'rotate' }] },
          { text: 'Services refresh cached secrets periodically or on auth failure — no redeploy.', flows: [{ from: 'sm', to: 'app', kind: 'data', label: 'refresh' }] },
          { text: 'A feature flag in AppConfig enables "new checkout" for 10% of users; the change is validated and rolled out gradually, with automatic rollback on alarms. Flip it off instantly if something breaks.', flows: [{ from: 'flags', to: 'app', kind: 'event', label: 'newCheckout: 10%' }] },
        ],
      },
    ],
  },
  limits: [
    ['12-factor', 'Store config in the environment; same build everywhere'],
    ['Parameter Store', 'Config & simple secrets (SecureString with KMS); hierarchical names; cheap'],
    ['Secrets Manager', 'Secrets with built-in rotation, cross-account sharing, versioning'],
    ['AppConfig', 'Feature flags & dynamic config with validation, gradual deployment and rollback'],
    ['Lambda', 'Env vars encrypted at rest; Parameters & Secrets Lambda Extension caches values'],
  ],
  concepts: [
    { h: 'Config vs secrets', html: '<p>Config (URLs, log levels, limits) can be visible to operators. Secrets (passwords, keys, tokens) need encryption, access control, audit and rotation.</p>' },
    { h: 'Validate at startup', html: `<pre><code>const Env = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  DB_SECRET_ARN: z.string(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
})
export const env = Env.parse(process.env)   // crash early if wrong</code></pre>` },
    { h: 'Avoid long-lived credentials', html: '<p>Prefer IAM roles (task roles, Lambda execution roles, OIDC for CI) and IAM DB auth where possible over static keys.</p>' },
    { h: 'Feature flags', html: '<p>Release toggles (temporary), ops toggles/kill switches, experiment flags, permission flags. Evaluate server-side for security; give each an owner and expiry.</p>' },
    { h: 'Never log secrets', html: '<p>Redact known fields in the logger, scan repositories for leaked keys, rotate immediately if exposed.</p>' },
  ],
  use: [
    'Secrets Manager for DB and third-party credentials with rotation',
    'Parameter Store / env vars for plain config',
    'AppConfig or a flag service for gradual releases and kill switches',
  ],
  avoid: [
    'Secrets in Git, images, front-end bundles or logs',
    'Different builds per environment',
    'Flags with no owner or end date',
  ],
  failures: [
    { w: 'Leaked key on GitHub', why: 'Committed .env.', fix: 'Secret scanning, push protection, rotate.' },
    { w: 'Outage after password change', why: 'Manual rotation, cached old secret.', fix: 'Managed rotation, refresh on auth failure.' },
    { w: 'Service starts with wrong config', why: 'No validation.', fix: 'Schema-validate env at boot.' },
    { w: 'Unexpected behaviour from old flags', why: 'Flag debt.', fix: 'Owners, expiry, cleanup.' },
  ],
  qa: [
    { q: 'How do you manage secrets in AWS?', a: '<p>Store them in Secrets Manager (or Parameter Store SecureString), encrypted with KMS, accessed by IAM roles at runtime, cached in memory, never in code, images or logs. Enable rotation (e.g. RDS credentials), audit access with CloudTrail, and use secret scanning in repos.</p>' },
    { q: 'How do feature flags help deployments?', a: '<p>They decouple deploy from release: code ships dark, then is enabled for internal users, a percentage, or specific tenants, and can be turned off instantly. They enable trunk-based development and safe experiments — with discipline to remove stale flags.</p>' },
  ],
  pitch: `One build runs everywhere and only configuration changes. Plain config comes from environment variables or Parameter Store and is validated with a zod schema at boot, so a bad deploy fails fast. Secrets live in Secrets Manager with KMS encryption and automatic rotation, fetched through IAM roles and cached in memory, and they never appear in Git, images, bundles or logs. Wherever possible I avoid static credentials entirely with task roles, OIDC and IAM DB auth. Feature flags in AppConfig let me release gradually and kill a feature instantly, and every flag has an owner and an expiry date.`,
  related: ['deploy', 'security', 'iac', 'node/tsruntime'],
  connects: [
    { s: 'node/tsruntime', dir: 'in', how: 'zod-validated env at boot', why: 'Fail fast on bad config.' },
    { s: 'deploy', dir: 'out', how: 'Flags release features gradually', why: 'Deploy ≠ release.' },
    { s: 'security', dir: 'out', how: 'No static keys; scanning', why: 'Least privilege.' },
    { s: 'git', dir: 'out', how: 'Flags enable trunk-based work', why: 'Merge unfinished code safely.' },
    { icon: 'kms', name: 'AWS KMS', dir: 'in', how: 'Encrypts secrets & parameters', why: 'Key management.' },
  ],
  viz: [
    { nodes: [['c', null, 'config: URLs, limits', 0, 0.3, { tone: 'blue' }], ['s', null, 'secrets: passwords, keys', 0, 1.5, { tone: 'red' }]], notes: [[3.6, 0.3, 'env / Parameter Store'], [3.6, 1.5, 'Secrets Manager + rotation', 'red']] },
    { nodes: [['e', null, 'process.env', 0, 0.8, { tone: 'grey' }], ['z', null, 'zod parse', 2.6, 0.8, { tone: 'purple' }], ['ok', null, 'boot or crash', 5.2, 0.8, { tone: 'green' }]], edges: [['e', 'z', 'data'], ['z', 'ok', 'res']] },
    { nodes: [['k', null, 'static keys ✗', 0, 0.8, { tone: 'red' }], ['r', 'r-iamrole', 'IAM roles / OIDC ✓', 3, 0.8]] },
    { nodes: [['f', 'appconfig', 'flag', 0, 0.8], ['i', null, 'internal', 2, 0.8, { tone: 'blue' }], ['p', null, '10%', 3.6, 0.8, { tone: 'amber' }], ['a', null, '100%', 5.2, 0.8, { tone: 'green' }]], edges: [['f', 'i', 'res'], ['i', 'p', 'res'], ['p', 'a', 'res']], seq: true },
    { nodes: [['l', null, 'logger', 0, 0.8, { tone: 'grey' }], ['r', null, 'redact: password, token', 3, 0.8, { tone: 'green' }]], edges: [['l', 'r', 'res']] },
  ],
};
