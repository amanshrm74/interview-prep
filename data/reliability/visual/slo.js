// SLOs & error budgets: the budget, a fast burn, and the response.
export default {
  engine: 'lanes',
  card: {
    emoji: '💰',
    hook: 'An SLO is a promise with slack built in. 99.9% means 43 minutes a month of allowed badness: an error budget you can spend on risk.',
    facts: [
      '<b>SLI</b> = what you measure (good events / all events). <b>SLO</b> = the target over a window (99.9% / 30 days). <b>Error budget</b> = 1 − SLO.',
      'Alert on <b>burn rate</b> (how fast the budget is being consumed), with a fast window (page) and a slow window (ticket), not on every blip.',
      'Incidents: mitigate first (roll back), then blameless <b>postmortem</b> with action items.',
    ],
    trap: 'Alerting on CPU or on single errors: noisy pages that don\'t track what users feel.',
  },
  scenarios: [
    {
      name: 'Measure',
      cfg: { max: 30, unit: 'd', tick: 5, lanes: [{ id: 'sli', label: 'checkout SLI', tone: 'green' }, { id: 'b', label: 'error budget left', tone: 'amber' }] },
      steps: [
        { text: 'SLI: checkouts that succeed in under 500 ms ÷ all checkouts. SLO: <b>99.9% over 30 days</b>.', bars: [{ lane: 'sli', from: 0, to: 30, t: '99.95% good', tone: 'green' }] },
        { text: 'That leaves an <b>error budget</b> of 0.1%, about 43 minutes of "bad" per month, to spend on deploys and experiments.', bars: [{ lane: 'sli', from: 0, to: 30, t: '99.95% good', tone: 'green' }, { lane: 'b', from: 0, to: 30, t: '43 min of budget', tone: 'amber' }] },
      ],
    },
    {
      name: 'Incident',
      cfg: { max: 60, unit: ' min', tick: 10, lanes: [{ id: 'err', label: 'error rate', tone: 'red' }, { id: 'oc', label: 'on-call', tone: 'blue' }, { id: 'b', label: 'budget', tone: 'amber' }] },
      steps: [
        { text: 'A deploy adds a slow query. Errors jump to <b>1.4%</b>: 14× the allowed rate.', bars: [{ lane: 'err', from: 0, to: 10, t: '0.05%', tone: 'green' }, { lane: 'err', from: 10, to: 30, t: '1.4% (14× burn)', tone: 'red' }], marks: [{ at: 10, t: '~deploy' }] },
        { text: 'The <b>fast-burn alert</b> (14× over 5 min and 1 h) pages on-call within minutes.', '+bars': [{ lane: 'oc', from: 14, to: 16, t: 'paged', tone: 'blue' }], marks: [{ at: 10, t: '~deploy' }, { at: 14, t: '!page' }] },
        { text: 'On-call <b>rolls back first</b> and investigates later. Errors drop; about 30% of the month\'s budget was spent.', '+bars': [{ lane: 'oc', from: 16, to: 30, t: 'roll back', tone: 'blue' }, { lane: 'err', from: 30, to: 60, t: '0.05%', tone: 'green' }, { lane: 'b', from: 0, to: 60, t: '70% budget left', tone: 'amber' }] },
        { text: 'The blameless <b>postmortem</b> adds a query-plan check in CI and canary deploys. Low budget left = slow down risky changes.', note: '^Mitigate first, root-cause later.' },
      ],
    },
  ],
};
