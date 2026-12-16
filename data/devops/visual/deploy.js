// Deployment strategies as traffic over time: canary promotion and automatic rollback.
const L = [{ id: 'v41', label: 'v41 (current)', tone: 'blue' }, { id: 'v42', label: 'v42 (new)', tone: 'green' }, { id: 'al', label: 'alarms', tone: 'amber' }];
export default {
  engine: 'lanes',
  card: {
    emoji: '🍽️',
    hook: 'Changing the menu during service. Rolling: swap tables one by one. Blue/green: a second dining room, move everyone at once. Canary: a few tables try the new menu first.',
    facts: [
      '<b>Rolling</b> (default ECS/K8s), <b>blue/green</b> (instant switch, instant rollback, double capacity), <b>canary</b> (small % first, watch metrics).',
      'Automate rollback on <b>alarms</b> (error rate, p99, business KPIs) via CodeDeploy / Argo Rollouts / Lambda aliases.',
      'Rollback only works if the DB schema supports <b>both versions</b> (expand/contract). Feature flags decouple deploy from release.',
    ],
    trap: 'A migration that drops a column in the same release: v41 can\'t run anymore, so "rollback" becomes an outage.',
  },
  scenarios: [
    {
      name: 'Canary',
      cfg: { max: 20, unit: ' min', tick: 5, lanes: L },
      steps: [
        { text: 'v42 is deployed alongside v41 and gets <b>10%</b> of traffic.', bars: [{ lane: 'v41', from: 0, to: 2, t: '100%' }, { lane: 'v41', from: 2, to: 12, t: '90%' }, { lane: 'v42', from: 2, to: 12, t: '10%', tone: 'green' }] },
        { text: 'Alarms watch error rate and p99 for <b>10 minutes</b>. All quiet.', '+bars': [{ lane: 'al', from: 2, to: 12, t: 'OK', tone: 'green' }] },
        { text: 'v42 is <b>promoted to 100%</b>; v41 is drained and retired.', '+bars': [{ lane: 'v42', from: 12, to: 20, t: '100%', tone: 'green' }], marks: [{ at: 12, t: '+promote' }] },
      ],
    },
    {
      name: 'Automatic rollback',
      cfg: { max: 20, unit: ' min', tick: 5, lanes: L },
      steps: [
        { text: 'The canary starts at 10%, but v42\'s <b>error rate jumps</b>.', bars: [{ lane: 'v41', from: 0, to: 20, t: '90% → 100%' }, { lane: 'v42', from: 2, to: 6, t: '10% · 5xx 4%', tone: 'red' }] },
        { text: 'The alarm fires, and traffic returns to v41 <b>within seconds</b>. Only 10% of users saw errors, for 4 minutes.', '+bars': [{ lane: 'al', from: 5, to: 6, t: 'ALARM', tone: 'red' }], marks: [{ at: 6, t: '!rollback' }], total: '+blast radius: 10% × 4 min' },
        { text: 'This only works because the schema supports both versions (expand/contract migrations).', note: '~Deploy ≠ release: flags let you turn features off without redeploying.' },
      ],
    },
  ],
};
