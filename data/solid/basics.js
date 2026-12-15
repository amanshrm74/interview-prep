export default {
  title: 'DRY, KISS, YAGNI & composition',
  brain: `Four kitchen rules.<br><b>DRY</b>: keep one master recipe per dish, so the restaurant's copies can't drift apart. It's about <b>knowledge</b>, not just similar-looking code.<br><b>KISS</b>: a simple recipe that anyone can follow beats a clever one.<br><b>YAGNI</b>: don't buy a pizza oven for a restaurant that might serve pizza someday.<br><b>Composition over inheritance</b>: build dishes by <b>combining components</b> (sauce plus base plus topping), not by deep family trees of recipes where changing the grandparent ruins every grandchild.`,
  resume: `Code review conversations in your teams. Should two similar handlers share a helper, or stay separate? Should we build a plugin system now? Interviewers use these to judge pragmatism: "when is duplication OK?", "why prefer composition over inheritance?"`,
  scene: {
    nodes: [
      { id: 'rule', text: 'GST rate 18%\n(business knowledge)', tone: 'amber', w: 2, pos: [-4.6, -2.2], size: 1, mpos: [0, -7.6] },
      { id: 'a', text: 'invoice.ts', tone: 'blue', w: 1.2, pos: [-0.8, -3], size: 0.9, mpos: [-2.2, -4.8] },
      { id: 'b', text: 'cart.ts', tone: 'blue', w: 1.1, pos: [-0.8, -1.4], size: 0.9, mpos: [0, -4.8] },
      { id: 'c', text: 'report.ts', tone: 'blue', w: 1.2, pos: [-0.8, 0.2], size: 0.9, mpos: [2.2, -4.8] },
      { id: 'tax', text: 'tax.ts\n(single source)', tone: 'green', w: 1.6, pos: [3, -1.4], size: 1, mpos: [0, -2] },
      { id: 'base', text: 'class BaseNotifier\n↳ Email ↳ RetryingEmail\n↳ LoggingRetryingEmail…', tone: 'red', w: 2.4, pos: [-3.6, 2.6], size: 0.95, mpos: [0, 0.8] },
      { id: 'comp', text: 'withLogging(\n withRetry(email))', tone: 'green', w: 1.9, pos: [2.4, 2.6], size: 1, mpos: [0, 3.6] },
    ],
    links: [['rule', 'a'], ['rule', 'b'], ['rule', 'c'], ['a', 'tax'], ['b', 'tax'], ['c', 'tax'], ['base', 'comp', { dashed: true }]],
    scenarios: [
      {
        name: 'DRY (knowledge)',
        steps: [
          { text: 'The GST rate is hard-coded in three files.', flows: [{ from: 'rule', to: 'a', kind: 'data' }, { from: 'rule', to: 'b', kind: 'data' }, { from: 'rule', to: 'c', kind: 'data' }] },
          { text: 'The rate changes; two files are updated, one is missed — invoices and reports disagree.', flows: [{ from: 'rule', to: 'c', kind: 'fail', label: 'stale' }], badges: { c: '!out of sync' } },
          { text: 'One <code>tax.ts</code> owns the knowledge; everything imports it. That\'s DRY. (Two functions that merely <i>look</i> alike but encode different rules should stay separate.)', flows: [{ from: 'a', to: 'tax', kind: 'res' }, { from: 'b', to: 'tax', kind: 'res' }, { from: 'c', to: 'tax', kind: 'res' }] },
        ],
      },
      {
        name: 'Composition',
        steps: [
          { text: 'Inheritance for every combination: Email, RetryingEmail, LoggingRetryingEmail, LoggingSms… a class explosion, and a base-class change ripples everywhere.', flows: [{ from: 'base', to: 'comp', kind: 'fail', label: 'combinatorial' }], badges: { base: '!fragile base' } },
          { text: 'Compose small behaviours instead: <code>withLogging(withRetry(emailChannel))</code>. Mix and match at the composition root.', flows: [{ from: 'base', to: 'comp', kind: 'res', label: 'wrap' }], badges: { comp: 'mix & match' } },
        ],
      },
    ],
  },
  limits: [
    ['DRY', 'Every piece of knowledge has a single, authoritative representation (The Pragmatic Programmer)'],
    ['Rule of three', 'Tolerate duplication once; abstract on the third occurrence'],
    ['KISS', 'Prefer the simplest design that meets today\'s requirements and is easy to read'],
    ['YAGNI', 'Don\'t build features/abstractions until they\'re needed'],
    ['Composition over inheritance', 'Has-a / wraps beats is-a for reuse (GoF)'],
  ],
  concepts: [
    { h: 'DRY is about knowledge', html: '<p>Business rules, constants, schemas and contracts should have one source (e.g. one zod schema shared by client and server). Incidental code similarity isn\'t duplication; forcing it into one abstraction creates coupling ("wrong abstraction").</p>' },
    { h: 'KISS', html: '<p>Readable, boring code wins. Avoid clever one-liners, deep generics and premature frameworks; optimise for the next reader.</p>' },
    { h: 'YAGNI', html: '<p>Speculative flexibility (plugin systems, config for hypothetical cases) costs now and often guesses wrong. Keep code easy to change instead.</p>' },
    { h: 'Composition', html: `<pre><code>const withRetry = (c: Channel): Channel =&gt; ({
  name: c.name,
  send: (m) =&gt; retry(() =&gt; c.send(m), { attempts: 3 })
})
const channel = withLogging(withRetry(new EmailChannel()))</code></pre>` },
    { h: 'When inheritance is fine', html: '<p>Shallow, true is-a relationships with stable base classes (framework extension points, error class hierarchies).</p>' },
  ],
  use: [
    'One source of truth for rules, schemas and constants',
    'Composition (wrappers, hooks, middleware) for reuse',
    'Simple solutions first; refactor when real needs appear',
  ],
  avoid: [
    'DRY-ing unrelated code into a "shared utils" monster',
    'Deep inheritance hierarchies',
    'Building for hypothetical future requirements',
  ],
  failures: [
    { w: 'Inconsistent behaviour across modules', why: 'Same rule duplicated.', fix: 'Single source of truth.' },
    { w: 'Helper with 9 flags for 9 callers', why: 'Wrong abstraction from premature DRY.', fix: 'Inline it back; duplicate; re-abstract later.' },
    { w: 'Base-class change breaks subclasses', why: 'Fragile base class.', fix: 'Composition, shallow hierarchies.' },
    { w: 'Months on an unused plugin system', why: 'Ignored YAGNI.', fix: 'Build for now; keep code changeable.' },
  ],
  qa: [
    { q: 'When is duplication acceptable?', a: '<p>When the similar code represents different knowledge that may change independently, or when you\'ve only seen it twice. Wrong abstractions are costlier than duplication; apply DRY to business rules, schemas and constants, and use the rule of three for code.</p>' },
    { q: 'Why composition over inheritance?', a: '<p>Inheritance couples subclasses to base internals, creates combinatorial hierarchies and fragile base classes. Composition assembles behaviour from small, replaceable parts (wrappers, strategies, hooks) that can be mixed at runtime and tested independently.</p>' },
    { q: 'What is KISS vs YAGNI?', a: "<p>KISS: among solutions to today's problem, choose the simplest readable one. YAGNI: don't build for problems you don't have yet. Together they keep code small and easy to change when real requirements arrive.</p>" },
  ],
  pitch: `I apply DRY to knowledge, not to code that merely looks similar. Tax rules, schemas and constants get one source of truth, but two handlers that happen to look alike can stay separate until the third occurrence, because a wrong abstraction costs more than duplication. I keep designs simple and don't build for imagined futures. For reuse I prefer composition: wrapping a channel with retry and logging decorators instead of growing a LoggingRetryingEmail inheritance tree.`,
  related: ['structural', 'ocp', 'lsp', 'refactoring'],
  connects: [
    { s: 'structural', dir: 'out', how: 'Decorators compose behaviour', why: 'Composition in practice.' },
    { s: 'refactoring', dir: 'out', how: 'Rule of three, inline wrong abstractions', why: 'Evolve design safely.' },
    { s: 'lsp', dir: 'out', how: 'Avoid false is-a', why: 'Composition sidesteps LSP traps.' },
    { s: 'node/tsruntime', dir: 'in', how: 'One zod schema for client and server', why: 'DRY for contracts.' },
    { s: 'react/patterns', dir: 'out', how: 'Hooks & children over inheritance', why: 'React is composition-first.' },
  ],
  viz: [
    { nodes: [['r', null, 'rule', 0, 0.8, { tone: 'amber' }], ['s', null, 'single source', 3, 0.8, { tone: 'green' }]], edges: [['r', 's', 'res', 'DRY']] },
    { nodes: [['c', null, 'clever one-liner', 0, 0.8, { tone: 'red' }], ['b', null, 'boring, readable ✓', 3.2, 0.8, { tone: 'green' }]] },
    { nodes: [['n', null, 'needed now ✓', 0, 0.3, { tone: 'green' }], ['m', null, 'maybe someday ✗', 0, 1.5, { tone: 'red' }]] },
    { nodes: [['e', null, 'email', 0, 0.8, { tone: 'blue' }], ['r', null, 'withRetry', 2, 0.8, { tone: 'purple' }], ['l', null, 'withLogging', 4, 0.8, { tone: 'green' }]], edges: [['e', 'r', 'res'], ['r', 'l', 'res']], seq: true },
    { nodes: [['e', null, 'AppError', 0, 0.8, { tone: 'amber' }], ['n', null, 'NotFoundError', 3, 0, { tone: 'blue' }], ['v', null, 'ValidationError', 3, 1.6, { tone: 'blue' }]], edges: [['e', 'n', 'res'], ['e', 'v', 'res']], notes: [[1.5, 2.6, 'shallow, true is-a: fine']] },
  ],
};
