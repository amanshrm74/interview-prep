// Embeddings: a map of meaning. Similar texts sit close together; search = nearest neighbours.
const P = [
  { id: 'r1', label: 'refund not received', x: -0.72, y: 0.62, tone: 'green' }, { id: 'r2', label: 'money not credited back', x: -0.5, y: 0.82, tone: 'green' }, { id: 'r3', label: 'UPI refund pending', x: -0.75, y: 0.36, tone: 'green' },
  { id: 'd1', label: 'order is late', x: 0.45, y: 0.5, tone: 'blue' }, { id: 'd2', label: 'delivery delayed', x: 0.58, y: 0.36, tone: 'blue' }, { id: 'd3', label: 'rider not moving', x: 0.36, y: 0.66, tone: 'blue' },
  { id: 'a1', label: 'change password', x: 0.1, y: -0.6, tone: 'purple' }, { id: 'a2', label: 'login OTP not coming', x: 0.28, y: -0.45, tone: 'purple' },
  { id: 'tx', label: 'TXN 7734-AB failed', x: -0.2, y: -0.15, tone: 'amber' },
];
export default {
  engine: 'vec',
  cfg: { points: P },
  card: {
    emoji: '🗺️',
    hook: 'An embedding turns text into a point on a map of meaning: "refund not received" lands next to "money not credited back", even with no words in common.',
    facts: [
      'Embed chunks <b>once</b> at ingest; embed the query with the <b>same model</b>; return the nearest vectors (cosine similarity).',
      '<b>ANN indexes</b> (HNSW, IVF) make search fast at millions of vectors, trading a little recall. Stores: pgvector, OpenSearch, S3 Vectors, Pinecone…',
      '<b>Hybrid search</b> = vectors (meaning) + keyword/BM25 (exact IDs, codes, names), merged with reciprocal rank fusion. Filter by tenant/metadata.',
    ],
    trap: 'Pure vector search on IDs and error codes ("TXN 7734-AB"): meaning-based search is bad at exact strings.',
  },
  scenarios: [
    {
      name: 'Index & search',
      steps: [
        { text: 'Support articles are chunked and <b>embedded once</b>. Similar meanings cluster together, even with different words.', groups: [{ label: 'refunds', x: -0.62, y: 0.6, r: 0.26, tone: 'green' }, { label: 'delivery', x: 0.46, y: 0.51, r: 0.24, tone: 'blue' }, { label: 'account', x: 0.19, y: -0.52, r: 0.2, tone: 'purple' }] },
        { text: 'A question arrives: "I haven\'t got my money back". It\'s embedded with the <b>same model</b>.', query: { label: 'haven\'t got my money back', x: -0.3, y: 0.38 } },
        { text: 'The index returns the <b>nearest neighbours</b> in milliseconds, with no shared keywords needed.', query: { label: 'haven\'t got my money back', x: -0.3, y: 0.38 }, near: ['r1', 'r2', 'r3'] },
        { text: 'Apply <b>metadata filters</b> (tenant, language, product) with the search, so users only see their own data.', query: { label: 'haven\'t got my money back', x: -0.3, y: 0.38 }, near: ['r1', 'r2', 'r3'], dim: ['d1', 'd2', 'd3', 'a1', 'a2', 'tx'], note: '^Filter inside the vector query, not after it, or you may get zero results.' },
      ],
    },
    {
      name: 'Hybrid search',
      steps: [
        { text: 'The query contains an exact ID: "TXN 7734-AB still failing". Vectors capture the <i>meaning</i>, not the code, so they pull in generic results.', query: { label: 'TXN 7734-AB still failing', x: 0.05, y: 0.1 }, near: ['d1', 'a2', 'r3'] },
        { text: '<b>Keyword search</b> (BM25) runs in parallel and finds the exact transaction ID.', query: { label: 'TXN 7734-AB still failing', x: 0.05, y: 0.1 }, near: ['d1', 'a2', 'r3'], hl: ['tx'] },
        { text: 'Merge both lists with <b>reciprocal rank fusion</b>: the exact match first, then semantically related answers.', query: { label: 'TXN 7734-AB still failing', x: 0.05, y: 0.1 }, near: ['tx', 'r3'], hl: ['tx'], note: '+Hybrid = meaning + exact terms. It\'s the default for production RAG.' },
      ],
    },
  ],
};
