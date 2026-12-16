// Prompt vs RAG vs fine-tune: climb the ladder only as far as the evals require.
export default {
  engine: 'table',
  card: {
    emoji: '🪜',
    hook: 'Three ways to make a smart generalist useful: a briefing note (prompt), access to the company library (RAG), or months of training on your style (fine-tune).',
    facts: [
      '<b>Prompting</b> fixes <i>how</i> to do the task. <b>RAG</b> fixes <i>what it knows</i> (private, changing facts, with citations). <b>Fine-tuning</b> fixes <i>style/format</i> or cost at scale.',
      'Climb the ladder in order, and measure each step on the same <b>eval set</b>.',
      'Fine-tuning does <b>not</b> reliably teach facts, and stale facts are baked in.',
    ],
    trap: 'Fine-tuning on policy documents so the bot "knows" them: it still invents details, and every policy change needs retraining.',
  },
  scenarios: [
    {
      name: 'Escalation ladder',
      cfg: { tables: [{ id: 'l', name: 'support bot · eval set of 200 real questions', cols: ['approach', 'accuracy', 'cost / 1k q', 'notes'], tone: 'purple' }] },
      steps: [
        { text: 'First, build the <b>eval set</b>: 200 real support questions with correct answers.', rows: { l: [] } },
        { text: 'Prompting alone: <b>41%</b>. The model doesn\'t know your refund policies.', rows: { l: [{ c: ['prompt only', '41%', '₹40', 'invents policy details'], id: 'p', tone: 'red' }] } },
        { text: '<b>RAG</b> over the policy docs: 89%, with citations users can check.', '+rows': { l: [{ c: ['prompt + RAG', '89%', '₹90', 'cites sources'], id: 'r', tone: 'green' }] } },
        { text: 'Only then, a small <b>fine-tune</b> fixes tone and format, and lets a cheaper model match quality.', '+rows': { l: [{ c: ['RAG + small fine-tune', '91%', '₹35', 'brand tone, cheaper model'], id: 'f', tone: 'green' }] }, note: '+Each step is justified by the eval, not by hype.' },
      ],
    },
    {
      name: 'Wrong tool for the job',
      cfg: { tables: [{ id: 'w', name: 'fine-tuned on last year\'s policies', cols: ['question', 'answer', 'problem'], tone: 'red' }] },
      steps: [
        { text: 'A team fine-tunes on the policy PDFs so the model "knows" them.', rows: { w: [{ c: ['Refund window for UPI?', '7 days', 'policy changed to 5 days'], id: 'a', tone: 'red', tag: '!stale' }] } },
        { text: 'It answers fluently but invents details, can\'t cite, and every policy update means retraining.', '+rows': { w: [{ c: ['COD refund method?', 'bank transfer in 24 h', 'never said anywhere'], id: 'b', tone: 'red', tag: '!invented' }] }, note: '!Facts that change belong in retrieval, not in weights.' },
      ],
    },
  ],
};
