// Evals: a golden set graded on every change, and production traffic feeding it.
export default {
  card: {
    emoji: '📝',
    hook: 'Unit tests for AI features, but you grade instead of comparing strings: an exam paper of realistic questions with model answers.',
    facts: [
      '<b>Golden set</b>: real, labelled cases (including hard ones) per feature, versioned with the prompt.',
      'Graders: <b>code checks</b> first (schema, exact fields, numbers), <b>LLM-as-judge</b> with a rubric for open text (calibrate it against humans).',
      'Run in <b>CI as a gate</b> on prompt/model/retrieval changes; in production, sample and score traffic and feed failures back.',
    ],
    trap: 'One average score: improvements on one field can hide a regression on another. Track per-field / per-slice metrics.',
  },
  scenarios: [
    {
      name: 'Eval gate',
      engine: 'table',
      cfg: { tables: [{ id: 'g', name: 'PR #318: extraction prompt v9 · 300 labelled cases', cols: ['field', 'main', 'PR', 'Δ', 'gate'], tone: 'purple' }] },
      steps: [
        { text: 'A pull request changes the extraction prompt. CI runs the system on <b>300 labelled cases</b>.', rows: { g: [] } },
        { text: 'Code graders score exact fields; an LLM judge scores the summary with a rubric.', rows: { g: [{ c: ['amount', '94.7%', '97.0%', '+2.3', '✓'], id: 'a', tone: 'green' }, { c: ['gstin', '99.0%', '99.0%', '0', '✓'], id: 'g' }, { c: ['summary (judge)', '4.2/5', '4.3/5', '+0.1', '✓'], id: 's' }] } },
        { text: 'But the <b>date</b> field dropped almost 4 points, so the gate blocks the merge.', '+rows': { g: [{ c: ['invoice_date', '96.3%', '92.4%', '−3.9', '✗'], id: 'd', tone: 'red', tag: '!blocked' }] }, ttag: { g: '!merge blocked' } },
      ],
    },
    {
      name: 'Production loop',
      engine: 'pipe',
      cfg: { stages: [{ id: 'traffic', label: 'live traffic', tone: 'grey' }, { id: 'sample', label: 'sample 2%', tone: 'blue' }, { id: 'score', label: 'score', sub: 'judge + user 👍/👎', tone: 'purple' }, { id: 'triage', label: 'triage failures', tone: 'amber' }, { id: 'golden', label: 'golden set +', tone: 'green' }] },
      steps: [
        { text: 'Sample production traffic and score it with the same graders, plus user feedback.', token: 'score', status: { traffic: 'ok', sample: 'ok', score: 'busy' }, flow: ['traffic>sample', 'sample>score'] },
        { text: 'Failures are triaged and <b>added to the golden set</b>, so the next change is tested against real problems.', token: 'golden', status: { traffic: 'ok', sample: 'ok', score: 'ok', triage: 'ok', golden: 'done' }, flow: ['score>triage', 'triage>golden'], note: '+The eval set grows from real failures.' },
      ],
    },
  ],
};
