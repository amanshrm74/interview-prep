export default {
  title: 'Document AI pipelines',
  brain: `Think of a <b>loan-processing office</b>. A <b>scanner clerk</b> turns paper into text and tables (OCR). A <b>sorter</b> labels each document (bank statement, salary slip, ID). A <b>data-entry expert</b> fills in the form fields (LLM extraction). A <b>checker</b> applies hard rules ("totals must add up", "dates valid"). Only <b>doubtful files</b> go to a senior officer (human review). Each step is a station on a <b>conveyor belt</b> (queue or workflow), so a jam at one station doesn't lose the paperwork.`,
  resume: `This is <b>your</b> project: the AI loan-document pipeline that cut manual review by about 40%. Be ready to whiteboard the architecture, explain where the LLM sits and where it doesn't, how confidence routes work to humans, how you measured accuracy, and how failures and retries are handled.`,
  scene: {
    nodes: [
      { id: 'up', icon: 's3', label: 'Loan docs upload', pos: [-6.2, 0], mpos: [0, -8.8] },
      { id: 'sf', icon: 'stepfunctions', label: 'Workflow', pos: [-3, 0], mpos: [0, -5.6] },
      { id: 'ocr', icon: 'textract', label: 'OCR: text + tables + forms', pos: [-0.2, -2.4], mpos: [-2, -2.8] },
      { id: 'llm', icon: 'bedrock', label: 'Classify + extract (schema)', pos: [-0.2, 2.4], mpos: [2, -2.8] },
      { id: 'rules', text: 'validate\nschema · rules · cross-checks', tone: 'amber', w: 2.1, pos: [3, 0], size: 1, mpos: [0, -0.2] },
      { id: 'hr', icon: 'r-users', label: 'Human review queue', pos: [6, 2.2], mpos: [1.9, 2.6] },
      { id: 'db', icon: 'r-postgres', label: 'Loan system', pos: [6, -2.2], mpos: [-1.9, 2.6] },
    ],
    links: [['up', 'sf'], ['sf', 'ocr'], ['sf', 'llm'], ['ocr', 'llm'], ['llm', 'rules'], ['rules', 'db'], ['rules', 'hr'], ['hr', 'db', { dashed: true }]],
    scenarios: [
      {
        name: 'Straight-through',
        steps: [
          { text: 'An applicant uploads a salary slip and bank statements. The S3 event starts a <b>Step Functions</b> execution per document (retries, timeouts, audit trail built in).', flows: [{ from: 'up', to: 'sf', kind: 'event' }] },
          { text: '<b>OCR</b> (Textract) extracts text, key-value pairs and tables with confidence scores — the LLM works on text, not pixels guessing.', flows: [{ from: 'sf', to: 'ocr' }, { from: 'ocr', to: 'llm', kind: 'data', at: 0.9 }] },
          { text: 'The LLM <b>classifies</b> the document and <b>extracts</b> fields into a strict schema, with evidence (the source line) per field.', flows: [{ from: 'sf', to: 'llm' }, { from: 'llm', to: 'rules', kind: 'data', at: 0.9 }] },
          { text: 'Deterministic checks pass (net pay ≤ gross, employer matches statement credits, dates valid) and confidence is high → written to the loan system automatically.', flows: [{ from: 'rules', to: 'db', kind: 'res', label: 'auto-approved fields' }], badges: { rules: 'all checks ✓' } },
        ],
      },
      {
        name: 'Route to human',
        steps: [
          { text: 'A blurry scan: OCR confidence is low and the extracted salary doesn\'t match the bank credits.', flows: [{ from: 'ocr', to: 'llm', kind: 'fail', label: 'low confidence' }, { from: 'llm', to: 'rules', kind: 'fail', at: 0.8 }], badges: { rules: '!mismatch' } },
          { text: 'The document goes to the <b>review queue</b> with fields pre-filled and the evidence highlighted — the reviewer fixes one field instead of typing everything.', flows: [{ from: 'rules', to: 'hr', kind: 'msg' }] },
          { text: 'Reviewer corrections are saved as <b>labelled data</b> — feeding the eval set and prompt improvements. That loop is how manual review dropped ~40%.', flows: [{ from: 'hr', to: 'db', kind: 'res', label: 'corrected' }] },
        ],
      },
    ],
  },
  limits: [
    ['OCR', 'Amazon Textract: text, forms (key-value), tables, queries, confidence scores'],
    ['Orchestration', 'Step Functions (retries, Map for pages/docs) or SQS + Lambda workers'],
    ['LLM role', 'Classification, messy-field extraction, normalisation — not arithmetic or final decisions'],
    ['Confidence', 'Combine OCR confidence, model evidence, rule checks → route threshold'],
    ['Compliance', 'PII encryption (KMS), access logging, retention & deletion policies, human accountability'],
  ],
  concepts: [
    { h: 'Pipeline over prompt', html: '<p>Split into stations: ingest → OCR → classify → extract → validate → route → persist. Each is testable, retryable and measurable.</p>' },
    { h: 'Deterministic first', html: '<p>Use code for what code does well (sums, date checks, regex for IDs, lookups); use the LLM for messy language and layouts.</p>' },
    { h: 'Human-in-the-loop', html: '<p>Confidence-based routing; reviewers see pre-filled fields with evidence; corrections become training/eval data. Target: maximise straight-through processing at fixed accuracy.</p>' },
    { h: 'Measuring', html: '<p>Field-level precision/recall against labelled documents, straight-through rate, review time per document, cost per document, error escapes found later.</p>' },
    { h: 'Scale & reliability', html: '<p>Queues and Map states for bursts, idempotent steps keyed by document id, DLQ for failures, rate-limit-aware LLM calls.</p>' },
  ],
  use: [
    'Loan/KYC documents, invoices, claims, medical forms',
    'High volume with tolerable human review for edge cases',
    'Where evidence and audit trails are required',
  ],
  avoid: [
    'End-to-end "upload → LLM → decision" with no checks',
    'Letting the model compute totals or make credit decisions',
    'Storing raw PII in logs and prompts unnecessarily',
  ],
  failures: [
    { w: 'Silent wrong values in system', why: 'No validation / no confidence routing.', fix: 'Rules + evidence + review thresholds.' },
    { w: 'Pipeline stuck on one bad file', why: 'No per-document isolation.', fix: 'Workflow per doc, DLQ, timeouts.' },
    { w: 'Costs explode on huge PDFs', why: 'Whole documents into the prompt.', fix: 'Page selection, classification first, extract per section.' },
    { w: 'Accuracy unknown', why: 'No labelled set.', fix: 'Field-level eval set from reviewer corrections.' },
  ],
  qa: [
    { q: 'Walk me through your document AI pipeline.', a: '<p>Uploads to S3 trigger a per-document workflow. OCR extracts text/tables with confidence; an LLM classifies the document and extracts fields into a strict schema with evidence; code validates schema, business rules and cross-document consistency; high-confidence results go straight to the loan system, others to a review queue with pre-filled fields. Corrections feed an eval set used to improve prompts — that reduced manual review by about 40%.</p>' },
    { q: 'How do you decide what goes to human review?', a: '<p>A combined score: OCR confidence, whether each required field has evidence, rule and cross-check results, and model-reported uncertainty. Thresholds are tuned on labelled data to hit an accuracy target while maximising straight-through processing.</p>' },
    { q: 'How do you measure the pipeline\'s accuracy?', a: '<p>Field-level precision and recall against a labelled set (built from reviewer corrections), straight-through rate, review effort per document, downstream error escapes, plus cost and latency per document — tracked per prompt/model version.</p>' },
  ],
  pitch: `My loan-document pipeline is a workflow, not one big prompt. An S3 upload starts a Step Functions execution per document. Textract extracts text and tables with confidence scores. An LLM classifies the document and extracts fields into a strict schema with evidence for each field. Then deterministic code checks the rules and cross-checks documents against each other. Confident results flow straight into the loan system, and uncertain ones go to reviewers with fields pre-filled and evidence highlighted. Their corrections become labelled data for our evals, and that loop cut manual review by about 40% while keeping accuracy measurable.`,
  related: ['prompting', 'evals', 'guardrails', 'aws/stepfunctions'],
  connects: [
    { s: 'aws/stepfunctions', dir: 'in', how: 'Workflow per document, Map, retries', why: 'Reliable orchestration and audit.' },
    { icon: 'textract', name: 'Amazon Textract', dir: 'in', how: 'OCR, forms, tables, confidence', why: 'Text the LLM can trust.' },
    { s: 'prompting', dir: 'in', how: 'Schema-constrained extraction', why: 'Parseable output.' },
    { s: 'node/tsruntime', dir: 'out', how: 'zod validation of extracted JSON', why: 'Never trust model output.' },
    { s: 'evals', dir: 'out', how: 'Reviewer corrections → labelled set', why: 'Measure and improve.' },
    { s: 'reliability/idempotency', dir: 'in', how: 'Idempotent steps keyed by document id', why: 'Safe retries.' },
  ],
  viz: [
    { nodes: [['i', 's3', 'ingest', 0, 0.8], ['o', 'textract', 'OCR', 1.6, 0.8], ['c', 'bedrock', 'classify/extract', 3.2, 0.8], ['v', null, 'validate', 4.8, 0.8, { tone: 'amber' }], ['r', null, 'route', 6.2, 0.8, { tone: 'green' }]], edges: [['i', 'o', 'data'], ['o', 'c', 'data'], ['c', 'v', 'data'], ['v', 'r', 'res']], seq: true },
    { nodes: [['c', null, 'code: sums · dates · IDs', 0, 0.8, { tone: 'blue' }], ['l', null, 'LLM: messy layouts · language', 3.6, 0.8, { tone: 'purple' }]] },
    { nodes: [['h', null, 'high confidence', 0, 0, { tone: 'green' }], ['l', null, 'low / mismatch', 0, 1.6, { tone: 'red' }], ['a', 'r-postgres', 'auto', 3, 0], ['r', 'r-users', 'review', 3, 1.6]], edges: [['h', 'a', 'res'], ['l', 'r', 'msg']] },
    { nodes: [['f', null, 'field precision/recall', 0, 0, { tone: 'blue' }], ['s', null, 'straight-through %', 3, 0, { tone: 'green' }], ['t', null, 'review minutes/doc', 0, 1.5, { tone: 'amber' }], ['c', null, '₹ per doc', 3, 1.5, { tone: 'purple' }]] },
    { nodes: [['q', 'sqs', 'burst of 5k docs', 0, 0.8], ['m', 'stepfunctions', 'Map (concurrency 20)', 2.8, 0.8], ['d', null, 'DLQ for failures', 5.6, 0.8, { tone: 'red' }]], edges: [['q', 'm', 'msg'], ['m', 'd', 'fail']] },
  ],
};
