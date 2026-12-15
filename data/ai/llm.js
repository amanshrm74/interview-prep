export default {
  title: 'How LLMs work (for engineers)',
  brain: `An LLM is a <b>very well-read autocomplete</b>. It reads your text as <b>tokens</b> (word pieces) and predicts the next token, then the next, one at a time, each choice depending on everything before it. Everything it can "see" right now must fit on one <b>desk</b>, the <b>context window</b>. That desk holds your instructions, the conversation, any documents you paste and the answer it's writing. It has <b>no memory</b> between calls and no live knowledge beyond its training, unless you put it on the desk. <b>Temperature</b> is how adventurous it is when choosing between likely next words.`,
  resume: `In your AI loan-document pipeline and agentic workflows (OpenAI API), you made exactly these trade-offs: what fits in context, token cost per document, deterministic extraction vs creative text. Interviewers ask "explain how an LLM generates text", "why does it hallucinate?" and "what's a context window and why does it matter?"`,
  scene: {
    nodes: [
      { id: 'in', icon: 'r-document', label: 'Prompt + document', pos: [-6.2, 0], mpos: [0, -8.8] },
      { id: 'tok', text: 'Tokenizer\n"Loan amount" → [8526, 3392]', tone: 'blue', w: 2.2, pos: [-2.8, 0], size: 1, mpos: [0, -5.2] },
      { id: 'ctx', text: 'Context window\nsystem · history · docs · output', tone: 'purple', w: 2.4, pos: [0.6, -2], size: 1.05, mpos: [-1.2, -2.4] },
      { id: 'model', icon: 'bedrock', label: 'Model: predict next token', pos: [0.6, 2], mpos: [1.8, 0.2] },
      { id: 'samp', text: 'Sampling\ntemperature · top-p', tone: 'amber', w: 1.7, pos: [4, 2], size: 0.95, mpos: [-1.6, 2.6] },
      { id: 'out', text: '"…₹4,50,000" ✓\n"…₹4,05,000" ✗', tone: 'green', w: 1.8, pos: [4.6, -2], size: 0.95, mpos: [1.4, 5] },
    ],
    links: [['in', 'tok'], ['tok', 'ctx'], ['ctx', 'model'], ['model', 'samp'], ['samp', 'out'], ['out', 'ctx', { dashed: true }]],
    scenarios: [
      {
        name: 'Generate',
        steps: [
          { text: 'The prompt is split into <b>tokens</b> — roughly ¾ of an English word each; numbers and other scripts often take more tokens. You pay per token, in and out.', flows: [{ from: 'in', to: 'tok', kind: 'data' }] },
          { text: 'All tokens go into the <b>context window</b> along with the system prompt and history. The model attends to all of them at once.', flows: [{ from: 'tok', to: 'ctx', kind: 'data', count: 3, gap: 0.2 }] },
          { text: 'The model outputs a probability for every possible next token. Sampling picks one (temperature 0 ≈ most likely; higher = more varied).', flows: [{ from: 'ctx', to: 'model', kind: 'data' }, { from: 'model', to: 'samp', kind: 'res', at: 0.9 }] },
          { text: 'The chosen token is appended and the loop repeats — that\'s why output <b>streams</b> word by word, and why long outputs take longer and cost more.', flows: [{ from: 'samp', to: 'out', kind: 'res' }, { from: 'out', to: 'ctx', kind: 'data', label: 'append', bend: -0.6, count: 3, gap: 0.4, at: 0.6 }] },
        ],
      },
      {
        name: 'Hallucination',
        steps: [
          { text: 'Asked for the loan amount, but the scanned page is blurry and the number isn\'t clearly in context.', flows: [{ from: 'in', to: 'tok', kind: 'fail', label: 'missing value' }] },
          { text: 'The model still produces the most <b>plausible-looking</b> continuation — a confident, wrong number. It predicts text; it doesn\'t look things up.', flows: [{ from: 'model', to: 'samp', kind: 'fail' }, { from: 'samp', to: 'out', kind: 'fail', at: 0.8 }], badges: { out: '!plausible but wrong' } },
          { text: 'Mitigations: put the source in context (RAG/OCR), allow "not found" explicitly, require citations or evidence spans, validate against rules, and route low confidence to humans.', focus: ['ctx'] },
        ],
      },
    ],
  },
  limits: [
    ['Tokens', '~4 characters / ~0.75 English words per token; billed separately for input and output'],
    ['Context window', 'Hundreds of thousands of tokens on modern models — but cost, latency and "lost in the middle" grow with size'],
    ['Statelessness', 'Each API call is independent; "memory" = what you resend (or provider-stored conversation state)'],
    ['Knowledge cutoff', 'Training data ends at a date; fresh/private facts must be supplied'],
    ['Sampling', 'temperature / top-p; reasoning models may fix or ignore some sampling params'],
  ],
  concepts: [
    { h: 'Next-token prediction', html: '<p>A transformer computes attention over all context tokens and outputs a distribution for the next token. Repeat until a stop condition. Everything — answers, JSON, tool calls — is generated this way.</p>' },
    { h: 'Context engineering', html: '<p>The model only knows what\'s in context. Choose what to include (instructions, examples, retrieved docs, tool results) and in what order; more isn\'t always better.</p>' },
    { h: 'Reasoning models', html: '<p>Some models generate internal reasoning tokens before answering — better on multi-step problems, but slower and more tokens billed. Use them where it pays off.</p>' },
    { h: 'Why hallucinations happen', html: '<p>The objective is plausible text, not truth. Missing or ambiguous context → fluent guesses. Grounding, validation and "I don\'t know" options reduce it.</p>' },
    { h: 'Determinism', html: '<p>Even at temperature 0 outputs can vary slightly between calls or model versions. Design pipelines to validate, not to assume identical output.</p>' },
  ],
  use: [
    'Extraction, classification, summarisation, drafting, transformation',
    'Natural-language interfaces over your data and tools',
    'Low temperature for extraction; higher for creative text',
  ],
  avoid: [
    'Using the model as a database of facts',
    'Exact arithmetic or strict rules the code can do better',
    'Stuffing the whole context "just in case"',
  ],
  failures: [
    { w: 'Confident wrong values', why: 'Hallucination from missing context.', fix: 'Ground, allow null, validate, human review.' },
    { w: 'Truncated answers', why: 'Output token limit reached.', fix: 'Raise max output, chunk the task.' },
    { w: 'Ignored instructions in long prompts', why: 'Lost in the middle; conflicting text.', fix: 'Shorter context, instructions at start/end, structure.' },
    { w: 'Bills spike', why: 'Huge inputs or verbose outputs.', fix: 'Trim context, cap output, cache prompts.' },
  ],
  qa: [
    { q: 'How does an LLM generate text?', a: '<p>Input text is tokenised; a transformer processes all tokens in the context window and produces a probability distribution over the next token; a sampling strategy picks one; it\'s appended and the process repeats until a stop token or limit. That\'s why responses stream and cost scales with tokens.</p>' },
    { q: 'What is a context window?', a: '<p>The maximum number of tokens the model can consider in one call — system prompt, history, documents and its own output together. It bounds what the model can "see"; larger contexts cost more and can dilute attention.</p>' },
    { q: 'Why do LLMs hallucinate and how do you reduce it?', a: '<p>They optimise for plausible continuations, not truth, so missing or ambiguous information produces fluent guesses. Reduce it by grounding (RAG, tools), asking for citations, allowing "unknown", using structured outputs validated by code, lower temperature, evals, and human review for high-stakes outputs.</p>' },
  ],
  pitch: `I treat an LLM as a stateless next-token predictor with a bounded context window. Everything it needs, from instructions and examples to retrieved documents and tool results, has to be in context, and I pay for every token in and out. It optimises for plausible text, not truth, so in my loan-document pipeline I grounded it in the OCR text, allowed explicit "not found" answers, validated outputs with code, and routed low-confidence cases to humans. Low temperature for extraction, and reasoning models only where multi-step thinking pays for its latency.`,
  related: ['prompting', 'apis', 'rag', 'llmops'],
  connects: [
    { s: 'prompting', dir: 'out', how: 'What you put in context', why: 'Shapes every output.' },
    { s: 'rag', dir: 'in', how: 'Retrieved facts into context', why: 'Grounding against hallucination.' },
    { s: 'llmops', dir: 'out', how: 'Tokens = cost and latency', why: 'Budget every call.' },
    { s: 'aws/bedrock', dir: 'in', how: 'Managed access to many models', why: 'Same mechanics behind every model.' },
    { s: 'evals', dir: 'out', how: 'Measure non-deterministic outputs', why: 'Can\'t assert exact strings.' },
  ],
  viz: [
    { nodes: [['c', null, 'context tokens', 0, 0.8, { tone: 'purple' }], ['m', 'bedrock', 'model', 2.6, 0.8], ['n', null, 'next token', 5.2, 0.8, { tone: 'green' }]], edges: [['c', 'm', 'data'], ['m', 'n', 'res'], ['n', 'c', 'data', 'append', { curve: 0.4 }]] },
    { nodes: [['s', null, 'system', 0, 0, { tone: 'purple' }], ['h', null, 'history', 1.8, 0, { tone: 'blue' }], ['d', null, 'docs', 3.6, 0, { tone: 'amber' }], ['o', null, 'output', 5.4, 0, { tone: 'green' }]], notes: [[2.7, 1.2, 'all must fit in one window']] },
    { nodes: [['q', null, 'hard problem', 0, 0.8, { tone: 'amber' }], ['r', null, 'reasoning tokens\n(hidden, billed)', 2.8, 0.8, { tone: 'purple' }], ['a', null, 'answer', 5.4, 0.8, { tone: 'green' }]], edges: [['q', 'r', 'res'], ['r', 'a', 'res']], seq: true },
    { nodes: [['m', null, 'missing fact', 0, 0.8, { tone: 'red' }], ['g', null, 'fluent guess', 3, 0.8, { tone: 'red' }]], edges: [['m', 'g', 'fail']] },
    { nodes: [['t0', null, 'temp 0: extraction', 0, 0.8, { tone: 'blue' }], ['t1', null, 'temp 0.8: copywriting', 3.4, 0.8, { tone: 'pink' }]] },
  ],
};
