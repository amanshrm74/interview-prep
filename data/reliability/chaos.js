export default {
  title: 'Load testing & chaos engineering',
  brain: `<b>Load testing</b> is a <b>fire drill with a crowd</b>: you invite ten times the usual visitors and watch where the corridors jam. <b>Chaos engineering</b> is <b>pulling a fire alarm on purpose</b>, in a controlled way: unplug one generator and check that the spare kicks in, the alarms ring and people know the drill. Both share one idea. Find the weakness on <b>your schedule</b>, with a small blast radius and a big red stop button, instead of at 2 a.m. on sale day.`,
  resume: `Before launches at your companies, a load test (k6 or Artillery) against the Lambda/API Gateway stack shows the real limits: concurrency, DB connections, downstream quotas. A chaos experiment proves the retries, DLQs and alerts you built actually work. Expect "how would you prepare a system for 10× traffic?"`,
  scene: {
    nodes: [
      { id: 'k6', text: 'k6 load test\nramp 100 → 5,000 rps', tone: 'amber', w: 1.9, pos: [-5.4, 0], size: 1.05, mpos: [0, -7.2] },
      { id: 'gw', icon: 'apigw', label: 'API Gateway', pos: [-2.2, 0], mpos: [0, -4.6] },
      { id: 'fn', icon: 'lambda', label: 'Lambda', pos: [0.8, 0], mpos: [0, -2] },
      { id: 'db', icon: 'r-rdsproxy', label: 'RDS Proxy → Postgres', pos: [3.8, -1.8], mpos: [-2, 0.8] },
      { id: 'ext', icon: 'r-internet', label: 'Payment API (sandbox)', pos: [3.8, 1.8], mpos: [2, 0.8], size: 1.1 },
      { id: 'fis', icon: 'r-gear', label: 'AWS FIS: inject fault', pos: [6.4, 0], mpos: [0, 3.6] },
      { id: 'cw', icon: 'cloudwatch', label: 'Stop condition alarm', pos: [0.8, 2.8], mpos: [-2.4, 3.6] },
    ],
    links: [['k6', 'gw'], ['gw', 'fn'], ['fn', 'db'], ['fn', 'ext'], ['fis', 'db', { dashed: true }], ['fis', 'ext', { dashed: true }], ['fn', 'cw', { dashed: true }]],
    scenarios: [
      {
        name: 'Find the limit',
        steps: [
          { text: 'Ramp traffic gradually with realistic user journeys and data (not one URL), in a production-like environment.', flows: [{ from: 'k6', to: 'gw', count: 4, gap: 0.2 }, { from: 'gw', to: 'fn', count: 3, gap: 0.25, at: 0.6 }] },
          { text: 'At 2,400 rps p99 latency jumps: Lambda scales fine but the <b>database connections</b> saturate — the bottleneck is downstream, not compute.', flows: [{ from: 'fn', to: 'db', kind: 'fail', count: 4, gap: 0.12 }], badges: { db: '!pool exhausted' } },
          { text: 'Fix and re-test: RDS Proxy pooling, caching hot reads, reserved concurrency as a limit. Record the new ceiling and set alarms below it.', flows: [{ from: 'fn', to: 'db', kind: 'data', count: 2, gap: 0.4 }], badges: { db: 'ok at 5k rps' } },
        ],
      },
      {
        name: 'Chaos experiment',
        steps: [
          { text: '<b>Hypothesis</b>: "If the payment API adds 3 s latency, checkout still meets its SLO because of timeouts and the circuit breaker."', focus: ['ext'] },
          { text: 'FIS injects latency for 10% of calls in staging (or a small slice of prod), with a <b>stop condition</b> tied to an SLO alarm.', flows: [{ from: 'fis', to: 'ext', kind: 'fail', label: '+3 s latency' }] },
          { text: 'Observe: timeouts fire, the breaker opens, orders are queued — but the alert never fired because it watched the wrong metric. <b>Found a real gap.</b>', flows: [{ from: 'fn', to: 'ext', kind: 'fail', label: 'timeout' }, { from: 'fn', to: 'cw', kind: 'log', at: 0.8 }] },
          { text: 'Fix the alert, rerun, then automate the experiment in CI/game days. Expand blast radius only when confident.', flows: [{ from: 'cw', to: 'fis', kind: 'res', label: 'stop if SLO burns', bend: 1.2 }] },
        ],
      },
    ],
  },
  limits: [
    ['Test types', 'Load (expected peak), stress (beyond, find break point), soak (hours, leaks), spike (sudden burst)'],
    ['Tools', 'k6, Artillery, Gatling, Locust, distributed load testing on AWS'],
    ['AWS FIS', 'Managed fault injection: stop EC2/ECS tasks, inject latency, AZ power interruption scenarios, stop conditions via CloudWatch alarms'],
    ['Metrics to watch', 'p95/p99 latency, error rate, saturation (CPU, connections, queue depth), downstream throttles'],
    ['Lambda', 'Account concurrency quota & scaling rate; check downstream limits first'],
  ],
  concepts: [
    { h: 'Realistic load tests', html: '<p>Model real journeys and data distribution, warm caches appropriately, test from multiple regions, include third parties (sandboxes or stubs with realistic latency).</p>' },
    { h: 'Find the bottleneck', html: '<p>Increase load until a resource saturates; it\'s usually a DB, connection pool, lock, or third-party quota — fix, then find the next one.</p>' },
    { h: 'Chaos principles', html: '<p>Define steady state (SLIs), form a hypothesis, inject a realistic fault, minimise blast radius, have automatic stop conditions, learn and fix.</p>' },
    { h: 'What to inject', html: '<p>Instance/task termination, AZ loss, dependency latency/errors, DNS failure, disk full, clock skew, throttling (429s) from AWS APIs.</p>' },
    { h: 'Game days', html: '<p>Scheduled team exercises that combine fault injection with incident response — test runbooks, alerts, dashboards and people.</p>' },
  ],
  use: [
    'Before launches, sales events, migrations',
    'After major architecture changes',
    'Regularly (automated) for critical paths',
  ],
  avoid: [
    'Load testing a single endpoint with identical requests',
    'Chaos in production without stop conditions or observability',
    'Hammering third-party production APIs',
  ],
  failures: [
    { w: 'Passed load test, failed in production', why: 'Unrealistic traffic mix or cached data.', fix: 'Replay real traffic shapes; production-like data.' },
    { w: 'Outage caused by the test', why: 'Blast radius too large; no stop condition.', fix: 'Start small; alarms that halt the experiment.' },
    { w: 'Retries/alerts don\'t work in real incident', why: 'Never exercised.', fix: 'Chaos experiments and game days.' },
    { w: 'Memory leak found after a week', why: 'No soak test.', fix: 'Multi-hour soak runs before release.' },
  ],
  qa: [
    { q: 'How would you prepare a system for 10× traffic?', a: '<p>Model the expected traffic, load-test realistic journeys while ramping to beyond 10×, find the first bottleneck (often DB connections, locks or third-party quotas), fix and repeat; raise AWS quotas; add caching, queues and autoscaling; ensure load shedding and rate limits; verify dashboards and alerts; run a game day; and plan a rollback and on-call coverage for the event.</p>' },
    { q: 'What is chaos engineering?', a: '<p>Disciplined experimentation: define steady state via SLIs, hypothesise that the system tolerates a specific fault, inject it with a limited blast radius and automatic stop conditions, observe, and fix weaknesses. Tools like AWS FIS or Gremlin automate injection.</p>' },
    { q: 'Load vs stress vs soak tests?', a: '<p>Load: expected peak, verify SLOs. Stress: push beyond to find the break point and failure behaviour. Soak: sustained load for hours to find leaks and slow degradation. Spike: sudden bursts to test autoscaling and queues.</p>' },
  ],
  pitch: `I don't trust capacity or resilience I haven't tested. Before a big launch I ramp realistic user journeys with k6 to well beyond the expected peak, find the first bottleneck, usually database connections or a third-party quota, fix it and repeat. Then I write down the ceiling and set alarms below it. For resilience I run chaos experiments with AWS FIS: a clear hypothesis, a small blast radius and a stop condition tied to an SLO alarm. Those experiments regularly find gaps like misconfigured alerts or missing timeouts, before customers do.`,
  related: ['slo', 'resilience', 'ha', 'node/performance'],
  connects: [
    { s: 'node/performance', dir: 'in', how: 'Profiling bottlenecks found under load', why: 'Load tests reveal, profiling explains.' },
    { s: 'resilience', dir: 'in', how: 'Experiments validate timeouts, breakers, retries', why: 'Prove the patterns work.' },
    { s: 'slo', dir: 'in', how: 'SLIs define steady state and stop conditions', why: 'Know when to halt.' },
    { s: 'ha', dir: 'out', how: 'AZ/region failover drills', why: 'Tested DR.' },
    { s: 'data/pooling', dir: 'out', how: 'Connection limits are common bottlenecks', why: 'Size pools from test results.' },
    { s: 'aws/cloudwatch', dir: 'in', how: 'Alarms as FIS stop conditions', why: 'Automatic safety brake.' },
  ],
  viz: [
    { nodes: [['j', null, 'login → browse →\ncart → pay', 0, 0.8, { tone: 'blue' }], ['k', null, 'k6 scenario\nmixed weights', 3.4, 0.8, { tone: 'amber' }]], edges: [['j', 'k', 'req']] },
    { nodes: [['l', null, 'load ↑', 0, 0.8, { tone: 'amber' }], ['b', 'r-rdsproxy', 'first bottleneck', 2.6, 0.8], ['f', null, 'fix → repeat', 5.2, 0.8, { tone: 'green' }]], edges: [['l', 'b', 'fail'], ['b', 'f', 'res']], seq: true },
    { nodes: [['s', null, 'steady state', 0, 0.8, { tone: 'green' }], ['h', null, 'hypothesis', 1.8, 0.8, { tone: 'blue' }], ['i', null, 'inject', 3.6, 0.8, { tone: 'red' }], ['o', null, 'learn', 5.4, 0.8, { tone: 'purple' }]], edges: [['s', 'h', 'res'], ['h', 'i', 'res'], ['i', 'o', 'res']], seq: true },
    { nodes: [['a', null, 'kill task', 0, 0, { tone: 'red' }], ['b', null, '+latency', 2, 0, { tone: 'red' }], ['c', null, 'AZ loss', 4, 0, { tone: 'red' }], ['d', null, 'DNS fail', 1, 1.5, { tone: 'red' }], ['e', null, '429 throttles', 3, 1.5, { tone: 'red' }]] },
    { nodes: [['t', 'r-users', 'team', 0, 0.8], ['g', null, 'game day', 2.6, 0.8, { tone: 'amber' }], ['r', null, 'runbooks + alerts\nverified', 5.2, 0.8, { tone: 'green' }]], edges: [['t', 'g', 'req'], ['g', 'r', 'res']] },
  ],
};
