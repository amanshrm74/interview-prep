export default {
  title: 'Document processing pipeline',
  brain: `A <b>loan-processing office at scale</b>. Documents arrive at the mailroom (presigned upload to S3), each gets a <b>case file</b> (a workflow execution), and it moves desk to desk: scanning (OCR), sorting (classify), data entry (LLM extraction with evidence), checking (rules and cross-document checks), and a supervisor for unclear cases (human review). Queues between desks absorb rush hours, and every desk can retry without doing the work twice.`,
  resume: `This is your Algoworks project, designed properly: AI-assisted loan-document classification, extraction and routing, with about 40% less manual review. Expect scale, cost, accuracy, human-in-the-loop and failure questions.`,
  limits: [
    ['Upload', 'Presigned S3 PUT (multipart for large), never through API Gateway/Lambda (10 MB/6 MB limits)'],
    ['Textract', 'Async APIs for multi-page PDFs; quotas per second: queue and throttle'],
    ['Workflow', 'Step Functions Standard (up to 1 year, human review waits via task tokens)'],
    ['Quality metrics', 'Straight-through rate, field accuracy, review time, cost per document'],
  ],
  concepts: [
    { h: 'Ingest', html: '<p>Client gets a presigned URL, uploads to S3, S3 event → EventBridge → start a workflow with the document id. Dedupe by content hash.</p>' },
    { h: 'Processing steps', html: '<p>OCR (Textract async) → classify (LLM or classifier) → extract fields with schema + evidence → validate (zod, arithmetic, cross-checks with other documents) → route: auto-approve or human review.</p>' },
    { h: 'Scale & cost', html: '<p>SQS between steps for backpressure; Distributed Map for batches; cache OCR results by hash; use small models for classification and big ones only for hard extractions; batch inference for backfills.</p>' },
    { h: 'Human in the loop', html: '<p>Review UI shows the document with highlighted evidence; corrections are saved and feed the eval set; SLAs and queues per reviewer team.</p>' },
  ],
  use: ['Loan/KYC documents, invoices, claims, medical records', 'Any OCR + LLM extraction workload'],
  avoid: ['Synchronous processing in the upload request', 'Auto-approving without confidence and rule checks', 'Re-running OCR on retries'],
  failures: [
    { w: 'Upload API times out on big PDFs', why: 'Files proxied through API Gateway/Lambda.', fix: 'Presigned direct-to-S3 uploads.' },
    { w: 'Textract throttling during month-end', why: 'Burst exceeds quotas.', fix: 'Queue + concurrency limits + retries with backoff; request quota increases.' },
    { w: 'Wrong data auto-approved', why: 'LLM output trusted blindly.', fix: 'Evidence per field, rule checks, confidence thresholds, human review, evals.' },
  ],
  qa: [
    { q: 'Design a pipeline that extracts data from 100k loan documents a day.', a: '<p>Presigned uploads to S3; S3 events start a Step Functions workflow per document. Steps: async Textract OCR (cached by hash), LLM classification and schema-constrained extraction with evidence, validation rules and cross-document checks, then auto-approve or human review via a task token. SQS and concurrency limits protect quotas; DLQs and alerts for failures; metrics for straight-through rate, accuracy, latency and cost; corrections feed the eval set.</p>' },
  ],
  pitch: `Documents are uploaded straight to S3 with presigned URLs, and each upload starts a Step Functions workflow. The steps are async OCR cached by content hash, LLM classification and schema-constrained extraction with evidence, then validation and cross-document rules. Confident documents go straight through; others wait for human review on a task token. Queues and concurrency limits respect service quotas, every step retries idempotently, and reviewer corrections feed evaluations. In my Algoworks version this cut manual review by about 40%.`,
  related: ['ai/docs', 'aws/stepfunctions', 'aws/s3', 'ai/guardrails'],
};
