export default {
  ticket: 'AI system design',
  brief: `Design an <b>AI support assistant</b> for a B2B SaaS: it answers customer questions from the help centre, product docs and each customer's own tickets/contracts, cites sources, and can hand over to a human. Enterprise customers' data must never leak to other customers.`,
  constraints: ['50k documents; docs change daily', '~20k questions/day; p95 latency target 4 s to first token', 'Answers must be grounded and cite sources; "I don\'t know" beats a guess', 'Per-customer data isolation (legal requirement)', 'Budget: ~₹2 per conversation'],
  sections: [
    { h: 'Ingestion & indexing', prompt: 'How do documents get in and stay fresh? Chunking, embeddings, metadata.' },
    { h: 'Query-time flow', prompt: 'From question to streamed answer.' },
    { h: 'Isolation & security', prompt: 'How do you guarantee per-customer isolation? Prompt injection?' },
    { h: 'Quality & evaluation', prompt: 'How do you know it\'s good, and stays good?' },
    { h: 'Cost, latency & operations', prompt: 'Caching, model choice, monitoring, fallbacks.' },
  ],
  rubric: [
    { item: 'Incremental ingestion pipeline (change events / scheduled sync), chunking by structure, metadata (tenant, ACL, source, updated_at)', why: 'Fresh, filterable index.' },
    { item: 'Hybrid retrieval (BM25 + vectors) plus a reranker, top-k tuned', why: 'Better recall on product names and error codes.' },
    { item: 'Tenant/ACL filter applied INSIDE the retrieval query (or a separate index per tenant)', why: 'The model must never see other customers\' data.' },
    { item: 'Grounded prompt: answer only from sources, cite [n], say "don\'t know", escalation to a human', why: 'Hallucination control.' },
    { item: 'Prompt-injection defences: retrieved text treated as data, tools least-privileged, output checks', why: 'Docs and tickets can contain malicious instructions.' },
    { item: 'Offline eval set (golden Q&A with sources) run on every change: retrieval recall@k, faithfulness, citation accuracy', why: 'Regressions are silent otherwise.' },
    { item: 'Online feedback (thumbs, escalation rate, resolution) and sampled human review', why: 'Production quality.' },
    { item: 'Streaming responses (SSE), caching of embeddings and of frequent answers', why: 'Latency and cost.' },
    { item: 'Model routing (small model for classify/rewrite, larger for the answer), token budgets, rate limits per tenant', why: '₹2/conversation budget.' },
    { item: 'PII handling: redaction in logs, data retention, no training on customer data', why: 'Enterprise compliance.' },
    { item: 'Observability: traces of retrieval + prompt + output per request (LLMOps), cost per tenant', why: 'Debugging bad answers.' },
  ],
  reference: `<pre>Ingest: CMS/Jira/S3 change events → queue → parse (Textract for PDFs) → chunk by headings (~500 tokens, 15% overlap)
        → embed (batch) → pgvector/OpenSearch with {tenant_id, acl, source_url, updated_at} + BM25 field
Query:  auth → tenant_id → (cheap model) rewrite question + detect intent/escalation
        → hybrid search WHERE tenant_id IN (current, 'public') AND acl ⊆ user → rerank → top 6
        → prompt (system rules + sources [1..6] + history) → main model, stream via SSE
        → post-check: citations present & valid? PII? → answer | "I don't know — want a human?"
Eval:   300 golden questions per product area, CI gate on recall@5 ≥ 0.9 and faithfulness ≥ 0.95
Ops:    trace every request (retrieval ids, tokens, latency, cost); dashboards per tenant; fallback model on provider errors</pre>`,
  followups: [
    { q: 'Fine-tuning vs RAG here?', a: 'RAG: knowledge changes daily and needs citations and per-tenant isolation. Fine-tune only for style or format, rarely for facts.' },
    { q: 'How do you handle "summarise all my open tickets"?', a: 'That isn\'t top-k retrieval: route to a tool or structured query (an API filtered by tenant) and summarise the results, possibly map-reduce.' },
    { q: 'How do you detect hallucinations at runtime?', a: 'Check that every claim cites a retrieved source (an LLM-as-judge on a sample), validate the citations exist, and use the confidence/"don\'t know" path.' },
  ],
};
