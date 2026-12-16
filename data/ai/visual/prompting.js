// Prompting & structured output: the parts of a good prompt, and validated JSON out.
export default {
  card: {
    emoji: '📋',
    hook: 'Briefing a brilliant contractor who knows nothing about your company: who they are, what good looks like, two solved examples, the materials clearly marked, the exact output form.',
    facts: [
      'Structure: <b>system</b> (role, rules) → <b>examples</b> (few-shot, tricky cases) → <b>input in delimiters</b> → <b>output format</b>.',
      'Use <b>structured outputs / JSON schema</b> (or tool calls) and still validate with zod + business rules.',
      'Prompts are code: version them, and gate changes with an <b>eval set</b>.',
    ],
    trap: 'Editing a production prompt by hand "to fix one case" without re-running evals. Another field silently regresses.',
  },
  scenarios: [
    {
      name: 'Reliable extraction',
      engine: 'pipe',
      cfg: { stages: [{ id: 'sys', label: 'system prompt', sub: 'role · rules · "null if absent"', tone: 'purple' }, { id: 'ex', label: 'few-shot examples', sub: '2–3 tricky cases', tone: 'pink' }, { id: 'doc', label: '<document> … </document>', sub: 'input as data, delimited', tone: 'grey' }, { id: 'llm', label: 'model', sub: 'response_format: json_schema', tone: 'blue' }, { id: 'val', label: 'zod + business rules', sub: 'sum(items) = total · dates valid', tone: 'green' }] },
      code: `const res = await client.responses.create({
  model, temperature: 0,
  input: [{ role: 'system', content: SYSTEM }, ...FEW_SHOT, { role: 'user', content: \`<document>\${text}</document>\` }],
  text: { format: { type: 'json_schema', name: 'invoice', schema: InvoiceJsonSchema, strict: true } },
});
const inv = InvoiceSchema.parse(JSON.parse(res.output_text));       // validate again
if (sum(inv.items) !== inv.total) return toHumanReview(inv);`,
      steps: [
        { text: 'The <b>system prompt</b> sets the role and rules, including "return null if a field is absent".', line: 3, token: 'sys', status: { sys: 'ok' } },
        { text: 'A few <b>examples</b> show the tricky cases (two GSTINs, a credit note) better than a page of rules.', token: 'ex', status: { sys: 'ok', ex: 'ok' } },
        { text: 'The document goes in <b>delimiters</b>, so it\'s treated as data, not instructions.', token: 'doc', status: { sys: 'ok', ex: 'ok', doc: 'ok' } },
        { text: 'The model returns <b>schema-valid JSON</b>, which zod and business rules validate before anything is saved.', line: '4-7', token: 'val', status: { sys: 'ok', ex: 'ok', doc: 'ok', llm: 'ok', val: 'done' }, flow: ['llm>val'] },
      ],
    },
    {
      name: 'Prompt change regression',
      engine: 'table',
      cfg: { tables: [{ id: 'e', name: 'eval set: 300 labelled invoices', cols: ['field', 'prompt v7', 'prompt v8', 'Δ'], tone: 'purple' }] },
      steps: [
        { text: 'Someone edits the production prompt to fix one vendor\'s invoice format.', rows: { e: [] } },
        { text: 'The eval run shows the fix worked for totals, but <b>invoice date accuracy dropped</b>: a silent regression.', rows: { e: [{ c: ['total', '96.0%', '97.3%', '+1.3'], id: 't', tone: 'green' }, { c: ['gstin', '98.7%', '98.7%', '0'], id: 'g' }, { c: ['invoice_date', '95.3%', '89.0%', '−6.3'], id: 'd', tone: 'red', tag: '!regression' }] } },
        { text: 'The CI gate blocks the change. Prompts get versioned, reviewed and evaluated like code.', ttag: { e: '!blocked: below threshold' }, note: '+No prompt change ships without an eval run.' },
      ],
    },
  ],
};
