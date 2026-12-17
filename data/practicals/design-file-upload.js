export default {
  ticket: 'System design · AWS',
  brief: `Users upload documents and images (up to <b>5 GB</b>) to a web/mobile app. Files must be virus-scanned, images get thumbnails, PDFs get text extracted, and the user sees progress and the result. Design it on AWS.`,
  constraints: ['50k uploads/day, mostly < 20 MB, some videos up to 5 GB', 'Uploads must survive flaky mobile networks', 'Nothing unscanned may be downloadable', 'Private per user; shareable links expire', 'Cost matters: files are rarely read after 90 days'],
  sections: [
    { h: 'Upload path', prompt: 'How does the file get from the client to storage? (Hint: does it go through your API servers?)' },
    { h: 'Processing pipeline', prompt: 'Scan, thumbnail, extract: which services, how triggered, how do failures work?' },
    { h: 'States & data model', prompt: 'What does a file record look like, and how does the UI learn progress?' },
    { h: 'Security & access', prompt: 'Who can read what, and how are downloads served?' },
    { h: 'Cost & lifecycle', prompt: 'Storage classes, CDN, cleanup.' },
  ],
  rubric: [
    { item: 'Presigned S3 PUT/POST URLs so files never pass through the API servers', why: 'Bandwidth, timeouts and memory on your API.' },
    { item: 'Multipart upload for large files (resumable, parallel parts) and an abort-incomplete-multipart lifecycle rule', why: '5 GB on mobile networks.' },
    { item: 'Separate quarantine bucket/prefix; files move to the clean bucket only after the scan passes', why: '"Nothing unscanned downloadable".' },
    { item: 'Event-driven: S3 event → SQS (or EventBridge) → workers/Lambda, with DLQ and retries', why: 'Decoupling, buffering and failure handling.' },
    { item: 'Orchestration of the steps (Step Functions) or independent idempotent consumers', why: 'Multi-step pipelines need state and retries.' },
    { item: 'File record with status (uploading → scanning → processing → ready | infected | failed) and progress pushed via WebSocket/SSE or polled', why: 'The UX needs progress.' },
    { item: 'Validate type and size in the presign (content-length-range, content type) and re-check the real type by magic bytes', why: 'Don\'t trust the client.' },
    { item: 'Private buckets (Block Public Access), downloads via short-lived presigned GET or CloudFront signed URLs', why: 'Private by default with expiring links.' },
    { item: 'Encryption (SSE-KMS), object keys not guessable, per-user authorisation check before signing', why: 'Security.' },
    { item: 'Lifecycle to S3 Standard-IA / Glacier after 90 days; thumbnails cached at the CDN', why: 'Cost.' },
    { item: 'Large files: processing on Fargate/ECS (Lambda limits of 15 min and 10 GB storage)', why: 'Know the service limits.' },
  ],
  reference: `<pre>Client ──(1) POST /uploads {name,size,type}──► API: auth, validate, create file row (status=uploading)
       ◄── presigned multipart URLs (quarantine/u123/f456) ──
Client ──(2) PUT parts directly ──► S3 quarantine bucket ──(3) ObjectCreated──► EventBridge/SQS
                                                                                  │
                         Step Functions: scan (ClamAV on Fargate/Lambda) ─► infected? → status=infected, delete, notify
                                         │ clean → copy to clean bucket → [thumbnail Lambda ‖ Textract for PDFs] → status=ready
                                         └─ every step: retries + catch → status=failed + DLQ
Client ◄── progress via WebSocket (API GW) or polling GET /files/{id}
Download: API checks ownership → CloudFront signed URL (5 min)</pre>
<p>Lifecycle: abort incomplete multipart uploads after 1 day; clean bucket → Standard-IA at 30 days → Glacier Instant Retrieval at 90 days. Idempotency: workers key on (file_id, step) so a redelivered SQS message doesn't double-process.</p>`,
  followups: [
    { q: 'Why not upload through the API with multer?', a: 'Every byte flows through your servers: bandwidth cost, memory, request timeouts, and horizontal scaling for no benefit.' },
    { q: 'How do you stop someone uploading 5 GB when they said 10 KB?', a: 'Presigned POST policy with content-length-range, per-part size checks, and verify the final object size on the event.' },
    { q: 'S3 event notifications vs EventBridge?', a: 'EventBridge: filtering, many targets, archive/replay. Direct notifications: simpler, a few targets, cheaper.' },
  ],
};
