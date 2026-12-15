export default {
  title: 'Embeddings & vector search',
  brain: `An embedding model turns text into a <b>point on a giant map of meaning</b>, a list of hundreds or thousands of numbers. Texts that mean similar things land <b>close together</b>, even with different words ("refund not received" sits near "money not credited back"). Vector search means <b>"find the nearest points to my question's point"</b>. With millions of points you can't measure every distance, so indexes like HNSW take clever shortcuts (approximate nearest neighbours).`,
  resume: `RAG over policy documents, semantic search over orders or tickets, and duplicate detection all build on this. On AWS you'd use Bedrock embedding models with S3 Vectors, OpenSearch, Aurora pgvector or similar. Expect "what are embeddings?", "cosine similarity?", "which vector store would you use?" and "why hybrid search?"`,
  scene: {
    nodes: [
      { id: 'doc', icon: 'r-documents', label: 'Doc chunks', pos: [-6.2, -2], mpos: [-1.9, -8] },
      { id: 'q', icon: 'r-user', label: 'User query', pos: [-6.2, 2], mpos: [1.9, -8] },
      { id: 'emb', icon: 'bedrock', label: 'Embed model', pos: [-2.8, 0], mpos: [0, -4.8] },
      { id: 'vec', text: '[0.12, -0.83, 0.44, …]\n1,024 dims', tone: 'purple', w: 2, pos: [0.2, 0], size: 1, mpos: [0, -1.8] },
      { id: 'idx', icon: 'opensearch', label: 'Vector index (HNSW) + metadata', pos: [3.4, -2.2], mpos: [-1.8, 1.4] },
      { id: 'kw', text: 'keyword / BM25\n"UPI", "TXN-8841"', tone: 'amber', w: 1.8, pos: [3.4, 2.2], size: 0.95, mpos: [1.8, 1.4] },
      { id: 'top', text: 'top-k results\n(merged, filtered)', tone: 'green', w: 1.8, pos: [6.2, 0], size: 0.95, mpos: [0, 4.4] },
    ],
    links: [['doc', 'emb'], ['q', 'emb'], ['emb', 'vec'], ['vec', 'idx'], ['idx', 'top'], ['kw', 'top']],
    scenarios: [
      {
        name: 'Index & search',
        steps: [
          { text: '<b>Indexing</b>: each document chunk is embedded once and stored with metadata (source, tenant, date) in a vector index.', flows: [{ from: 'doc', to: 'emb', kind: 'data', count: 3, gap: 0.2 }, { from: 'emb', to: 'vec', kind: 'data', at: 0.8 }, { from: 'vec', to: 'idx', kind: 'data', at: 1.4 }] },
          { text: '<b>Query time</b>: the question is embedded with the <b>same model</b>.', flows: [{ from: 'q', to: 'emb', label: 'embed query' }, { from: 'emb', to: 'vec', kind: 'data', at: 0.8 }] },
          { text: 'The index finds the nearest vectors (cosine similarity) — using an approximate graph search, so it\'s milliseconds even over millions of chunks.', flows: [{ from: 'vec', to: 'idx', kind: 'req' }, { from: 'idx', to: 'top', kind: 'res', at: 0.9 }] },
          { text: 'Metadata filters run with the search (tenant = this customer, language = hi) — essential for multi-tenant security.', badges: { idx: 'filter: tenant' }, focus: ['idx'] },
        ],
      },
      {
        name: 'Hybrid search',
        steps: [
          { text: 'The query contains an exact code, "TXN-8841". Embeddings capture meaning but are weak at exact IDs, codes and rare terms.', flows: [{ from: 'q', to: 'emb', kind: 'fail', label: 'exact id' }] },
          { text: 'Run <b>keyword search</b> (BM25) in parallel with vector search and merge results (e.g. reciprocal rank fusion).', flows: [{ from: 'kw', to: 'top', kind: 'res' }, { from: 'idx', to: 'top', kind: 'res' }] },
          { text: 'Hybrid gets both: the exact transaction mention <b>and</b> semantically related refund policies.', badges: { top: 'best of both' }, focus: ['top'] },
        ],
      },
    ],
  },
  limits: [
    ['Dimensions', 'Typically 256–3,072 floats per vector; some models support shorter (Matryoshka) vectors'],
    ['Similarity', 'Cosine similarity / dot product (normalised vectors) / Euclidean'],
    ['ANN indexes', 'HNSW (graph), IVF (clusters), quantisation to save memory'],
    ['AWS options', 'S3 Vectors (GA Dec 2025, low-cost, integrates with Bedrock Knowledge Bases), OpenSearch, Aurora/RDS pgvector, MemoryDB'],
    ['Consistency rule', 'Same embedding model for documents and queries; re-embed everything when changing models'],
  ],
  concepts: [
    { h: 'What embeddings capture', html: '<p>Semantic similarity across wording and often across languages. They don\'t capture exact matches, numbers or negation reliably.</p>' },
    { h: 'Approximate nearest neighbours', html: '<p>Exact search over millions of vectors is slow; ANN indexes (HNSW) trade a little recall for big speed. Tune parameters for recall vs latency.</p>' },
    { h: 'Metadata & filtering', html: '<p>Store source, tenant, permissions, dates with each vector; filter during search so users only retrieve what they may see.</p>' },
    { h: 'Hybrid search', html: '<p>Combine lexical (BM25) and vector results; strong default for production RAG and search.</p>' },
    { h: 'Choosing a store', html: '<p>Already on Postgres and moderate scale → pgvector. Large, cheap, managed with Bedrock → S3 Vectors. Need full-text + vectors + analytics → OpenSearch. Ultra-low latency → in-memory stores.</p>' },
  ],
  use: [
    'Semantic search, RAG retrieval, recommendations',
    'Deduplication and clustering of tickets/documents',
    'Classification by similarity to labelled examples',
  ],
  avoid: [
    'Vector-only search for IDs, codes, exact phrases',
    'Mixing embeddings from different models in one index',
    'Searching without tenant/permission filters',
  ],
  failures: [
    { w: 'Search misses exact IDs', why: 'Vector-only retrieval.', fix: 'Hybrid with keyword search.' },
    { w: 'Garbage results after model upgrade', why: 'Query and doc vectors from different models.', fix: 'Re-embed corpus; version indexes.' },
    { w: 'Data leak across customers', why: 'No metadata filter.', fix: 'Tenant filter enforced server-side.' },
    { w: 'Slow queries at scale', why: 'Exact search / untuned index.', fix: 'ANN index tuning, quantisation.' },
  ],
  qa: [
    { q: 'What are embeddings?', a: '<p>Fixed-length numeric vectors produced by a model so that semantically similar inputs have nearby vectors. They power semantic search, RAG retrieval, clustering and recommendations, measured with cosine similarity.</p>' },
    { q: 'Why use hybrid search?', a: '<p>Vector search captures meaning but struggles with exact terms (IDs, codes, names, rare words); keyword search is the opposite. Running both and fusing the rankings gives better recall and precision.</p>' },
    { q: 'Which vector database would you choose?', a: '<p>Depends on scale and stack: pgvector if data already lives in Postgres at moderate scale; OpenSearch for hybrid search with analytics; S3 Vectors for large, cost-sensitive corpora with Bedrock Knowledge Bases; always with metadata filtering and a plan for re-embedding.</p>' },
  ],
  pitch: `Embeddings map text to vectors so that similar meaning means nearby points. I embed chunks once at ingestion with metadata like source, tenant and date, embed queries with the same model, and search with an approximate nearest-neighbour index such as HNSW, always filtered by tenant. Vectors miss exact IDs and codes, so production search is hybrid, BM25 plus vectors with rank fusion. The store depends on the stack: pgvector on Postgres, OpenSearch for hybrid search, or S3 Vectors with Bedrock Knowledge Bases for large, cost-sensitive corpora.`,
  related: ['rag', 'docs', 'data/postgres', 'aws/bedrock'],
  connects: [
    { s: 'rag', dir: 'out', how: 'Retrieval step', why: 'Finds the context to ground answers.' },
    { s: 'aws/bedrock', dir: 'in', how: 'Embedding models + Knowledge Bases', why: 'Managed embedding & retrieval.' },
    { s: 'data/postgres', dir: 'out', how: 'pgvector extension', why: 'Vectors next to relational data.' },
    { s: 'aws/s3', dir: 'out', how: 'S3 Vectors buckets', why: 'Low-cost vector storage at scale.' },
    { icon: 'opensearch', name: 'Amazon OpenSearch', dir: 'out', how: 'k-NN + BM25 hybrid', why: 'Search and vectors together.' },
  ],
  viz: [
    { nodes: [['a', null, '"refund not received"', 0, 0, { tone: 'blue' }], ['b', null, '"money not credited back"', 0, 1.6, { tone: 'blue' }], ['c', null, 'close vectors', 3.6, 0.8, { tone: 'green' }]], edges: [['a', 'c', 'data'], ['b', 'c', 'data']] },
    { nodes: [['q', null, 'query vector', 0, 0.8, { tone: 'purple' }], ['h', null, 'HNSW graph hops', 2.8, 0.8, { tone: 'amber' }], ['k', null, 'top-k', 5.4, 0.8, { tone: 'green' }]], edges: [['q', 'h', 'req'], ['h', 'k', 'res']], seq: true },
    { nodes: [['v', null, 'vector + {tenant, source, date}', 0, 0.8, { tone: 'purple' }], ['f', null, 'filter tenant = 17', 3.8, 0.8, { tone: 'red' }]], edges: [['v', 'f', 'res']] },
    { nodes: [['b', null, 'BM25 ranks', 0, 0, { tone: 'amber' }], ['v', null, 'vector ranks', 0, 1.6, { tone: 'purple' }], ['r', null, 'RRF merge', 3, 0.8, { tone: 'green' }]], edges: [['b', 'r', 'res'], ['v', 'r', 'res']] },
    { nodes: [['p', 'r-postgres', 'pgvector', 0, 0.8], ['s', 's3', 'S3 Vectors', 2.2, 0.8], ['o', 'opensearch', 'OpenSearch', 4.4, 0.8]] },
  ],
};
