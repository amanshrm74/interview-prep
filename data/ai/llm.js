export default {
  title: 'How LLMs work (for engineers)',
  brain: `An LLM is a <b>very well-read autocomplete</b>. It reads your text as <b>tokens</b> (word pieces) and predicts the next token, then the next, one at a time, each choice depending on everything before it. Everything it can "see" right now must fit on one <b>desk</b>, the <b>context window</b>. That desk holds your instructions, the conversation, any documents you paste and the answer it's writing. It has <b>no memory</b> between calls and no live knowledge beyond its training, unless you put it on the desk. <b>Temperature</b> is how adventurous it is when choosing between likely next words.`,
  resume: `In your AI loan-document pipeline and agentic workflows (OpenAI API), you made exactly these trade-offs: what fits in context, token cost per document, deterministic extraction vs creative text. Interviewers ask "explain how an LLM generates text", "why does it hallucinate?" and "what's a context window and why does it matter?"`,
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
};
