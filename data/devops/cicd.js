export default {
  title: 'CI/CD pipelines',
  brain: `A CI/CD pipeline is an <b>assembly line with quality gates</b>. Every change goes through the same stations: install, lint, test, build, scan. It's packaged <b>once</b> into a labelled box (an artifact or image tagged with the commit). That same box moves through staging, then production. Each gate can stop the line, so a broken change never reaches customers, and every release is <b>boring and repeatable</b>.`,
  resume: `You've worked with CI/CD for Node services and serverless stacks (GitHub Actions/CodePipeline, CDK or SAM deploys), and this interview-prep site itself deploys through GitHub Actions to Pages. Expect "walk me through your pipeline", "CI vs CD vs continuous deployment?" and "how do you keep pipelines fast and secure?"`,
  scene: {
    nodes: [
      { id: 'push', icon: 'r-documents', label: 'Push / PR', pos: [-6.4, 0], mpos: [0, -8.6] },
      { id: 'ci', text: 'CI\nnpm ci · lint · type-check\nunit + integration tests', tone: 'blue', w: 2.3, pos: [-3.2, 0], size: 1.05, mpos: [0, -5.6] },
      { id: 'build', text: 'build once\nimage :sha-3f9c2 / zip', tone: 'purple', w: 2, pos: [0, -1.8], size: 1, mpos: [-1.7, -2.6] },
      { id: 'reg', icon: 'ecr', label: 'Artifact registry', pos: [0, 2.2], mpos: [1.9, -2.4] },
      { id: 'stg', icon: 'ecs', label: 'Staging: deploy + E2E', pos: [3.4, 0], mpos: [0, 0.6] },
      { id: 'prod', icon: 'r-users', label: 'Production (canary)', pos: [6.4, 0], mpos: [0, 3.6] },
    ],
    links: [['push', 'ci'], ['ci', 'build'], ['build', 'reg'], ['reg', 'stg'], ['stg', 'prod']],
    scenarios: [
      {
        name: 'Pipeline',
        steps: [
          { text: 'Every push/PR triggers CI: clean install from lockfile, lint, type-check, unit and integration tests (in parallel, with caching).', flows: [{ from: 'push', to: 'ci', kind: 'event' }] },
          { text: 'On main, build the artifact <b>once</b> and tag it with the commit SHA. Push to the registry with an SBOM.', flows: [{ from: 'ci', to: 'build', kind: 'res' }, { from: 'build', to: 'reg', kind: 'data', at: 0.8 }] },
          { text: 'Deploy that exact artifact to <b>staging</b>; run smoke and E2E tests; run DB migrations (backward compatible).', flows: [{ from: 'reg', to: 'stg', kind: 'data' }] },
          { text: 'Promote the same artifact to <b>production</b> via canary; automatic rollback on alarms. Different config per environment, never a different build.', flows: [{ from: 'stg', to: 'prod', kind: 'res', label: 'promote :sha-3f9c2' }] },
        ],
      },
      {
        name: 'Gate stops a bad change',
        steps: [
          { text: 'A PR breaks an integration test (wrong SQL in a repository).', flows: [{ from: 'push', to: 'ci', kind: 'fail' }], badges: { ci: '!1 test failed' } },
          { text: 'Required check fails → merge blocked; nothing is built or deployed. The developer gets feedback in minutes, not after a release.', flows: [{ from: 'ci', to: 'build', kind: 'fail', label: 'blocked' }] },
        ],
      },
    ],
  },
  limits: [
    ['CI', 'Integrate and verify every change automatically'],
    ['Continuous delivery', 'Every green main is deployable (deploy may be a button)'],
    ['Continuous deployment', 'Every green main deploys automatically'],
    ['Tools', 'GitHub Actions, GitLab CI, AWS CodePipeline/CodeBuild, Jenkins; deploy via CDK/SAM/Terraform, Argo CD (GitOps)'],
    ['DORA metrics', 'Deployment frequency, lead time for changes, change failure rate, time to restore'],
  ],
  concepts: [
    { h: 'Build once, promote', html: '<p>The artifact (container image digest or Lambda zip) tested in staging is exactly what runs in production; environments differ only by configuration.</p>' },
    { h: 'Fast feedback', html: '<p>Keep PR pipelines under ~10 minutes: cache dependencies, run jobs in parallel, test only affected packages in monorepos, push slow suites to post-merge.</p>' },
    { h: 'Pipeline security', html: '<p>OIDC federation to AWS instead of long-lived keys, least-privilege deploy roles, pinned action versions, secrets in the CI secret store, protected environments with approvals.</p>' },
    { h: 'Example (GitHub Actions)', html: `<pre><code>on: { push: { branches: [main] }, pull_request: {} }
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci &amp;&amp; npm run lint &amp;&amp; npm test
  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    permissions: { id-token: write }   # OIDC to AWS
    …</code></pre>` },
    { h: 'Measure delivery', html: '<p>DORA metrics show whether the pipeline helps: elite teams deploy on demand with low change-failure rates and fast recovery.</p>' },
  ],
  use: [
    'Every repository, from day one',
    'Monorepos with affected-only builds',
    'Serverless and container deploys alike',
  ],
  avoid: [
    'Rebuilding per environment',
    'Manual production steps',
    'Long-lived cloud keys in CI secrets',
  ],
  failures: [
    { w: 'Works in staging, fails in prod', why: 'Different builds per env.', fix: 'Build once, promote by digest.' },
    { w: 'Developers bypass slow CI', why: '40-minute pipelines.', fix: 'Caching, parallelism, test splitting.' },
    { w: 'Leaked deploy credentials', why: 'Static keys in CI.', fix: 'OIDC short-lived roles.' },
    { w: 'Flaky pipeline ignored', why: 'Flaky tests normalised.', fix: 'Quarantine & fix flakes; track them.' },
  ],
  qa: [
    { q: 'Walk me through your CI/CD pipeline.', a: '<p>On PR: install from lockfile, lint, type-check, unit and integration tests, security scans — required to merge. On main: build one artifact tagged with the SHA, push to the registry, deploy to staging with migrations and E2E tests, then promote the same artifact to production with a canary and automatic rollback on alarms. Infra is deployed through IaC in the same pipeline, using OIDC roles.</p>' },
    { q: 'Continuous delivery vs continuous deployment?', a: '<p>Continuous delivery keeps every change in a releasable state, with production release possibly a manual approval. Continuous deployment releases every green change to production automatically.</p>' },
  ],
  pitch: `My pipelines build once and promote. Every PR runs lint, type-check, unit and integration tests and security scans as required checks, in under about ten minutes thanks to caching and parallel jobs. On main the artifact is built once and tagged with the commit SHA, then deployed to staging for migrations and E2E tests. The same artifact goes to production through a canary with automatic rollback. CI authenticates to AWS with OIDC instead of stored keys, and I watch DORA metrics to see whether delivery is actually improving.`,
  related: ['git', 'deploy', 'iac', 'security'],
  connects: [
    { s: 'git', dir: 'in', how: 'PRs trigger checks', why: 'Gate before merge.' },
    { s: 'deploy', dir: 'out', how: 'Canary / blue-green release', why: 'Safe production rollout.' },
    { s: 'iac', dir: 'out', how: 'cdk deploy / terraform apply in pipeline', why: 'Infra changes reviewed and automated.' },
    { s: 'testing', dir: 'in', how: 'Test suites as gates', why: 'Only green builds ship.' },
    { s: 'security', dir: 'in', how: 'SAST, dependency & image scans', why: 'Shift-left security.' },
    { s: 'aws/cloudformation', dir: 'out', how: 'Stacks deployed from CI', why: 'Repeatable environments.' },
  ],
  viz: [
    { nodes: [['l', null, 'lint', 0, 0.8, { tone: 'blue' }], ['t', null, 'test', 1.6, 0.8, { tone: 'blue' }], ['b', null, 'build', 3.2, 0.8, { tone: 'purple' }], ['s', null, 'scan', 4.8, 0.8, { tone: 'red' }], ['d', null, 'deploy', 6.2, 0.8, { tone: 'green' }]], edges: [['l', 't', 'res'], ['t', 'b', 'res'], ['b', 's', 'res'], ['s', 'd', 'res']], seq: true },
    { nodes: [['a', null, 'image :sha', 0, 0.8, { tone: 'purple' }], ['s', null, 'staging', 3, 0, { tone: 'amber' }], ['p', null, 'prod', 3, 1.6, { tone: 'green' }]], edges: [['a', 's', 'data', 'same'], ['a', 'p', 'data', 'same']] },
    { nodes: [['c', null, 'cache', 0, 0.8, { tone: 'green' }], ['p', null, 'parallel jobs', 2.4, 0.8, { tone: 'green' }], ['a', null, 'affected only', 4.8, 0.8, { tone: 'green' }]], notes: [[2.4, 2, 'PR feedback < 10 min']] },
    { nodes: [['g', null, 'GitHub Actions', 0, 0.8, { tone: 'grey' }], ['o', 'r-iamrole', 'OIDC → short-lived role', 3.2, 0.8]], edges: [['g', 'o', 'req', 'no stored keys']] },
    { nodes: [['f', null, 'deploy frequency', 0, 0, { tone: 'blue' }], ['l', null, 'lead time', 3, 0, { tone: 'blue' }], ['c', null, 'change failure %', 0, 1.5, { tone: 'red' }], ['r', null, 'time to restore', 3, 1.5, { tone: 'green' }]] },
  ],
};
