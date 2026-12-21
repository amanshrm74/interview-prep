export default {
  title: 'RAG pipelines',
  brain: `RAG (retrieval-augmented generation) is an <b>open-book exam</b>. Before answering, the model gets a few relevant pages from <b>your</b> library, and it must answer <b>from those pages</b> and cite them. Building it is librarian work. You cut books into sensible sections (chunking), index them (embeddings), find the best few pages for each question (retrieval and reranking), and hand them over with "answer only from these, and say if they're not enough" (grounded generation).`,
  limits: [
    ['Chunk size', 'Common start ~300–800 tokens with 10–20% overlap; structure-aware splitting beats fixed size'],
    ['Retrieve then rerank', 'Retrieve 20–50 candidates, rerank to 3–8'],
    ['Managed', 'Bedrock Knowledge Bases (ingest, chunk, embed, retrieve, generate; S3 Vectors/OpenSearch/Aurora as stores)'],
    ['Evaluation', 'Retrieval: recall@k, MRR. Generation: faithfulness/groundedness, answer relevance, citation accuracy'],
    ['Permissions', 'Filter by the user\'s access at query time — never rely on the prompt to hide data'],
  ],
  concepts: [
    { h: 'Ingestion quality', html: '<p>Most RAG quality is decided at ingestion: clean parsing (tables, headers), structure-aware chunks, good metadata, deduplication, versioning.</p>' },
    { h: 'Retrieval', html: '<p>Hybrid search, metadata filters, query rewriting, multi-query for complex questions, then reranking. Measure recall: was the right chunk retrieved?</p>' },
    { h: 'Grounded generation', html: '<p>Instructions to use only provided sources, cite chunk ids, and abstain when unsupported. Keep context focused — irrelevant chunks hurt.</p>' },
    { h: 'Freshness & deletion', html: '<p>Sync pipelines triggered by source changes; remove superseded or deleted documents (GDPR) from the index too.</p>' },
    { h: 'Beyond basic RAG', html: '<p>Agentic RAG (the model decides when/what to search), structured data via SQL tools, graph-based retrieval for relationships — add complexity only when evals show the need.</p>' },
  ],
  use: [
    'Q&A over private, changing documents',
    'Support assistants, internal knowledge search, policy lookup',
    'Grounding any generation that must be factual and citable',
  ],
  avoid: [
    'Indexing volatile operational data (use tools/APIs)',
    'Stuffing dozens of chunks into context',
    'Shipping without retrieval and faithfulness evals',
  ],
  failures: [
    { w: 'Confident outdated answers', why: 'Old versions still indexed.', fix: 'Versioning, delete superseded chunks, date filters.' },
    { w: 'Right doc exists, wrong answer', why: 'Poor chunking splits the key sentence from its context.', fix: 'Structure-aware chunks, overlap, parent-document retrieval.' },
    { w: 'User sees another tenant\'s data', why: 'No permission filter.', fix: 'Server-side metadata filters per user.' },
    { w: 'Hallucinated citations', why: 'Model invents sources.', fix: 'Cite chunk ids; verify citations in code.' },
  ],
  qa: [
    { q: 'Design a RAG system for company policies.', a: '<p>Ingestion: sources in S3, parse with structure, chunk by section with overlap, embed, store with metadata (version, region, permissions) — Bedrock Knowledge Bases or custom. Query: rewrite, hybrid retrieve with filters, rerank, generate with grounded instructions and citations, abstain when unsupported. Ops: sync on change, evals for retrieval recall and faithfulness, feedback loop, monitoring cost/latency.</p>' },
    { q: 'How do you debug a RAG system giving wrong answers?', a: '<p>Split retrieval from generation: log retrieved chunks per question. If the right chunk wasn\'t retrieved, fix parsing, chunking, metadata, hybrid search or reranking. If it was retrieved but the answer is wrong, fix the prompt, context size or model. Add the case to the eval set.</p>' },
    { q: 'How do you choose chunk size?', a: '<p>Start with structure-aware chunks of a few hundred tokens with small overlap, then tune with evals: too small loses context, too large dilutes relevance and wastes tokens. Parent-child retrieval (search small, return the larger section) often works well.</p>' },
  ],
  pitch: `I build RAG as two pipelines. Ingestion parses documents with their structure, chunks by section with some overlap, embeds them and stores rich metadata like version, region and permissions, and re-syncs when sources change. At query time I rewrite the question, run hybrid retrieval with permission filters, rerank to a handful of chunks, and generate an answer that cites its sources or abstains. Bedrock Knowledge Bases can manage much of this. When answers are wrong, I check retrieval separately from generation, and every failure becomes an eval case.`,
  related: ['embeddings', 'docs', 'evals', 'guardrails'],
  connects: [
    { s: 'embeddings', dir: 'in', how: 'Vector + hybrid retrieval', why: 'Finding the right context.' },
    { s: 'aws/bedrock', dir: 'in', how: 'Knowledge Bases, rerank models', why: 'Managed RAG pipeline.' },
    { s: 'aws/s3', dir: 'in', how: 'Source documents & sync triggers', why: 'Ingestion starts at the bucket.' },
    { s: 'evals', dir: 'out', how: 'Recall@k, faithfulness', why: 'Measure both halves.' },
    { s: 'guardrails', dir: 'out', how: 'Retrieved text is untrusted', why: 'Indirect prompt injection.' },
    { s: 'reliability/outbox', dir: 'in', how: 'CDC keeps the index in sync', why: 'Index is a derived view.' },
  ],
};
