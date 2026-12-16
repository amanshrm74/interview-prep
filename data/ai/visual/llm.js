// How an LLM generates: tokens in, a probability for every next token, sample one, repeat.
export default {
  engine: 'table',
  card: {
    emoji: '⌨️',
    hook: 'A very well-read autocomplete: it predicts the next token, appends it, and repeats. It can only "see" what fits in the context window right now.',
    facts: [
      '<b>Tokens</b> ≈ ¾ of a word in English (more for Hindi or code). Cost, latency and limits are all in tokens: input + output.',
      '<b>Context window</b> = everything the model sees for this call (system prompt, history, documents, your question). No memory between calls unless you send it.',
      '<b>Sampling</b>: temperature / top-p control randomness. Low temperature for extraction, higher for ideas.',
    ],
    trap: 'Hallucination: if the fact isn\'t in the context, the model still produces the most plausible-sounding tokens. Ground it, and allow "unknown".',
  },
  scenarios: [
    {
      name: 'Generate',
      cfg: { tables: [{ id: 'ctx', name: 'context window (tokens the model sees)', cols: ['#', 'token'], tone: 'blue' }, { id: 'next', name: 'next-token probabilities', cols: ['token', 'p'], tone: 'purple' }] },
      init: { rows: { ctx: [['1', 'The'], ['2', ' loan'], ['3', ' amount'], ['4', ' is'], ['5', ' ₹']].map((c) => ({ c, id: c[0] })) } },
      steps: [
        { text: 'The prompt is split into <b>tokens</b> (word pieces) and placed in the context window.', on: ['ctx'] },
        { text: 'The model outputs a <b>probability for every possible next token</b>, given everything before it.', rows: { next: [{ c: ['4', '0.62'], id: 'a', hl: true }, { c: ['5', '0.21'], id: 'b' }, { c: ['2', '0.09'], id: 'c' }, { c: ['…', '…'], id: 'd' }] }, on: ['next'] },
        { text: '<b>Sampling</b> picks one (here "4"); it\'s appended to the context, and the loop runs again. That\'s why answers stream token by token.', '+rows': { ctx: [{ c: ['6', '4'], id: '6', tone: 'green', tag: '+sampled' }] }, rows: { next: [{ c: [',', '0.71'], id: 'e', hl: true }, { c: ['0', '0.12'], id: 'f' }, { c: ['…', '…'], id: 'g' }] } },
        { text: 'Temperature 0 ≈ always take the top token (repeatable); higher temperature spreads choices. Generation stops at a stop token or <code>max_tokens</code>.', note: '^Output tokens are slower and pricier than input tokens: they are generated one by one.' },
      ],
    },
    {
      name: 'Hallucination',
      cfg: { tables: [{ id: 'ctx', name: 'what the model actually sees', cols: ['part', 'content'], tone: 'blue' }, { id: 'out', name: 'model output', cols: ['field', 'value'], tone: 'purple' }] },
      steps: [
        { text: 'A blurry scan: OCR couldn\'t read the loan amount, so the number <b>isn\'t in the context</b>.', rows: { ctx: [{ c: ['system', 'Extract loan fields as JSON'], id: 's' }, { c: ['document', 'Loan amount: ▒▒,▒▒▒ … tenure 36 months'], id: 'd', tone: 'amber', tag: '~unreadable' }] } },
        { text: 'Asked for the amount anyway, the model produces the most <b>plausible-looking</b> number. Fluent, confident, and invented.', rows: { ctx: [{ c: ['system', 'Extract loan fields as JSON'], id: 's' }, { c: ['document', 'Loan amount: ▒▒,▒▒▒ … tenure 36 months'], id: 'd', tone: 'amber' }], out: [{ c: ['amount', '5,00,000'], id: 'x', tone: 'red', tag: '!invented' }, { c: ['tenure', '36'], id: 'y', tone: 'green' }] } },
        { text: 'Fix: allow <code>null</code> / "not found" in the schema, ask for <b>evidence</b> (the quoted text) per field, and check it in code before trusting it.', rows: { ctx: [{ c: ['system', 'Return null if a field is not clearly present. Quote evidence.'], id: 's2', tone: 'green' }, { c: ['document', 'Loan amount: ▒▒,▒▒▒ …'], id: 'd' }], out: [{ c: ['amount', 'null · evidence: none'], id: 'x2', tone: 'green' }, { c: ['tenure', '36 · "tenure 36 months"'], id: 'y2', tone: 'green' }] }, note: '+Make "I don\'t know" a valid answer.' },
      ],
    },
  ],
};
