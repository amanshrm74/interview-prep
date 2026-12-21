export default {
  title: 'SLOs, error budgets & incidents',
  brain: `An <b>SLO</b> is a promise with a little slack built in. "99.9% of checkouts succeed in under 500 ms over 30 days" means you're <b>allowed</b> 0.1% bad requests. That allowance is your <b>error budget</b>, a monthly spending allowance for risk. Shipping features spends it, and outages spend it. When it's running out, you <b>slow down and fix reliability</b>. You only wake people up (page) when the budget is <b>burning fast</b>, not for every blip.`,
  limits: [
    ['SLI', 'Measured ratio of good events / valid events'],
    ['SLO', 'Target for an SLI over a window (e.g. 99.9% / 30 d)'],
    ['SLA', 'Contract with penalties — looser than the internal SLO'],
    ['Error budget', '1 − SLO: 99.9% → 0.1% bad ≈ 43 min/30 d'],
    ['Burn-rate alerts', 'Page: ~14× over 1 h (+5 min confirm); ticket: ~1–3× over 6 h–3 d (Google SRE multiwindow)'],
  ],
  concepts: [
    { h: 'Good SLIs', html: '<p>User-centric: availability (success ratio), latency (fraction under threshold), freshness, correctness. Measure as close to the user as possible (LB, client RUM).</p>' },
    { h: 'Error budgets', html: '<p>Make reliability a shared, numeric trade-off between product and engineering. Budget policy: what happens when it\'s exhausted (freeze, focus on fixes).</p>' },
    { h: 'Alerting on symptoms', html: '<p>Page on user-facing SLO burn, not on CPU or individual errors. Causes (CPU, queue depth) go on dashboards and tickets. Every page must be actionable.</p>' },
    { h: 'Incident response', html: '<p>Roles (incident commander, ops, comms), severity levels, mitigate before diagnose, status updates, timeline logging.</p>' },
    { h: 'Blameless postmortems', html: '<p>Focus on systems and processes, not people; 5 whys / contributing factors; tracked action items; share learnings.</p>' },
  ],
  use: [
    'Every user-facing service has 1–3 SLOs',
    'Burn-rate alerts for paging',
    'Postmortems for every significant incident',
  ],
  avoid: [
    '100% targets (no room to change anything)',
    'Paging on every 5xx or CPU spike (alert fatigue)',
    'Postmortems that blame individuals',
  ],
  failures: [
    { w: 'On-call ignores pages', why: 'Too many noisy, non-actionable alerts.', fix: 'Symptom-based SLO burn alerts; delete noisy ones.' },
    { w: 'Users notice before we do', why: 'Monitoring internal metrics only.', fix: 'SLIs at the edge, synthetic checks.' },
    { w: 'Same incident repeats', why: 'Action items never done.', fix: 'Owned, tracked follow-ups; error budget policy.' },
    { w: 'Long outages while debugging', why: 'Diagnosing before mitigating.', fix: 'Rollback/flags first; then root cause.' },
  ],
  qa: [
    { q: 'SLI vs SLO vs SLA?', a: '<p>SLI is the measurement (e.g. % of requests successful under 500 ms). SLO is the internal target for it (99.9% over 30 days). SLA is the external contract with consequences, set looser than the SLO so you notice problems before breaching it.</p>' },
    { q: 'What should you alert on?', a: '<p>User-facing symptoms tied to SLOs, using multi-window burn-rate alerts: page when the error budget is burning fast, ticket when it\'s burning slowly. Resource metrics belong on dashboards. Every page must be urgent and actionable.</p>' },
    { q: 'Describe how you handle an incident.', a: '<p>Acknowledge, assess impact, declare severity and roles, mitigate quickly (rollback, feature flag, scale, failover), communicate regularly, then once stable find root cause and run a blameless postmortem with owned action items.</p>' },
  ],
  pitch: `I define reliability with SLOs on user-facing SLIs, for example 99.9% of checkouts succeeding in under 500 milliseconds over 30 days. The remaining 0.1% is the error budget, which turns reliability into a shared, numeric trade-off with product. Paging is based on multi-window burn rates, so on-call is woken only when the budget is burning fast. In an incident I mitigate first, by rollback or feature flag, then find the root cause and run a blameless postmortem with owned follow-ups. That's how I worked on call with PagerDuty and Datadog.`,
  related: ['ha', 'chaos', 'resilience', 'aws/cloudwatch'],
  connects: [
    { s: 'aws/cloudwatch', dir: 'in', how: 'Metrics, SLO dashboards, alarms (Application Signals SLOs)', why: 'Where SLIs are computed.' },
    { s: 'aws/xray', dir: 'in', how: 'Traces for diagnosis', why: 'Find the slow hop fast.' },
    { icon: 'r-gear', name: 'Datadog / PagerDuty', dir: 'out', how: 'SLO monitors → on-call paging', why: 'The usual production toolchain.' },
    { s: 'ha', dir: 'in', how: 'Architecture sized to the SLO', why: '99.99% needs more redundancy than 99.9%.' },
    { s: 'chaos', dir: 'out', how: 'Test alerts and runbooks', why: 'Practise before the real page.' },
    { s: 'node/performance', dir: 'out', how: 'Latency SLIs', why: 'Performance work targets percentiles.' },
  ],
};
