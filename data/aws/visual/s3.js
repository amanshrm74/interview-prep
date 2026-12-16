// AWS uses the lesson's architecture flow (2D) as its visual; this file adds the memory card.
export default {
  card: {
    emoji: '🗄️',
    hook: 'An infinitely large, very durable warehouse of labelled boxes (objects) in bins (buckets). You never touch the shelves; you hand out timed passes (presigned URLs).',
    facts: [
      'Objects up to 5 TB, addressed by key; 11 nines durability; strong read-after-write consistency.',
      '<b>Presigned URLs</b> let clients upload/download directly; never proxy big files through Lambda/API Gateway.',
      'Events (ObjectCreated → Lambda/EventBridge), lifecycle rules to cheaper classes, Block Public Access + CloudFront OAC for serving.',
    ],
    trap: 'Making a bucket public to serve images. Keep it private and serve through CloudFront with Origin Access Control.',
  },
};
