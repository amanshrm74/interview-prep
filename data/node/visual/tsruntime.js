// Types at runtime: TypeScript's types are erased, so untrusted data needs a guard (schema) at every door.
export default {
  engine: 'pipe',
  card: {
    emoji: '💂',
    hook: 'Types are a blueprint that\'s thrown away before the building opens, so put a guard at every door.',
    facts: [
      'At runtime there are <b>no types</b>. Body, query, env, queue messages and LLM output are <code>unknown</code> until validated.',
      'Use one schema (zod / valibot) to <b>validate and infer</b> the type: <code>type Order = z.infer&lt;typeof OrderSchema&gt;</code>.',
      'Node runs <code>.ts</code> by <b>type stripping</b>: no type check, and only erasable syntax. Still run <code>tsc --noEmit</code> in CI.',
    ],
    trap: '<code>req.body as Order</code> is a promise to the compiler, not a check. It\'s the classic way bad data reaches the database.',
  },
  scenarios: [
    {
      name: 'Validate at the boundary',
      cfg: { stages: [{ id: 'in', label: 'outside world', sub: 'HTTP body · SQS msg · env · LLM JSON', tone: 'grey' }, { id: 'sch', label: 'OrderSchema.safeParse()', sub: 'zod: types, formats, ranges, strips extras', tone: 'purple' }, { id: 'app', label: 'business logic', sub: 'typed Order (z.infer)', tone: 'green' }, { id: 'db', label: 'database', sub: 'only valid data', tone: 'blue' }] },
      code: `const OrderSchema = z.object({
  restaurantId: z.string().uuid(),
  items: z.array(z.object({ sku: z.string(), qty: z.number().int().min(1) })).min(1),
  tip: z.number().min(0).default(0),
});
type Order = z.infer<typeof OrderSchema>;   // the type comes FROM the schema

const r = OrderSchema.safeParse(req.body);  // req.body: unknown
if (!r.success) return res.status(400).json(r.error.flatten());
await orders.create(r.data);                // r.data: Order`,
      steps: [
        { text: 'Data arrives from outside. Whatever the code claims, its real type is <code>unknown</code>.', line: 8, token: 'in', labels: { in: '{ items: "2", qty: -1, admin: true }' } },
        { text: 'The schema checks it <b>at runtime</b>: types, uuid format, ranges, required fields. Unknown keys like <code>admin</code> are stripped.', line: '1-5', token: 'sch', status: { sch: 'busy' }, labels: { in: '{ items: "2", qty: -1, admin: true }' } },
        { text: 'Invalid → <b>400</b> with field errors (or the DLQ for a queue, a re-prompt for an LLM). Bad data never reaches business logic.', line: 9, status: { sch: 'err', app: 'skip', db: 'skip' }, labels: { sch: 'items: expected array · qty: ≥ 1' }, out: ['~400 { fieldErrors: … }'] },
        { text: 'Valid input comes out typed as <code>Order</code>, from the <b>same</b> schema, so the type and the check can never drift apart.', line: '6,10', token: 'db', status: { sch: 'ok', app: 'ok', db: 'done' }, labels: { in: '{ restaurantId, items: [{ sku, qty: 2 }] }', sch: '✓ + tip: 0 (default)', app: 'r.data: Order' }, out: ['+201 Created'], note: '!<code>req.body as Order</code> skips all of this: it\'s a promise to the compiler, not a check.' },
      ],
    },
    {
      name: 'Running TS in Node',
      cfg: { stages: [{ id: 'src', label: 'order.ts', sub: 'your source', tone: 'blue' }, { id: 'strip', label: 'type stripping', sub: 'node order.ts (22.18+, stable in 24.12)', tone: 'purple' }, { id: 'run', label: 'plain JS runs', sub: 'no type check!', tone: 'green' }, { id: 'ci', label: 'tsc --noEmit in CI', sub: 'the actual type check', tone: 'amber' }] },
      code: `// node order.ts  → types are replaced by whitespace, then it runs
const total: number = items.reduce((s, i) => s + i.qty, 0);

enum Status { Paid }                  // ❌ not erasable (generates code)
const Status = { Paid: 'paid' } as const;  // ✅ erasable alternative

// tsconfig: "erasableSyntaxOnly": true, "verbatimModuleSyntax": true,
//           "module": "nodenext", "noEmit": true`,
      steps: [
        { text: 'Modern Node runs <code>.ts</code> files directly by <b>stripping types</b>: annotations become whitespace, and nothing is type-checked.', line: '1-2', token: 'strip', status: { src: 'ok', strip: 'busy' } },
        { text: 'Only <b>erasable</b> syntax works. <code>enum</code>, <code>namespace</code> with code, and constructor parameter properties generate JS, so they fail.', line: 4, status: { src: 'ok', strip: 'err' }, labels: { strip: 'enum → SyntaxError' } },
        { text: 'Use <code>as const</code> objects and union types instead. <code>erasableSyntaxOnly</code> in tsconfig flags the rest in your editor.', line: '5,7', token: 'run', status: { src: 'ok', strip: 'ok', run: 'done' }, labels: {} },
        { text: 'Since running doesn\'t check types, <b>CI must run <code>tsc --noEmit</code></b>. Bundlers (esbuild, tsx) also only strip, and tsc is the only real checker.', line: '7-8', token: 'ci', status: { src: 'ok', strip: 'ok', run: 'done', ci: 'done' }, note: '^Stripping = fast start; tsc = safety. You need both.' },
      ],
    },
  ],
};
