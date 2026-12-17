export default {
  ticket: 'AI-63 · Spike',
  brief: `Before adopting a framework, build the retrieval half of our support bot <b>by hand</b> so everyone understands it: chunk the help-centre articles, rank chunks by cosine similarity, and assemble a grounded prompt within a context budget. Vectors are given; no embedding API is needed.`,
  requirements: ['<code>chunkText</code>: word chunks of <code>size</code> with <code>overlap</code>; no redundant tail chunk; overlap &lt; size', '<code>cosine(a, b)</code> (0 for zero vectors)', '<code>search</code>: top k by score, ties by id, drop scores below <code>minScore</code>', '<code>buildPrompt</code>: numbered sources within <code>maxChars</code>, cite instructions, "say you don\'t know"'],
  hints: ['Chunk starts advance by <code>size − overlap</code>; stop once a chunk reaches the end.', 'cosine = dot / (‖a‖·‖b‖).', 'Add sources best-first until the next one would exceed the budget.'],
  explain: `Chunk size and overlap trade recall against precision; overlap keeps facts that straddle a boundary. In production you'd use an ANN index (pgvector HNSW, OpenSearch), hybrid search (BM25 + vectors), a reranker, and per-user access filters at query time. The prompt instructions are what make answers grounded and citable.`,
  followups: [
    { q: 'How do you evaluate retrieval?', a: 'A golden set of questions with their known source chunks; measure recall@k and MRR; then generation faithfulness and citation accuracy.' },
    { q: 'Why might the right chunk not be retrieved?', a: 'Bad chunking (split mid-table), vocabulary mismatch (add BM25 or hybrid search), stale index, k too small, or filters too strict.' },
    { q: 'How do you stop data leaks between tenants?', a: 'Filter by tenant and ACL in the vector query itself, never by asking the model to ignore documents.' },
  ],
};
