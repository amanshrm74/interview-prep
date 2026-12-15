export default {
  title: 'Liskov Substitution Principle',
  brain: `If a recipe says "use any <b>milk</b>", then oat milk, cow's milk or almond milk should all work without the cook checking the carton. LSP says a <b>subtype must keep the promises of its parent</b>: it accepts the same inputs, returns what callers expect and doesn't throw surprises. If callers start writing <code>if (x instanceof Special)</code>, the substitution is broken. The classic trap is <b>"is-a" in English but not in behaviour</b>, like a Square extending Rectangle.`,
  resume: `Payment providers that "implement" refund but throw "not supported", and read-only repositories inheriting a save method, are real-world LSP breaks in Node/TS codebases. Expect the Rectangle/Square question, or "a subclass throws NotImplemented. What principle is violated?"`,
  scene: {
    nodes: [
      { id: 'caller', text: 'RefundService\nprovider.refund(order)', tone: 'purple', w: 2, pos: [-4.8, 0], size: 1.1, mpos: [0, -7.4] },
      { id: 'base', text: 'interface PaymentProvider\ncharge() · refund()', tone: 'amber', w: 2.3, pos: [-0.8, 0], size: 1.05, mpos: [0, -4.4] },
      { id: 'card', icon: 'r-internet', label: 'CardProvider ✓', pos: [2.4, -2.8], mpos: [-2.3, -1.2], size: 1.05 },
      { id: 'upi', icon: 'r-internet', label: 'UpiProvider ✓', pos: [4, -0.4], mpos: [0, -0.8], size: 1.05 },
      { id: 'cod', text: 'CashOnDelivery\nrefund() throws!', tone: 'red', w: 1.8, pos: [2.4, 2.6], size: 0.95, mpos: [2.3, -1.2] },
      { id: 'fix', text: 'split: Chargeable +\nRefundable interfaces', tone: 'green', w: 2.1, pos: [6.4, 0.6], size: 0.95, mpos: [0, 2.6] },
    ],
    links: [['caller', 'base'], ['base', 'card'], ['base', 'upi'], ['base', 'cod'], ['cod', 'fix', { dashed: true }]],
    scenarios: [
      {
        name: 'Broken substitution',
        steps: [
          { text: 'RefundService works with any <code>PaymentProvider</code> — it trusts the contract: <code>refund()</code> returns a refund id.', flows: [{ from: 'caller', to: 'base' }] },
          { text: 'Card and UPI refunds work as promised.', flows: [{ from: 'base', to: 'card', kind: 'res' }, { from: 'base', to: 'upi', kind: 'res', at: 0.3 }] },
          { text: '<code>CashOnDelivery</code> implements the interface but <code>refund()</code> throws "not supported" — the caller crashes in production for COD orders.', flows: [{ from: 'base', to: 'cod', kind: 'fail', label: 'throws' }], badges: { cod: '!surprise' } },
          { text: 'Someone patches the caller with <code>if (p instanceof CashOnDelivery)</code> — now every caller must know every subtype. That\'s the smell.', flows: [{ from: 'caller', to: 'cod', kind: 'fail', label: 'instanceof', bend: 1.2 }] },
        ],
      },
      {
        name: 'Honest contracts',
        steps: [
          { text: 'Model what\'s really true: <code>Chargeable</code> for everyone, <code>Refundable</code> only for providers that can refund (ISP helps LSP).', flows: [{ from: 'cod', to: 'fix', kind: 'res' }] },
          { text: 'RefundService depends on <code>Refundable</code>; COD refunds go through a different, explicit flow (bank transfer to customer). No surprises, no type checks.', flows: [{ from: 'caller', to: 'base', kind: 'res', label: 'Refundable only' }], badges: { fix: 'substitutable' } },
        ],
      },
    ],
  },
  limits: [
    ['Definition', 'Objects of a subtype must be usable wherever the base type is expected without altering correctness (Barbara Liskov, 1987)'],
    ['Rules', 'Preconditions no stronger; postconditions no weaker; invariants preserved; no new unexpected exceptions'],
    ['TypeScript', 'Structural typing checks shapes, not behaviour — LSP is about behaviour'],
    ['Smells', 'NotImplemented/UnsupportedOperation, instanceof checks in callers, overridden methods that do nothing'],
  ],
  concepts: [
    { h: 'Contracts, not shapes', html: '<p>A type checker confirms the methods exist; LSP asks whether they behave as callers expect: same accepted inputs, compatible outputs, same side-effect guarantees.</p>' },
    { h: 'Rectangle / Square', html: `<pre><code>class Rectangle { setWidth(w) {…}; setHeight(h) {…}; area() }
class Square extends Rectangle {
  setWidth(w) { this.w = this.h = w }   // breaks callers that
}                                         // set width then height
// fix: no inheritance — separate shapes with area()</code></pre>` },
    { h: 'Throwing is breaking', html: '<p>A subtype that throws for an operation the base promises is not substitutable. Split the interface so the capability is explicit.</p>' },
    { h: 'Prefer composition', html: '<p>Many LSP problems come from inheritance used for code reuse. Composition and small interfaces avoid fake "is-a" relationships.</p>' },
    { h: 'Test it', html: '<p>Write one contract test suite for the interface and run it against every implementation — failures reveal LSP breaks.</p>' },
  ],
  use: [
    'Designing interfaces with multiple implementations',
    'Contract tests shared across implementations',
    'Reviewing inheritance hierarchies',
  ],
  avoid: [
    'Inheritance purely for code reuse',
    'Subclasses that weaken guarantees or throw for base operations',
  ],
  failures: [
    { w: 'Crashes for one variant only', why: 'Subtype doesn\'t honour the contract.', fix: 'Split interfaces; contract tests.' },
    { w: 'instanceof checks spreading', why: 'Callers compensate for bad subtypes.', fix: 'Fix the hierarchy, not the callers.' },
    { w: 'Overrides that silently do nothing', why: 'Fake implementation.', fix: 'Don\'t implement capabilities you don\'t have.' },
  ],
  qa: [
    { q: 'Explain the Liskov Substitution Principle.', a: '<p>Subtypes must be substitutable for their base types without breaking the program: they accept at least the same inputs, give compatible outputs, preserve invariants and don\'t introduce unexpected exceptions. If callers need instanceof checks or a subclass throws "not supported", LSP is violated.</p>' },
    { q: 'Why is Square extends Rectangle a problem?', a: '<p>Rectangle promises width and height can be set independently. Square must keep them equal, so code that sets width then height gets a wrong area — Square isn\'t behaviourally substitutable. Model them as separate shapes implementing a common area() instead.</p>' },
    { q: 'How do you catch LSP violations?', a: '<p>Contract tests run against every implementation, reviewing for NotImplemented methods, empty overrides and instanceof checks in callers.</p>' },
  ],
  pitch: `Liskov means a subtype must keep its parent's promises, meaning the same accepted inputs, compatible outputs and no surprise exceptions, so callers never need to know which implementation they have. TypeScript only checks shapes, so LSP is about behaviour. A classic break is a cash-on-delivery provider implementing refund() and throwing "not supported". I fix it by splitting the contract into Chargeable and Refundable rather than adding instanceof checks to callers, and I run one contract test suite against every implementation.`,
  related: ['isp', 'ocp', 'basics', 'dip'],
  connects: [
    { s: 'isp', dir: 'out', how: 'Smaller interfaces avoid fake implementations', why: 'Honest capabilities.' },
    { s: 'ocp', dir: 'in', how: 'Extensions must be substitutable', why: 'Otherwise plugging in breaks things.' },
    { s: 'basics', dir: 'out', how: 'Composition over inheritance', why: 'Avoid false is-a.' },
    { s: 'node/tstypes', dir: 'in', how: 'Structural typing checks shape only', why: 'Behaviour needs tests.' },
    { s: 'react/testing', dir: 'out', how: 'Shared contract test suites', why: 'Verify every implementation.' },
  ],
  viz: [
    { nodes: [['b', null, 'base contract', 0, 0.8, { tone: 'amber' }], ['a', null, 'impl A ✓', 3, 0, { tone: 'green' }], ['c', null, 'impl B throws ✗', 3, 1.6, { tone: 'red' }]], edges: [['b', 'a', 'res'], ['b', 'c', 'fail']] },
    { nodes: [['r', null, 'Rectangle\nw, h independent', 0, 0.8, { tone: 'blue' }], ['s', null, 'Square\nw = h', 3.2, 0.8, { tone: 'red' }]], edges: [['r', 's', 'fail', 'extends ✗']] },
    { nodes: [['c', null, 'caller: if (p instanceof COD)', 0, 0.8, { tone: 'red' }]], notes: [[3.4, 0.8, 'smell: callers know subtypes', 'red']] },
    { nodes: [['ch', null, 'Chargeable', 0, 0, { tone: 'amber' }], ['rf', null, 'Refundable', 0, 1.6, { tone: 'amber' }], ['card', null, 'Card: both', 3, 0, { tone: 'green' }], ['cod', null, 'COD: Chargeable', 3, 1.6, { tone: 'green' }]], edges: [['ch', 'card', 'res'], ['rf', 'card', 'res'], ['ch', 'cod', 'res']] },
    { nodes: [['t', null, 'contract tests', 0, 0.8, { tone: 'purple' }], ['a', null, 'Card', 3, 0, { tone: 'blue' }], ['b', null, 'UPI', 3, 1.6, { tone: 'blue' }]], edges: [['t', 'a', 'req'], ['t', 'b', 'req']] },
  ],
};
