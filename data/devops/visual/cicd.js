// CI/CD: one artifact built once, promoted through environments; gates stop bad changes early.
const S = [
  { id: 'push', label: 'push / PR', tone: 'grey' }, { id: 'ci', label: 'lint · tsc · tests', tone: 'purple' }, { id: 'build', label: 'build once', sub: 'image :sha-4f2a', tone: 'amber' },
  { id: 'reg', label: 'ECR registry', tone: 'blue' }, { id: 'stg', label: 'staging', sub: 'E2E smoke', tone: 'pink' }, { id: 'prod', label: 'production', sub: 'canary 10% → 100%', tone: 'green' },
];
export default {
  engine: 'pipe',
  cfg: { stages: S },
  card: {
    emoji: '🏭',
    hook: 'An assembly line with quality gates: every change passes the same stations, is packed once into a labelled box, and that same box is promoted to each environment.',
    facts: [
      '<b>Build once, deploy many</b>: the artifact tagged with the commit SHA goes to staging and prod unchanged; only config differs.',
      'Fast feedback first (lint, types, unit), then slower gates (integration, E2E, scans). Fail fast.',
      'CD to prod with progressive delivery (canary) and automatic rollback on alarms.',
    ],
    trap: 'Rebuilding per environment: what you tested in staging is not what runs in prod.',
  },
  scenarios: [
    {
      name: 'Pipeline',
      steps: [
        { text: 'A push triggers the fast checks: lint, type check, unit and integration tests.', token: 'ci', status: { push: 'ok', ci: 'busy' }, flow: ['push>ci'] },
        { text: 'The artifact is <b>built once</b> and tagged with the commit SHA, then pushed to the registry.', token: 'reg', status: { push: 'ok', ci: 'ok', build: 'ok', reg: 'done' }, flow: ['ci>build', 'build>reg'], labels: { build: 'orders-api:sha-4f2a' } },
        { text: 'The <b>same image</b> deploys to staging, where E2E smoke tests run.', token: 'stg', status: { push: 'ok', ci: 'ok', build: 'ok', reg: 'done', stg: 'done' }, flow: ['reg>stg'], labels: { build: 'orders-api:sha-4f2a', stg: 'sha-4f2a ✓' } },
        { text: 'Promoted to production with a <b>canary</b>: 10%, watch the alarms, then 100%.', token: 'prod', status: { push: 'ok', ci: 'ok', build: 'ok', reg: 'done', stg: 'done', prod: 'done' }, flow: ['stg>prod'], labels: { build: 'orders-api:sha-4f2a', stg: 'sha-4f2a ✓', prod: 'sha-4f2a ✓' }, note: '+The bytes you tested are the bytes you run.' },
      ],
    },
    {
      name: 'Gate stops a bad change',
      steps: [
        { text: 'An integration test fails on the PR.', token: 'ci', status: { push: 'ok', ci: 'err' }, labels: { ci: '✗ orders.repo.test.ts' } },
        { text: 'Merge is <b>blocked</b>; nothing is built or deployed. The developer gets feedback in minutes, not from production.', status: { push: 'ok', ci: 'err', build: 'skip', reg: 'skip', stg: 'skip', prod: 'skip' }, labels: { ci: '✗ merge blocked' } },
      ],
    },
  ],
};
