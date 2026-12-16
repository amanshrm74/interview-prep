// Document AI: OCR → classify → extract with evidence → validate → straight-through or human review.
const S = [
  { id: 'up', label: 'upload', sub: 'S3 → Step Functions', tone: 'grey' }, { id: 'ocr', label: 'OCR', sub: 'Textract: text + tables', tone: 'blue' },
  { id: 'cls', label: 'classify', sub: 'salary slip? bank stmt?', tone: 'purple' }, { id: 'ext', label: 'LLM extract', sub: 'fields + evidence', tone: 'pink' },
  { id: 'rules', label: 'rules & cross-checks', sub: 'confidence · math · other docs', tone: 'amber' }, { id: 'out', label: 'loan system', sub: 'or human review', tone: 'green' },
];
export default {
  engine: 'pipe',
  cfg: { stages: S },
  card: {
    emoji: '🗂️',
    hook: 'A loan-processing office: a scanner clerk (OCR), a sorter (classify), a data-entry expert (LLM extraction), a checker (rules), and a supervisor for the hard cases (human review).',
    facts: [
      'Orchestrate with <b>Step Functions</b>: retries per step, parallel pages, a wait-for-human task token.',
      'Every field carries <b>confidence + evidence</b> (page, quoted text). Cross-check against other documents and arithmetic.',
      'Route low-confidence or rule-failing docs to <b>human review</b>; their corrections become eval data.',
    ],
    trap: 'Auto-approving whatever the LLM returns. Measure straight-through rate <i>and</i> error rate together.',
  },
  scenarios: [
    {
      name: 'Straight-through',
      steps: [
        { text: 'A salary slip is uploaded and starts a workflow.', token: 'up', status: { up: 'ok' } },
        { text: 'Textract extracts text and tables with confidence scores.', token: 'ocr', status: { up: 'ok', ocr: 'ok' }, flow: ['up>ocr'], labels: { ocr: 'confidence 0.98' } },
        { text: 'The LLM classifies it and extracts fields with <b>evidence</b> (page, quote).', token: 'ext', status: { up: 'ok', ocr: 'ok', cls: 'ok', ext: 'ok' }, flow: ['ocr>cls', 'cls>ext'], labels: { ocr: 'confidence 0.98', cls: 'salary_slip', ext: 'net_pay 84,200 · p1 "Net Pay"' } },
        { text: 'Rules pass (net pay matches the bank credits), so the fields go <b>straight through</b> to the loan system.', token: 'out', status: { up: 'ok', ocr: 'ok', cls: 'ok', ext: 'ok', rules: 'ok', out: 'done' }, flow: ['ext>rules', 'rules>out'], labels: { ocr: 'confidence 0.98', cls: 'salary_slip', ext: 'net_pay 84,200', rules: '✓ matches bank credit' } },
      ],
    },
    {
      name: 'Route to human',
      steps: [
        { text: 'A blurry scan: OCR confidence is low on the salary figure.', token: 'ocr', status: { up: 'ok', ocr: 'slow' }, labels: { ocr: 'confidence 0.61' } },
        { text: 'The extracted salary <b>doesn\'t match</b> the bank statement credits. The rules fail.', token: 'rules', status: { up: 'ok', ocr: 'slow', cls: 'ok', ext: 'ok', rules: 'err' }, labels: { ocr: 'confidence 0.61', ext: 'net_pay 1,84,200?', rules: '✗ bank credit 84,200' } },
        { text: 'The workflow <b>pauses</b> for human review, showing the evidence side by side. The correction is saved and added to the eval set.', token: 'out', status: { up: 'ok', ocr: 'slow', cls: 'ok', ext: 'ok', rules: 'err', out: 'paused' }, labels: { rules: '✗ mismatch', out: 'reviewer fixes: 84,200' }, note: '+Humans handle the hard 10%; the system learns from them.' },
      ],
    },
  ],
};
