// RAG as a pipeline: ingest once, then retrieve → rerank → answer with citations.
export default {
  engine: 'pipe',
  card: {
    emoji: '📖',
    hook: 'An open-book exam: before answering, the model gets a few relevant pages from your library and must answer from them, with citations.',
    facts: [
      '<b>Ingest</b>: parse → chunk (by headings, ~300–800 tokens, small overlap) → embed → store with metadata; re-ingest only changed docs.',
      '<b>Query</b>: (rewrite) → hybrid retrieve top ~20 → <b>rerank</b> to ~5 → prompt "answer only from these, cite them, say if unknown".',
      'Evaluate retrieval (recall@k) and answers (faithfulness, correctness) separately.',
    ],
    trap: 'Most "bad answers" are retrieval failures: wrong chunk size, stale index, no metadata filter, missing hybrid search.',
  },
  scenarios: [
    {
      name: 'Ingest',
      cfg: { stages: [{ id: 's3', label: 'S3 docs', sub: 'policies · FAQs (PDF, HTML)', tone: 'grey' }, { id: 'parse', label: 'parse', sub: 'text + tables + headings', tone: 'blue' }, { id: 'chunk', label: 'chunk', sub: 'by section, ~500 tokens', tone: 'purple' }, { id: 'emb', label: 'embed', sub: 'same model as queries', tone: 'pink' }, { id: 'kb', label: 'vector store', sub: '+ metadata: doc, section, date', tone: 'green' }] },
      steps: [
        { text: 'Policy documents land in S3. Parsing keeps <b>headings and tables</b>, not just raw text.', token: 'parse', status: { s3: 'ok', parse: 'busy' }, flow: ['s3>parse'] },
        { text: 'Chunk <b>by section</b> so each chunk is one coherent idea, with a little overlap.', token: 'chunk', status: { s3: 'ok', parse: 'ok', chunk: 'busy' }, flow: ['parse>chunk'], labels: { chunk: '"Refunds › UPI" · 420 tokens' } },
        { text: 'Embed and store with <b>metadata</b> (document, section, effective date, tenant). Only changed documents are re-ingested.', token: 'kb', status: { s3: 'ok', parse: 'ok', chunk: 'ok', emb: 'ok', kb: 'done' }, flow: ['chunk>emb', 'emb>kb'] },
      ],
    },
    {
      name: 'Answer',
      cfg: { stages: [{ id: 'q', label: 'question', sub: '"UPI refund, how long?"', tone: 'grey' }, { id: 'ret', label: 'hybrid retrieve', sub: 'top 20', tone: 'blue' }, { id: 'rr', label: 'rerank', sub: 'keep 5', tone: 'purple' }, { id: 'llm', label: 'LLM', sub: 'answer only from context', tone: 'pink' }, { id: 'ans', label: 'answer + citations', sub: '[Refund policy §3.2]', tone: 'green' }] },
      steps: [
        { text: 'A user asks about refunds for a UPI payment. Hybrid search pulls <b>20 candidates</b>.', token: 'ret', status: { q: 'ok', ret: 'busy' }, flow: ['q>ret'], labels: { ret: '20 chunks' } },
        { text: 'A <b>reranker</b> scores each candidate against the question and keeps the best 5. This is the biggest quality lever.', token: 'rr', status: { q: 'ok', ret: 'ok', rr: 'busy' }, flow: ['ret>rr'], labels: { ret: '20 chunks', rr: '5 chunks' } },
        { text: 'The model answers <b>only from those chunks</b> and cites them; if they don\'t contain the answer, it says so.', token: 'ans', status: { q: 'ok', ret: 'ok', rr: 'ok', llm: 'ok', ans: 'done' }, flow: ['rr>llm', 'llm>ans'], labels: { ret: '20 chunks', rr: '5 chunks', ans: '"5 business days" [§3.2]' } },
      ],
    },
    {
      name: 'Wrong answer',
      engine: 'table',
      cfg: { tables: [{ id: 'r', name: 'retrieved chunks for "UPI refund time"', cols: ['rank', 'chunk', 'effective'], tone: 'blue' }] },
      steps: [
        { text: 'The bot says "7 days". Check retrieval first: last year\'s policy ranked <b>first</b>.', rows: { r: [{ c: ['1', 'Refunds › UPI: 7 days', '2025-04'], id: 'a', tone: 'red', tag: '!stale' }, { c: ['2', 'Refunds › UPI: 5 business days', '2026-06'], id: 'b' }] } },
        { text: 'Fix the pipeline, not the prompt: remove superseded docs on re-ingest and <b>filter or boost by effective date</b>.', rows: { r: [{ c: ['1', 'Refunds › UPI: 5 business days', '2026-06'], id: 'b', tone: 'green' }, { c: ['–', '(2025 policy removed on re-ingest)', '—'], id: 'x', tone: 'grey' }] }, note: '+Debug RAG from the bottom: retrieval, then the prompt, then the model.' },
      ],
    },
  ],
};
