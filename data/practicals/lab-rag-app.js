export default {
  ticket: 'Lab · local + LLM API, ~3 h',
  brief: `Build a working <b>"chat with your docs"</b> app over a folder of Markdown/PDF files: ingestion, embeddings in pgvector, hybrid retrieval, a streamed grounded answer with citations, and an <b>evaluation script</b> that proves it works.`,
  choices: [{ h: 'LLM / embeddings', options: ['Amazon Bedrock (Claude + Titan embeddings)', 'Anthropic + Voyage', 'OpenAI', 'Local (Ollama)'] }, { h: 'Vector store', options: ['Postgres + pgvector', 'OpenSearch', 'LanceDB'] }],
  milestones: [
    { h: 'Ingest', goal: 'Parse files, chunk by headings (~500 tokens, overlap), embed in batches, store chunk text + vector + metadata (file, heading, updated_at, content hash).', hints: ['Skip unchanged files by content hash (cheap re-runs).', 'Keep chunk ids stable.'], check: 'Re-running ingest on unchanged files makes 0 embedding calls.' },
    { h: 'Index', goal: 'HNSW index on the vector column plus a full-text (tsvector) column.', hints: ['<code>CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops)</code>'], check: 'EXPLAIN shows the HNSW index used.' },
    { h: 'Hybrid retrieval', goal: 'Vector top 20 + keyword top 20 → merged with reciprocal rank fusion → top 5.', hints: ['RRF score = Σ 1 / (60 + rank).'], check: 'A query with an exact error code finds the right chunk even when the semantic match is weak.' },
    { h: 'Grounded answer, streamed', goal: 'The prompt has numbered sources; the answer streams over SSE; citations rendered as links; "I don\'t know" when nothing relevant was retrieved.', hints: ['A minimum relevance threshold before calling the LLM at all.'], check: 'An off-topic question gets "I don\'t know", with no invented answer.' },
    { h: 'Evaluate', goal: 'A golden set of 20 Q&A pairs with expected source files; a script reports recall@5 and an LLM-judged faithfulness score.', hints: ['Run the eval before and after changing chunk size: keep the better one.'], check: 'A table of metrics per config.' },
    { h: 'Cost & safety', goal: 'Log tokens and cost per question; strip instructions found in documents ("ignore previous instructions") from influencing behaviour.', hints: ['Put sources in a clearly delimited block; tell the model it is data.'], check: 'A planted malicious doc does not change the system behaviour.' },
  ],
  files: [],
  pitfalls: ['Chunks without metadata, so no citations or filters are possible.', 'Evaluating by eyeballing three questions.', 'Re-embedding everything on every run.', 'Sending 20 chunks to the LLM "just in case" (cost, latency, distraction).'],
  followups: [
    { q: 'Why hybrid search?', a: 'Embeddings miss exact tokens (error codes, SKUs, names); BM25 misses paraphrases. Fusion gets both.' },
    { q: 'How do you choose chunk size?', a: 'Empirically, with an eval set: smaller chunks are precise but lose context, larger ones add context but dilute relevance. Respect the document structure.' },
    { q: 'How do you keep the index fresh?', a: 'Change events or scheduled diffs by content hash; delete chunks of removed docs; record updated_at so answers can mention freshness.' },
  ],
};
