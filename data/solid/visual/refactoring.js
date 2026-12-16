// Refactoring: small, safe steps with tests as scaffolding, versus a big-bang rewrite.
export default {
  card: {
    emoji: '🏗️',
    hook: 'Renovating a house people live in: scaffolding first (tests), one room at a time (small steps), check the water still runs after each step.',
    facts: [
      'Refactoring = changing structure <b>without changing behaviour</b>. Pin behaviour first with characterization tests.',
      'Small named moves: extract function, rename, introduce parameter object, replace conditional with polymorphism. Commit with CI green after each.',
      'Prefer <b>strangler fig</b> over a big-bang rewrite: route slice by slice to new code while the old keeps running.',
    ],
    trap: 'Mixing refactoring and feature changes in one PR: reviewers can\'t tell what changed behaviour.',
  },
  scenarios: [
    {
      name: 'Safe refactor',
      engine: 'lanes',
      cfg: { max: 6, unit: '', tick: 1, lanes: [{ id: 'code', label: 'processOrder()', tone: 'amber' }, { id: 'ci', label: 'CI', tone: 'green' }] },
      steps: [
        { text: 'A 300-line <code>processOrder</code> nobody dares touch. First, add <b>characterization tests</b> that pin today\'s behaviour (bugs included).', bars: [{ lane: 'code', from: 0, to: 1, t: 'add tests', tone: 'purple' }, { lane: 'ci', from: 0.6, to: 1, t: '✓', tone: 'green' }] },
        { text: 'Then small steps, each its own commit: extract <code>calculateTotals</code>, rename, introduce a parameter object…', '+bars': [{ lane: 'code', from: 1, to: 2, t: 'extract fn' }, { lane: 'ci', from: 1.6, to: 2, t: '✓', tone: 'green' }, { lane: 'code', from: 2, to: 3, t: 'rename' }, { lane: 'ci', from: 2.6, to: 3, t: '✓', tone: 'green' }, { lane: 'code', from: 3, to: 4, t: 'param object' }, { lane: 'ci', from: 3.6, to: 4, t: '✓', tone: 'green' }] },
        { text: '…replace the payment-type switch with strategies. CI is green after every step, so you can stop or ship at any point.', '+bars': [{ lane: 'code', from: 4, to: 5.5, t: 'switch → strategies' }, { lane: 'ci', from: 5.1, to: 5.5, t: '✓', tone: 'green' }], total: '+always shippable' },
      ],
    },
    {
      name: 'Big-bang rewrite',
      engine: 'lanes',
      cfg: { max: 12, unit: ' mo', tick: 2, lanes: [{ id: 'old', label: 'old system', tone: 'grey' }, { id: 'new', label: 'rewrite', tone: 'red' }, { id: 'sf', label: 'strangler fig', tone: 'green' }] },
      steps: [
        { text: 'A big-bang rewrite runs for months while the old code keeps changing. The two drift apart.', bars: [{ lane: 'old', from: 0, to: 12, t: 'still getting fixes and features…', tone: 'grey' }, { lane: 'new', from: 0, to: 10, t: 'rewrite (catch-up forever)', tone: 'red' }] },
        { text: 'At cut-over, hidden behaviour the old code had (edge cases, quirks customers rely on) is missing. Incidents follow.', '+bars': [{ lane: 'new', from: 10, to: 12, t: 'cut-over 💥', tone: 'red' }], total: '!lost behaviour' },
        { text: '<b>Strangler fig</b>: route one endpoint at a time to new code behind a proxy or flag; the old system shrinks safely.', '+bars': [{ lane: 'sf', from: 0, to: 3, t: '/menu', tone: 'green' }, { lane: 'sf', from: 3, to: 6, t: '/orders', tone: 'green' }, { lane: 'sf', from: 6, to: 9, t: '/payments', tone: 'green' }], total: '+value every month, easy rollback' },
      ],
    },
  ],
};
