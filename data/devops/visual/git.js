// Git workflow: short-lived branches merging daily vs a long-lived branch drifting for weeks.
export default {
  engine: 'lanes',
  card: {
    emoji: '📖',
    hook: 'One master recipe book in a busy kitchen: small edits, quick review, back in the book the same day. A cook who takes it home for weeks brings back a merge nightmare.',
    facts: [
      '<b>Trunk-based</b>: short-lived branches (hours to a day), small PRs, protected <code>main</code> that is always deployable.',
      'Reviews: small diffs (&lt; ~400 lines), CI checks and review in parallel, squash merge, conventional commit messages.',
      'Unfinished work ships <b>dark</b> behind feature flags instead of living on a branch.',
    ],
    trap: 'A 4,000-line PR after three weeks on a branch: nobody can review it properly, and the merge breaks things.',
  },
  scenarios: [
    {
      name: 'Trunk-based flow',
      cfg: { max: 8, unit: 'h', tick: 2, lanes: [{ id: 'main', label: 'main', tone: 'green' }, { id: 'br', label: 'feat/dlq-alarm', tone: 'blue' }, { id: 'ci', label: 'CI checks', tone: 'purple' }, { id: 'rev', label: 'review', tone: 'amber' }] },
      steps: [
        { text: 'A developer branches from <code>main</code> and makes a small change (+80 lines).', bars: [{ lane: 'main', from: 0, to: 8, t: 'always deployable', tone: 'green' }, { lane: 'br', from: 0.5, to: 3, t: 'small change' }] },
        { text: 'The PR runs <b>CI and review in parallel</b>.', '+bars': [{ lane: 'ci', from: 3, to: 3.4, t: '✓', tone: 'green' }, { lane: 'rev', from: 3, to: 4, t: 'approved', tone: 'amber' }] },
        { text: 'Squash-merged into protected <code>main</code> the same day, and deployed automatically.', '+bars': [{ lane: 'br', from: 4, to: 4.2, t: '', tone: 'green' }], marks: [{ at: 4.2, t: '+merged + deployed' }], total: '+branch lived 4 hours' },
      ],
    },
    {
      name: 'Long-lived branch',
      cfg: { max: 21, unit: 'd', tick: 7, lanes: [{ id: 'main', label: 'main', tone: 'green' }, { id: 'br', label: 'feat/big-rewrite', tone: 'red' }] },
      steps: [
        { text: 'A branch lives for <b>three weeks</b> while <code>main</code> moves on daily.', bars: [{ lane: 'main', from: 0, to: 21, t: '60 commits from others', tone: 'green' }, { lane: 'br', from: 0, to: 21, t: 'diverging…', tone: 'amber' }] },
        { text: 'It ends as a <b>4,000-line PR</b>: conflicts everywhere, a rubber-stamp review, and a risky merge.', marks: [{ at: 21, t: '!+4,000 / −1,200' }], total: '!unreviewable' },
        { text: 'Better: merge small slices daily behind a <b>feature flag</b>. The code is in <code>main</code> but switched off.', note: '+Integrate continuously; release separately (flags).' },
      ],
    },
  ],
};
