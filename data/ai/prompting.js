export default {
  title: 'Prompting & structured output',
  brain: `Prompting is <b>briefing a brilliant new contractor</b> who knows nothing about your company. Tell them who they are and what "good" looks like (the system prompt). Show <b>two or three solved examples</b>, not a page of rules. Give them the material in <b>clearly labelled folders</b> (delimiters). Hand them a <b>form to fill in</b> instead of asking for an essay (a JSON schema). Then <b>check the form</b> before it goes into your systems.`,
  resume: `Your loan pipeline extracted fields like borrower name, amounts, dates and PAN references from documents into JSON validated by schema. That's prompting plus structured output. Expect "how do you get reliable JSON from an LLM?", "few-shot vs zero-shot?" and "how do you version prompts?"`,
  scene: {
    nodes: [
      { id: 'sys', text: 'System prompt\nrole · rules · "say null if absent"', tone: 'purple', w: 2.4, pos: [-5, -2.2], size: 1, mpos: [-1.2, -7.6] },
      { id: 'ex', text: 'Few-shot examples\n2–3 solved docs', tone: 'blue', w: 1.9, pos: [-5, 0.4], size: 0.95, mpos: [1.6, -5.4] },
      { id: 'doc', text: '<document>…OCR text…</document>', tone: 'grey', w: 2.4, pos: [-5, 2.8], size: 0.95, mpos: [-1, -3.2] },
      { id: 'llm', icon: 'bedrock', label: 'LLM + response schema', pos: [-0.8, 0.2], mpos: [0, -0.6] },
      { id: 'json', text: '{ borrower, amount,\n  date, confidence }', tone: 'green', w: 1.9, pos: [2.8, 0.2], size: 1, mpos: [0, 2] },
      { id: 'val', text: 'zod validate\n+ business rules', tone: 'amber', w: 1.7, pos: [5.6, -1.8], size: 0.95, mpos: [-1.8, 4.6] },
      { id: 'db', icon: 'r-postgres', label: 'Loan record', pos: [5.6, 2.2], mpos: [1.8, 4.6] },
    ],
    links: [['sys', 'llm'], ['ex', 'llm'], ['doc', 'llm'], ['llm', 'json'], ['json', 'val'], ['val', 'db']],
    scenarios: [
      {
        name: 'Reliable extraction',
        steps: [
          { text: 'The <b>system prompt</b> defines the task and rules: extract these fields, never guess, return null when a field is absent.', flows: [{ from: 'sys', to: 'llm', kind: 'data' }] },
          { text: '<b>Few-shot examples</b> show tricky cases (two borrowers, amounts in words). The document goes inside clear delimiters so it\'s data, not instructions.', flows: [{ from: 'ex', to: 'llm', kind: 'data' }, { from: 'doc', to: 'llm', kind: 'data', at: 0.4 }] },
          { text: 'With <b>structured outputs</b> (JSON schema / tool schema), the model\'s output is constrained to valid JSON of that shape.', flows: [{ from: 'llm', to: 'json', kind: 'res' }] },
          { text: 'Code still <b>validates</b>: schema (zod) plus rules (amount &gt; 0, date not in the future). Valid → saved. Invalid → retry with the error or human review.', flows: [{ from: 'json', to: 'val', kind: 'data' }, { from: 'val', to: 'db', kind: 'data', at: 0.9 }] },
        ],
      },
      {
        name: 'Prompt change regression',
        steps: [
          { text: 'Someone "improves" the prompt wording in production. Accuracy on a field drops from 96% to 88% — nobody notices for a week.', flows: [{ from: 'sys', to: 'llm', kind: 'fail', label: 'edited live' }], badges: { llm: '!silent regression' } },
          { text: 'Treat prompts as code: version them, run the <b>eval set</b> on every change, and roll out behind a flag with metrics.', flows: [{ from: 'json', to: 'val', kind: 'res', label: 'eval gate' }] },
        ],
      },
    ],
  },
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
  viz: [
    { nodes: [['r', null, 'role & goal', 0, 0, { tone: 'purple' }], ['c', null, 'constraints', 1.9, 0, { tone: 'blue' }], ['e', null, 'examples', 3.8, 0, { tone: 'amber' }], ['i', null, '<input>', 1.9, 1.5, { tone: 'grey' }]] },
    { nodes: [['m', 'bedrock', 'model', 0, 0.8], ['s', null, 'schema-valid JSON', 2.8, 0.8, { tone: 'green' }], ['z', null, 'zod + rules', 5.4, 0.8, { tone: 'amber' }]], edges: [['m', 's', 'res'], ['s', 'z', 'data']] },
    { nodes: [['a', null, 'classify', 0, 0.8, { tone: 'blue' }], ['b', null, 'extract', 2.2, 0.8, { tone: 'purple' }], ['c', null, 'verify', 4.4, 0.8, { tone: 'green' }]], edges: [['a', 'b', 'res'], ['b', 'c', 'res']], seq: true },
    { nodes: [['q', null, 'field not present', 0, 0.8, { tone: 'grey' }], ['n', null, 'null ✓ (not a guess)', 3.2, 0.8, { tone: 'green' }]], edges: [['q', 'n', 'res']] },
    { nodes: [['p', null, 'prompt v12', 0, 0.8, { tone: 'purple' }], ['e', null, 'eval set', 2.6, 0.8, { tone: 'amber' }], ['d', null, 'deploy if ≥ baseline', 5.2, 0.8, { tone: 'green' }]], edges: [['p', 'e', 'req'], ['e', 'd', 'res']], seq: true },
  ],
};
