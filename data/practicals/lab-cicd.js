export default {
  ticket: 'Lab · GitHub, ~2 h',
  brief: `Set up <b>CI/CD with GitHub Actions</b> for a Node/TS service: every PR is linted, type-checked and tested against a real Postgres; main builds an image and deploys to staging automatically and to production with an approval, with a rollback path.`,
  choices: [{ h: 'Deploy target', options: ['AWS (ECS / Lambda) via OIDC', 'Render / Fly.io / Railway', 'GitHub Pages (static) + any API host'] }],
  milestones: [
    { h: 'PR checks', goal: 'lint, typecheck and unit tests in parallel jobs; npm cache; fail fast.', hints: ['<code>actions/setup-node</code> with <code>cache: npm</code>; <code>npm ci</code>.', 'Branch protection: required checks before merge.'], check: 'A PR with a type error cannot be merged.' },
    { h: 'Integration tests with services', goal: 'Tests run against Postgres (and Redis) as job service containers, with migrations applied.', hints: ['<code>services: postgres:</code> with health options; DATABASE_URL to localhost.'], check: 'The integration job is green and takes under 3 min.' },
    { h: 'Build once, promote', goal: 'On main: build the image once, tag it with the git SHA, push it to a registry.', hints: ['docker/build-push-action with GHA cache.', 'The same artifact goes to staging and prod: never rebuild for prod.'], check: 'The registry has <code>app:&lt;sha&gt;</code>.' },
    { h: 'Keyless cloud auth', goal: 'Deploy to the cloud with OIDC (no long-lived access keys in secrets).', hints: ['aws-actions/configure-aws-credentials with role-to-assume; the role trust policy restricted to repo:org/repo:environment:production.'], check: 'No AWS_SECRET_ACCESS_KEY in repo secrets.' },
    { h: 'Environments & approval', goal: 'staging deploys automatically, then a smoke test; production needs a reviewer approval.', hints: ['GitHub Environments with required reviewers; <code>concurrency: deploy-prod</code> so deploys never overlap.'], check: 'The prod job waits for approval.' },
    { h: 'Rollback', goal: 'A documented one-click rollback (re-deploy the previous SHA), plus a deployment marker in your monitoring.', hints: ['workflow_dispatch with a sha input.'], check: 'You can roll back in under 5 minutes.' },
  ],
  files: [{ name: '.github/workflows/ci.yml (start)', body: `name: ci
on: { pull_request: {}, push: { branches: [main] } }
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env: { POSTGRES_PASSWORD: postgres }
        ports: ['5432:5432']
        options: --health-cmd "pg_isready" --health-interval 5s --health-retries 10
    env: { DATABASE_URL: postgres://postgres:postgres@localhost:5432/postgres }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint && npm run typecheck
      - run: npm run migrate && npm test` }],
  pitfalls: ['Rebuilding the image per environment ("works in staging, differs in prod").', 'Long-lived cloud keys in secrets.', 'Running migrations in the app at boot on every replica.', 'Untrusted PRs from forks running with secrets (pull_request_target misuse).'],
  followups: [
    { q: 'Continuous delivery vs deployment?', a: 'Delivery: always deployable, release on a human decision. Deployment: every green main goes to prod automatically.' },
    { q: 'How do you deploy DB migrations with the app?', a: 'A separate migration step before the deploy, backwards-compatible (expand/contract), so old and new code both work during a rollout.' },
    { q: 'Blue/green vs canary vs rolling?', a: 'Rolling: gradual instance replacement. Blue/green: switch all traffic, instant rollback. Canary: a small % first, with automated metric checks.' },
  ],
};
