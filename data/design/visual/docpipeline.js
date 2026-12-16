const scene = {
  nodes: [
    { id: 'u', icon: 'r-mobileclient', label: 'Loan app', pos: [-6.4, 0] },
    { id: 's3', icon: 's3', label: 'S3 (presigned upload)', pos: [-3.8, 0] },
    { id: 'eb', icon: 'eventbridge', label: 'ObjectCreated', pos: [-1.4, 0] },
    { id: 'sf', icon: 'stepfunctions', label: 'Workflow per document', pos: [1.2, 0] },
    { id: 'tx', icon: 'textract', label: 'OCR (async)', pos: [1.2, -2.8] },
    { id: 'br', icon: 'bedrock', label: 'Classify + extract', pos: [3.8, -2.2] },
    { id: 'rules', text: 'rules &\ncross-checks', tone: 'amber', pos: [4.2, 0.4] },
    { id: 'rev', icon: 'r-users', label: 'Human review', pos: [1.2, 2.8] },
    { id: 'los', icon: 'rds', label: 'Loan system', pos: [6.2, 2.2] },
  ],
  links: [['u', 's3'], ['s3', 'eb'], ['eb', 'sf'], ['sf', 'tx'], ['sf', 'br'], ['sf', 'rules'], ['sf', 'rev'], ['rules', 'los'], ['rev', 'los', { bend: 1 }]],
};
export default {
  engine: 'arch',
  cfg: { scene },
  card: {
    emoji: '🏦',
    hook: 'A loan office at scale: mailroom (S3), a case file per document (workflow), desks for scanning, sorting, data entry and checking, and a supervisor for the hard cases.',
    facts: [
      '<b>Presigned upload</b> → S3 event → <b>Step Functions</b> workflow per document.',
      'OCR (cached by hash) → LLM classify/extract <b>with evidence</b> → rules → auto-approve or <b>human review</b> (task token).',
      'Queues + concurrency limits for quotas; idempotent steps; track straight-through rate, accuracy, cost.',
    ],
    trap: 'Processing inside the upload request: big PDFs time out and every retry re-runs OCR.',
  },
  scenarios: [
    {
      name: 'Straight-through',
      steps: [
        { text: 'The app uploads the salary slip <b>directly to S3</b> with a presigned URL. No file passes through the API.', flows: [{ from: 'u', to: 's3', kind: 'data', label: 'PUT (presigned)' }] },
        { text: 'The upload event starts a <b>workflow</b> for this document.', flows: [{ from: 's3', to: 'eb', kind: 'event' }, { from: 'eb', to: 'sf', kind: 'event', label: 'start(docId)', at: 0.8 }] },
        { text: 'Async OCR, then the LLM classifies and extracts fields <b>with evidence</b> (page, quoted text).', flows: [{ from: 'sf', to: 'tx', label: 'OCR' }, { from: 'tx', to: 'sf', kind: 'res', at: 1 }, { from: 'sf', to: 'br', label: 'extract', at: 1.6 }, { from: 'br', to: 'sf', kind: 'res', label: 'fields + evidence', at: 2.6 }] },
        { text: 'Rules pass (net pay matches bank credits), so the fields flow straight to the loan system.', flows: [{ from: 'sf', to: 'rules' }, { from: 'rules', to: 'los', kind: 'res', label: 'approved fields', at: 0.9 }], badges: { rules: 'pass' } },
      ],
    },
    {
      name: 'Human review',
      steps: [
        { text: 'Low OCR confidence and a salary that doesn\'t match the bank statement: the rules <b>fail</b>.', flows: [{ from: 'sf', to: 'rules' }, { from: 'rules', to: 'sf', kind: 'fail', label: 'mismatch', at: 0.9 }], badges: { rules: '!fail' } },
        { text: 'The workflow <b>pauses</b> with a task token and creates a review task showing the evidence side by side.', flows: [{ from: 'sf', to: 'rev', kind: 'msg', label: 'review (task token)' }], badges: { sf: 'waiting' } },
        { text: 'The reviewer corrects the field; the workflow resumes and saves. The correction is added to the eval set.', flows: [{ from: 'rev', to: 'sf', kind: 'res', label: 'corrected' }, { from: 'rev', to: 'los', kind: 'res', at: 0.9, bend: 1 }] },
      ],
    },
  ],
};
