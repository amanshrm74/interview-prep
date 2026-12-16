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
};
