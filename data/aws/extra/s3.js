// Connections (dir: in = other service sends to / calls S3, out = S3 sends to / calls it) and concept visuals.
export default {
  connects: [
    { s: 'lambda', dir: 'both', how: 'S3 event notification → Lambda; Lambda uses GetObject/PutObject', why: 'Process uploads the moment they land (thumbnails, OCR, virus scan) and write results back. Also the Lambda that signs presigned URLs.' },
    { s: 'cloudfront', dir: 'in', how: 'Origin fetch signed by Origin Access Control (OAC)', why: 'Serve images/static sites globally from edge caches while the bucket stays private; cuts latency and S3 request cost.' },
    { s: 'sqs', dir: 'out', how: 'S3 event notification → queue', why: 'Buffer upload events so a worker can process them at its own pace with retries and a DLQ.' },
    { s: 'sns', dir: 'out', how: 'S3 event notification → topic', why: 'Fan out one upload event to several consumers (e.g. indexing + analytics).' },
    { s: 'eventbridge', dir: 'out', how: '"Send to EventBridge" bucket setting', why: 'Richer filtering (prefix, size, metadata), up to 5 targets per rule, archive & replay of object events.' },
    { icon: 'textract', name: 'Textract', dir: 'in', how: 'Reads documents by bucket + key', why: 'OCR on uploaded PDFs/scans without moving bytes through your code — the first step of a document AI pipeline.' },
    { s: 'bedrock', dir: 'in', how: 'Knowledge Base data source', why: 'Bedrock Knowledge Bases ingest documents from S3, chunk + embed them for RAG.' },
    { icon: 'athena', name: 'Athena', dir: 'in', how: 'SQL over files (Parquet/CSV/JSON)', why: 'Query logs or exported data directly in S3 — a serverless data lake with no database to run.' },
    { icon: 'kms', name: 'KMS', dir: 'out', how: 'SSE-KMS encrypt / decrypt calls', why: 'Customer-managed keys for encryption at rest, with audit of every decrypt and the ability to revoke access.' },
    { icon: 'firehose', name: 'Data Firehose', dir: 'in', how: 'Delivery stream destination', why: 'Batch streaming data (clickstream, logs) into S3 files automatically.' },
  ],
  viz: [
    // Bucket · Key · Object
    { nodes: [['b', 's3', 'food-app-media', 0, 1], ['k1', null, 'dishes/42/biryani.jpg', 3.3, 0.2, { tone: 'amber' }], ['k2', null, 'dishes/42/naan.jpg', 3.3, 1, { tone: 'amber' }], ['k3', null, 'invoices/2026/12/inv-77.pdf', 3.3, 1.8, { tone: 'amber' }]],
      edges: [['b', 'k1', 'data'], ['b', 'k2', 'data'], ['b', 'k3', 'data']], notes: [[3.3, 2.5, '"folders" are just key prefixes']] },
    // Storage classes
    { nodes: [['a', null, 'Standard', 0, 0, { tone: 'red' }], ['b', null, 'Intelligent\nTiering', 2, 0, { tone: 'amber' }], ['c', null, 'Standard-IA', 4, 0, { tone: 'purple' }], ['d', null, 'Glacier\nInstant', 4, 1.5, { tone: 'blue' }], ['e', null, 'Deep\nArchive', 2, 1.5, { tone: 'grey' }]],
      edges: [['a', 'b', 'data'], ['b', 'c', 'data'], ['c', 'd', 'data'], ['d', 'e', 'data']], seq: true, step: 0.6,
      notes: [[0, 0.75, 'hot · $$ storage', 'red'], [0.2, 1.55, 'cold · cheap · retrieval fee →', 'blue']] },
    // Lifecycle rules
    { nodes: [['o', 'r-document', 'invoice.pdf', 0, 0], ['s', null, 'Standard', 2.2, 0, { tone: 'red' }], ['ia', null, 'Standard-IA', 4.4, 0, { tone: 'purple' }], ['g', null, 'Glacier', 4.4, 1.6, { tone: 'blue' }], ['x', null, 'Expire', 2.2, 1.6, { tone: 'grey', dash: true }]],
      edges: [['o', 's', 'data', 'day 0'], ['s', 'ia', 'data', '30 d'], ['ia', 'g', 'data', '1 yr'], ['g', 'x', 'fail', '7 yr']], seq: true },
    // Security layers
    { nodes: [['u', 'r-user', 'Your Lambda role', 0, 0], ['iam', null, 'IAM policy\n(who in account)', 2.5, 0, { tone: 'blue' }], ['bp', null, 'Bucket policy\n(resource side)', 5, 0, { tone: 'purple' }], ['s3', 's3', 'Object (SSE-KMS)', 5, 1.7], ['anon', 'r-internet', 'Anonymous', 0, 1.9], ['bpa', null, 'Block Public\nAccess', 2.5, 1.9, { tone: 'red' }]],
      edges: [['u', 'iam', 'req'], ['iam', 'bp', 'req', 'allow'], ['bp', 's3', 'res', 'allow'], ['anon', 'bpa', 'fail', 'public?']], seq: true },
    // Presigned URLs
    { nodes: [['app', 'r-mobileclient', 'App', 0, 1], ['fn', 'lambda', 'Signer Lambda', 2.6, -0.4], ['s3', 's3', 'Bucket', 5, 1]],
      edges: [['app', 'fn', 'req', 'need URL', { curve: -0.55 }], ['fn', 'app', 'res', 'signed URL', { curve: -0.55 }], ['app', 's3', 'data', 'PUT bytes directly', { curve: 0.3 }], ['s3', 'app', 'res', '200', { curve: 0.3 }]], seq: true },
    // Events
    { nodes: [['s3', 's3', 'ObjectCreated', 0, 1.6], ['l', 'lambda', 'Lambda', 3.2, 0], ['q', 'sqs', 'SQS', 3.2, 1.05], ['t', 'sns', 'SNS', 3.2, 2.1], ['e', 'eventbridge', 'EventBridge', 3.2, 3.15]],
      edges: [['s3', 'l', 'event'], ['s3', 'q', 'event'], ['s3', 't', 'event'], ['s3', 'e', 'event']], notes: [[0.4, 2.6, 'at-least-once · not ordered']] },
    // Versioning & replication
    { nodes: [['v1', null, 'menu.pdf v1', 0, 0, { tone: 'grey' }], ['v2', null, 'menu.pdf v2', 0, 0.75, { tone: 'grey' }], ['v3', null, 'menu.pdf v3 (current)', 0, 1.5, { tone: 'green' }], ['src', 's3', 'Mumbai bucket', 2.6, 0.75], ['dst', 's3', 'Singapore bucket', 5, 0.75]],
      edges: [['v3', 'src', 'data'], ['src', 'dst', 'data', 'CRR replication']], groups: [[-1.45, -0.4, 1.45, 1.9, 'versions kept', 'grey']] },
  ],
};
