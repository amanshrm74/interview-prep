export default {
  title: 'Prompting & structured output',
  brain: `Prompting is <b>briefing a brilliant new contractor</b> who knows nothing about your company. Tell them who they are and what "good" looks like (the system prompt). Show <b>two or three solved examples</b>, not a page of rules. Give them the material in <b>clearly labelled folders</b> (delimiters). Hand them a <b>form to fill in</b> instead of asking for an essay (a JSON schema). Then <b>check the form</b> before it goes into your systems.`,
  limits: [
    ['Structured outputs', 'JSON-schema-constrained output supported by major APIs (OpenAI, Bedrock Converse tool schemas, others)'],
    ['Few-shot', '2–5 representative examples beat long rule lists'],
    ['Delimiters', 'XML-style tags or fences separate instructions from data'],
    ['Temperature', '0–0.3 for extraction/classification'],
    ['Prompt caching', 'Stable prefixes (system + examples) first → cheaper, faster repeated calls'],
  ],
  concepts: [
    { h: 'Anatomy of a good prompt', html: '<ol><li>Role and goal</li><li>Context the model can\'t know</li><li>Clear constraints and output format</li><li>Examples, including edge cases</li><li>The input, delimited</li></ol>' },
    { h: 'Structured output', html: '<p>Constrain the output to a schema so it always parses; still validate semantics in code. Include a confidence or evidence field to drive routing.</p>' },
    { h: 'Decompose tasks', html: '<p>Several focused calls (classify → extract → verify) are more reliable and debuggable than one giant prompt; run independent steps in parallel.</p>' },
    { h: 'Let it say "unknown"', html: '<p>Explicitly allow null/unknown answers and penalise guessing in instructions and examples.</p>' },
    { h: 'Prompts are code', html: '<p>Store in the repo, version, review, test against eval sets, roll out gradually, log prompt version with every call.</p>' },
  ],
  use: [
    'Schema-constrained output for anything a program consumes',
    'Few-shot examples for formatting and edge cases',
    'Chained, focused prompts for complex tasks',
  ],
  avoid: [
    'Parsing free-form prose with regex',
    'Editing production prompts without evals',
    'Mixing untrusted text with instructions without delimiters',
  ],
  failures: [
    { w: 'JSON parse errors', why: 'Free-form output.', fix: 'Structured outputs + schema validation + retry.' },
    { w: 'Model invents missing fields', why: 'No permission to say null.', fix: 'Explicit unknown option and examples.' },
    { w: 'Quality drops after "small" change', why: 'No regression testing.', fix: 'Eval gate on prompt changes.' },
    { w: 'Document text changes the task', why: 'Instructions and data mixed.', fix: 'Delimiters; treat input as data (see guardrails).' },
  ],
  qa: [
    { q: 'How do you get reliable JSON from an LLM?', a: '<p>Use the API\'s structured-output / tool schema so output is constrained to the schema, keep temperature low, give examples, then validate with a schema library and business rules in code; on failure retry with the validation error or route to review.</p>' },
    { q: 'Zero-shot vs few-shot prompting?', a: '<p>Zero-shot gives only instructions; few-shot adds solved examples. Few-shot greatly improves format adherence and edge-case handling for extraction and classification; keep examples representative and short to control tokens.</p>' },
    { q: 'How do you manage prompts in production?', a: '<p>As versioned code: in the repo, reviewed, tested against an eval set in CI, deployed behind flags, with prompt version logged on each request so quality metrics can be compared across versions.</p>' },
  ],
  pitch: `I write prompts like a brief for a smart contractor: role and goal, constraints, two or three examples that cover the tricky cases, and the input clearly delimited as data. Anything a program consumes uses schema-constrained structured output, which I still validate with zod and business rules, with a confidence or evidence field to route uncertain cases to humans. That's how the loan pipeline produced trustworthy JSON. Prompts are versioned like code and gated by an eval set, because a "small wording change" can silently drop accuracy.`,
  related: ['llm', 'apis', 'evals', 'docs'],
  connects: [
    { s: 'llm', dir: 'in', how: 'Context is all the model knows', why: 'Prompts fill it deliberately.' },
    { s: 'node/tsruntime', dir: 'out', how: 'zod validates model output', why: 'LLM output is untrusted input.' },
    { s: 'evals', dir: 'out', how: 'Every prompt change runs the eval set', why: 'Catch regressions.' },
    { s: 'guardrails', dir: 'out', how: 'Delimit untrusted content', why: 'Reduce injection risk.' },
    { s: 'docs', dir: 'out', how: 'Extraction prompts per document type', why: 'Core of document AI.' },
    { s: 'llmops', dir: 'out', how: 'Prompt caching of stable prefixes', why: 'Lower cost and latency.' },
  ],
};
