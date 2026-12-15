export default {
  title: 'RAG pipelines',
  brain: `RAG (retrieval-augmented generation) is an <b>open-book exam</b>. Before answering, the model gets a few relevant pages from <b>your</b> library, and it must answer <b>from those pages</b> and cite them. Building it is librarian work. You cut books into sensible sections (chunking), index them (embeddings), find the best few pages for each question (retrieval and reranking), and hand them over with "answer only from these, and say if they're not enough" (grounded generation).`,
  resume: `A food-delivery support assistant over refund and partner policies, or a lender-rules assistant next to your loan pipeline, are natural stories. Expect "design a RAG system", "how do you chunk documents?", "how do you evaluate RAG?" and "why does my RAG bot give wrong answers?"`,
  scene: {
    nodes: [
      { id: 'src', icon: 's3', label: 'Policies (PDF, HTML)', pos: [-6.2, -2.2], mpos: [-1.9, -8.2] },
      { id: 'chunk', text: 'parse · chunk\n(~300–800 tokens, overlap)', tone: 'blue', w: 2.1, pos: [-2.8, -2.2], size: 0.95, mpos: [1.4, -6] },
      { id: 'kb', icon: 'bedrock', label: 'Embed → vector store (KB)', pos: [0.8, -2.2], mpos: [-1.6, -3.6] },
      { id: 'user', icon: 'r-user', label: 'User question', pos: [-6.2, 2.2], mpos: [1.9, -3] },
      { id: 'ret', text: 'retrieve top-20\nhybrid + filters', tone: 'purple', w: 1.8, pos: [-1.6, 2.2], size: 1, mpos: [0, -0.4] },
      { id: 'rr', text: 'rerank → top-5', tone: 'amber', w: 1.5, pos: [1.6, 2.2], size: 0.95, mpos: [0, 2] },
      { id: 'gen', icon: 'lambda', label: 'LLM: answer + citations', pos: [5, 0], mpos: [0, 4.6] },
    ],
    links: [['src', 'chunk'], ['chunk', 'kb'], ['user', 'ret'], ['kb', 'ret'], ['ret', 'rr'], ['rr', 'gen'], ['user', 'gen', { dashed: true, bend: 0.6 }]],
    scenarios: [
      {
        name: 'Ingest',
        steps: [
          { text: 'Documents land in S3 (or a CMS). A pipeline parses them — tables and headings matter — and splits them into <b>chunks</b> that follow structure (sections), with a little overlap.', flows: [{ from: 'src', to: 'chunk', kind: 'data', count: 3, gap: 0.2 }] },
          { text: 'Each chunk is embedded and stored with metadata: doc id, section title, version, tenant, effective date. Bedrock Knowledge Bases can run this managed.', flows: [{ from: 'chunk', to: 'kb', kind: 'data', count: 3, gap: 0.2 }] },
          { text: 'When a policy changes, only its chunks are re-ingested (sync on S3 events / schedule). Answers are fresh without retraining anything.', flows: [{ from: 'src', to: 'chunk', kind: 'event', label: 'policy updated' }] },
        ],
      },
      {
        name: 'Answer',
        steps: [
          { text: 'User asks: "Refund for a cancelled order paid by UPI — how long?" Optionally rewrite the query (resolve "it", add context from the chat).', flows: [{ from: 'user', to: 'ret', label: 'question' }] },
          { text: '<b>Retrieve</b> ~20 candidates with hybrid search and filters (region, product, current versions only).', flows: [{ from: 'kb', to: 'ret', kind: 'data' }] },
          { text: '<b>Rerank</b> with a cross-encoder / rerank model to keep the best 5 — big precision gain for small cost.', flows: [{ from: 'ret', to: 'rr', kind: 'data' }] },
          { text: '<b>Generate</b> with instructions: answer only from the sources, cite them, say "I don\'t know" if they don\'t cover it.', flows: [{ from: 'rr', to: 'gen', kind: 'data' }, { from: 'gen', to: 'user', kind: 'res', label: '5–7 days [Refund Policy §4.2]', bend: 0.6, at: 1 }] },
        ],
      },
      {
        name: 'Wrong answer',
        steps: [
          { text: 'The bot answers with last year\'s refund window. Is it a <b>retrieval</b> failure or a <b>generation</b> failure?', badges: { gen: '!wrong' }, focus: ['gen'] },
          { text: 'Check retrieval first: the right chunk wasn\'t in the top-5 because the old policy version was still indexed and ranked higher.', flows: [{ from: 'ret', to: 'rr', kind: 'fail', label: 'stale chunk' }] },
          { text: 'Fix: version metadata + filter to current, delete superseded chunks on update, and add this question to the <b>eval set</b> (retrieval recall + answer faithfulness).', flows: [{ from: 'chunk', to: 'kb', kind: 'res', label: 'replace old' }] },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['p', null, 'parse', 0, 0.8, { tone: 'blue' }], ['c', null, 'chunk', 1.8, 0.8, { tone: 'blue' }], ['e', null, 'embed', 3.6, 0.8, { tone: 'purple' }], ['s', null, 'store + metadata', 5.6, 0.8, { tone: 'green' }]], edges: [['p', 'c', 'data'], ['c', 'e', 'data'], ['e', 's', 'data']], seq: true },
    { nodes: [['q', null, 'query', 0, 0.8, { tone: 'grey' }], ['r', null, 'top-20', 2, 0.8, { tone: 'purple' }], ['rr', null, 'rerank top-5', 4, 0.8, { tone: 'amber' }]], edges: [['q', 'r', 'req'], ['r', 'rr', 'data']], seq: true },
    { nodes: [['c', null, 'sources [1][2][3]', 0, 0.8, { tone: 'green' }], ['a', null, 'answer with citations\nor "not in sources"', 3.4, 0.8, { tone: 'blue' }]], edges: [['c', 'a', 'res']] },
    { nodes: [['u', 's3', 'policy v3 uploaded', 0, 0.8], ['d', null, 'delete v2 chunks', 2.8, 0.8, { tone: 'red' }], ['i', null, 'index v3', 5.2, 0.8, { tone: 'green' }]], edges: [['u', 'd', 'event'], ['d', 'i', 'res']], seq: true },
    { nodes: [['a', 'r-user', 'question', 0, 0.8], ['ag', null, 'agent decides:\nsearch docs / SQL / API', 3, 0.8, { tone: 'purple' }]], edges: [['a', 'ag', 'req']] },
  ],
};
