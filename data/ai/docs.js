export default {
  title: 'Document AI pipelines',
  brain: `Think of a <b>loan-processing office</b>. A <b>scanner clerk</b> turns paper into text and tables (OCR). A <b>sorter</b> labels each document (bank statement, salary slip, ID). A <b>data-entry expert</b> fills in the form fields (LLM extraction). A <b>checker</b> applies hard rules ("totals must add up", "dates valid"). Only <b>doubtful files</b> go to a senior officer (human review). Each step is a station on a <b>conveyor belt</b> (queue or workflow), so a jam at one station doesn't lose the paperwork.`,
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
  pitch: `I build a document pipeline as a workflow, not one big prompt. An S3 upload starts a Step Functions execution per document. Textract extracts text and tables with confidence scores. An LLM classifies the document and extracts fields into a strict schema with evidence for each field. Then deterministic code checks the rules and cross-checks documents against each other. Confident results flow straight into the core system, and uncertain ones go to reviewers with fields pre-filled and evidence highlighted. Their corrections become labelled data for our evals, and that loop steadily reduces manual review while keeping accuracy measurable.`,
  related: ['prompting', 'evals', 'guardrails', 'aws/stepfunctions'],
  connects: [
    { s: 'aws/stepfunctions', dir: 'in', how: 'Workflow per document, Map, retries', why: 'Reliable orchestration and audit.' },
    { icon: 'textract', name: 'Amazon Textract', dir: 'in', how: 'OCR, forms, tables, confidence', why: 'Text the LLM can trust.' },
    { s: 'prompting', dir: 'in', how: 'Schema-constrained extraction', why: 'Parseable output.' },
    { s: 'node/tsruntime', dir: 'out', how: 'zod validation of extracted JSON', why: 'Never trust model output.' },
    { s: 'evals', dir: 'out', how: 'Reviewer corrections → labelled set', why: 'Measure and improve.' },
    { s: 'reliability/idempotency', dir: 'in', how: 'Idempotent steps keyed by document id', why: 'Safe retries.' },
  ],
};
