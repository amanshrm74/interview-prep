export default {
  connects: [
    { s: 'lambda', dir: 'both', how: 'Lambda calls Converse/InvokeModel · agents call Lambda tools', why: 'Your code orchestrates prompts; agents act on your systems through Lambda tools.' },
    { s: 'stepfunctions', dir: 'in', how: 'InvokeModel task (+ retries)', why: 'AI steps inside document pipelines with built-in retry/backoff and human-review branches.' },
    { s: 's3', dir: 'out', how: 'Knowledge Base data source · batch inference input/output', why: 'Ingest documents for RAG; run cheap bulk jobs from files.' },
    { icon: 'opensearch', name: 'OpenSearch Serverless', dir: 'out', how: 'Knowledge Base vector store', why: 'Stores embeddings for semantic search in RAG.' },
    { icon: 'aurora', name: 'Aurora (pgvector)', dir: 'out', how: 'Alternative vector store', why: 'Keep vectors next to relational data in Postgres.' },
    { icon: 'textract', name: 'Textract', dir: 'in', how: 'OCR text fed into prompts', why: 'Scanned documents → text/tables before classification and extraction.' },
    { s: 'cloudwatch', dir: 'out', how: 'Invocation logging · token/latency/throttle metrics', why: 'Audit prompts/outputs, track cost and throttling.' },
    { icon: 'privatelink', name: 'VPC interface endpoint', dir: 'in', how: 'PrivateLink', why: 'Call models without traffic leaving the AWS network — common for regulated data.' },
    { icon: 'kms', name: 'KMS', dir: 'out', how: 'Encryption of KBs, agents, custom models', why: 'Customer-managed keys for sensitive data.' },
  ],
};
